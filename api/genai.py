"""FastAPI entrypoint for Savena's internal, signed chat requests."""
import hashlib
import hmac
import os
import time

from fastapi import FastAPI, Header, HTTPException

from savena_ai.schemas.chat import ChatRequest, ChatResponse
from savena_ai.services.chatbot_service import ChatbotService

app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)
bot = ChatbotService()


@app.get("/api/genai")
def health():
    return {
        "intent_model_loaded": bot.intent.model is not None,
        "retrieval": "bm25-tfidf",
        "gemini_configured": bool(os.getenv("GEMINI_API_KEY")),
    }


@app.post("/api/genai", response_model=ChatResponse)
def chat(request: ChatRequest, x_chat_time: str = Header(""), x_chat_signature: str = Header("")):
    secret = os.getenv("JWT_SECRET")
    if not secret or not x_chat_time.isascii() or not x_chat_time.isdigit() or len(x_chat_time) != 13:
        raise HTTPException(401)
    payload = f"savena-chat-v1:{x_chat_time}:{request.message}".encode()
    signature = hmac.new(secret.encode(), payload, hashlib.sha256).hexdigest()
    if abs(time.time() * 1000 - int(x_chat_time)) > 60000 or not hmac.compare_digest(
        signature.encode(), x_chat_signature.encode()
    ):
        raise HTTPException(401)
    return bot.chat(request.message)
