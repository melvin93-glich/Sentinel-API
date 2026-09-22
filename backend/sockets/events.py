from flask_jwt_extended import decode_token
from flask_socketio import disconnect, join_room

from extensions import socketio


def register_socket_events(socketio):
    @socketio.on("connect")
    def connect(auth):
        token = (auth or {}).get("token")
        if not token:
            return False
        try:
            payload = decode_token(token)
            if payload.get("type") != "access":
                return False
            join_room(f"user:{payload['sub']}")
        except Exception:
            disconnect()
            return False


def emit_owner_event(event: str, payload: dict, owner_id: str) -> None:
    socketio.emit(event, payload, to=f"user:{owner_id}")
