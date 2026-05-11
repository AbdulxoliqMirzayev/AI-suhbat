from __future__ import annotations

import json
import os
from typing import Any

from openai import AsyncOpenAI

from data.resume import PROJECT_QA, SYSTEM_PROMPT
from services.translator import Translator


class GPTService:
    def __init__(self) -> None:
        self.api_key_configured = bool(os.getenv("OPENAI_API_KEY"))
        self.client = AsyncOpenAI(
            api_key=os.getenv("OPENAI_API_KEY") or "missing-api-key",
            timeout=35,
        )
        self.model = os.getenv("OPENAI_MODEL", "gpt-5.5")
        self.fallback_models = [
            model.strip()
            for model in os.getenv("OPENAI_FALLBACK_MODELS", "gpt-4o,gpt-4o-mini").split(",")
            if model.strip()
        ]
        self.memory: list[dict[str, str]] = []
        self.translator = Translator()

    async def get_answer(self, question: str) -> dict[str, Any]:
        question = question.strip()
        if len(question.split()) < 2:
            return {"uzbek_question": None, "answer_en": None, "answer_uz": None}

        project_match = await self._project_match(question)
        if project_match:
            self._remember(question, project_match)
            return project_match

        system_prompt = SYSTEM_PROMPT + self._memory_context()
        last_error: Exception | None = None

        for model in [self.model, *self.fallback_models]:
            try:
                result = await self._call_model(model, system_prompt, question)
                normalized = self._normalize_result(result)
                if (
                    not normalized.get("answer_en")
                    and self._looks_like_interview_prompt(question)
                ):
                    repair_prompt = (
                        system_prompt
                        + "\nThe user input is a valid interview prompt. "
                        + "Do not return null; answer it directly."
                    )
                    result = await self._call_model(model, repair_prompt, question)
                    normalized = self._normalize_result(result)
                self._remember(question, normalized)
                return normalized
            except Exception as exc:
                last_error = exc

        return {
            "uzbek_question": "Savol tarjima qilinmadi.",
            "answer_en": f"Sorry, I need a moment. Error: {str(last_error)[:60]}",
            "answer_uz": "Kechirasiz, menga bir oz vaqt kerak.",
            "source": "error",
        }

    async def _project_match(self, question: str) -> dict[str, Any] | None:
        lower = question.lower()
        for key, qa in PROJECT_QA.items():
            if any(keyword in lower for keyword in qa["keywords"]):
                uzbek_question = await self.translator.question_to_uzbek(question)
                return {
                    "uzbek_question": uzbek_question,
                    "answer_en": qa["answer_en"],
                    "answer_uz": qa["answer_uz"],
                    "source": "preloaded",
                    "matched_project": key,
                    "confidence": 96,
                }
        return None

    async def _call_model(
        self,
        model: str,
        system_prompt: str,
        question: str,
    ) -> dict[str, Any]:
        payload = {
            "model": model,
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": question},
            ],
            "response_format": {"type": "json_object"},
        }

        variants = [
            {"max_completion_tokens": 360, "reasoning_effort": "low"},
            {"max_tokens": 360},
        ]
        last_error: Exception | None = None

        for variant in variants:
            try:
                response = await self.client.chat.completions.create(
                    **payload,
                    **variant,
                )
                content = response.choices[0].message.content or "{}"
                return json.loads(content)
            except Exception as exc:
                last_error = exc
                msg = str(exc).lower()
                if not any(
                    marker in msg
                    for marker in (
                        "max_tokens",
                        "max_completion_tokens",
                        "reasoning_effort",
                        "unsupported parameter",
                    )
                ):
                    raise

        raise last_error or RuntimeError("OpenAI call failed")

    def _normalize_result(self, result: dict[str, Any]) -> dict[str, Any]:
        normalized = {
            "uzbek_question": self._clean(result.get("uzbek_question")),
            "answer_en": self._clean(result.get("answer_en")),
            "answer_uz": self._clean(result.get("answer_uz")),
            "source": result.get("source", "gpt"),
            "confidence": int(result.get("confidence", 88) or 88),
        }
        return normalized

    def _clean(self, value: Any) -> str | None:
        if isinstance(value, str) and value.strip():
            return value.strip()
        return None

    def _remember(self, question: str, result: dict[str, Any]) -> None:
        answer = result.get("answer_en")
        if not answer:
            return
        self.memory.append({"q": question, "a": answer})
        if len(self.memory) > 5:
            self.memory.pop(0)

    def _memory_context(self) -> str:
        if not self.memory:
            return ""
        lines = ["\nRECENT CONTEXT:"]
        for item in self.memory[-4:]:
            lines.append(f"Q: {item['q']}")
            lines.append(f"A: {item['a']}")
        return "\n".join(lines)

    def _looks_like_interview_prompt(self, question: str) -> bool:
        lower = question.lower()
        cues = (
            "tell me",
            "describe",
            "explain",
            "why",
            "how",
            "what",
            "where",
            "when",
            "which",
            "experience",
            "project",
            "challenge",
            "strength",
            "weakness",
            "salary",
            "background",
            "introduce",
        )
        return "?" in question or any(cue in lower for cue in cues)
