"""
Deepgram Speech-to-Text Service.
Used for server-side audio transcription when browser STT is insufficient.
"""
import logging
import httpx
from config import settings

logger = logging.getLogger(__name__)

DEEPGRAM_URL = "https://api.deepgram.com/v1/listen"

async def transcribe_audio(audio_bytes: bytes, mime_type: str = "audio/webm") -> dict:
    """
    Transcribe audio bytes using Deepgram API.
    Returns: { transcript: str, confidence: float, words: list }
    """
    if not settings.DEEPGRAM_API_KEY:
        logger.info("Deepgram not configured — returning empty transcript")
        return {"transcript": "", "confidence": 0.0, "words": []}

    try:
        async with httpx.AsyncClient(timeout=30.0) as client:
            resp = await client.post(
                DEEPGRAM_URL,
                content=audio_bytes,
                headers={
                    "Authorization": f"Token {settings.DEEPGRAM_API_KEY}",
                    "Content-Type": mime_type,
                },
                params={
                    "model": "nova-2",
                    "language": "en-US",
                    "smart_format": "true",
                    "punctuate": "true",
                    "filler_words": "true",   # Deepgram natively detects fillers!
                    "utterances": "false",
                }
            )
            resp.raise_for_status()
            data = resp.json()
            alt = data["results"]["channels"][0]["alternatives"][0]
            return {
                "transcript": alt.get("transcript", ""),
                "confidence": alt.get("confidence", 0.0),
                "words": alt.get("words", []),
            }
    except httpx.HTTPStatusError as e:
        logger.error(f"Deepgram HTTP error {e.response.status_code}: {e.response.text}")
        return {"transcript": "", "confidence": 0.0, "words": [], "error": str(e)}
    except Exception as e:
        logger.error(f"Deepgram transcription error: {e}")
        return {"transcript": "", "confidence": 0.0, "words": [], "error": str(e)}


async def text_to_speech_elevenlabs(text: str, voice_id: str = None) -> bytes | None:
    """
    Convert text to speech using ElevenLabs API.
    Returns audio bytes (mp3) or None on failure.
    """
    if not settings.ELEVENLABS_API_KEY:
        return None

    vid = voice_id or settings.ELEVENLABS_VOICE_ID
    url = f"https://api.elevenlabs.io/v1/text-to-speech/{vid}"

    try:
        async with httpx.AsyncClient(timeout=20.0) as client:
            resp = await client.post(
                url,
                headers={
                    "xi-api-key": settings.ELEVENLABS_API_KEY,
                    "Content-Type": "application/json",
                },
                json={
                    "text": text,
                    "model_id": "eleven_monolingual_v1",
                    "voice_settings": {"stability": 0.5, "similarity_boost": 0.75},
                }
            )
            resp.raise_for_status()
            return resp.content
    except Exception as e:
        logger.error(f"ElevenLabs TTS error: {e}")
        return None
