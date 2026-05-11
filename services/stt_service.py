from __future__ import annotations

import os
import re
import tempfile
from pathlib import Path

from openai import AsyncOpenAI


class STTService:
    """OpenAI audio transcription for complete speech segments."""

    def __init__(self) -> None:
        self.api_key_configured = bool(os.getenv("OPENAI_API_KEY"))
        self.client = AsyncOpenAI(
            api_key=os.getenv("OPENAI_API_KEY") or "missing-api-key",
            timeout=45,
        )
        self.models = self._model_chain()
        self.model = self.models[0]
        self.fallback_model = ",".join(self.models[1:])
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

        last_error: Exception | None = None
        try:
            for model in self.models:
                try:
                    text = await self._transcribe_file(tmp_path, model, lang)
                    if text:
                        return text
                except Exception as exc:
                    last_error = exc
                    continue
            raise RuntimeError(f"STT failed: {str(last_error)[:160]}")
        finally:
            tmp_path.unlink(missing_ok=True)

    async def _transcribe_file(
        self,
        path: Path,
        model: str,
        language: str | None,
    ) -> str:
        kwargs = {"model": model, "response_format": "text"}
        if language:
            kwargs["language"] = language
        if self.prompt:
            kwargs["prompt"] = self.prompt

        try:
            with path.open("rb") as audio_file:
                transcript = await self.client.audio.transcriptions.create(
                    file=audio_file,
                    **kwargs,
                )
        except Exception as exc:
            message = str(exc).lower()
            if "prompt" not in message and "language" not in message:
                raise
            kwargs.pop("prompt", None)
            if "language" in message:
                kwargs.pop("language", None)
            with path.open("rb") as audio_file:
                transcript = await self.client.audio.transcriptions.create(
                    file=audio_file,
                    **kwargs,
                )

        return self._clean_transcript(str(transcript))

    def _model_chain(self) -> list[str]:
        configured = os.getenv("TRANSCRIBE_MODELS", "")
        primary = os.getenv("TRANSCRIBE_MODEL", "gpt-5.5-transcribe")
        fallback = os.getenv(
            "TRANSCRIBE_FALLBACK_MODELS",
            os.getenv(
                "TRANSCRIBE_FALLBACK_MODEL",
                "gpt-4o-mini-transcribe,gpt-4o-transcribe,whisper-1",
            ),
        )
        raw_models = configured.split(",") if configured else [primary, *fallback.split(",")]
        models: list[str] = []
        for model in raw_models:
            name = model.strip()
            if name and name not in models:
                models.append(name)
        return models or ["gpt-5.5-transcribe"]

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

    def _clean_transcript(self, text: str) -> str:
        cleaned = re.sub(r"\s+", " ", text).strip()
        replacements = (
            (r"\bfind\s+tune\b", "fine tune"),
            (r"\bfind\s+tuned\b", "fine-tuned"),
            (r"\bfind\s+to\s+use\s+uzbek\b", "fine tune the Uzbek"),
            (r"\bfind\s+to\s+use\b", "fine tune"),
            (r"\bfine\s+tuning\b", "fine-tuning"),
            (r"\bspeech\s+to\s+text\b", "speech-to-text"),
            (r"\btext\s+to\s+speech\b", "text-to-speech"),
            (r"\bcommon\s+voice\b", "Common Voice"),
            (r"\bwhisper\s+medium\b", "Whisper medium"),
            (r"\bopen\s+ai\b", "OpenAI"),
            (r"\blang\s+chain\b", "LangChain"),
            (r"\bn\s*eight\s*n\b", "n8n"),
            (r"\bn\s*8\s*n\b", "n8n"),
            (r"\bq\s*lora\b", "QLoRA"),
            (r"\blora\b", "LoRA"),
            (r"\bwer\b", "WER"),
            (r"\bstt\b", "STT"),
            (r"\btts\b", "TTS"),
            (r"\brag\b", "RAG"),
            (r"\bfast\s+api\b", "FastAPI"),
            (r"\bpy\s*torch\b", "PyTorch"),
            (r"\btensor\s*flow\b", "TensorFlow"),
            (r"\bneezus\s+big\b", "Uzbek"),
            (r"\bnews\s+big\b", "Uzbek"),
            (r"\boozbek\b", "Uzbek"),
        )
        for pattern, replacement in replacements:
            cleaned = re.sub(pattern, replacement, cleaned, flags=re.IGNORECASE)
        return cleaned
