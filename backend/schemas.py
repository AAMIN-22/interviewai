from pydantic import BaseModel, EmailStr, field_validator, ConfigDict
from typing import Optional, List, Dict, Any
from datetime import datetime
from uuid import UUID
from enum import Enum

# ─── Auth ─────────────────────────────────────────────────────────────────────
class RegisterRequest(BaseModel):
    email: EmailStr
    password: str
    first_name: str
    last_name: str
    phone: Optional[str] = None

    @field_validator("password")
    @classmethod
    def password_min_length(cls, v):
        if len(v) < 8:
            raise ValueError("Password must be at least 8 characters")
        return v

    @field_validator("first_name", "last_name")
    @classmethod
    def name_not_empty(cls, v):
        if not v.strip():
            raise ValueError("Name cannot be empty")
        return v.strip()

class LoginRequest(BaseModel):
    email: EmailStr
    password: str

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user_id: str
    role: str
    first_name: str
    last_name: str

# ─── Profile ──────────────────────────────────────────────────────────────────
class ProfileUpdate(BaseModel):
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    phone: Optional[str] = None
    college: Optional[str] = None
    degree: Optional[str] = None
    grad_year: Optional[str] = None
    target_role: Optional[str] = None
    experience: Optional[str] = None
    skills: Optional[List[str]] = None
    bio: Optional[str] = None
    linkedin_url: Optional[str] = None
    github_url: Optional[str] = None

class ProfileResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    user_id: UUID
    college: Optional[str]
    degree: Optional[str]
    grad_year: Optional[str]
    target_role: Optional[str]
    experience: Optional[str]
    skills: List[str]
    bio: Optional[str]
    linkedin_url: Optional[str]
    github_url: Optional[str]

class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    email: str
    first_name: str
    last_name: str
    phone: Optional[str]
    role: str
    is_blocked: bool
    created_at: datetime
    profile: Optional[ProfileResponse] = None

# ─── Resume ───────────────────────────────────────────────────────────────────
class ResumeResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    user_id: UUID
    filename: str
    file_url: Optional[str]
    ats_score: Optional[float]
    extracted_skills: List[str]
    keywords: List[str]
    suggestions: List[str]
    score_breakdown: Dict[str, Any]
    uploaded_at: datetime

# ─── Interview ────────────────────────────────────────────────────────────────
class CreateInterviewRequest(BaseModel):
    job_role: str
    duration_minutes: int = 15

    @field_validator("duration_minutes")
    @classmethod
    def valid_duration(cls, v):
        if v not in [5, 10, 15, 20]:
            raise ValueError("Duration must be 5, 10, 15 or 20 minutes")
        return v

class SubmitAnswerRequest(BaseModel):
    interview_id: str
    question_index: int
    question_text: str
    transcript: str
    duration_seconds: int = 0

class EndInterviewRequest(BaseModel):
    interview_id: str
    elapsed_seconds: int
    filler_breakdown: Dict[str, int] = {}

class InterviewResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    job_role: str
    duration_minutes: int
    status: str
    overall_score: Optional[float]
    filler_count: int
    questions_data: List[Dict]
    started_at: Optional[datetime]
    ended_at: Optional[datetime]
    elapsed_seconds: int
    created_at: datetime

# ─── Report ───────────────────────────────────────────────────────────────────
class ReportResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    interview_id: UUID
    overall_score: float
    communication_score: float
    confidence_score: float
    content_score: float
    total_fillers: int
    filler_breakdown: Dict[str, Any]
    answer_scores: List[Any]
    recommendations: List[str]
    strengths: List[str]
    weaknesses: List[str]
    grade: Optional[str]
    created_at: datetime

# ─── Admin ────────────────────────────────────────────────────────────────────
class AdminStudentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    email: str
    first_name: str
    last_name: str
    is_blocked: bool
    created_at: datetime
    interview_count: int = 0
    avg_score: Optional[float] = None
    profile: Optional[ProfileResponse] = None

class JobRoleCreate(BaseModel):
    name: str

    @field_validator("name")
    @classmethod
    def name_not_empty(cls, v):
        if not v.strip():
            raise ValueError("Role name cannot be empty")
        return v.strip()

class JobRoleResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    name: str
    question_count: int
    is_active: bool
    created_at: datetime

# ─── Common ───────────────────────────────────────────────────────────────────
class MessageResponse(BaseModel):
    message: str
    success: bool = True

class PaginatedResponse(BaseModel):
    items: List[Any]
    total: int
    page: int
    per_page: int
    pages: int
