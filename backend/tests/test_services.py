"""
Unit tests for backend services (no real API calls needed).
Run: pytest backend/tests/test_services.py -v
"""
import pytest
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))

# ─── AI Service ───────────────────────────────────────────────────────────────
class TestDetectFillers:
    def test_detects_umm(self):
        from services.ai_service import detect_fillers
        result = detect_fillers("Umm, I think that is basically right")
        assert result.get("umm", 0) >= 1
        assert result.get("basically", 0) >= 1

    def test_empty_string(self):
        from services.ai_service import detect_fillers
        result = detect_fillers("")
        assert result == {}

    def test_no_fillers(self):
        from services.ai_service import detect_fillers
        result = detect_fillers("I designed a scalable microservices architecture using Docker and Kubernetes.")
        assert result == {}

    def test_multiple_same_filler(self):
        from services.ai_service import detect_fillers
        result = detect_fillers("like, it was like the best like project ever")
        assert result.get("like", 0) == 3

    def test_case_insensitive(self):
        from services.ai_service import detect_fillers
        result = detect_fillers("UMM I mean Umm yeah")
        assert result.get("umm", 0) == 2

    def test_you_know_phrase(self):
        from services.ai_service import detect_fillers
        result = detect_fillers("It was, you know, really helpful you know")
        assert result.get("you know", 0) == 2


class TestATSScore:
    def test_good_resume(self):
        from services.ai_service import calculate_ats_score
        text = """
        Aisha Patel | aisha@example.com | +91 98765 43210
        Frontend Developer with 2 years experience
        SKILLS: React, JavaScript, TypeScript, CSS, HTML, Git, Node.js, REST APIs
        EXPERIENCE: Frontend Engineer at TechCorp - Built React dashboard (improved performance by 40%)
        EDUCATION: B.Tech Computer Science - IIT Delhi 2023
        """
        result = calculate_ats_score(text, "Frontend Developer")
        assert result["overall"] >= 60
        assert "keywords" in result["breakdown"]
        assert "format" in result["breakdown"]
        assert "React" in result.get("found_keywords", [])

    def test_empty_resume(self):
        from services.ai_service import calculate_ats_score
        result = calculate_ats_score("", "Frontend Developer")
        assert result["overall"] == 50
        assert result["breakdown"] == {}

    def test_different_roles(self):
        from services.ai_service import calculate_ats_score
        text = "Python Django PostgreSQL Docker AWS Machine Learning Data Science SQL Pandas"
        ds_result = calculate_ats_score(text, "Data Scientist")
        fe_result = calculate_ats_score(text, "Frontend Developer")
        # Should score better for data science role
        assert ds_result["overall"] >= fe_result["overall"]

    def test_score_bounds(self):
        from services.ai_service import calculate_ats_score
        text = "Some random resume text without specific keywords"
        result = calculate_ats_score(text, "Backend Developer")
        assert 0 <= result["overall"] <= 100

    def test_suggestions_provided(self):
        from services.ai_service import calculate_ats_score
        result = calculate_ats_score("minimal text", "Frontend Developer")
        assert len(result["suggestions"]) > 0


class TestQuestionGeneration:
    def test_fallback_questions_returned(self):
        """Without API key, fallback questions should always be returned."""
        from services.ai_service import _get_fallback_questions
        qs = _get_fallback_questions("Frontend Developer", 5)
        assert len(qs) == 5
        assert all("text" in q for q in qs)
        assert all("type" in q for q in qs)
        assert all("difficulty" in q for q in qs)

    def test_fallback_default_role(self):
        from services.ai_service import _get_fallback_questions
        qs = _get_fallback_questions("Unknown Role XYZ", 3)
        assert len(qs) == 3

    def test_fallback_count_respected(self):
        from services.ai_service import _get_fallback_questions
        for count in [1, 3, 5, 8]:
            qs = _get_fallback_questions("Frontend Developer", count)
            assert len(qs) == count

    def test_fallback_evaluation(self):
        from services.ai_service import _fallback_evaluation
        result = _fallback_evaluation("I have worked with React for two years and built many projects.")
        assert "score" in result
        assert 0 <= result["score"] <= 100
        assert "feedback" in result
        assert "follow_up" in result

    def test_fallback_evaluation_empty(self):
        from services.ai_service import _fallback_evaluation
        result = _fallback_evaluation("")
        assert result["score"] == 50  # baseline for empty


# ─── Resume Service ───────────────────────────────────────────────────────────
class TestResumeService:
    def test_extract_skills(self):
        from services.resume_service import extract_skills_from_text
        text = "Proficient in Python, JavaScript, React, Docker and AWS. Experience with PostgreSQL."
        skills = extract_skills_from_text(text)
        assert "Python" in skills
        assert "JavaScript" in skills
        assert "React" in skills
        assert "Docker" in skills

    def test_extract_no_skills(self):
        from services.resume_service import extract_skills_from_text
        skills = extract_skills_from_text("I enjoy cooking and hiking on weekends.")
        assert isinstance(skills, list)
        assert len(skills) == 0

    def test_extract_contact(self):
        from services.resume_service import extract_contact_info
        text = "John Doe\njohn.doe@example.com\n+91 98765 43210\nLinkedIn: linkedin.com/in/john"
        info = extract_contact_info(text)
        assert info["email"] == "john.doe@example.com"
        assert info["phone"] is not None

    def test_extract_contact_no_info(self):
        from services.resume_service import extract_contact_info
        info = extract_contact_info("Just some text without contact details.")
        assert info["email"] is None
        assert info["phone"] is None

    def test_extract_name(self):
        from services.resume_service import extract_name_from_text
        text = "Aisha Patel\nFrontend Developer\naisha@example.com"
        name = extract_name_from_text(text)
        assert name == "Aisha Patel"

    def test_extract_name_no_match(self):
        from services.resume_service import extract_name_from_text
        text = "email@test.com\n+1234567890\nsome random text"
        name = extract_name_from_text(text)
        assert name is None


# ─── Helpers ──────────────────────────────────────────────────────────────────
class TestHelpers:
    def test_calculate_grade(self):
        from utils.helpers import calculate_grade
        assert calculate_grade(95) == "A"
        assert calculate_grade(85) == "B"
        assert calculate_grade(75) == "C"
        assert calculate_grade(65) == "D"
        assert calculate_grade(50) == "F"

    def test_fmt_duration(self):
        from utils.helpers import fmt_duration
        assert fmt_duration(0) == "00:00"
        assert fmt_duration(65) == "01:05"
        assert fmt_duration(3600) == "60:00"

    def test_sanitize_string(self):
        from utils.helpers import sanitize_string
        assert sanitize_string("normal text") == "normal text"
        assert sanitize_string("text\x00with\x01nulls") == "textwith\x01nulls".replace("\x01", "")
        assert len(sanitize_string("x" * 1000, max_len=100)) == 100

    def test_is_valid_uuid(self):
        from utils.helpers import is_valid_uuid
        import uuid
        assert is_valid_uuid(str(uuid.uuid4())) is True
        assert is_valid_uuid("not-a-uuid") is False
        assert is_valid_uuid("") is False

    def test_safe_float(self):
        from utils.helpers import safe_float
        assert safe_float("3.14") == 3.14
        assert safe_float("not_a_number") == 0.0
        assert safe_float(None) == 0.0
        assert safe_float("42", default=1.0) == 42.0

    def test_mask_email(self):
        from utils.helpers import mask_email
        assert mask_email("john@example.com") == "j***@example.com"
        assert mask_email("a@b.com") == "a***@b.com"
        assert mask_email("") == ""
