import anthropic
import json
import re
from typing import List, Dict, Optional
from config import settings

client = anthropic.Anthropic(api_key=settings.ANTHROPIC_API_KEY) if settings.ANTHROPIC_API_KEY else None

FILLER_WORDS = [
    "umm", "uh", "ahh", "like", "basically", "you know",
    "sort of", "kind of", "right", "literally", "actually",
    "honestly", "obviously", "so yeah", "i mean"
]

FALLBACK_QUESTIONS = {
    "Frontend Developer": [
        {"text": "Tell me about yourself and your frontend development experience.", "type": "behavioral", "difficulty": "easy"},
        {"text": "Explain the difference between var, let, and const in JavaScript.", "type": "technical", "difficulty": "medium"},
        {"text": "What is the virtual DOM in React and why is it important?", "type": "technical", "difficulty": "medium"},
        {"text": "Describe a challenging project you worked on and how you overcame obstacles.", "type": "behavioral", "difficulty": "medium"},
        {"text": "How do you ensure web applications are accessible and performant?", "type": "technical", "difficulty": "hard"},
        {"text": "Explain CSS specificity and how it affects styling.", "type": "technical", "difficulty": "medium"},
        {"text": "What are React hooks and when would you use useEffect?", "type": "technical", "difficulty": "medium"},
        {"text": "How do you handle state management in large React applications?", "type": "technical", "difficulty": "hard"},
    ],
    "default": [
        {"text": "Tell me about yourself and your professional background.", "type": "behavioral", "difficulty": "easy"},
        {"text": "What are your greatest strengths and how do they apply to this role?", "type": "behavioral", "difficulty": "easy"},
        {"text": "Describe a situation where you had to solve a complex problem.", "type": "behavioral", "difficulty": "medium"},
        {"text": "Where do you see yourself professionally in the next 3-5 years?", "type": "behavioral", "difficulty": "medium"},
        {"text": "Tell me about a time you worked effectively in a team.", "type": "behavioral", "difficulty": "medium"},
        {"text": "How do you handle tight deadlines and pressure?", "type": "behavioral", "difficulty": "medium"},
        {"text": "What motivates you professionally?", "type": "behavioral", "difficulty": "easy"},
        {"text": "Do you have any questions for us?", "type": "behavioral", "difficulty": "easy"},
    ]
}

async def generate_questions(job_role: str, skills: List[str], experience: str, count: int = 8) -> List[Dict]:
    """Generate interview questions using Claude or fallback."""
    if not client:
        return _get_fallback_questions(job_role, count)
    try:
        prompt = f"""Generate exactly {count} interview questions for a {job_role} position.
Candidate skills: {', '.join(skills[:10]) if skills else 'Not specified'}
Experience level: {experience or 'Fresher'}

Return ONLY a JSON array with no markdown, no explanation. Each object must have:
- text: question string
- type: "technical" or "behavioral"  
- difficulty: "easy", "medium", or "hard"

Example format:
[{{"text":"Question here","type":"technical","difficulty":"medium"}}]"""

        response = client.messages.create(
            model="claude-opus-4-6",
            max_tokens=2000,
            messages=[{"role": "user", "content": prompt}]
        )
        raw = response.content[0].text.strip()
        # Strip markdown if present
        raw = re.sub(r"```json\s*|\s*```", "", raw).strip()
        questions = json.loads(raw)
        if isinstance(questions, list) and len(questions) > 0:
            return questions[:count]
    except Exception:
        pass
    return _get_fallback_questions(job_role, count)

