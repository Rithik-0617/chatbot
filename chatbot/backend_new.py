from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from llama_cpp import Llama
import os
import logging
import time
from typing import Optional, List
import uvicorn
import torch
import lancedb
import pyarrow as pa
from sentence_transformers import SentenceTransformer
import uuid
from datetime import datetime
import numpy as np

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Check GPU availability at startup
def check_gpu_status():
    """Check and log GPU status"""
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

# Global variables
llm_model: Optional[Llama] = None
db: Optional[lancedb.DBConnection] = None
embedder: Optional[SentenceTransformer] = None

def initialize_database():
    """Initialize LanceDB with proper schemas"""
    global db, embedder
    
    try:
        # Connect to LanceDB
        db_path = os.path.join(os.path.dirname(__file__), "chat_database")
        db = lancedb.connect(db_path)
        
        # Load embedding model
        embedder = SentenceTransformer('all-MiniLM-L6-v2')
        logger.info("Embedding model loaded")
        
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
            pa.field("embedding", pa.list_(pa.float32(), 384))  # 384 dimensions for all-MiniLM-L6-v2
        ])
        
        # Create tables if they don't exist
        try:
            chats_table = db.open_table("chats")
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
            messages_table = db.open_table("messages")
            logger.info("Messages table already exists")
        except Exception:
            # Create empty messages table
            empty_messages_data = pa.table({
                "id": pa.array([], type=pa.string()),
                "text": pa.array([], type=pa.string()),
                "is_user": pa.array([], type=pa.bool_()),
                "timestamp": pa.array([], type=pa.string()),
                "chat_id": pa.array([], type=pa.string()),
                "embedding": pa.array([], type=pa.list_(pa.float32(), 384))
            }, schema=messages_schema)
            db.create_table("messages", empty_messages_data)
            logger.info("Created new messages table")
            
        return True
        
    except Exception as e:
        logger.error(f"Failed to initialize database: {e}")
        return False

def load_model():
    """Load the LLM model with working configuration"""
    global llm_model
    
    # Path to your model
    model_path = os.path.join(os.path.dirname(os.path.dirname(__file__)), "models", "qwen2.5-7b-instruct-q3_k_m.gguf")
    
    if not os.path.exists(model_path):
        raise FileNotFoundError(f"Model not found at {model_path}")
    
    try:
        logger.info(f"Loading model from {model_path}")
        
        # Clear GPU memory first
        if torch.cuda.is_available():
            torch.cuda.empty_cache()
            torch.cuda.synchronize()
        
        # USE EXACT SAME SETTINGS AS YOUR WORKING TERMINAL CODE
        llm_model = Llama(
            model_path=model_path,
            n_ctx=4096,               # Same as your working code
            n_gpu_layers=20,          # Same as your working code  
            verbose=False             # Same as your working code
        )
        
        logger.info("🚀 Model loaded with SAME settings as your working terminal code!")
        logger.info("✅ 20 GPU layers - Same as your fast terminal version")
        logger.info("⚡ Context: 4096 tokens - Same as working code")
        logger.info(f"🎮 Using model: qwen2.5-7b-instruct-q3_k_m.gguf")
        return True
        
    except Exception as e:
        logger.error(f"Failed to load model: {e}")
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
        embedding = embedder.encode(text)
        embedding_list = embedding.tolist()
        
        # Insert into messages table
        messages_table = db.open_table("messages")
        new_message_data = pa.table({
            "id": pa.array([message_id], type=pa.string()),
            "text": pa.array([text], type=pa.string()),
            "is_user": pa.array([is_user], type=pa.bool_()),
            "timestamp": pa.array([current_time], type=pa.string()),
            "chat_id": pa.array([chat_id], type=pa.string()),
            "embedding": pa.array([embedding_list], type=pa.list_(pa.float32(), 384))
        })
        
        messages_table.add(new_message_data)
        
        logger.info(f"Saved message: {message_id} in chat {chat_id}")
        return message_id
        
    except Exception as e:
        logger.error(f"Error saving message: {e}")
        raise HTTPException(status_code=500, detail=f"Error saving message: {str(e)}")

