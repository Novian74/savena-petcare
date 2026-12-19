from pydantic import BaseModel, Field

from savena_ai.core.config import settings


class ChatRequest(BaseModel):
    message: str = Field(
        min_length=1,
        max_length=settings.MAX_INPUT_LENGTH,
        description="Pertanyaan pelanggan.",
        examples=["Jam buka klinik hari Senin jam berapa?"],
    )


class ChatResponse(BaseModel):
    answer: str = Field(description="Jawaban chatbot yang siap ditampilkan.")
    status: str = Field(
        description=(
            "success | medical | pricing | prompt_injection | out_of_scope | "
            "low_intent_confidence | knowledge_not_found | llm_error | "
            "output_price_violation | output_medical_violation | empty | too_long"
        )
    )
    intent: str | None = None
    confidence: float | None = None
    retrieval_score: float | None = None
    provider: str | None = Field(
        default=None, description="Sumber jawaban (gemini/faq), jika ada."
    )
