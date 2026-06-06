# ⚡ InterviewAI — Production-Ready Platform

AI-powered face-to-face interview preparation platform for students.

## 🗂️ Project Structure
```
interviewai/
├── frontend/          # React 18 + Vite + Tailwind
├── backend/           # Python FastAPI
├── docker/            # Docker configs
├── nginx/             # Reverse proxy config
├── docker-compose.yml
└── .env.example
```

## 🚀 Quick Start (Development)
```bash
# 1. Clone and setup env
cp .env.example .env
# Fill in your API keys in .env

# 2. Run with Docker Compose
docker-compose up --build

# OR run manually:
# Backend
cd backend && pip install -r requirements.txt
uvicorn main:app --reload --port 8000

# Frontend
cd frontend && npm install && npm run dev
```

## 🌐 Production Deploy
```bash
docker-compose -f docker-compose.prod.yml up -d
```

## 🔑 Required API Keys
- ANTHROPIC_API_KEY — Claude AI (anthropic.com)
- DEEPGRAM_API_KEY  — Speech-to-text (deepgram.com)
- ELEVENLABS_API_KEY — Text-to-speech (elevenlabs.io)
- AWS credentials   — S3 file storage
- DATABASE_URL      — PostgreSQL connection string

## 📚 API Docs
Once running: http://localhost:8000/docs
