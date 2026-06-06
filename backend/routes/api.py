from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Query, status
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import List, Optional
from datetime import datetime
import uuid

from database import get_db, User, StudentProfile, Resume, Interview, Answer, Report, JobRole, UserRole, InterviewStatus, SkillLevel
from auth import get_current_user, get_admin_user, hash_password, verify_password, create_access_token
from schemas import (
    RegisterRequest, LoginRequest, TokenResponse, ProfileUpdate, ProfileResponse,
    UserResponse, ResumeResponse, CreateInterviewRequest, SubmitAnswerRequest,
    EndInterviewRequest, InterviewResponse, ReportResponse, AdminStudentResponse,
    JobRoleCreate, JobRoleResponse, MessageResponse
)
from services.ai_service import generate_questions, evaluate_answer, generate_report_summary, detect_fillers, calculate_ats_score
from services.resume_service import extract_text_from_pdf, extract_skills_from_text
from services.storage_service import upload_file_to_s3
from utils.scoring import build_full_report_scores

router = APIRouter()

# ════════════════════════════════════════════════════════════
# AUTH ROUTES
# ════════════════════════════════════════════════════════════
@router.post("/auth/register", response_model=TokenResponse, tags=["Auth"])
async def register(data: RegisterRequest, db: Session = Depends(get_db)):
    if db.query(User).filter(User.email == data.email.lower()).first():
        raise HTTPException(status_code=400, detail="Email already registered")
    user = User(
        email=data.email.lower(),
        password_hash=hash_password(data.password),
        first_name=data.first_name.strip(),
        last_name=data.last_name.strip(),
        phone=data.phone,
        role=UserRole.student,
    )
    db.add(user)
    db.flush()
    profile = StudentProfile(user_id=user.id, skills=[])
    db.add(profile)
    db.commit()
    db.refresh(user)
    token = create_access_token({"sub": str(user.id), "role": user.role.value})
    return TokenResponse(
        access_token=token, user_id=str(user.id),
        role=user.role.value, first_name=user.first_name, last_name=user.last_name
    )

