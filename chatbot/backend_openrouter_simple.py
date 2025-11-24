#!/usr/bin/env python3
"""
Nova AI Assistant Backend (OpenRouter) - updated

Environment variables (required):
- OPENROUTER_API_KEY  (set this to your OpenRouter API key)
- OPENROUTER_MODEL    (optional; default: mistralai/mistral-7b-instruct:free)

Example:
export OPENROUTER_API_KEY="sk-..."
export OPENROUTER_MODEL="mistralai/mistral-7b-instruct:free"
uvicorn backend_openrouter_simple:app --reload --port 8000
"""

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import requests
import os
import logging
import time
from typing import Optional, List, Dict
import uvicorn
import torch
import lancedb
import pyarrow as pa
from sentence_transformers import SentenceTransformer
import uuid
from datetime import datetime
import numpy as np
import random

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# OpenRouter API Configuration (read from environment for security)
OPENROUTER_API_KEY = os.getenv("OPENROUTER_API_KEY")
OPENROUTER_BASE_URL = os.getenv("OPENROUTER_BASE_URL", "https://openrouter.ai/api/v1")
OPENROUTER_MODEL = os.getenv("OPENROUTER_MODEL", "mistralai/mistral-7b-instruct:free")

# Validate key presence (fail fast so user knows)
if not OPENROUTER_API_KEY:
    logger.error("OPENROUTER_API_KEY environment variable is not set. Please set it in your .env file.")
    logger.error("Copy .env.example to .env and add your OpenRouter API key.")
    raise RuntimeError("OPENROUTER_API_KEY not set. Check your .env file.")

# Global variables
db: Optional[lancedb.DBConnection] = None
embedder: Optional[SentenceTransformer] = None

# Request/Response models
class ChatRequest(BaseModel):
    message: str
    chat_id: Optional[str] = None

class ChatResponse(BaseModel):
    response: str
    chat_id: str
    status: str = "success"

class CreateChatRequest(BaseModel):
    title: Optional[str] = None

class ChatInfo(BaseModel):
    id: str
    title: str
    created_at: str
    last_message_at: Optional[str] = None

class MessageInfo(BaseModel):
    id: str
    text: str
    is_user: bool
    timestamp: str
    chat_id: str

def check_gpu_status():
    """Check and log GPU status"""
    try:
        if torch.cuda.is_available():
            gpu_count = torch.cuda.device_count()
            gpu_name = torch.cuda.get_device_name(0)
            gpu_memory = torch.cuda.get_device_properties(0).total_memory / 1024**3
            logger.info(f"GPU Available: {gpu_count} device(s)")
            logger.info(f"GPU 0: {gpu_name} ({gpu_memory:.1f} GB)")

            # Clear GPU cache
            torch.cuda.empty_cache()
            return True
        else:
            logger.warning("No GPU available! Model will run on CPU")
            return False
    except Exception as e:
        logger.warning(f"GPU check failed: {e}")
        return False

# Initialize FastAPI app
app = FastAPI(title="Nova AI Assistant Backend", version="1.0.0")

# Configure CORS for frontend integration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, specify your frontend URL
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

def initialize_database():
    """Initialize LanceDB with proper schemas"""
    global db, embedder

    try:
        # Connect to LanceDB
        db_path = os.path.join(os.path.dirname(__file__), "chat_database")
        db = lancedb.connect(db_path)

        # Load embedding model
        try:
            embedder = SentenceTransformer('all-MiniLM-L6-v2')
            logger.info("Embedding model loaded")
        except Exception as e:
            logger.error(f"Failed to load embedding model: {e}")
            raise

        # Create chats table schema
        chats_schema = pa.schema([
            pa.field("id", pa.string()),
            pa.field("title", pa.string()),
            pa.field("created_at", pa.string()),
            pa.field("last_message_at", pa.string())
        ])

        # Create messages table schema with embeddings
        messages_schema = pa.schema([
            pa.field("id", pa.string()),
            pa.field("text", pa.string()),
            pa.field("is_user", pa.bool_()),
            pa.field("timestamp", pa.string()),
            pa.field("chat_id", pa.string()),
            pa.field("embedding", pa.list_(pa.float32()))  # use list_(float32) without fixed length
        ])

        # Create tables if they don't exist
        try:
            _ = db.open_table("chats")
            logger.info("Chats table already exists")
        except Exception:
            # Create empty chats table
            empty_chats_data = pa.table({
                "id": pa.array([], type=pa.string()),
                "title": pa.array([], type=pa.string()),
                "created_at": pa.array([], type=pa.string()),
                "last_message_at": pa.array([], type=pa.string())
            }, schema=chats_schema)
            db.create_table("chats", empty_chats_data)
            logger.info("Created new chats table")

        try:
            _ = db.open_table("messages")
            logger.info("Messages table already exists")
        except Exception:
            # Create empty messages table
            empty_messages_data = pa.table({
                "id": pa.array([], type=pa.string()),
                "text": pa.array([], type=pa.string()),
                "is_user": pa.array([], type=pa.bool_()),
                "timestamp": pa.array([], type=pa.string()),
                "chat_id": pa.array([], type=pa.string()),
                "embedding": pa.array([], type=pa.list_(pa.float32()))
            }, schema=messages_schema)
            db.create_table("messages", empty_messages_data)
            logger.info("Created new messages table")

        return True

    except Exception as e:
        logger.error(f"Failed to initialize database: {e}")
        return False