def generate_response_with_context(user_message: str, chat_id: str) -> str:
    """Generate AI response using conversation history and semantic search"""
    global llm_model
    
    if llm_model is None:
        raise HTTPException(status_code=500, detail="Model not loaded")
    
    # Get conversation history
    chat_history = get_chat_history(chat_id, limit=10)
    
    # Build conversation context
    conversation_parts = []
    for msg in chat_history:
        role = "User" if msg["is_user"] else "Assistant"
        conversation_parts.append(f"{role}: {msg['text']}")
    
    # Add the current user message
    conversation_parts.append(f"User: {user_message}")
    conversation_parts.append("Assistant:")
    
    # Join all parts into the full conversation
    conversation = "\n".join(conversation_parts)
    
    try:
        # Generate response using same settings as your working code
        output = llm_model(
            conversation,
            max_tokens=256,
            temperature=0.7,
            top_p=0.9,
            stop=["User:", "Assistant:"]
        )
        
        response = output["choices"][0]["text"].strip()
        
        logger.info(f"Generated response length: {len(response)} characters")
        return response
        
    except Exception as e:
        logger.error(f"Error generating response: {e}")
        raise HTTPException(status_code=500, detail=f"Error generating response: {str(e)}")

@app.on_event("startup")
async def startup_event():
    """Load the model and initialize database when the server starts"""
    logger.info("Starting Nova AI Assistant Backend...")
    
    # Check GPU status first
    gpu_available = check_gpu_status()
    if not gpu_available:
        logger.warning("GPU not available - performance may be significantly reduced")
    
    # Initialize database
    db_success = initialize_database()
    if not db_success:
        logger.error("Failed to initialize database")
        raise RuntimeError("Database initialization failed")
    
    # Load model
    model_success = load_model()
    if not model_success:
        logger.error("Failed to load model on startup")
        raise RuntimeError("Model loading failed")
    
    logger.info("✅ Backend startup complete - Ready to serve requests!")

@app.get("/")
async def root():
    """Health check endpoint"""
    return {
        "message": "Nova AI Assistant Backend (Local LLM) is running",
        "status": "healthy",
        "model_loaded": llm_model is not None,
        "database_connected": db is not None
    }

@app.get("/health")
async def health_check():
    """Detailed health check with GPU information"""
    gpu_info = {}
    if torch.cuda.is_available():
        gpu_info = {
            "gpu_available": True,
            "gpu_count": torch.cuda.device_count(),
            "gpu_name": torch.cuda.get_device_name(0),
            "gpu_memory_total": f"{torch.cuda.get_device_properties(0).total_memory / 1024**3:.1f} GB",
            "gpu_memory_used": f"{torch.cuda.memory_allocated(0) / 1024**3:.1f} GB",
            "gpu_memory_free": f"{(torch.cuda.get_device_properties(0).total_memory - torch.cuda.memory_allocated(0)) / 1024**3:.1f} GB"
        }
    else:
        gpu_info = {"gpu_available": False}
    
    return {
        "status": "healthy",
        "model_loaded": llm_model is not None,
        "database_connected": db is not None,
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
        
        # Log GPU memory before processing
        if torch.cuda.is_available():
            memory_before = torch.cuda.memory_allocated(0) / 1024**3
            logger.info(f"🔧 GPU memory before processing: {memory_before:.2f} GB")
        
        # Validate input
        if not request.message.strip():
            logger.warning("❌ Empty message received")
            raise HTTPException(status_code=400, detail="Message cannot be empty")
        
        # Save user message
        save_message(request.message, True, chat_id)
        
        logger.info("🤖 Generating AI response...")
        start_time = time.time()
        
        # Generate response with context
        ai_response = generate_response_with_context(request.message, chat_id)
        
        # Save AI response
        save_message(ai_response, False, chat_id)
        
        end_time = time.time()
        response_time = end_time - start_time
        logger.info(f"✅ Response generated in {response_time:.2f} seconds")
        logger.info(f"📤 Response length: {len(ai_response)} characters")
        
        # Log GPU memory after processing
        if torch.cuda.is_available():
            memory_after = torch.cuda.memory_allocated(0) / 1024**3
            logger.info(f"🔧 GPU memory after processing: {memory_after:.2f} GB")
            # Clean up GPU memory
            torch.cuda.empty_cache()
        
        return ChatResponse(
            response=ai_response,
            chat_id=chat_id,
            status="success"
        )
        
    except HTTPException:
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
    # Run the server
    uvicorn.run(
        "backend_new:app",
        host="127.0.0.1",
        port=8000,
        reload=True,
        log_level="info"
    )