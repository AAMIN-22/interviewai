import io
import re
from typing import Optional
import PyPDF2
try:
    import pdfplumber
    HAS_PDFPLUMBER = True
except ImportError:
    HAS_PDFPLUMBER = False

def extract_text_from_pdf(file_bytes: bytes) -> str:
    """Extract text from PDF bytes using pdfplumber (preferred) or PyPDF2."""
    text = ""
    if HAS_PDFPLUMBER:
        try:
            with pdfplumber.open(io.BytesIO(file_bytes)) as pdf:
                for page in pdf.pages:
                    page_text = page.extract_text() or ""
                    text += page_text + "\n"
            if text.strip():
                return text
        except Exception:
            pass
    # Fallback to PyPDF2
    try:
        reader = PyPDF2.PdfReader(io.BytesIO(file_bytes))
        for page in reader.pages:
            text += (page.extract_text() or "") + "\n"
    except Exception:
        pass
    return text

def extract_skills_from_text(text: str) -> list:
    """Extract tech skills from resume text."""
    all_skills = [
        "Python","JavaScript","TypeScript","Java","C++","C#","Go","Rust","Swift","Kotlin",
        "React","Vue","Angular","Next.js","Node.js","Express","FastAPI","Django","Flask","Spring",
        "SQL","PostgreSQL","MySQL","MongoDB","Redis","Firebase","Elasticsearch",
        "Docker","Kubernetes","AWS","Azure","GCP","Terraform","Jenkins","GitHub Actions",
        "HTML","CSS","Tailwind","Bootstrap","Sass","GraphQL","REST","gRPC",
        "Git","Linux","Agile","Scrum","Figma","Adobe XD","TensorFlow","PyTorch","Pandas","NumPy",
        "Machine Learning","Deep Learning","NLP","Computer Vision","Data Analysis",
        "React Native","Flutter","iOS","Android","Unity","Unreal Engine",
        "Selenium","Jest","Pytest","Cypress","Testing","CI/CD","DevOps",
    ]
    found = []
    text_lower = text.lower()
    for skill in all_skills:
        if skill.lower() in text_lower and skill not in found:
            found.append(skill)
    return found

def extract_contact_info(text: str) -> dict:
    """Extract email and phone from resume text."""
    email_match = re.search(r'\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b', text)
    # More flexible international phone pattern
    phone_match = re.search(r'\+?\d[\d\s\-().]{7,18}\d', text)
    return {
        "email": email_match.group() if email_match else None,
        "phone": phone_match.group().strip() if phone_match else None,
    }

def extract_name_from_text(text: str) -> Optional[str]:
    """Try to extract name from first few lines of resume."""
    lines = [l.strip() for l in text.split('\n') if l.strip()]
    for line in lines[:5]:
        if len(line.split()) in [2, 3] and line[0].isupper() and not any(c in line for c in ['@', '.com', '+']):
            return line
    return None
