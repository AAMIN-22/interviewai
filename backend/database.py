from sqlalchemy import create_engine, Column, String, Boolean, Integer, Float, DateTime, Text, ARRAY, JSON, ForeignKey, Enum as SAEnum
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker, relationship
from sqlalchemy.dialects.postgresql import UUID
import uuid
import enum
from datetime import datetime
from config import settings

engine = create_engine(
    settings.DATABASE_URL,
    pool_pre_ping=True,
    pool_size=10,
    max_overflow=20,
)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

def init_db():
    Base.metadata.create_all(bind=engine)

# ─── Enums ───────────────────────────────────────────────────────────────────
class UserRole(str, enum.Enum):
    student = "student"
    admin = "admin"

class InterviewStatus(str, enum.Enum):
    pending = "pending"
    active = "active"
    completed = "completed"
    abandoned = "abandoned"

class SkillLevel(str, enum.Enum):
    beginner = "Beginner"
    intermediate = "Intermediate"
    advanced = "Advanced"

# ─── Models ──────────────────────────────────────────────────────────────────
class User(Base):
    __tablename__ = "users"
    id          = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    email       = Column(String(255), unique=True, nullable=False, index=True)
    password_hash = Column(String(255), nullable=False)
    first_name  = Column(String(100), nullable=False)
    last_name   = Column(String(100), nullable=False)
    phone       = Column(String(20), nullable=True)
    role        = Column(SAEnum(UserRole), default=UserRole.student, nullable=False)
    is_blocked  = Column(Boolean, default=False)
    is_verified = Column(Boolean, default=False)
    created_at  = Column(DateTime, default=datetime.utcnow)
    updated_at  = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    profile     = relationship("StudentProfile", back_populates="user", uselist=False, cascade="all, delete-orphan")
    resumes     = relationship("Resume", back_populates="user", cascade="all, delete-orphan")
    interviews  = relationship("Interview", back_populates="user", cascade="all, delete-orphan")

class StudentProfile(Base):
    __tablename__ = "student_profiles"
    id            = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id       = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), unique=True)
    college       = Column(String(255), nullable=True)
    degree        = Column(String(255), nullable=True)
    grad_year     = Column(String(10), nullable=True)
    target_role   = Column(String(100), nullable=True)
    experience    = Column(String(50), nullable=True)
    skill_level   = Column(SAEnum(SkillLevel), default=SkillLevel.beginner)
    skills        = Column(JSON, default=list)
    bio           = Column(Text, nullable=True)
    linkedin_url  = Column(String(255), nullable=True)
    github_url    = Column(String(255), nullable=True)
    updated_at    = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    user          = relationship("User", back_populates="profile")

class Resume(Base):
    __tablename__ = "resumes"
    id              = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id         = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"))
    filename        = Column(String(255), nullable=False)
    s3_key          = Column(String(500), nullable=True)
    file_url        = Column(String(1000), nullable=True)
    ats_score       = Column(Float, nullable=True)
    parsed_text     = Column(Text, nullable=True)
    extracted_skills = Column(JSON, default=list)
    keywords        = Column(JSON, default=list)
    suggestions     = Column(JSON, default=list)
    score_breakdown = Column(JSON, default=dict)
    uploaded_at     = Column(DateTime, default=datetime.utcnow)
    is_active       = Column(Boolean, default=True)

    user            = relationship("User", back_populates="resumes")

class JobRole(Base):
    __tablename__ = "job_roles"
    id            = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name          = Column(String(100), unique=True, nullable=False)
    question_count = Column(Integer, default=0)
    is_active     = Column(Boolean, default=True)
    created_at    = Column(DateTime, default=datetime.utcnow)

class Interview(Base):
    __tablename__ = "interviews"
    id              = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id         = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"))
    job_role        = Column(String(100), nullable=False)
    duration_minutes = Column(Integer, default=15)
    status          = Column(SAEnum(InterviewStatus), default=InterviewStatus.pending)
    overall_score   = Column(Float, nullable=True)
    filler_count    = Column(Integer, default=0)
    filler_breakdown = Column(JSON, default=dict)
    questions_data  = Column(JSON, default=list)
    started_at      = Column(DateTime, nullable=True)
    ended_at        = Column(DateTime, nullable=True)
    elapsed_seconds = Column(Integer, default=0)
    created_at      = Column(DateTime, default=datetime.utcnow)

    user            = relationship("User", back_populates="interviews")
    answers         = relationship("Answer", back_populates="interview", cascade="all, delete-orphan")
    report          = relationship("Report", back_populates="interview", uselist=False, cascade="all, delete-orphan")

class Answer(Base):
    __tablename__ = "answers"
    id              = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    interview_id    = Column(UUID(as_uuid=True), ForeignKey("interviews.id", ondelete="CASCADE"))
    question_index  = Column(Integer, nullable=False)
    question_text   = Column(Text, nullable=False)
    transcript      = Column(Text, nullable=True)
    filler_words    = Column(JSON, default=dict)
    ai_score        = Column(Float, nullable=True)
    ai_feedback     = Column(Text, nullable=True)
    duration_seconds = Column(Integer, default=0)
    created_at      = Column(DateTime, default=datetime.utcnow)

    interview       = relationship("Interview", back_populates="answers")

class Report(Base):
    __tablename__ = "reports"
    id                  = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    interview_id        = Column(UUID(as_uuid=True), ForeignKey("interviews.id", ondelete="CASCADE"), unique=True)
    overall_score       = Column(Float, nullable=False)
    communication_score = Column(Float, nullable=False)
    confidence_score    = Column(Float, nullable=False)
    content_score       = Column(Float, nullable=False)
    total_fillers       = Column(Integer, default=0)
    filler_breakdown    = Column(JSON, default=dict)
    answer_scores       = Column(JSON, default=list)
    recommendations     = Column(JSON, default=list)
    strengths           = Column(JSON, default=list)
    weaknesses          = Column(JSON, default=list)
    grade               = Column(String(2), nullable=True)
    created_at          = Column(DateTime, default=datetime.utcnow)

    interview           = relationship("Interview", back_populates="report")
