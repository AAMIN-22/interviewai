"""
Lightweight startup seeder — runs inside Docker on every boot.
Only inserts data if it doesn't already exist (idempotent).
"""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))

from database import SessionLocal, init_db, User, UserRole, JobRole
from auth import hash_password

def seed():
    init_db()
    db = SessionLocal()
    try:
        # Admin
        if not db.query(User).filter(User.email == "admin@interviewai.com").first():
            db.add(User(
                email="admin@interviewai.com",
                password_hash=hash_password("admin123"),
                first_name="Admin", last_name="User",
                role=UserRole.admin, is_verified=True,
            ))
            print("[seed] Admin user created")

        # Demo student
        if not db.query(User).filter(User.email == "student@gmail.com").first():
            from database import StudentProfile
            u = User(
                email="student@gmail.com",
                password_hash=hash_password("student123"),
                first_name="Test", last_name="Student",
                role=UserRole.student, is_verified=True,
            )
            db.add(u); db.flush()
            db.add(StudentProfile(
                user_id=u.id,
                college="Demo University", degree="B.Tech CS",
                grad_year="2025", target_role="Frontend Developer",
                experience="0–1 year", skills=["JavaScript", "React"],
            ))
            print("[seed] Demo student created")

        # Job roles
        default_roles = [
            "Frontend Developer", "Backend Developer", "Full Stack Developer",
            "Data Scientist", "Machine Learning Engineer", "UI/UX Designer",
            "Product Manager", "DevOps Engineer", "Mobile Developer",
            "QA Engineer", "Cloud Architect", "Cybersecurity Analyst",
        ]
        added = 0
        for name in default_roles:
            if not db.query(JobRole).filter(JobRole.name == name).first():
                db.add(JobRole(name=name, question_count=10, is_active=True))
                added += 1
        if added:
            print(f"[seed] {added} job roles added")

        db.commit()
        print("[seed] Startup seed complete ✅")
    except Exception as e:
        db.rollback()
        print(f"[seed] Warning: {e}")
    finally:
        db.close()

if __name__ == "__main__":
    seed()
