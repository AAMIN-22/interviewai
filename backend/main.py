from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
import time
import logging

from config import settings
from database import init_db, SessionLocal, User, UserRole, JobRole
from auth import hash_password
from routes.api import router
from middleware.rate_limit import rate_limit_middleware

# ─── Logging ─────────────────────────────────────────────────────────────────
logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
logger = logging.getLogger(__name__)

# ─── App ──────────────────────────────────────────────────────────────────────
app = FastAPI(
    title="InterviewAI API",
    description="AI-powered interview preparation platform for students",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
)

# ─── CORS ─────────────────────────────────────────────────────────────────────
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ─── Rate limiting ────────────────────────────────────────────────────────────
app.middleware("http")(rate_limit_middleware)

# ─── Request timing ───────────────────────────────────────────────────────────
@app.middleware("http")
async def add_process_time(request: Request, call_next):
    start = time.time()
    response = await call_next(request)
    response.headers["X-Process-Time"] = str(round(time.time() - start, 4))
    return response

# ─── Global error handler ─────────────────────────────────────────────────────
@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    logger.error(f"Unhandled error: {exc}", exc_info=True)
    return JSONResponse(status_code=500, content={"detail": "Internal server error"})

# ─── Routes ───────────────────────────────────────────────────────────────────
app.include_router(router, prefix="/api")

# ─── Health check ─────────────────────────────────────────────────────────────
@app.get("/health", tags=["System"])
async def health():
    return {"status": "ok", "version": "1.0.0", "env": settings.APP_ENV}

# ─── Startup ──────────────────────────────────────────────────────────────────
@app.on_event("startup")
async def startup():
    logger.info("Starting InterviewAI backend...")
    try:
        init_db()
        logger.info("Database tables created/verified")
        await seed_defaults()
    except Exception as e:
        logger.error(f"Startup error: {e}")

async def seed_defaults():
    """Seed default admin user and job roles if they don't exist."""
    db = SessionLocal()
    try:
        # Admin user
        admin_email = "admin@interviewai.com"
        if not db.query(User).filter(User.email == admin_email).first():
            admin = User(
                email=admin_email,
                password_hash=hash_password("admin123"),
                first_name="Admin",
                last_name="User",
                role=UserRole.admin,
                is_verified=True,
            )
            db.add(admin)
            logger.info(f"Created default admin: {admin_email}")

        # Job roles
        default_roles = [
            "Frontend Developer", "Backend Developer", "Full Stack Developer",
            "Data Scientist", "Machine Learning Engineer", "UI/UX Designer",
            "Product Manager", "DevOps Engineer", "Mobile Developer",
            "QA Engineer", "Cloud Architect", "Cybersecurity Analyst",
        ]
        for role_name in default_roles:
            if not db.query(JobRole).filter(JobRole.name == role_name).first():
                db.add(JobRole(name=role_name, is_active=True))

        db.commit()
        logger.info("Seed data applied successfully")
    except Exception as e:
        db.rollback()
        logger.error(f"Seed error: {e}")
    finally:
        db.close()

@app.on_event("shutdown")
async def shutdown():
    logger.info("Shutting down InterviewAI backend")
