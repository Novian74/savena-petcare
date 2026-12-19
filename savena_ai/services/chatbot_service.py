import logging

from savena_ai.core.config import settings
from savena_ai.core.prompt import load_system_prompt
from savena_ai.services.guardrail_service import GuardrailService
from savena_ai.services.intent_service import IntentService
from savena_ai.services.knowledge_service import KnowledgeService
from savena_ai.services.llm_service import GeminiService

logger = logging.getLogger("savena.chatbot")

WHATSAPP = GuardrailService.WHATSAPP


class ChatbotService:
    PRICE_OOS_OVERRIDE = 0.25

    def __init__(self):
        self.guardrail = GuardrailService()
        self.intent = IntentService(settings.INTENT_MODEL_PATH)
        self.knowledge = KnowledgeService([settings.KNOWLEDGE_PATH, settings.FAQ_PATH])
        self.llm = GeminiService()
        self.system_prompt = load_system_prompt()

    def chat(self, message):
        # LAYER 1: INPUT GUARDRAIL (aturan: kosong, panjang, medis, injection, harga)
        input_check = self.guardrail.check_input(message)

        prediction = self.intent.predict(message)
        intent = prediction["intent"]
        confidence = prediction["confidence"]

        if input_check["blocked"]:
            category = input_check["category"]
            if (
                category == "pricing"
                and intent == "di_luar_konteks"
                and confidence >= self.PRICE_OOS_OVERRIDE
            ):
                return self.build_response(
                    self.guardrail.OOS_RESPONSE,
                    "out_of_scope",
                    intent=intent,
                    confidence=confidence,
                )
            return self.build_response(
                input_check["response"],
                category,
                intent=intent if category not in ("empty", "too_long") else None,
                confidence=confidence if category not in ("empty", "too_long") else None,
            )

        # LAYER 2: INTENT (hanya memblokir jika cukup yakin)
        intent_check = self.guardrail.check_intent(intent, confidence, message)

        if intent_check["blocked"]:
            return self.build_response(
                intent_check["response"],
                intent_check["category"],
                intent=intent,
                confidence=confidence,
            )

        # LAYER 3: KNOWLEDGE RETRIEVAL
        context, retrieved = self.knowledge.get_context(message, top_k=3)
        best_score = retrieved[0]["score"] if retrieved else 0.0

        if not context:
            if intent == "di_luar_konteks":
                return self.build_response(
                    self.guardrail.OOS_RESPONSE,
                    "out_of_scope",
                    intent=intent,
                    confidence=confidence,
                    retrieval_score=best_score,
                )
            return self.build_response(
                "Maaf Kak, informasi tersebut belum tersedia dalam informasi "
                "resmi kami. Silakan hubungi WhatsApp Savena Petcare di "
                f"{WHATSAPP} untuk konfirmasi.",
                "knowledge_not_found",
                intent=intent,
                confidence=confidence,
                retrieval_score=best_score,
            )

        # LAYER 4: LLM GENERATION
        try:
            generated, provider = self.llm.generate(
                system_prompt=self.system_prompt,
                user_message=message,
                context=context,
            )
        except Exception as exc:
            logger.warning("Gemini unavailable (%s, %s)", type(exc).__name__, getattr(exc, "code", "-"))
            # Only use an actual FAQ answer, never a prompt or a raw knowledge section.
            faq = next((item for item in retrieved if item["content"].startswith("Q:")
                        and item["score"] >= max(0.26, best_score * 0.85)), None)
            if faq:
                answer = " ".join(faq["content"].split("A:", 1)[1].split())
                return self.build_response(answer, "success", intent=intent, confidence=confidence,
                                           retrieval_score=best_score, provider="faq")
            return self.build_response(
                "Maaf Kak, layanan chatbot sedang mengalami gangguan. "
                f"Silakan hubungi WhatsApp Savena Petcare di {WHATSAPP}.",
                "llm_error",
                intent=intent,
                confidence=confidence,
                retrieval_score=best_score,
            )

        # LAYER 5: OUTPUT VALIDATION
        output_check = self.guardrail.check_output(generated)

        if not output_check["safe"]:
            return self.build_response(
                output_check["response"],
                output_check["category"],
                intent=intent,
                confidence=confidence,
                retrieval_score=best_score,
                provider=provider,
            )

        return self.build_response(
            output_check["response"],
            "success",
            intent=intent,
            confidence=confidence,
            retrieval_score=best_score,
            provider=provider,
        )

    def build_response(
        self,
        answer,
        category,
        intent=None,
        confidence=None,
        retrieval_score=None,
        provider=None,
    ):
        return {
            "answer": answer,
            "status": category,
            "intent": intent,
            "confidence": confidence,
            "retrieval_score": retrieval_score,
            "provider": provider,
        }
