# 🚀 InterviewAI — Deployment Guide

## Quick Start (Development)

```bash
git clone https://github.com/yourusername/interviewai.git
cd interviewai
cp .env.example .env        # Fill in your API keys
bash scripts/start.sh       # Choose Docker or Manual
```

Visit: http://localhost:5173  
API Docs: http://localhost:8000/docs

---

## 🔑 Required API Keys

| Service | Purpose | Get Key |
|---------|---------|---------|
| **Anthropic** | AI interview questions & evaluation | [anthropic.com](https://anthropic.com) |
| **Deepgram** | Speech-to-text transcription | [deepgram.com](https://deepgram.com) |
| **ElevenLabs** | Text-to-speech AI voice | [elevenlabs.io](https://elevenlabs.io) |
| **AWS** | S3 resume storage | [aws.amazon.com](https://aws.amazon.com) |
| **SendGrid** | Email notifications | [sendgrid.com](https://sendgrid.com) |

> **Note:** The app works without all keys — it uses fallbacks where possible.
> You only need Anthropic for AI questions; others fall back to browser APIs.

---

## 🐳 Docker Compose (Recommended)

### Development
```bash
docker-compose up --build
```

Services started:
- **Frontend** → http://localhost:5173
- **Backend**  → http://localhost:8000
- **PostgreSQL** → localhost:5432
- **Redis** → localhost:6379

### Production
```bash
# 1. Set production env vars
nano .env

# 2. Add SSL certificates
mkdir -p nginx/certs
cp /path/to/fullchain.pem nginx/certs/
cp /path/to/privkey.pem nginx/certs/

# 3. Deploy
docker-compose -f docker-compose.prod.yml up -d --build

# 4. Run migrations
docker-compose -f docker-compose.prod.yml exec backend alembic upgrade head

# 5. Seed default data
docker-compose -f docker-compose.prod.yml exec backend python ../scripts/seed.py
```

---

## 🏗️ Manual Setup

### Backend

```bash
cd backend
python3 -m venv venv && source venv/bin/activate
pip install -r requirements.txt

# Start PostgreSQL and Redis first, then:
alembic upgrade head          # Run migrations
python scripts/seed.py        # Seed default data
uvicorn main:app --reload --port 8000
```

### Frontend

```bash
cd frontend
npm install
npm run dev          # Development
npm run build        # Production build
```

---

## ☁️ Cloud Deployment (AWS EC2)

```bash
# On your server:
sudo apt update && sudo apt install -y docker.io docker-compose git

# Clone repo
git clone https://github.com/yourusername/interviewai.git /opt/interviewai
cd /opt/interviewai

# Setup
cp .env.example .env && nano .env
mkdir -p nginx/certs

# Get SSL cert (free via Let's Encrypt)
sudo apt install certbot
sudo certbot certonly --standalone -d yourdomain.com
sudo cp /etc/letsencrypt/live/yourdomain.com/fullchain.pem nginx/certs/
sudo cp /etc/letsencrypt/live/yourdomain.com/privkey.pem nginx/certs/

# Deploy
bash scripts/deploy.sh
```

---

## 🔄 CI/CD (GitHub Actions)

Automatic deployment on push to `main`:

1. Fork the repo on GitHub
2. Add these **Secrets** in Settings → Secrets:

| Secret | Value |
|--------|-------|
| `PROD_HOST` | Your server IP |
| `PROD_USER` | SSH username (e.g. `ubuntu`) |
| `PROD_SSH_KEY` | Private SSH key |

3. Push to `main` — pipeline runs automatically:
   - ✅ Backend tests (pytest)
   - ✅ Frontend build check
   - ✅ Security scan
   - 🐳 Docker image build & push
   - 🚀 Deploy to production

---

## 🗄️ Database

### Run Migrations
```bash
# Apply all pending migrations
alembic upgrade head

# Create a new migration
alembic revision --autogenerate -m "add_new_table"

# Rollback one step
alembic downgrade -1
```

### Seed Default Data
```bash
python scripts/seed.py
```

Creates:
- Admin user: `admin@interviewai.com` / `admin123`
- Student demo: `student@gmail.com` / `student123`
- 15 default job roles

---

## 🔧 Environment Variables

```env
# App
APP_ENV=production
SECRET_KEY=<64-char-random-string>
ALLOWED_ORIGINS=https://yourdomain.com

# Database
DATABASE_URL=postgresql://user:pass@host:5432/interviewai
REDIS_URL=redis://redis:6379/0

# AI APIs
ANTHROPIC_API_KEY=sk-ant-...
DEEPGRAM_API_KEY=...
ELEVENLABS_API_KEY=...

# AWS S3
AWS_ACCESS_KEY_ID=...
AWS_SECRET_ACCESS_KEY=...
AWS_REGION=ap-south-1
AWS_S3_BUCKET=interviewai-resumes

# Email
SENDGRID_API_KEY=SG....
FROM_EMAIL=noreply@yourdomain.com

# Frontend
VITE_API_URL=https://api.yourdomain.com
```

---

## 📊 Health Monitoring

```bash
# Check backend health
curl https://api.yourdomain.com/health

# View logs
docker-compose logs -f backend
docker-compose logs -f frontend

# Monitor containers
docker stats
```

---

## 🔒 Security Checklist

- [ ] `SECRET_KEY` is a random 64-char string (not the default)
- [ ] `.env` is in `.gitignore` (never committed)
- [ ] SSL certificates installed
- [ ] Nginx rate limiting enabled
- [ ] Database not exposed publicly
- [ ] Admin password changed from default
- [ ] `APP_ENV=production` set
- [ ] API docs disabled in production (`/docs` returns 404)

---

## 🐛 Troubleshooting

**Backend won't start:**
```bash
docker-compose logs backend
# Common: DATABASE_URL wrong, or DB not ready
```

**Frontend can't reach API:**
```bash
# Check VITE_API_URL in .env matches your backend URL
echo $VITE_API_URL
```

**Camera/mic not working:**
- Must serve over HTTPS in production (WebRTC requirement)
- Check browser permissions in address bar

**Resume upload fails:**
- Check AWS credentials in .env
- Ensure S3 bucket exists and has write permissions
- App works without S3 (stores metadata only)
