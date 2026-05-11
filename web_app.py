from __future__ import annotations

import io
import os
from pathlib import Path
from typing import Any

from dotenv import load_dotenv
from flask import Flask, Response, jsonify, render_template, request, stream_with_context
from openai import OpenAI

from gpt_engine import GPTEngine


BASE_DIR = Path(__file__).resolve().parent


def create_app() -> Flask:
    load_dotenv(BASE_DIR / ".env")

    app = Flask(
        __name__,
        template_folder=str(BASE_DIR / "templates"),
        static_folder=str(BASE_DIR / "static"),
    )
    app.config["MAX_CONTENT_LENGTH"] = 12 * 1024 * 1024
    engine: GPTEngine | None = None
    openai_client: OpenAI | None = None
    api_key = os.getenv("OPENAI_API_KEY", "").strip()
    if api_key and api_key != "sk-your-key-here":
        engine = GPTEngine()
        openai_client = OpenAI(api_key=api_key, timeout=25)

    def get_engine() -> GPTEngine:
        nonlocal engine
        if engine is None:
            engine = GPTEngine()
        return engine

    def get_openai_client() -> OpenAI:
        nonlocal openai_client
        if openai_client is None:
            openai_client = OpenAI(api_key=os.getenv("OPENAI_API_KEY"), timeout=25)
        return openai_client

    @app.get("/")
    def index() -> str:
        return render_template(
            "index.html",
            answer_model=os.getenv("OPENAI_MODEL", "gpt-5.5"),
            stt_model=os.getenv("STT_MODEL", "browser-web-speech + openai-fallback"),
            transcribe_model=os.getenv("TRANSCRIBE_MODEL", "gpt-4o-mini-transcribe"),
            interim_silence_ms=int(os.getenv("INTERIM_SILENCE_MS", "450")),
            final_silence_ms=int(os.getenv("FINAL_SILENCE_MS", "180")),
        )

    @app.get("/api/health")
    def health() -> tuple[Any, int]:
        api_key = os.getenv("OPENAI_API_KEY", "").strip()
        configured = bool(api_key and api_key != "sk-your-key-here")
        return jsonify(
            {
                "ok": True,
                "openai_key_configured": configured,
                "answer_model": os.getenv("OPENAI_MODEL", "gpt-5.5"),
                "stt_model": os.getenv("STT_MODEL", "browser-web-speech + openai-fallback"),
                "transcribe_model": os.getenv("TRANSCRIBE_MODEL", "gpt-4o-mini-transcribe"),
                "interim_silence_ms": int(os.getenv("INTERIM_SILENCE_MS", "450")),
                "final_silence_ms": int(os.getenv("FINAL_SILENCE_MS", "180")),
            }
        ), 200

    @app.post("/api/answer")
    def answer() -> tuple[Any, int]:
        api_key = os.getenv("OPENAI_API_KEY", "").strip()
        if not api_key or api_key == "sk-your-key-here":
            return jsonify(
                {
                    "uzbek": None,
                    "answer": "OPENAI_API_KEY .env faylda sozlanmagan.",
                    "answer_uzbek": None,
                }
            ), 400

        payload = request.get_json(silent=True) or {}
        question = str(payload.get("question", "")).strip()
        if len(question.split()) < 2:
            return jsonify({"uzbek": None, "answer": None, "answer_uzbek": None}), 200

        result = get_engine().get_answer(question)
        return jsonify(
            {
                "question": question,
                "uzbek": result.get("uzbek"),
                "answer": result.get("answer"),
                "answer_uzbek": result.get("answer_uzbek"),
            }
        ), 200

    @app.post("/api/answer-stream")
    def answer_stream() -> Response | tuple[Any, int]:
        api_key = os.getenv("OPENAI_API_KEY", "").strip()
        if not api_key or api_key == "sk-your-key-here":
            return jsonify(
                {
                    "uzbek": None,
                    "answer": "OPENAI_API_KEY .env faylda sozlanmagan.",
                    "answer_uzbek": None,
                }
            ), 400

        payload = request.get_json(silent=True) or {}
        question = str(payload.get("question", "")).strip()
        if len(question.split()) < 2:
            return jsonify({"uzbek": None, "answer": None, "answer_uzbek": None}), 200

        def generate() -> Any:
            yield from get_engine().stream_answer(question)

        return Response(
            stream_with_context(generate()),
            mimetype="text/plain; charset=utf-8",
            headers={
                "Cache-Control": "no-cache",
                "X-Accel-Buffering": "no",
            },
        )

    @app.post("/api/transcribe")
    def transcribe() -> tuple[Any, int]:
        api_key = os.getenv("OPENAI_API_KEY", "").strip()
        if not api_key or api_key == "sk-your-key-here":
            return jsonify({"text": "", "error": "OPENAI_API_KEY sozlanmagan."}), 400

        uploaded = request.files.get("audio")
        if uploaded is None:
            return jsonify({"text": "", "error": "Audio file kelmadi."}), 400

        audio_bytes = uploaded.read()
        if len(audio_bytes) < 900:
            return jsonify({"text": ""}), 200

        filename = uploaded.filename or "speech.webm"
        audio_file = io.BytesIO(audio_bytes)
        audio_file.name = filename

        lang = _language_code(request.form.get("language", ""))
        prompt = os.getenv(
            "TRANSCRIBE_PROMPT",
            "This is a job interview for an AI Engineer. Technical terms may include "
            "RAG, LangChain, n8n, OpenAI API, GPT, Whisper Medium, Common Voice, "
            "WER, STT, TTS, Docker, PyTorch, TensorFlow, LoRA, QLoRA, FastAPI, "
            "MLOps, BeTrader, Tensor Soft, Taffi AI, NSBH, fintech, risk engine.",
        )

        kwargs: dict[str, Any] = {
            "model": os.getenv("TRANSCRIBE_MODEL", "gpt-4o-mini-transcribe"),
            "file": audio_file,
            "prompt": prompt,
        }
        if lang:
            kwargs["language"] = lang

        try:
            result = get_openai_client().audio.transcriptions.create(**kwargs)
            text = getattr(result, "text", "") or ""
            if not text and isinstance(result, dict):
                text = str(result.get("text", ""))
            return jsonify({"text": text.strip()}), 200
        except Exception as exc:
            fallback_model = os.getenv("TRANSCRIBE_FALLBACK_MODEL", "gpt-4o-transcribe")
            if fallback_model and fallback_model != kwargs["model"]:
                try:
                    audio_file.seek(0)
                    kwargs["model"] = fallback_model
                    result = get_openai_client().audio.transcriptions.create(**kwargs)
                    text = getattr(result, "text", "") or ""
                    if not text and isinstance(result, dict):
                        text = str(result.get("text", ""))
                    return jsonify({"text": text.strip()}), 200
                except Exception:
                    pass

            return jsonify({"text": "", "error": str(exc)[:160]}), 500

    return app


def _language_code(browser_language: str) -> str | None:
    value = browser_language.lower()
    if value.startswith("ru"):
        return "ru"
    if value.startswith("en"):
        return "en"
    return None