def create_chat(title: Optional[str] = None) -> str:
    """Create a new chat and return its ID"""
    global db

    try:
        chat_id = str(uuid.uuid4())
        current_time = datetime.now().isoformat()

        if not title:
            title = f"Chat {current_time[:10]}"

        # Insert into chats table
        chats_table = db.open_table("chats")
        new_chat_data = pa.table({
            "id": pa.array([chat_id], type=pa.string()),
            "title": pa.array([title], type=pa.string()),
            "created_at": pa.array([current_time], type=pa.string()),
            "last_message_at": pa.array([current_time], type=pa.string())
        })

        # Merge with existing data
        chats_table.add(new_chat_data)

        logger.info(f"Created new chat: {chat_id} - {title}")
        return chat_id

    except Exception as e:
        logger.error(f"Error creating chat: {e}")
        raise HTTPException(status_code=500, detail=f"Error creating chat: {str(e)}")

def get_chat_history(chat_id: str, limit: int = 10) -> List[dict]:
    """Get recent messages from a chat with semantic search capabilities"""
    global db

    try:
        messages_table = db.open_table("messages")

        # Get messages for this chat
        result = messages_table.search().where(f"chat_id = '{chat_id}'").limit(limit).to_pandas()

        if result.empty:
            return []

        # Sort by timestamp
        result = result.sort_values('timestamp')

        # Convert to list of dicts
        messages = []
        for _, row in result.iterrows():
            messages.append({
                "id": row['id'],
                "text": row['text'],
                "is_user": row['is_user'],
                "timestamp": row['timestamp'],
                "chat_id": row['chat_id']
            })

        return messages

    except Exception as e:
        logger.error(f"Error getting chat history: {e}")
        return []

def save_message(text: str, is_user: bool, chat_id: str) -> str:
    """Save a message with its embedding to the database"""
    global db, embedder

    try:
        message_id = str(uuid.uuid4())
        current_time = datetime.now().isoformat()

        # Generate embedding for the message
        if embedder is None:
            logger.error("Embedder not initialized")
            raise HTTPException(status_code=500, detail="Embedder not initialized")

        embedding = embedder.encode(text)
        # Ensure Python floats and list type
        embedding_list = [float(x) for x in np.asarray(embedding).astype(np.float32).tolist()]

        # Insert into messages table
        messages_table = db.open_table("messages")
        new_message_data = pa.table({
            "id": pa.array([message_id], type=pa.string()),
            "text": pa.array([text], type=pa.string()),
            "is_user": pa.array([is_user], type=pa.bool_()),
            "timestamp": pa.array([current_time], type=pa.string()),
            "chat_id": pa.array([chat_id], type=pa.string()),
            "embedding": pa.array([embedding_list], type=pa.list_(pa.float32()))
        })

        messages_table.add(new_message_data)

        logger.info(f"Saved message: {message_id} in chat {chat_id}")
        return message_id

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error saving message: {e}")
        raise HTTPException(status_code=500, detail=f"Error saving message: {str(e)}")

