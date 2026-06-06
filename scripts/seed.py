#!/usr/bin/env python3
"""
Seed script for development data.
Usage: python scripts/seed.py
"""
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'backend'))

from database import SessionLocal, init_db, User, StudentProfile, JobRole, UserRole, SkillLevel
from auth import hash_password
from datetime import datetime
import uuid

def seed():
    init_db()
    db = SessionLocal()
    try:
        print("🌱 Seeding database...")

        # ── Admin ────────────────────────────────────────────────────────
        if not db.query(User).filter(User.email == "admin@interviewai.com").first():
            admin = User(
                email="admin@interviewai.com",
                password_hash=hash_password("admin123"),
                first_name="Admin", last_name="User",
                role=UserRole.admin, is_verified=True,
            )
            db.add(admin)
            print("  ✅ Admin user created")

        # ── Demo Students ────────────────────────────────────────────────
        students = [
            {"email": "aisha@demo.com",  "first": "Aisha",  "last": "Patel",  "role": "Frontend Developer", "college": "IIT Delhi",        "skills": ["React","JavaScript","TypeScript","CSS"]},
            {"email": "rohan@demo.com",  "first": "Rohan",  "last": "Mehta",  "role": "Data Scientist",      "college": "IIT Bombay",       "skills": ["Python","Machine Learning","Pandas","SQL"]},
            {"email": "priya@demo.com",  "first": "Priya",  "last": "Singh",  "role": "Backend Developer",   "college": "BITS Pilani",      "skills": ["Python","FastAPI","PostgreSQL","Docker"]},
            {"email": "dev@demo.com",    "first": "Dev",    "last": "Kumar",  "role": "UI/UX Designer",      "college": "NID Ahmedabad",    "skills": ["Figma","Adobe XD","CSS","HTML"]},
            {"email": "sara@demo.com",   "first": "Sara",   "last": "Khan",   "role": "Product Manager",     "college": "IIM Bangalore",    "skills": ["Agile","JIRA","SQL","Analytics"]},
            {"email": "student@gmail.com","first":"Test",   "last": "Student","role": "Frontend Developer",  "college": "Demo University",  "skills": ["JavaScript","React"]},
        ]

        for s in students:
            if not db.query(User).filter(User.email == s["email"]).first():
                user = User(
                    email=s["email"], password_hash=hash_password("student123"),
                    first_name=s["first"], last_name=s["last"],
                    role=UserRole.student, is_verified=True,
                )
                db.add(user)
                db.flush()
                profile = StudentProfile(
                    user_id=user.id, college=s["college"],
                    target_role=s["role"], experience="0–1 year",
                    skills=s["skills"], skill_level=SkillLevel.intermediate,
                    grad_year="2025", degree="B.Tech Computer Science",
                )
                db.add(profile)
                print(f"  ✅ Student: {s['first']} {s['last']}")

        # ── Job Roles ────────────────────────────────────────────────────
        roles = [
            "Frontend Developer", "Backend Developer", "Full Stack Developer",
            "Data Scientist", "Machine Learning Engineer", "UI/UX Designer",
            "Product Manager", "DevOps Engineer", "Mobile Developer",
            "QA Engineer", "Cloud Architect", "Cybersecurity Analyst",
            "Blockchain Developer", "Game Developer", "Technical Writer",
        ]
        for name in roles:
            if not db.query(JobRole).filter(JobRole.name == name).first():
                db.add(JobRole(name=name, question_count=10, is_active=True))
        print(f"  ✅ {len(roles)} job roles seeded")

        db.commit()
        print("\n🎉 Seeding complete!")
        print("\nDemo credentials:")
        print("  Admin:   admin@interviewai.com / admin123")
        print("  Student: student@gmail.com / student123")

    except Exception as e:
        db.rollback()
        print(f"❌ Seed failed: {e}")
        raise
    finally:
        db.close()

if __name__ == "__main__":
    seed()
