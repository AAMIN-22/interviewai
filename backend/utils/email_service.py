import logging
from typing import Optional
from config import settings

logger = logging.getLogger(__name__)

def send_email(to_email: str, subject: str, html_content: str) -> bool:
    """Send email via SendGrid. Returns True on success."""
    if not settings.SENDGRID_API_KEY:
        logger.info(f"[Email stub] To: {to_email} | Subject: {subject}")
        return True
    try:
        import sendgrid
        from sendgrid.helpers.mail import Mail, Email, To, Content
        sg = sendgrid.SendGridAPIClient(api_key=settings.SENDGRID_API_KEY)
        message = Mail(
            from_email=Email(settings.FROM_EMAIL, "InterviewAI"),
            to_emails=To(to_email),
            subject=subject,
            html_content=Content("text/html", html_content),
        )
        response = sg.send(message)
        return response.status_code in [200, 201, 202]
    except Exception as e:
        logger.error(f"Email send failed: {e}")
        return False

def send_welcome_email(name: str, email: str) -> bool:
    html = f"""
    <div style="font-family:sans-serif;max-width:600px;margin:0 auto;background:#0F0F0F;color:#F5F5F5;padding:40px;border-radius:12px">
      <h1 style="color:#00AEEF;margin-bottom:8px">⚡ Welcome to InterviewAI!</h1>
      <p style="color:#888;margin-bottom:20px">Hi {name}, your account is ready.</p>
      <p style="color:#F5F5F5;line-height:1.7">You can now:</p>
      <ul style="color:#888;line-height:2">
        <li>Upload your resume for an ATS score</li>
        <li>Start a face-to-face AI interview</li>
        <li>Track your progress over time</li>
      </ul>
      <a href="https://interviewai.com/dashboard" style="display:inline-block;margin-top:24px;background:linear-gradient(135deg,#00AEEF,#38BDF8);color:#fff;padding:12px 28px;border-radius:8px;text-decoration:none;font-weight:700">
        Go to Dashboard →
      </a>
      <p style="color:#444;font-size:12px;margin-top:32px">InterviewAI · Built for students, by students</p>
    </div>
    """
    return send_email(email, "Welcome to InterviewAI! 🎉", html)

def send_report_email(name: str, email: str, score: float, grade: str, job_role: str) -> bool:
    color = "#22C55E" if score >= 80 else "#FACC15" if score >= 60 else "#EF4444"
    html = f"""
    <div style="font-family:sans-serif;max-width:600px;margin:0 auto;background:#0F0F0F;color:#F5F5F5;padding:40px;border-radius:12px">
      <h1 style="color:#00AEEF">⚡ Your Interview Report</h1>
      <p style="color:#888">Hi {name}, here's your {job_role} interview result.</p>
      <div style="background:#1A1A1A;border:1px solid #2A2A2A;border-radius:12px;padding:24px;margin:20px 0;text-align:center">
        <div style="font-size:64px;font-weight:900;color:{color}">{grade}</div>
        <div style="font-size:32px;font-weight:800;color:{color}">{score:.0f}%</div>
        <div style="color:#888;margin-top:4px">Overall Score</div>
      </div>
      <a href="https://interviewai.com/history" style="display:inline-block;background:linear-gradient(135deg,#00AEEF,#38BDF8);color:#fff;padding:12px 28px;border-radius:8px;text-decoration:none;font-weight:700">
        View Full Report →
      </a>
    </div>
    """
    return send_email(email, f"Your InterviewAI Report — Grade {grade}", html)
