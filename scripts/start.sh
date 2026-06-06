#!/bin/bash
# ─── InterviewAI Development Startup Script ──────────────────────────────────
set -e

echo "⚡ InterviewAI — Starting Development Environment"
echo "================================================="

# Check required tools
check_cmd() { command -v "$1" &>/dev/null || { echo "❌ $1 not found. Please install it."; exit 1; }; }
check_cmd docker
check_cmd docker-compose
check_cmd node
check_cmd python3

# Copy env if not exists
if [ ! -f .env ]; then
  cp .env.example .env
  echo "📋 .env created from .env.example — please fill in your API keys"
fi

echo ""
echo "Choose startup mode:"
echo "  1) Docker Compose (recommended — all services)"
echo "  2) Manual (run backend + frontend separately)"
read -rp "Enter choice [1/2]: " choice

if [ "$choice" = "1" ]; then
  echo ""
  echo "🐳 Starting with Docker Compose..."
  docker-compose up --build -d
  echo ""
  echo "✅ Services starting:"
  echo "   Frontend : http://localhost:5173"
  echo "   Backend  : http://localhost:8000"
  echo "   API Docs : http://localhost:8000/docs"
  echo "   DB Admin : postgresql://localhost:5432/interviewai"
  echo ""
  echo "📋 Demo credentials:"
  echo "   Admin  : admin@interviewai.com / admin123"
  echo "   Student: student@gmail.com / student123"
  echo ""
  echo "📜 Logs: docker-compose logs -f"

elif [ "$choice" = "2" ]; then
  echo ""
  echo "🐍 Setting up backend..."
  cd backend
  python3 -m venv venv 2>/dev/null || true
  source venv/bin/activate
  pip install -r requirements.txt -q
  echo "   Running database migrations..."
  python3 -c "from database import init_db; init_db(); print('DB ready')"
  echo "   Seeding demo data..."
  python3 -c "
import sys; sys.path.insert(0,'.')
from database import SessionLocal, User, UserRole, JobRole
from auth import hash_password
db = SessionLocal()
if not db.query(User).filter(User.email=='admin@interviewai.com').first():
    from database import init_db; init_db()
    admin = User(email='admin@interviewai.com',password_hash=hash_password('admin123'),first_name='Admin',last_name='User',role=UserRole.admin,is_verified=True)
    db.add(admin)
    db.commit()
    print('Admin created')
db.close()
" 2>/dev/null || true

  echo "   Starting FastAPI on port 8000..."
  uvicorn main:app --reload --host 0.0.0.0 --port 8000 &
  BACKEND_PID=$!
  cd ..

  echo ""
  echo "⚛️  Setting up frontend..."
  cd frontend
  npm install -q
  echo "   Starting Vite dev server on port 5173..."
  npm run dev &
  FRONTEND_PID=$!
  cd ..

  echo ""
  echo "✅ Development servers started:"
  echo "   Frontend : http://localhost:5173"
  echo "   Backend  : http://localhost:8000/docs"
  echo ""
  echo "Press Ctrl+C to stop all servers"
  trap "kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; exit" SIGINT SIGTERM
  wait
fi
