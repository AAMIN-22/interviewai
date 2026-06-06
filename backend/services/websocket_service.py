"""
WebSocket service for real-time interview updates.
Allows the frontend to receive live score updates, filler alerts,
and interview status changes without polling.
"""
import json
import asyncio
import logging
from typing import Dict, Set
from fastapi import WebSocket, WebSocketDisconnect

logger = logging.getLogger(__name__)


class ConnectionManager:
    """
    Manages all active WebSocket connections.
    Connections are keyed by interview_id so we can broadcast
    updates to all viewers of the same session (e.g. admin + student).
    """

    def __init__(self):
        # interview_id -> set of WebSocket connections
        self._rooms: Dict[str, Set[WebSocket]] = {}

    async def connect(self, websocket: WebSocket, room_id: str):
        """Accept a WebSocket and add it to a room."""
        await websocket.accept()
        if room_id not in self._rooms:
            self._rooms[room_id] = set()
        self._rooms[room_id].add(websocket)
        logger.info(f"WS connected: room={room_id} total={len(self._rooms[room_id])}")

    def disconnect(self, websocket: WebSocket, room_id: str):
        """Remove a WebSocket from its room."""
        if room_id in self._rooms:
            self._rooms[room_id].discard(websocket)
            if not self._rooms[room_id]:
                del self._rooms[room_id]
        logger.info(f"WS disconnected: room={room_id}")

    async def send_to_room(self, room_id: str, message: dict):
        """Broadcast a JSON message to all connections in a room."""
        if room_id not in self._rooms:
            return
        dead: Set[WebSocket] = set()
        payload = json.dumps(message)
        for ws in list(self._rooms[room_id]):
            try:
                await ws.send_text(payload)
            except Exception:
                dead.add(ws)
        # Clean dead connections
        for ws in dead:
            self._rooms[room_id].discard(ws)

    async def send_to_socket(self, websocket: WebSocket, message: dict):
        """Send a message to a specific WebSocket."""
        try:
            await websocket.send_text(json.dumps(message))
        except Exception as e:
            logger.warning(f"Failed to send WS message: {e}")

    def get_room_size(self, room_id: str) -> int:
        return len(self._rooms.get(room_id, set()))

    def get_active_rooms(self) -> list:
        return list(self._rooms.keys())


# Singleton manager
manager = ConnectionManager()


# ── Message helpers ────────────────────────────────────────────────────────────
def make_filler_event(word: str, total: int, breakdown: dict) -> dict:
    return {
        "type":      "filler_detected",
        "word":      word,
        "total":     total,
        "breakdown": breakdown,
    }

def make_score_event(question_index: int, score: float, avg_score: float) -> dict:
    return {
        "type":           "score_update",
        "question_index": question_index,
        "score":          score,
        "avg_score":      avg_score,
    }

def make_phase_event(phase: str, question_index: int = 0, question_text: str = "") -> dict:
    return {
        "type":           "phase_change",
        "phase":          phase,
        "question_index": question_index,
        "question_text":  question_text,
    }

def make_interview_ended_event(report_id: str, overall_score: float) -> dict:
    return {
        "type":          "interview_ended",
        "report_id":     report_id,
        "overall_score": overall_score,
    }


# ── FastAPI WebSocket endpoint handler ────────────────────────────────────────
async def interview_ws_handler(websocket: WebSocket, interview_id: str, user_id: str):
    """
    Main WebSocket handler for an interview session.
    Mount this on your router:

        @router.websocket("/ws/interview/{interview_id}")
        async def ws_interview(ws: WebSocket, interview_id: str, ...):
            await interview_ws_handler(ws, interview_id, str(current_user.id))
    """
    room_id = f"interview:{interview_id}"
    await manager.connect(websocket, room_id)

    # Send welcome
    await manager.send_to_socket(websocket, {
        "type":         "connected",
        "interview_id": interview_id,
        "message":      "WebSocket connected — real-time updates active",
    })

    try:
        while True:
            # Listen for messages from client (heartbeat / client events)
            raw = await asyncio.wait_for(websocket.receive_text(), timeout=30.0)
            try:
                data = json.loads(raw)
            except json.JSONDecodeError:
                continue

            msg_type = data.get("type")

            if msg_type == "ping":
                await manager.send_to_socket(websocket, {"type": "pong"})

            elif msg_type == "filler_detected":
                # Broadcast filler to all in room (e.g. admin monitoring)
                await manager.send_to_room(room_id, make_filler_event(
                    data.get("word", ""),
                    data.get("total", 0),
                    data.get("breakdown", {}),
                ))

            elif msg_type == "score_update":
                await manager.send_to_room(room_id, make_score_event(
                    data.get("question_index", 0),
                    data.get("score", 0),
                    data.get("avg_score", 0),
                ))

    except asyncio.TimeoutError:
        # Client didn't send a ping — disconnect
        pass
    except WebSocketDisconnect:
        pass
    except Exception as e:
        logger.error(f"WS handler error: {e}")
    finally:
        manager.disconnect(websocket, room_id)
