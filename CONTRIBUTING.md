# Contributing to InterviewAI

Thank you for your interest in contributing! 🎉

## Development Setup

```bash
git clone https://github.com/yourusername/interviewai.git
cd interviewai
cp .env.example .env
bash scripts/start.sh
```

## Project Structure

```
interviewai/
├── frontend/src/
│   ├── components/        # Reusable UI (ui/, layout/, interview/, admin/)
│   ├── hooks/             # useWebRTC, useSpeechRecognition, useInterview
│   ├── pages/             # LandingPage, AuthPages, StudentPages, InterviewPages, AdminPages
│   ├── services/api.js    # All API calls (Axios)
│   ├── store/authStore.js # Zustand global state
│   └── utils/             # theme.js, validators.js
├── backend/
│   ├── routes/api.py      # All REST endpoints
│   ├── services/          # ai_service, resume_service, storage_service, speech_service
│   ├── database.py        # SQLAlchemy models
│   ├── auth.py            # JWT + bcrypt
│   └── tests/             # pytest test suite
└── scripts/               # seed.py, start.sh, deploy.sh
```

## Running Tests

```bash
# Backend
cd backend && pytest tests/ -v

# Specific test file
pytest tests/test_services.py -v
```

## Code Style

- **Python**: PEP 8, type hints on all functions
- **JavaScript**: ESLint, functional components, hooks
- **Commits**: `feat:`, `fix:`, `docs:`, `test:`, `refactor:`

## Adding a New Feature

1. Create a feature branch: `git checkout -b feat/my-feature`
2. Write tests first (TDD preferred)
3. Implement the feature
4. Run tests: `pytest tests/ -v`
5. Submit a PR against `develop`

## Reporting Bugs

Open a GitHub Issue with:
- Steps to reproduce
- Expected vs actual behaviour
- Browser/OS version
- Console errors (F12)
