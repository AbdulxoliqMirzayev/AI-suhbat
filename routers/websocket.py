from __future__ import annotations

import json
from json import JSONDecodeError

from fastapi import APIRouter, WebSocket, WebSocketDisconnect

from services.gpt_service import GPTService
from services.stt_service import STTService


router = APIRouter(tags=["websocket"])


@router.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket) -> None:
    await websocket.accept()

    stt = STTService()
    gpt = GPTService()
    audio_buffer = bytearray()
    language = "en-US"

    try:
        while True:
            message = await websocket.receive()

            if message.get("bytes") is not None:
                audio_buffer.extend(message["bytes"])
                continue

            if message.get("text") is None:
                continue

            try:
                data = json.loads(message["text"])
            except JSONDecodeError:
                await websocket.send_json(
                    {"type": "error", "message": "Invalid WebSocket message."}
                )
                continue

            msg_type = data.get("type")

            if msg_type == "partial":
                await websocket.send_json(
                    {"type": "partial", "text": data.get("text", "")}
                )

            elif msg_type == "language":
                language = data.get("language", language)

            elif msg_type == "final_transcript":
                text = (data.get("text") or "").strip()
                if len(text.split()) >= 2:
                    await websocket.send_json({"type": "transcript", "text": text})
                    await websocket.send_json({"type": "processing"})
                    try:
                        result = await gpt.get_answer(text)
                    except Exception as exc:
                        await websocket.send_json(
                            {"type": "error", "message": str(exc)[:180]}
                        )
                    else:
                        await websocket.send_json({"type": "answer", "data": result})

            elif msg_type == "end_of_speech":
                if len(audio_buffer) < 1200:
                    audio_buffer.clear()
                    continue

                await websocket.send_json({"type": "transcribing"})
                try:
                    text = await stt.transcribe(
                        audio_bytes=bytes(audio_buffer),
                        mime_type=data.get("mime_type", "audio/webm"),
                        language=data.get("language", language),
                    )
                except Exception as exc:
                    audio_buffer.clear()
                    await websocket.send_json(
                        {"type": "error", "message": str(exc)[:180]}
                    )
                    continue
                else:
                    audio_buffer.clear()

                if len(text.split()) >= 2:
                    await websocket.send_json({"type": "transcript", "text": text})
                    await websocket.send_json({"type": "processing"})
                    try:
                        result = await gpt.get_answer(text)
                    except Exception as exc:
                        await websocket.send_json(
                            {"type": "error", "message": str(exc)[:180]}
                        )
                    else:
                        await websocket.send_json({"type": "answer", "data": result})

            elif msg_type == "clear_buffer":
                audio_buffer.clear()

    except WebSocketDisconnect:
        return
    except RuntimeError as exc:
        if "disconnect" in str(exc).lower():
            return
        raise
