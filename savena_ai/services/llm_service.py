"""Gemini with Savena's retrieved context. Never send raw visitor messages."""
import os
import re
from functools import lru_cache

from savena_ai.core.text import normalize_text


class GeminiService:
    def __init__(self):
        self.client = None
        if os.getenv("GEMINI_API_KEY"):
            from google import genai
            from google.genai import types

            self.client = genai.Client(
                api_key=os.environ["GEMINI_API_KEY"],
                http_options=types.HttpOptions(
                    timeout=15000, retry_options=types.HttpRetryOptions(attempts=1)
                ),
            )

    def generate(self, system_prompt, user_message, context):
        # Only forward words from the clinic's own material, never arbitrary names,
        # account numbers, phone numbers, URLs or contact details.
        vocabulary = set(re.findall(r"[a-z]+", context.lower()))
        vocabulary.update("apa kapan apakah dimana di mana bagaimana bisa berapa siapa ada tidak harus boleh kalau ingin butuh saya bawa cara perlu saja".split())
        terms = [word for word in normalize_text(user_message).split() if word in vocabulary]
        if not self.client or not terms:
            raise RuntimeError("Gemini tidak tersedia")
        return self._answer(system_prompt, " ".join(terms), context), "gemini"

    @lru_cache(maxsize=64)
    def _answer(self, system_prompt, question, context):
        response = self.client.models.generate_content(
            model="gemini-3.8-flash",
            contents=f"Jawab pertanyaan berdasarkan kata kunci berikut: {question}",
            config={
                "system_instruction": (
                    f"{system_prompt}\n\nOFFICIAL RETRIEVED KNOWLEDGE:\n<context>\n{context}\n</context>\n"
                    "Jawab singkat dalam teks biasa tanpa Markdown. Jangan menambahkan tautan."
                ),
                "temperature": 0.2,
                "max_output_tokens": 1024,
                "thinking_config": {"thinking_level": "low"},
            },
        )
        if not response.text or not response.text.strip():
            raise RuntimeError("Respons kosong")
        return response.text.strip()
