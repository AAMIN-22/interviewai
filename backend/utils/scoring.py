"""
Scoring algorithms for InterviewAI.
Centralises all score calculation logic for consistency.
"""
from typing import List, Dict, Optional


# ── Score weights ──────────────────────────────────────────────────────────────
WEIGHTS = {
    "content":       0.40,   # Answer quality / relevance
    "communication": 0.30,   # Clarity, no fillers
    "confidence":    0.30,   # Pace, conciseness
}

# Penalty per filler word (deducted from communication score)
FILLER_PENALTY = 3.5


def calculate_communication_score(
    filler_count: int,
    base: float = 100.0,
    max_penalty: float = 60.0,
) -> float:
    """
    Communication score based on filler word usage.
    Starts at 100 and drops by FILLER_PENALTY per filler word.
    Minimum score is (100 - max_penalty).
    """
    penalty = min(filler_count * FILLER_PENALTY, max_penalty)
    return max(base - max_penalty, base - penalty)


def calculate_confidence_score(
    content_score: float,
    filler_count: int,
    answer_count: int,
    noise: float = 0.0,
) -> float:
    """
    Confidence score — based on content score + filler usage + answer completeness.
    noise: small random variation (0.0 in tests, small float in production)
    """
    base = content_score * 0.85
    filler_adj = max(-15, -filler_count * 2)
    completeness_bonus = min(10, answer_count * 2)
    raw = base + filler_adj + completeness_bonus + noise
    return max(0.0, min(100.0, round(raw, 1)))


def calculate_overall_score(
    content_score: float,
    communication_score: float,
    confidence_score: float,
) -> float:
    """Weighted average of all three sub-scores."""
    overall = (
        content_score       * WEIGHTS["content"] +
        communication_score * WEIGHTS["communication"] +
        confidence_score    * WEIGHTS["confidence"]
    )
    return round(max(0.0, min(100.0, overall)), 1)


def get_grade(score: float) -> str:
    """Convert numeric score to letter grade."""
    if score >= 90: return "A"
    if score >= 80: return "B"
    if score >= 70: return "C"
    if score >= 60: return "D"
    return "F"


def get_performance_label(score: float) -> str:
    """Human-readable performance label."""
    if score >= 90: return "Outstanding"
    if score >= 80: return "Good"
    if score >= 70: return "Average"
    if score >= 60: return "Below Average"
    return "Needs Significant Work"


def compute_answer_score(
    transcript: str,
    filler_counts: Dict[str, int],
    question_type: str = "behavioral",
    difficulty: str = "medium",
) -> float:
    """
    Heuristic content score for an individual answer.
    Used when Claude API is unavailable.
    """
    if not transcript or not transcript.strip():
        return 0.0

    words = transcript.split()
    word_count = len(words)

    # Base score by word count (more detail = better, up to a point)
    if word_count < 10:
        base = 40.0
    elif word_count < 20:
        base = 55.0
    elif word_count < 35:
        base = 70.0
    elif word_count < 60:
        base = 76.0
    elif word_count < 100:
        base = 82.0
    elif word_count < 150:
        base = 86.0
    else:
        base = 90.0

    # Difficulty modifier
    diff_mod = {"easy": 5, "medium": 0, "hard": -5}.get(difficulty, 0)

    # Filler penalty
    total_fillers = sum(filler_counts.values())
    filler_pen = min(total_fillers * 2, 20)

    # STAR keywords bonus (for behavioral questions)
    star_keywords = ["situation", "task", "action", "result", "impact",
                     "team", "project", "challenge", "achieved", "improved"]
    if question_type == "behavioral":
        found = sum(1 for kw in star_keywords if kw in transcript.lower())
        star_bonus = min(found * 2, 10)
    else:
        star_bonus = 0

    raw = base + diff_mod - filler_pen + star_bonus
    return round(max(30.0, min(98.0, raw)), 1)


def build_full_report_scores(
    answer_scores: List[float],
    filler_counts: Dict[str, int],
    answer_count: int,
) -> Dict:
    """
    Build the complete score breakdown for a finished interview.
    Returns all sub-scores + grade + label.
    """
    total_fillers = sum(filler_counts.values())
    content_score  = (sum(answer_scores) / len(answer_scores)) if answer_scores else 60.0
    comm_score     = calculate_communication_score(total_fillers)
    conf_score     = calculate_confidence_score(content_score, total_fillers, answer_count)
    overall        = calculate_overall_score(content_score, comm_score, conf_score)
    grade          = get_grade(overall)
    label          = get_performance_label(overall)

    return {
        "overall_score":       overall,
        "content_score":       round(content_score, 1),
        "communication_score": round(comm_score, 1),
        "confidence_score":    round(conf_score, 1),
        "grade":               grade,
        "performance_label":   label,
        "total_fillers":       total_fillers,
    }
