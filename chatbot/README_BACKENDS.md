# Nova AI Chat Application - Backend Options

## 🎯 Overview

This application supports two backend options:

1. **Local LLM Backend** (`backend_new.py`) - Uses local Qwen 2.5 model
2. **OpenRouter API Backend** (`backend_openrouter_simple.py`) - Uses OpenRouter API

## 🚀 Quick Start

### Option 1: Local LLM Backend (Recommended for privacy)

**Requirements:**
- Qwen 2.5 model file in `models/` directory
- GPU recommended for better performance

**Start:**
```bash
python backend_new.py
```

**Features:**
- ✅ Free to use (no API costs)
- ✅ Works offline
- ✅ Full control over model
- ✅ Vector embeddings for chat history
- ❌ Requires powerful GPU
- ❌ Slower first response (model loading)

### Option 2: OpenRouter API Backend (Recommended for ease of use)

**Requirements:**
- OpenRouter API key with credits
- Internet connection

**Start:**
```bash
python backend_openrouter_simple.py
```

**Features:**
- ✅ Fast responses with Mistral-7B-Instruct model
- ✅ Multiple model options available
- ✅ No GPU required
- ✅ Scalable
- ❌ Requires API credits
- ❌ Dependent on internet

## 🔧 Backend Selector

Use the interactive selector:
```bash
python backend_selector.py
```

## 🛠️ Installation

1. Install dependencies:
```bash
pip install -r requirements.txt
```

2. For Local LLM: Ensure model file exists:
```
models/qwen2.5-7b-instruct-q3_k_m.gguf
```

3. For OpenRouter: Set your API key in `backend_openrouter_simple.py`

## 🎮 Frontend

Start the React frontend:
```bash
cd "../../project-bolt-sb1-wxibsguk/project"
npm install
npm run dev
```

## 🐛 Troubleshooting

### OpenRouter Errors

**"Insufficient credits" (402)**
- Add credits to your OpenRouter account: https://openrouter.ai/settings/credits
- Or switch to local LLM backend

**"Invalid API key" (401)**
- Check your API key in `backend_openrouter_simple.py`
- Ensure it's a valid OpenRouter key

**"Rate limit exceeded" (429)**
- Wait a moment and try again
- Consider upgrading your OpenRouter plan

### Local LLM Errors

**"Model not found"**
- Ensure the Qwen model file exists in `models/` directory
- Download from: https://huggingface.co/Qwen/Qwen2.5-7B-Instruct-GGUF

**"CUDA out of memory"**
- Use a smaller model or reduce GPU layers
- Try running on CPU (slower)

## 📊 Performance Comparison

| Feature | Local LLM | OpenRouter API |
|---------|-----------|----------------|
| Speed | Medium | Fast |
| Cost | Free | Paid |
| Setup | Complex | Simple |
| Offline | Yes | No |
| GPU Required | Yes | No |
| Scalability | Limited | High |

## 🔄 Switching Between Backends

1. Stop the current backend (Ctrl+C)
2. Start the other backend:
   - Local LLM: `python backend_new.py`
   - OpenRouter API: `python backend_openrouter_simple.py`
3. Refresh the frontend browser

The frontend automatically detects which backend is running!