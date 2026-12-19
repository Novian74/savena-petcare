from pathlib import Path

BASE_DIR = Path(__file__).resolve().parents[1]


class Settings:
    INTENT_MODEL_PATH = BASE_DIR / "intent_pipeline.json.gz"
    KNOWLEDGE_PATH = BASE_DIR / "knowledge_base_savena.md"
    FAQ_PATH = BASE_DIR / "faq_savena.md"
    SYSTEM_PROMPT_PATH = BASE_DIR / "system_prompt_savena.md"
    MAX_INPUT_LENGTH = 500
    INTENT_BLOCK_THRESHOLD = 0.50
    MEDICAL_INTENT_THRESHOLD = 0.30
    RAG_CONFIDENCE_THRESHOLD = 0.12


settings = Settings()
