from __future__ import annotations

import os

from fastapi import APIRouter, File, Form, HTTPException, UploadFile

from services.gpt_service import GPTService
from services.stt_service import STTService


router = APIRouter(prefix="/api", tags=["api"])
gpt_service = GPTService()
stt_service = STTService()


@router.get("/health")
async def api_health() -> dict[str, object]:
    return {
        "ok": True,
        "openai_key_configured": bool(os.getenv("OPENAI_API_KEY")),
        "answer_model": gpt_service.model,
        "stt_model": stt_service.model,
        "stt_models": stt_service.models,
        "fallback_stt_models": stt_service.fallback_model,
    }


@router.post("/answer")
async def answer(payload: dict[str, str]) -> dict[str, object]:
    question = (payload.get("question") or "").strip()
    if len(question.split()) < 2:
        return {"uzbek_question": None, "answer_en": None, "answer_uz": None}
    return await gpt_service.get_answer(question)


@router.post("/transcribe")
async def transcribe(
    audio: UploadFile = File(...),
    language: str = Form("en-US"),
) -> dict[str, str]:
    audio_bytes = await audio.read()
    if len(audio_bytes) < 1000:
        return {"text": ""}

    try:
        text = await stt_service.transcribe(
            audio_bytes=audio_bytes,
            mime_type=audio.content_type or "audio/webm",
            language=language,
        )
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)[:180]) from exc

    return {"text": text}
