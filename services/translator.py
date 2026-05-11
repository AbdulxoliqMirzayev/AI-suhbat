from __future__ import annotations

import os

from openai import AsyncOpenAI


class Translator:
    def __init__(self) -> None:
        self.client = AsyncOpenAI(
            api_key=os.getenv("OPENAI_API_KEY") or "missing-api-key",
            timeout=20,
        )
        self.model = os.getenv("OPENAI_MODEL", "gpt-5.5")
        self.fallback_models = [
            model.strip()
            for model in os.getenv("OPENAI_FALLBACK_MODELS", "gpt-4o,gpt-4o-mini").split(",")
            if model.strip()
        ]

    async def question_to_uzbek(self, question: str) -> str:
        messages = [
            {
                "role": "system",
                "content": (
                    "Translate interview questions to Uzbek. Return only one "
                    "short natural Uzbek sentence."
                ),
            },
            {"role": "user", "content": question},
        ]

        for model in [self.model, *self.fallback_models]:
            for variant in (
                {"max_completion_tokens": 90, "reasoning_effort": "low"},
                {"max_tokens": 90},
            ):
                try:
                    response = await self.client.chat.completions.create(
                        model=model,
                        messages=messages,
                        **variant,
                    )
                    text = (response.choices[0].message.content or "").strip()
                    if text:
                        return text
                except Exception:
                    continue

        return "Savol tarjimasi tayyorlanmoqda."
