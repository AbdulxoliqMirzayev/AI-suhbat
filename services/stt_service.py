from __future__ import annotations

import os
import tempfile
from pathlib import Path

from openai import AsyncOpenAI


class STTService:
    """OpenAI audio transcription fallback for MediaRecorder chunks."""

    def __init__(self) -> None:
        self.api_key_configured = bool(os.getenv("OPENAI_API_KEY"))
        self.client = AsyncOpenAI(
            api_key=os.getenv("OPENAI_API_KEY") or "missing-api-key",
            timeout=45,
        )
        self.model = os.getenv("TRANSCRIBE_MODEL", "whisper-1")
        self.fallback_model = os.getenv("TRANSCRIBE_FALLBACK_MODEL", "")
        self.prompt = os.getenv(
            "TRANSCRIBE_PROMPT",
            "Job interview audio. Technical terms: RAG, LangChain, n8n, OpenAI, "
            "Whisper Medium, Common Voice, WER, STT, TTS, Docker, PyTorch, "
            "TensorFlow, LoRA, QLoRA, FastAPI, MLOps, NSBH, BeTrader, Tenzorsoft.",
        )

    async def transcribe(
        self,
        audio_bytes: bytes,
        mime_type: str = "audio/webm",
        language: str = "en-US",
    ) -> str:
        suffix = self._suffix_for_mime(mime_type)
        lang = self._language_code(language)

        with tempfile.NamedTemporaryFile(suffix=suffix, delete=False) as tmp:
            tmp.write(audio_bytes)
            tmp_path = Path(tmp.name)

        try:
            return await self._transcribe_file(tmp_path, self.model, lang)
        except Exception:
            if self.fallback_model and self.fallback_model != self.model:
                return await self._transcribe_file(tmp_path, self.fallback_model, lang)
            raise
        finally:
            tmp_path.unlink(missing_ok=True)

    async def _transcribe_file(
        self,
        path: Path,
        model: str,
        language: str | None,
    ) -> str:
        kwargs = {
            "model": model,
            "prompt": self.prompt,
            "response_format": "text",
        }
        if language:
            kwargs["language"] = language

        with path.open("rb") as audio_file:
            transcript = await self.client.audio.transcriptions.create(
                file=audio_file,
                **kwargs,
            )

        return str(transcript).strip()

    def _language_code(self, browser_language: str) -> str | None:
        value = browser_language.lower()
        if value.startswith("ru"):
            return "ru"
        if value.startswith("en"):
            return "en"
        return None

    def _suffix_for_mime(self, mime_type: str) -> str:
        value = mime_type.lower()
        if "mp4" in value:
            return ".mp4"
        if "mpeg" in value or "mp3" in value:
            return ".mp3"
        if "wav" in value:
            return ".wav"
        return ".webm"