def generate_response_with_openrouter(user_message: str, chat_id: str) -> str:
    """Generate AI response using OpenRouter API with conversation history and retry/backoff."""
    global OPENROUTER_API_KEY, OPENROUTER_BASE_URL, OPENROUTER_MODEL

    # Build conversation messages - only current message, no chat history
    messages = [{"role": "system",
                 "content": "You are Nova AI, an intelligent and helpful AI assistant. Provide clear, accurate, and helpful responses."}]
    messages.append({"role": "user", "content": user_message})

    headers = {
        'Authorization': f'Bearer {OPENROUTER_API_KEY}' if OPENROUTER_API_KEY else "",
        'Content-Type': 'application/json',
        'HTTP-Referer': 'http://localhost:8000',
        'X-Title': 'Nova AI Assistant'
    }

    payload = {
        'model': OPENROUTER_MODEL,
        'messages': messages,
        'max_tokens': 1024,
        'temperature': 0.7,
        'top_p': 0.9,
        'stream': False
    }

    max_attempts = 5
    base_delay = 1.0  # seconds
    for attempt in range(1, max_attempts + 1):
        try:
            logger.info(f"Sending request to OpenRouter API (attempt {attempt}) with {len(messages)} messages")
            response = requests.post(
                f"{OPENROUTER_BASE_URL}/chat/completions",
                json=payload,
                headers=headers,
                timeout=30
            )

            if response.status_code == 200:
                data = response.json()
                if 'choices' not in data or len(data['choices']) == 0:
                    logger.error(f"Invalid OpenRouter response: {data}")
                    raise HTTPException(status_code=500, detail="Invalid response from AI service")
                ai_response = data['choices'][0]['message']['content'].strip()
                logger.info(f"Generated response length: {len(ai_response)} characters")
                return ai_response

            # Handle specific helpful error cases
            if response.status_code == 401:
                logger.error("Invalid OpenRouter API key")
                raise HTTPException(status_code=401, detail="Invalid OpenRouter API key")
            if response.status_code == 402:
                logger.error("OpenRouter credits exhausted")
                raise HTTPException(status_code=402, detail="OpenRouter API credits exhausted")
            if response.status_code == 429:
                # Rate limit - retry with backoff
                logger.warning(f"OpenRouter rate-limited (429). Attempt {attempt}/{max_attempts}. Response: {response.text}")
                if attempt == max_attempts:
                    raise HTTPException(status_code=429, detail="OpenRouter API rate limit exceeded. Please try again later.")
                # exponential backoff with jitter
                sleep_for = base_delay * (2 ** (attempt - 1))
                sleep_for = sleep_for + random.uniform(0, 0.5 * sleep_for)
                logger.info(f"Sleeping for {sleep_for:.2f}s before retrying after 429")
                time.sleep(sleep_for)
                continue

            if 500 <= response.status_code < 600:
                logger.warning(f"OpenRouter returned server error {response.status_code}. Attempt {attempt}/{max_attempts}.")
                if attempt == max_attempts:
                    raise HTTPException(status_code=502, detail="AI service temporarily unavailable")
                sleep_for = base_delay * (2 ** (attempt - 1)) + random.uniform(0, 0.5)
                time.sleep(sleep_for)
                continue

            # Other errors
            logger.error(f"OpenRouter API error: {response.status_code} - {response.text}")
            raise HTTPException(status_code=500, detail="AI service error")

        except requests.exceptions.Timeout:
            logger.error("OpenRouter API request timed out")
            if attempt == max_attempts:
                raise HTTPException(status_code=504, detail="AI service timeout")
            sleep_for = base_delay * (2 ** (attempt - 1))
            time.sleep(sleep_for)
            continue
        except requests.exceptions.RequestException as e:
            logger.error(f"OpenRouter request error: {e}")
            if attempt == max_attempts:
                raise HTTPException(status_code=500, detail="AI service connection error")
            sleep_for = base_delay * (2 ** (attempt - 1))
            time.sleep(sleep_for)
            continue
        except HTTPException:
            # Bubble up known HTTPExceptions
            raise
        except Exception as e:
            logger.error(f"Unexpected error contacting OpenRouter: {e}")
            if attempt == max_attempts:
                raise HTTPException(status_code=500, detail=f"Error generating response: {str(e)}")
            time.sleep(base_delay * (2 ** (attempt - 1)))
            continue

    # If we exit loop without return, raise a generic error
    raise HTTPException(status_code=500, detail="AI service failed after retries")

@app.on_event("startup")
async def startup_event():
    """Load the model and initialize database when the server starts"""
    logger.info("Starting Nova AI Assistant Backend (OpenRouter)...")

    # Check GPU status (for embeddings)
    gpu_available = check_gpu_status()
    if not gpu_available:
        logger.warning("GPU not available - embeddings will run on CPU")

    # Initialize database
    db_success = initialize_database()
    if not db_success:
        logger.error("Failed to initialize database")
        raise RuntimeError("Database initialization failed")

    logger.info("✅ Backend startup complete - Ready to serve requests with OpenRouter API!")

@app.get("/")
async def root():
    """Health check endpoint"""
    return {
        "message": "Nova AI Assistant Backend (OpenRouter) is running",
        "status": "healthy",
        "database_connected": db is not None,
        "ai_service": "OpenRouter API" if OPENROUTER_API_KEY else "OpenRouter API (no key configured)",
        "model": OPENROUTER_MODEL
    }

