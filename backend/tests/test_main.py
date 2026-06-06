"""
InterviewAI Backend Tests
Run with: pytest backend/tests/ -v
"""
import pytest
import sys
import os
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))

from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from database import Base, get_db
from main import app

# ─── Test DB (SQLite in-memory) ───────────────────────────────────────────────
TEST_DB_URL = "sqlite:///./test.db"
engine = create_engine(TEST_DB_URL, connect_args={"check_same_thread": False})
TestSession = sessionmaker(autocommit=False, autoflush=False, bind=engine)

def override_get_db():
    db = TestSession()
    try:
        yield db
    finally:
        db.close()

app.dependency_overrides[get_db] = override_get_db
Base.metadata.create_all(bind=engine)
client = TestClient(app)

# ─── Fixtures ─────────────────────────────────────────────────────────────────
@pytest.fixture(scope="module")
def student_token():
    """Register + login a test student and return token."""
    client.post("/api/auth/register", json={
        "email": "teststudent@example.com",
        "password": "testpass123",
        "first_name": "Test",
        "last_name": "Student",
    })
    resp = client.post("/api/auth/login", json={
        "email": "teststudent@example.com",
        "password": "testpass123",
    })
    assert resp.status_code == 200
    return resp.json()["access_token"]

@pytest.fixture(scope="module")
def auth_headers(student_token):
    return {"Authorization": f"Bearer {student_token}"}

# ─── Health ───────────────────────────────────────────────────────────────────
def test_health():
    r = client.get("/health")
    assert r.status_code == 200
    assert r.json()["status"] == "ok"

# ─── Auth ─────────────────────────────────────────────────────────────────────
def test_register_success():
    r = client.post("/api/auth/register", json={
        "email": "newuser@test.com",
        "password": "password123",
        "first_name": "New",
        "last_name": "User",
    })
    assert r.status_code == 200
    data = r.json()
    assert "access_token" in data
    assert data["role"] == "student"
    assert data["first_name"] == "New"

def test_register_duplicate_email():
    payload = {"email": "dup@test.com", "password": "pass1234", "first_name": "A", "last_name": "B"}
    client.post("/api/auth/register", json=payload)
    r = client.post("/api/auth/register", json=payload)
    assert r.status_code == 400
    assert "already registered" in r.json()["detail"].lower()

def test_register_short_password():
    r = client.post("/api/auth/register", json={
        "email": "short@test.com", "password": "abc", "first_name": "X", "last_name": "Y"
    })
    assert r.status_code == 422

def test_register_invalid_email():
    r = client.post("/api/auth/register", json={
        "email": "notanemail", "password": "pass1234", "first_name": "X", "last_name": "Y"
    })
    assert r.status_code == 422

def test_login_success(student_token):
    assert student_token is not None
    assert len(student_token) > 20

def test_login_wrong_password():
    r = client.post("/api/auth/login", json={
        "email": "teststudent@example.com", "password": "wrongpassword"
    })
    assert r.status_code == 401

def test_login_unknown_email():
    r = client.post("/api/auth/login", json={
        "email": "nobody@nowhere.com", "password": "pass1234"
    })
    assert r.status_code == 401

def test_get_me(auth_headers):
    r = client.get("/api/auth/me", headers=auth_headers)
    assert r.status_code == 200
    data = r.json()
    assert data["email"] == "teststudent@example.com"
    assert data["role"] == "student"

def test_get_me_no_token():
    r = client.get("/api/auth/me")
    assert r.status_code == 403

def test_get_me_bad_token():
    r = client.get("/api/auth/me", headers={"Authorization": "Bearer invalidtoken"})
    assert r.status_code == 401

# ─── Profile ──────────────────────────────────────────────────────────────────
def test_update_profile(auth_headers):
    r = client.put("/api/profile", json={
        "college": "IIT Delhi",
        "degree": "B.Tech CS",
        "grad_year": "2025",
        "target_role": "Frontend Developer",
        "experience": "0–1 year",
        "skills": ["JavaScript", "React", "TypeScript"],
    }, headers=auth_headers)
    assert r.status_code == 200
    assert r.json()["success"] is True

def test_get_me_after_profile(auth_headers):
    r = client.get("/api/auth/me", headers=auth_headers)
    assert r.status_code == 200
    data = r.json()
    assert data.get("profile") is not None
    assert data["profile"]["college"] == "IIT Delhi"

# ─── Interview ────────────────────────────────────────────────────────────────
def test_get_job_roles():
    r = client.get("/api/job-roles")
    assert r.status_code == 200
    data = r.json()
    assert isinstance(data, list)
    assert len(data) > 0

