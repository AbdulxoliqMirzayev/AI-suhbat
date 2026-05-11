from __future__ import annotations

import json
import os
import re
from collections.abc import Iterator
from typing import Any

from openai import OpenAI

from resume import STREAM_PROMPT, SYSTEM_PROMPT


class GPTEngine:
    """Small wrapper around OpenAI chat completions with short-term Q&A memory."""

    def __init__(self) -> None:
        api_key = os.getenv("OPENAI_API_KEY")
        self.client = OpenAI(api_key=api_key, timeout=25)
        self.model = os.getenv("OPENAI_MODEL", "gpt-5.5")
        self.fallback_model = os.getenv("OPENAI_FALLBACK_MODEL", "gpt-5.4")
        self.max_tokens = int(os.getenv("OPENAI_MAX_TOKENS", "700"))
        self.temperature = float(os.getenv("OPENAI_TEMPERATURE", "0.25"))
        self.reasoning_effort = os.getenv("OPENAI_REASONING_EFFORT", "low").strip()
        self.memory: list[dict[str, str]] = []
        self.cache: dict[str, dict[str, str | None]] = {}

    def get_answer(self, question: str) -> dict[str, str | None]:
        """
        Send an interview question to GPT and return:
        {"uzbek": str | None, "answer": str | None, "answer_uzbek": str | None}
        """
        question = question.strip()
        if len(question.split()) < 2:
            return {"uzbek": None, "answer": None, "answer_uzbek": None}

        cache_key = question.lower()
        if cache_key in self.cache:
            return self.cache[cache_key]

        prompt = SYSTEM_PROMPT + self._memory_context()
        last_error: Exception | None = None

        for model in self._model_order():
            try:
                result = self._call_chat_completion(model, prompt, question)
                result = self._normalize_result(result)
                self._remember(question, result)
                self._cache(cache_key, result)
                return result
            except Exception as exc:  # The fallback should keep live interviews moving.
                last_error = exc

        return {
            "uzbek": None,
            "answer": f"Error: {str(last_error)[:80]}" if last_error else "Error",
        }

    def stream_answer(self, question: str) -> Iterator[str]:
        """Stream a text response in UZBEK/ANSWER format for faster UI updates."""
        question = question.strip()
        if len(question.split()) < 2:
            return

        cache_key = question.lower()
        if cache_key in self.cache:
            cached = self.cache[cache_key]
            yield f"ANSWER: {cached.get('answer') or ''}\n"
            yield f"ANSWER_UZBEK: {cached.get('answer_uzbek') or ''}\n"
            yield f"QUESTION_UZBEK: {cached.get('uzbek') or ''}"
            return

        prompt = STREAM_PROMPT + self._memory_context()
        last_error: Exception | None = None

        for model in self._model_order():
            try:
                full_text = ""
                for chunk in self._stream_chat_completion(model, prompt, question):
                    full_text += chunk
                    yield chunk

                result = self._parse_stream_text(full_text)
                self._remember(question, result)
                self._cache(cache_key, result)
                return
            except Exception as exc:
                last_error = exc

        yield (
            f"ANSWER: Error: {str(last_error)[:80] if last_error else 'OpenAI error'}\n"
            "ANSWER_UZBEK:\nQUESTION_UZBEK:"
        )

    def _model_order(self) -> list[str]:
        if self.model == self.fallback_model:
            return [self.model]
        return [self.model, self.fallback_model]

    def _memory_context(self) -> str:
        if not self.memory:
            return ""

        lines = ["\nRECENT CONTEXT:"]
        for item in self.memory[-4:]:
            lines.append(f"Q: {item['q']}")
            lines.append(f"A: {item['a']}")
        return "\n".join(lines) + "\n"

    def _call_chat_completion(
        self,
        model: str,
        system_prompt: str,
        question: str,
    ) -> dict[str, Any]:
        base_payload: dict[str, Any] = {
            "model": model,
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": question},
            ],
            "response_format": {"type": "json_object"},
        }

        variants = [
            {
                "max_completion_tokens": self.max_tokens,
                "reasoning_effort": self.reasoning_effort,
            },
            {
                "max_tokens": self.max_tokens,
                "reasoning_effort": self.reasoning_effort,
            },
            {"max_completion_tokens": self.max_tokens, "temperature": self.temperature},
            {"max_tokens": self.max_tokens, "temperature": self.temperature},
            {"max_completion_tokens": self.max_tokens},
            {"max_tokens": self.max_tokens},
        ]
        retry_markers = (
            "max_tokens",
            "max_completion_tokens",
            "temperature",
            "reasoning_effort",
            "unsupported parameter",
            "invalid parameter",
            "not supported",
        )

        last_error: Exception | None = None
        for variant in variants:
            try:
                response = self.client.chat.completions.create(
                    **base_payload,
                    **variant,
                )
                content = response.choices[0].message.content or "{}"
                return json.loads(content)
            except Exception as exc:
                last_error = exc
                message = str(exc).lower()
                if not any(marker in message for marker in retry_markers):
                    raise

        raise last_error or RuntimeError("OpenAI request failed")

    def _stream_chat_completion(
        self,
        model: str,
        system_prompt: str,
        question: str,
    ) -> Iterator[str]:
        base_payload: dict[str, Any] = {
            "model": model,
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": question},
            ],
            "stream": True,
        }

        variants = [
            {
                "max_completion_tokens": self.max_tokens,
                "reasoning_effort": self.reasoning_effort,
            },
            {
                "max_tokens": self.max_tokens,
                "reasoning_effort": self.reasoning_effort,
            },
            {"max_completion_tokens": self.max_tokens, "temperature": self.temperature},
            {"max_tokens": self.max_tokens, "temperature": self.temperature},
            {"max_completion_tokens": self.max_tokens},
            {"max_tokens": self.max_tokens},
        ]
        retry_markers = (
            "max_tokens",
            "max_completion_tokens",
            "temperature",
            "reasoning_effort",
            "unsupported parameter",
            "invalid parameter",
            "not supported",
        )

        last_error: Exception | None = None
        for variant in variants:
            try:
                stream = self.client.chat.completions.create(
                    **base_payload,
                    **variant,
                )
                for event in stream:
                    delta = event.choices[0].delta.content
                    if delta:
                        yield delta
                return
            except Exception as exc:
                last_error = exc
                message = str(exc).lower()
                if not any(marker in message for marker in retry_markers):
                    raise

        raise last_error or RuntimeError("OpenAI stream failed")

    def _normalize_result(self, result: dict[str, Any]) -> dict[str, str | None]:
        uzbek = result.get("uzbek")
        answer = result.get("answer")
        answer_uzbek = result.get("answer_uzbek")

        return {
            "uzbek": uzbek.strip() if isinstance(uzbek, str) and uzbek.strip() else None,
            "answer": answer.strip()
            if isinstance(answer, str) and answer.strip()
            else None,
            "answer_uzbek": answer_uzbek.strip()
            if isinstance(answer_uzbek, str) and answer_uzbek.strip()
            else None,
        }

    def _remember(self, question: str, result: dict[str, str | None]) -> None:
        answer = result.get("answer")
        if not answer:
            return

        self.memory.append({"q": question, "a": answer})
        if len(self.memory) > 5:
            self.memory.pop(0)

    def _cache(self, key: str, result: dict[str, str | None]) -> None:
        if len(self.cache) > 30:
            oldest_key = next(iter(self.cache))
            self.cache.pop(oldest_key, None)
        self.cache[key] = result

    def _parse_stream_text(self, text: str) -> dict[str, str | None]:
        text = text.strip()

        try:
            return self._normalize_result(json.loads(text))
        except Exception:
            pass

        uzbek = None
        answer = None
        answer_uzbek = None

        answer_match = re.search(
            r"ANSWER:\s*(.*?)(?:\n\s*ANSWER_UZBEK:|\n\s*QUESTION_UZBEK:|\Z)",
            text,
            flags=re.IGNORECASE | re.DOTALL,
        )
        answer_uzbek_match = re.search(
            r"ANSWER_UZBEK:\s*(.*?)(?:\n\s*QUESTION_UZBEK:|\Z)",
            text,
            flags=re.IGNORECASE | re.DOTALL,
        )
        uzbek_match = re.search(
            r"QUESTION_UZBEK:\s*(.*)\Z",
            text,
            flags=re.IGNORECASE | re.DOTALL,
        )

        if uzbek_match:
            uzbek = uzbek_match.group(1).strip() or None
        if answer_match:
            answer = answer_match.group(1).strip() or None
        if answer_uzbek_match:
            answer_uzbek = answer_uzbek_match.group(1).strip() or None

        return {"uzbek": uzbek, "answer": answer, "answer_uzbek": answer_uzbek}