@app.get("/health")
async def health_check():
    """Detailed health check"""
    gpu_info = {}
    if torch.cuda.is_available():
        try:
            gpu_info = {
                "gpu_available": True,
                "gpu_count": torch.cuda.device_count(),
                "gpu_name": torch.cuda.get_device_name(0),
                "gpu_memory_total": f"{torch.cuda.get_device_properties(0).total_memory / 1024**3:.1f} GB",
                "gpu_memory_used": f"{torch.cuda.memory_allocated(0) / 1024**3:.1f} GB",
                "gpu_memory_free": f"{(torch.cuda.get_device_properties(0).total_memory - torch.cuda.memory_allocated(0)) / 1024**3:.1f} GB"
            }
        except Exception:
            gpu_info = {"gpu_available": True}
    else:
        gpu_info = {"gpu_available": False}

    return {
        "status": "healthy",
        "database_connected": db is not None,
        "ai_service": "OpenRouter API" if OPENROUTER_API_KEY else "Not configured",
        "model": OPENROUTER_MODEL,
        "version": "1.0.0",
        **gpu_info
    }

@app.get("/chats", response_model=List[ChatInfo])
async def list_chats():
    """List all chats"""
    global db

    try:
        chats_table = db.open_table("chats")
        result = chats_table.search().to_pandas()

        if result.empty:
            return []

        # Sort by created_at descending
        result = result.sort_values('created_at', ascending=False)

        chats = []
        for _, row in result.iterrows():
            chats.append(ChatInfo(
                id=row['id'],
                title=row['title'],
                created_at=row['created_at'],
                last_message_at=row.get('last_message_at')
            ))

        return chats

    except Exception as e:
        logger.error(f"Error listing chats: {e}")
        raise HTTPException(status_code=500, detail=f"Error listing chats: {str(e)}")

@app.post("/chats", response_model=ChatInfo)
async def create_chat_endpoint(request: CreateChatRequest):
    """Create a new chat"""
    try:
        chat_id = create_chat(request.title)
        current_time = datetime.now().isoformat()

        return ChatInfo(
            id=chat_id,
            title=request.title or f"Chat {current_time[:10]}",
            created_at=current_time,
            last_message_at=current_time
        )

    except Exception as e:
        logger.error(f"Error creating chat: {e}")
        raise HTTPException(status_code=500, detail=f"Error creating chat: {str(e)}")

@app.get("/chats/{chat_id}/messages", response_model=List[MessageInfo])
async def get_chat_messages(chat_id: str):
    """Get messages for a specific chat"""
    try:
        messages = get_chat_history(chat_id, limit=100)

        message_infos = []
        for msg in messages:
            message_infos.append(MessageInfo(
                id=msg['id'],
                text=msg['text'],
                is_user=msg['is_user'],
                timestamp=msg['timestamp'],
                chat_id=msg['chat_id']
            ))

        return message_infos

    except Exception as e:
        logger.error(f"Error getting chat messages: {e}")
        raise HTTPException(status_code=500, detail=f"Error getting chat messages: {str(e)}")

@app.post("/chat", response_model=ChatResponse)
async def chat_endpoint(request: ChatRequest):
    """Main chat endpoint that the frontend connects to"""
    try:
        logger.info(f"📨 Received message: '{request.message}'")

        # Create a new chat if none specified
        chat_id = request.chat_id
        if not chat_id:
            chat_id = create_chat()
            logger.info(f"Created new chat: {chat_id}")

        # Save user message
        save_message(request.message, True, chat_id)

        logger.info("🤖 Generating AI response with OpenRouter...")
        start_time = time.time()

        # Generate response with OpenRouter API
        ai_response = generate_response_with_openrouter(request.message, chat_id)

        # Save AI response
        save_message(ai_response, False, chat_id)

        end_time = time.time()
        response_time = end_time - start_time
        logger.info(f"Response time: {response_time:.2f}s")
        logger.info(f"📤 Response length: {len(ai_response)} characters")

        return ChatResponse(
            response=ai_response,
            chat_id=chat_id,
            status="success"
        )

    except HTTPException as he:
        # map certain upstream errors to friendlier front-end codes or messages if desired
        logger.error(f"HTTPException in chat endpoint: {he.detail}")
        raise
    except Exception as e:
        logger.error(f"💥 Unexpected error in chat endpoint: {e}")
        raise HTTPException(status_code=500, detail="Internal server error")

@app.delete("/chats/{chat_id}")
async def delete_chat(chat_id: str):
    """Delete a chat and all its messages"""
    try:
        # Note: LanceDB doesn't support direct delete operations easily
        # In a production environment, you'd want to implement proper deletion
        # For now, we'll return success
        logger.info(f"Chat deletion requested for: {chat_id}")
        return {"message": "Chat deletion not implemented yet", "status": "info"}

    except Exception as e:
        logger.error(f"Error deleting chat: {e}")
        raise HTTPException(status_code=500, detail=f"Error deleting chat: {str(e)}")

if __name__ == "__main__":
    uvicorn.run(
        "backend_openrouter_simple:app",
        host="127.0.0.1",
        port=8000,
        reload=True,
        log_level="info"
    )