async def evaluate_answer(question: str, answer: str, job_role: str) -> Dict:
    """Evaluate a student's answer and return score + feedback."""
    if not answer.strip():
        return {"score": 0, "feedback": "No answer provided.", "follow_up": "Could you please answer the question?"}

    if not client:
        return _fallback_evaluation(answer)

    try:
        prompt = f"""Evaluate this interview answer for a {job_role} position.

Question: {question}
Answer: {answer}

Return ONLY a JSON object with:
- score: integer 0-100
- feedback: 1-2 sentence constructive feedback
- follow_up: a natural follow-up question or acknowledgment (1 sentence)
- strengths: list of 1-2 positive aspects
- improvements: list of 1-2 areas to improve

No markdown, no explanation, just valid JSON."""

        response = client.messages.create(
            model="claude-opus-4-6",
            max_tokens=500,
            messages=[{"role": "user", "content": prompt}]
        )
        raw = response.content[0].text.strip()
        raw = re.sub(r"```json\s*|\s*```", "", raw).strip()
        result = json.loads(raw)
        return {
            "score": max(0, min(100, int(result.get("score", 60)))),
            "feedback": result.get("feedback", "Good attempt."),
            "follow_up": result.get("follow_up", "Thank you. Let's move on."),
            "strengths": result.get("strengths", []),
            "improvements": result.get("improvements", []),
        }
    except Exception:
        return _fallback_evaluation(answer)

async def generate_report_summary(job_role: str, answers: List[Dict], filler_data: Dict) -> Dict:
    """Generate an overall report summary using Claude."""
    total_fillers = sum(filler_data.values()) if filler_data else 0
    scores = [a.get("ai_score", 0) for a in answers if a.get("ai_score")]
    avg_score = sum(scores) / len(scores) if scores else 60

    if not client:
        return _fallback_report(avg_score, total_fillers, job_role)

    try:
        prompt = f"""Generate a concise interview performance summary for a {job_role} candidate.

Average answer score: {avg_score:.0f}/100
Total filler words used: {total_fillers}
Number of questions answered: {len(answers)}
Top filler words: {list(filler_data.items())[:5] if filler_data else []}

Return ONLY a JSON object with:
- recommendations: list of 4-5 specific improvement suggestions (strings)
- strengths: list of 2-3 positive observations (strings)
- weaknesses: list of 2-3 areas needing work (strings)

No markdown, just valid JSON."""

        response = client.messages.create(
            model="claude-opus-4-6",
            max_tokens=800,
            messages=[{"role": "user", "content": prompt}]
        )
        raw = re.sub(r"```json\s*|\s*```", "", response.content[0].text.strip()).strip()
        return json.loads(raw)
    except Exception:
        return _fallback_report(avg_score, total_fillers, job_role)

def detect_fillers(transcript: str) -> Dict[str, int]:
    """Detect filler words in transcript and return counts."""
    if not transcript:
        return {}
    text_lower = transcript.lower()
    result = {}
    for filler in FILLER_WORDS:
        pattern = r'\b' + re.escape(filler) + r'\b'
        count = len(re.findall(pattern, text_lower))
        if count > 0:
            result[filler] = count
    return result

def calculate_ats_score(text: str, job_role: str) -> Dict:
    """Calculate ATS score from resume text."""
    if not text:
        return {"overall": 50, "breakdown": {}}

    text_lower = text.lower()
    role_keywords = _get_role_keywords(job_role)
    found = sum(1 for kw in role_keywords if kw.lower() in text_lower)
    keyword_score = min(100, int((found / max(len(role_keywords), 1)) * 100 + 20))

    has_sections = {
        "education": any(w in text_lower for w in ["education", "university", "college", "degree"]),
        "experience": any(w in text_lower for w in ["experience", "worked", "internship", "project"]),
        "skills": any(w in text_lower for w in ["skills", "technologies", "tools", "proficient"]),
        "contact": any(w in text_lower for w in ["email", "phone", "linkedin", "@"]),
    }
    format_score = int(sum(has_sections.values()) / 4 * 100)
    has_numbers = bool(re.search(r'\d+%|\d+ years|\d+ months|\$\d+', text_lower))
    experience_score = min(100, keyword_score - 10 + (20 if has_numbers else 0))
    skills_score = keyword_score
    overall = int((keyword_score * 0.35 + format_score * 0.25 + experience_score * 0.25 + skills_score * 0.15))

    return {
        "overall": max(30, min(98, overall)),
        "breakdown": {
            "keywords": keyword_score,
            "format": format_score,
            "experience": max(0, experience_score),
            "skills": skills_score,
        },
        "found_keywords": [kw for kw in role_keywords if kw.lower() in text_lower][:10],
        "suggestions": _get_ats_suggestions(has_sections, keyword_score, has_numbers)
    }

