# Nova AI Chat Application

A modern, clean chat application with local and API-based AI backends.

## 🚀 Quick Start

### Prerequisites
- Python 3.8+
- Node.js 18+
- Git

### 1. Clone and Setup
```bash
git clone <your-repo-url>
cd project-bolt-sb1-wxibsguk
```

### 2. Backend Setup

#### Option A: Local LLM Backend (Recommended - Free & Private)
```bash
cd chatbot
pip install -r requirements.txt
python backend_new.py
```
- Uses local Qwen 2.5 model
- No internet required
- Completely private
- Requires GPU for best performance

#### Option B: OpenRouter API Backend (Fast but requires API key)
```bash
cd chatbot
pip install -r requirements.txt

# Copy environment template and add your API key
cp .env.example .env
# Edit .env and add your OpenRouter API key

python backend_openrouter_simple.py
```
- Uses OpenRouter API with Mistral-7B-Instruct model
- Requires internet connection and API key
- Pay-per-use pricing

### 3. Frontend Setup
```bash
cd project
npm install
npm run dev
```

## 🔐 Security & Environment Setup

### Required Environment Variables
Copy `.env.example` to `.env` and fill in your values:

```bash
# Get your OpenRouter API key from: https://openrouter.ai/keys
OPENROUTER_API_KEY=your_actual_api_key_here
OPENROUTER_MODEL=mistralai/mistral-7b-instruct:free
```

### Important Security Notes
- ✅ Never commit `.env` files to git
- ✅ Never hardcode API keys in source code
- ✅ Use environment variables for all secrets
- ✅ The `.gitignore` file excludes sensitive files

## 📁 Project Structure

```
project-bolt-sb1-wxibsguk/
├── .env.example          # Environment template (safe to commit)
├── .gitignore           # Excludes sensitive files
├── chatbot/             # Python backend
│   ├── backend_new.py              # Local LLM backend
│   ├── backend_openrouter_simple.py # OpenRouter API backend
│   ├── requirements.txt            # Python dependencies
│   └── README_BACKENDS.md          # Backend documentation
└── project/             # React frontend
    ├── src/
    │   ├── App.tsx                 # Main application
    │   ├── hooks/
    │   │   └── useChat.ts          # Chat functionality
    │   └── components/             # UI components
    └── package.json
```

## 🔑 Features

- ✅ Clean, modern UI with sidebar
- ✅ Chat history with vector embeddings
- ✅ Two backend options (local/API)
- ✅ Real-time chat interface
- ✅ Message regeneration
- ✅ Responsive design
- ✅ Secure environment variable handling

## 🛠️ Development

### Backend Development
```bash
cd chatbot
python -m venv venv
venv\Scripts\activate  # Windows
pip install -r requirements.txt
```

### Frontend Development
```bash
cd project
npm install
npm run dev
```

## 🚨 Security Checklist

Before committing to git:
- [ ] No `.env` files committed (check `git status`)
- [ ] No API keys in source code
- [ ] No hardcoded secrets or passwords
- [ ] `.gitignore` properly excludes sensitive files

## 📝 Notes

- No authentication required - simple and clean
- Chat history is stored locally in LanceDB
- Switch backends by stopping one and starting the other
- Frontend automatically detects which backend is running

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Ensure no sensitive data is committed
5. Submit a pull request