@router.post("/auth/login", response_model=TokenResponse, tags=["Auth"])
async def login(data: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == data.email.lower()).first()
    if not user or not verify_password(data.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    if user.is_blocked:
        raise HTTPException(status_code=403, detail="Account has been blocked")
    token = create_access_token({"sub": str(user.id), "role": user.role.value})
    return TokenResponse(
        access_token=token, user_id=str(user.id),
        role=user.role.value, first_name=user.first_name, last_name=user.last_name
    )

@router.get("/auth/me", response_model=UserResponse, tags=["Auth"])
async def get_me(current_user: User = Depends(get_current_user)):
    return current_user

# ════════════════════════════════════════════════════════════
# PROFILE ROUTES
# ════════════════════════════════════════════════════════════
@router.put("/profile", response_model=MessageResponse, tags=["Profile"])
async def update_profile(
    data: ProfileUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if data.first_name: current_user.first_name = data.first_name.strip()
    if data.last_name:  current_user.last_name  = data.last_name.strip()
    if data.phone:      current_user.phone       = data.phone

    if not current_user.profile:
        current_user.profile = StudentProfile(user_id=current_user.id, skills=[])

    p = current_user.profile
    for field in ["college","degree","grad_year","target_role","experience","bio","linkedin_url","github_url"]:
        val = getattr(data, field, None)
        if val is not None:
            setattr(p, field, val)
    if data.skills is not None:
        p.skills = data.skills
    if data.experience:
        if "advanced" in data.experience.lower() or "4+" in data.experience:
            p.skill_level = SkillLevel.advanced
        elif "0" in data.experience or "fresher" in data.experience.lower() or "1" in data.experience:
            p.skill_level = SkillLevel.beginner
        else:
            p.skill_level = SkillLevel.intermediate

    db.commit()
    return MessageResponse(message="Profile updated successfully")

# ════════════════════════════════════════════════════════════
# RESUME ROUTES
# ════════════════════════════════════════════════════════════
@router.post("/resume/upload", response_model=ResumeResponse, tags=["Resume"])
async def upload_resume(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are accepted")
    contents = await file.read()
    if len(contents) > 5 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="File too large. Max 5MB allowed")

    # Extract text
    text = extract_text_from_pdf(contents)
    skills = extract_skills_from_text(text)

    # Upload to S3
    s3_result = await upload_file_to_s3(contents, file.filename)

    # ATS score
    target_role = current_user.profile.target_role if current_user.profile else "General"
    ats_result = calculate_ats_score(text, target_role or "General")

    # Deactivate old resumes
    db.query(Resume).filter(Resume.user_id == current_user.id).update({"is_active": False})

    resume = Resume(
        user_id=current_user.id,
        filename=file.filename,
        s3_key=s3_result.get("key"),
        file_url=s3_result.get("url"),
        ats_score=ats_result["overall"],
        parsed_text=text[:5000],  # Store first 5000 chars
        extracted_skills=skills,
        keywords=ats_result.get("found_keywords", []),
        suggestions=ats_result.get("suggestions", []),
        score_breakdown=ats_result.get("breakdown", {}),
        is_active=True,
    )
    db.add(resume)
    # Update profile skills if empty
    if current_user.profile and not current_user.profile.skills:
        current_user.profile.skills = skills
    db.commit()
    db.refresh(resume)
    return resume

@router.get("/resume/latest", response_model=Optional[ResumeResponse], tags=["Resume"])
async def get_latest_resume(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    resume = db.query(Resume).filter(
        Resume.user_id == current_user.id, Resume.is_active == True
    ).order_by(Resume.uploaded_at.desc()).first()
    return resume

@router.get("/resume/all", response_model=List[ResumeResponse], tags=["Resume"])
async def get_all_resumes(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return db.query(Resume).filter(Resume.user_id == current_user.id).order_by(Resume.uploaded_at.desc()).all()

# ════════════════════════════════════════════════════════════
# INTERVIEW ROUTES
# ════════════════════════════════════════════════════════════
@router.post("/interview/create", response_model=InterviewResponse, tags=["Interview"])
async def create_interview(
    data: CreateInterviewRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    skills = current_user.profile.skills if current_user.profile else []
    experience = current_user.profile.experience if current_user.profile else "Fresher"
    questions = await generate_questions(data.job_role, skills, experience)
    interview = Interview(
        user_id=current_user.id,
        job_role=data.job_role,
        duration_minutes=data.duration_minutes,
        status=InterviewStatus.active,
        questions_data=questions,
        started_at=datetime.utcnow(),
        filler_count=0,
    )
    db.add(interview)
    db.commit()
    db.refresh(interview)
    return interview

@router.post("/interview/answer", response_model=MessageResponse, tags=["Interview"])
async def submit_answer(
    data: SubmitAnswerRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    interview = db.query(Interview).filter(
        Interview.id == uuid.UUID(data.interview_id),
        Interview.user_id == current_user.id
    ).first()
    if not interview:
        raise HTTPException(status_code=404, detail="Interview not found")
    if interview.status != InterviewStatus.active:
        raise HTTPException(status_code=400, detail="Interview is not active")

    fillers = detect_fillers(data.transcript)
    filler_total = sum(fillers.values())

    eval_result = await evaluate_answer(data.question_text, data.transcript, interview.job_role)

    answer = Answer(
        interview_id=interview.id,
        question_index=data.question_index,
        question_text=data.question_text,
        transcript=data.transcript,
        filler_words=fillers,
        ai_score=eval_result["score"],
        ai_feedback=eval_result.get("feedback", ""),
        duration_seconds=data.duration_seconds,
    )
    db.add(answer)

    # Update interview filler count
    interview.filler_count = (interview.filler_count or 0) + filler_total

    # Merge filler breakdown
    current_breakdown = interview.filler_breakdown or {}
    for w, c in fillers.items():
        current_breakdown[w] = current_breakdown.get(w, 0) + c
    interview.filler_breakdown = current_breakdown

    db.commit()
    return MessageResponse(message="Answer submitted successfully")

@router.post("/interview/end/{interview_id}", response_model=ReportResponse, tags=["Interview"])
async def end_interview(
    interview_id: str,
    data: EndInterviewRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    interview = db.query(Interview).filter(
        Interview.id == uuid.UUID(interview_id),
        Interview.user_id == current_user.id
    ).first()
    if not interview:
        raise HTTPException(status_code=404, detail="Interview not found")

    # Mark complete
    interview.status = InterviewStatus.completed
    interview.ended_at = datetime.utcnow()
    interview.elapsed_seconds = data.elapsed_seconds
    if data.filler_breakdown:
        current = interview.filler_breakdown or {}
        for w, c in data.filler_breakdown.items():
            current[w] = current.get(w, 0) + c
        interview.filler_breakdown = current

    # Calculate scores using the scoring utility
    answers = db.query(Answer).filter(Answer.interview_id == interview.id).all()
    answer_scores = [a.ai_score for a in answers if a.ai_score is not None]
    filler_breakdown = interview.filler_breakdown or {}
    total_fillers = sum(filler_breakdown.values())

    score_data = build_full_report_scores(answer_scores, filler_breakdown, len(answers))
    overall       = score_data["overall_score"]
    comm_score    = score_data["communication_score"]
    conf_score    = score_data["confidence_score"]
    content_score = score_data["content_score"]
    grade         = score_data["grade"]

    interview.overall_score = overall

    # Generate AI recommendations
    answer_dicts = [{"question": a.question_text, "transcript": a.transcript, "ai_score": a.ai_score} for a in answers]
    summary = await generate_report_summary(interview.job_role, answer_dicts, filler_breakdown)

    report = Report(
        interview_id=interview.id,
        overall_score=overall,
        communication_score=comm_score,
        confidence_score=conf_score,
        content_score=content_score,
        total_fillers=total_fillers,
        filler_breakdown=filler_breakdown,
        answer_scores=[{"question": a.question_text, "score": a.ai_score, "feedback": a.ai_feedback, "fillers": a.filler_words} for a in answers],
        recommendations=summary.get("recommendations", []),
        strengths=summary.get("strengths", []),
        weaknesses=summary.get("weaknesses", []),
        grade=grade,
    )
    db.add(report)
    db.commit()
    db.refresh(report)
    return report

@router.get("/interview/history", response_model=List[InterviewResponse], tags=["Interview"])
async def get_interview_history(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return db.query(Interview).filter(
        Interview.user_id == current_user.id
    ).order_by(Interview.created_at.desc()).limit(20).all()

@router.get("/report/{interview_id}", response_model=ReportResponse, tags=["Report"])
async def get_report(
    interview_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    report = db.query(Report).join(Interview).filter(
        Report.interview_id == uuid.UUID(interview_id),
        Interview.user_id == current_user.id
    ).first()
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    return report

# ════════════════════════════════════════════════════════════
# ADMIN ROUTES
# ════════════════════════════════════════════════════════════
@router.get("/admin/students", tags=["Admin"])
async def get_all_students(
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    search: Optional[str] = Query(None),
    skill_filter: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    _: User = Depends(get_admin_user)
):
    query = db.query(User).filter(User.role == UserRole.student)
    if search:
        query = query.filter(
            (User.first_name.ilike(f"%{search}%")) |
            (User.last_name.ilike(f"%{search}%")) |
            (User.email.ilike(f"%{search}%"))
        )
    total = query.count()
    users = query.offset((page-1)*per_page).limit(per_page).all()
    items = []
    for u in users:
        iv_count = db.query(func.count(Interview.id)).filter(Interview.user_id == u.id).scalar() or 0
        avg = db.query(func.avg(Interview.overall_score)).filter(
            Interview.user_id == u.id, Interview.overall_score.isnot(None)
        ).scalar()
        items.append({
            "id": str(u.id), "email": u.email,
            "first_name": u.first_name, "last_name": u.last_name,
            "is_blocked": u.is_blocked, "created_at": u.created_at.isoformat(),
            "interview_count": iv_count,
            "avg_score": round(float(avg), 1) if avg else None,
            "target_role": u.profile.target_role if u.profile else None,
            "skill_level": u.profile.skill_level.value if u.profile else None,
            "resume_uploaded": db.query(Resume).filter(Resume.user_id == u.id, Resume.is_active == True).first() is not None,
        })
    return {"items": items, "total": total, "page": page, "per_page": per_page, "pages": (total + per_page - 1) // per_page}

@router.get("/admin/stats", tags=["Admin"])
async def get_admin_stats(
    db: Session = Depends(get_db),
    _: User = Depends(get_admin_user)
):
    total_students = db.query(func.count(User.id)).filter(User.role == UserRole.student).scalar() or 0
    total_interviews = db.query(func.count(Interview.id)).scalar() or 0
    active_interviews = db.query(func.count(Interview.id)).filter(Interview.status == InterviewStatus.active).scalar() or 0
    total_resumes = db.query(func.count(Resume.id)).filter(Resume.is_active == True).scalar() or 0
    avg_score = db.query(func.avg(Interview.overall_score)).filter(Interview.overall_score.isnot(None)).scalar()
    return {
        "total_students": total_students,
        "total_interviews": total_interviews,
        "active_interviews": active_interviews,
        "total_resumes": total_resumes,
        "avg_score": round(float(avg_score), 1) if avg_score else 0,
    }

@router.put("/admin/student/{user_id}/block", response_model=MessageResponse, tags=["Admin"])
async def toggle_block_student(
    user_id: str,
    db: Session = Depends(get_db),
    _: User = Depends(get_admin_user)
):
    user = db.query(User).filter(User.id == uuid.UUID(user_id), User.role == UserRole.student).first()
    if not user:
        raise HTTPException(status_code=404, detail="Student not found")
    user.is_blocked = not user.is_blocked
    db.commit()
    action = "blocked" if user.is_blocked else "unblocked"
    return MessageResponse(message=f"Student {action} successfully")

@router.delete("/admin/student/{user_id}", response_model=MessageResponse, tags=["Admin"])
async def delete_student(
    user_id: str,
    db: Session = Depends(get_db),
    _: User = Depends(get_admin_user)
):
    user = db.query(User).filter(User.id == uuid.UUID(user_id), User.role == UserRole.student).first()
    if not user:
        raise HTTPException(status_code=404, detail="Student not found")
    db.delete(user)
    db.commit()
    return MessageResponse(message="Student deleted successfully")

@router.get("/admin/job-roles", response_model=List[JobRoleResponse], tags=["Admin"])
async def get_job_roles(db: Session = Depends(get_db), _: User = Depends(get_admin_user)):
    return db.query(JobRole).order_by(JobRole.name).all()

@router.post("/admin/job-roles", response_model=JobRoleResponse, tags=["Admin"])
async def create_job_role(data: JobRoleCreate, db: Session = Depends(get_db), _: User = Depends(get_admin_user)):
    if db.query(JobRole).filter(JobRole.name == data.name).first():
        raise HTTPException(status_code=400, detail="Job role already exists")
    role = JobRole(name=data.name)
    db.add(role)
    db.commit()
    db.refresh(role)
    return role

@router.put("/admin/job-roles/{role_id}/toggle", response_model=MessageResponse, tags=["Admin"])
async def toggle_job_role(role_id: str, db: Session = Depends(get_db), _: User = Depends(get_admin_user)):
    role = db.query(JobRole).filter(JobRole.id == uuid.UUID(role_id)).first()
    if not role:
        raise HTTPException(status_code=404, detail="Job role not found")
    role.is_active = not role.is_active
    db.commit()
    return MessageResponse(message=f"Job role {'activated' if role.is_active else 'deactivated'}")

@router.get("/admin/student/{user_id}/interviews", tags=["Admin"])
async def get_student_interviews(
    user_id: str,
    db: Session = Depends(get_db),
    _: User = Depends(get_admin_user)
):
    interviews = db.query(Interview).filter(
        Interview.user_id == uuid.UUID(user_id)
    ).order_by(Interview.created_at.desc()).all()
    return [{"id": str(iv.id), "job_role": iv.job_role, "status": iv.status.value,
             "overall_score": iv.overall_score, "filler_count": iv.filler_count,
             "duration_minutes": iv.duration_minutes, "created_at": iv.created_at.isoformat()} for iv in interviews]

# ════════════════════════════════════════════════════════════
# JOB ROLES (PUBLIC)
# ════════════════════════════════════════════════════════════
@router.get("/job-roles", tags=["Public"])
async def list_active_job_roles(db: Session = Depends(get_db)):
    roles = db.query(JobRole).filter(JobRole.is_active == True).order_by(JobRole.name).all()
    if not roles:
        # Return defaults if none seeded
        return [{"id": None, "name": n} for n in [
            "Frontend Developer","Backend Developer","Full Stack Developer",
            "Data Scientist","UI/UX Designer","Product Manager","DevOps Engineer",
            "Machine Learning Engineer","Mobile Developer","QA Engineer",
        ]]
    return [{"id": str(r.id), "name": r.name} for r in roles]