def test_create_interview(auth_headers):
    r = client.post("/api/interview/create", json={
        "job_role": "Frontend Developer",
        "duration_minutes": 15,
    }, headers=auth_headers)
    assert r.status_code == 200
    data = r.json()
    assert "id" in data
    assert data["job_role"] == "Frontend Developer"
    assert data["status"] == "active"
    assert len(data["questions_data"]) > 0
    return data["id"]

def test_create_interview_invalid_duration(auth_headers):
    r = client.post("/api/interview/create", json={
        "job_role": "Backend Developer",
        "duration_minutes": 99,
    }, headers=auth_headers)
    assert r.status_code == 422

def test_get_interview_history(auth_headers):
    r = client.get("/api/interview/history", headers=auth_headers)
    assert r.status_code == 200
    assert isinstance(r.json(), list)

def test_submit_answer(auth_headers):
    # First create an interview
    create_r = client.post("/api/interview/create", json={
        "job_role": "Backend Developer",
        "duration_minutes": 10,
    }, headers=auth_headers)
    iv_id = create_r.json()["id"]
    first_q = create_r.json()["questions_data"][0]["text"]

    r = client.post("/api/interview/answer", json={
        "interview_id": iv_id,
        "question_index": 0,
        "question_text": first_q,
        "transcript": "I have been working with Python and FastAPI for about a year. I enjoy building REST APIs.",
        "duration_seconds": 25,
    }, headers=auth_headers)
    assert r.status_code == 200
    assert r.json()["success"] is True

def test_end_interview(auth_headers):
    # Create + end an interview
    create_r = client.post("/api/interview/create", json={
        "job_role": "Data Scientist",
        "duration_minutes": 5,
    }, headers=auth_headers)
    iv_id = create_r.json()["id"]

    r = client.post(f"/api/interview/end/{iv_id}", json={
        "interview_id": iv_id,
        "elapsed_seconds": 300,
        "filler_breakdown": {"umm": 3, "like": 2},
    }, headers=auth_headers)
    assert r.status_code == 200
    data = r.json()
    assert "overall_score" in data
    assert "grade" in data
    assert data["grade"] in ["A", "B", "C", "D", "F"]

# ─── AI Services (unit tests without real API) ────────────────────────────────
def test_detect_fillers():
    import asyncio
    from services.ai_service import detect_fillers
    text = "Umm, I basically like think that, you know, this is sort of good"
    result = detect_fillers(text)
    assert isinstance(result, dict)
    assert result.get("umm", 0) >= 1
    assert result.get("basically", 0) >= 1

def test_calculate_ats_score():
    from services.ai_service import calculate_ats_score
    resume_text = """
    John Doe - Frontend Developer
    Skills: React, JavaScript, TypeScript, CSS, HTML, Git
    Experience: 2 years at TechCorp building React applications
    Education: B.Tech Computer Science 2023
    Email: john@example.com
    """
    result = calculate_ats_score(resume_text, "Frontend Developer")
    assert "overall" in result
    assert "breakdown" in result
    assert 0 <= result["overall"] <= 100

def test_calculate_ats_empty_text():
    from services.ai_service import calculate_ats_score
    result = calculate_ats_score("", "Frontend Developer")
    assert result["overall"] == 50

def test_resume_text_extraction():
    from services.resume_service import extract_skills_from_text
    text = "Python Django React JavaScript TypeScript AWS Docker"
    skills = extract_skills_from_text(text)
    assert "Python" in skills
    assert "React" in skills
    assert "JavaScript" in skills

# ─── Security ─────────────────────────────────────────────────────────────────
def test_admin_route_blocked_for_student(auth_headers):
    r = client.get("/api/admin/students", headers=auth_headers)
    assert r.status_code == 403

def test_protected_route_no_auth():
    r = client.get("/api/interview/history")
    assert r.status_code == 403

def test_sql_injection_email():
    r = client.post("/api/auth/login", json={
        "email": "' OR 1=1; --", "password": "anything"
    })
    # Should fail validation or return 401, never 200
    assert r.status_code in [401, 422]

def test_xss_in_name():
    r = client.post("/api/auth/register", json={
        "email": "xss@test.com",
        "password": "pass1234",
        "first_name": "<script>alert('xss')</script>",
        "last_name": "User",
    })
    # Should succeed but store escaped (Pydantic handles)
    assert r.status_code in [200, 400]

# ─── Cleanup ──────────────────────────────────────────────────────────────────
def test_cleanup():
    import os
    if os.path.exists("./test.db"):
        os.remove("./test.db")
    assert True