def _get_role_keywords(role: str) -> List[str]:
    keywords_map = {
        "Frontend Developer": ["React","JavaScript","TypeScript","CSS","HTML","Redux","Webpack","Git","REST API","Responsive Design","Node.js"],
        "Backend Developer": ["Python","Node.js","FastAPI","Django","REST API","SQL","PostgreSQL","Docker","Git","Microservices","AWS"],
        "Data Scientist": ["Python","Machine Learning","TensorFlow","Pandas","NumPy","SQL","Statistics","Data Analysis","Scikit-learn","Jupyter"],
        "UI/UX Designer": ["Figma","Adobe XD","Sketch","Wireframing","Prototyping","User Research","Usability Testing","Design Systems","CSS"],
        "DevOps Engineer": ["Docker","Kubernetes","AWS","CI/CD","Jenkins","Terraform","Linux","Python","Bash","Monitoring","Git"],
        "Product Manager": ["Agile","Scrum","Roadmap","User Stories","KPIs","Stakeholder Management","A/B Testing","Data Analysis","JIRA"],
    }
    return keywords_map.get(role, ["Communication","Problem Solving","Teamwork","Leadership","Python","SQL","Git","Agile"])

def _get_ats_suggestions(sections: Dict, keyword_score: int, has_numbers: bool) -> List[str]:
    suggestions = []
    if not sections.get("experience"):
        suggestions.append("Add a dedicated 'Work Experience' or 'Projects' section")
    if not has_numbers:
        suggestions.append("Quantify achievements with numbers (e.g., 'Improved load time by 40%')")
    if keyword_score < 70:
        suggestions.append("Include more role-specific keywords and technologies")
    if not sections.get("skills"):
        suggestions.append("Add a 'Technical Skills' section with relevant tools")
    suggestions.extend([
        "Use strong action verbs: 'Architected', 'Spearheaded', 'Optimised'",
        "Keep resume to 1 page for freshers / 2 pages for experienced",
    ])
    return suggestions[:5]

def _get_fallback_questions(job_role: str, count: int) -> List[Dict]:
    questions = FALLBACK_QUESTIONS.get(job_role, FALLBACK_QUESTIONS["default"])
    return questions[:count]

def _fallback_evaluation(answer: str) -> Dict:
    word_count = len(answer.split())
    score = min(85, max(40, 50 + word_count // 5))
    return {
        "score": score,
        "feedback": "Good attempt. Try to be more specific with examples.",
        "follow_up": "Interesting. Can you elaborate on that?",
        "strengths": ["Communicated clearly"],
        "improvements": ["Add specific examples", "Structure your answer with STAR method"],
    }

def _fallback_report(avg_score: float, total_fillers: int, job_role: str) -> Dict:
    return {
        "recommendations": [
            f"Practice more {job_role} interview questions daily",
            "Work on reducing filler words by pausing instead of filling silence",
            "Use the STAR method for behavioral questions",
            "Record mock interviews to review your performance",
            "Study technical fundamentals specific to your target role",
        ],
        "strengths": [
            "Showed willingness to attempt all questions",
            "Demonstrated some foundational knowledge",
        ],
        "weaknesses": [
            f"{'High filler word usage needs work' if total_fillers > 5 else 'Minor filler word usage'}",
            "Answers could benefit from more concrete examples",
        ]
    }
