
from pathlib import Path
from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    GEMINI_API_KEY: str
    GEMINI_MODEL: str = "gemini-3.8-flash"
    GEMINI_EMBEDDING_MODEL: str = "gemini-embedding-001"
    GEMINI_EMBEDDING_DIMENSIONS: int = 768

    INTERNAL_API_KEY: str

    HOST: str = "0.0.0.0"
    PORT: int = 8000
    ENVIRONMENT: str = "development"

    DATA_DIR: str = "./data"
    TEMP_DIR: str = "./temp"
    CHROMA_DIR: str = "./data/chroma"
    SQLITE_PATH: str = "./data/studylens_ai.db"

    MAX_PDF_PAGES: int = 100
    MAX_PDF_SIZE_MB: int = 20
    PDF_CHUNK_SIZE: int = 1200
    PDF_CHUNK_OVERLAP: int = 180
    PDF_NOTES_PAGE_BATCH: int = 15

    MAX_VIDEO_DURATION_MINUTES: int = 180
    MAX_VIDEO_SIZE_MB: int = 512
    AUDIO_CHUNK_MINUTES: int = 10
    VIDEO_NOTES_INTERVAL_MINUTES: int = 15

    WHISPER_MODEL: str = "small"
    WHISPER_DEVICE: str = "cpu"
    WHISPER_COMPUTE_TYPE: str = "int8"

    # Optional cookies.txt, only needed if YouTube asks to "sign in".
    YOUTUBE_COOKIES_FILE: str = ""

    RETRIEVAL_TOP_K: int = 8
    RETRIEVAL_DISTANCE_THRESHOLD: float = 1.25

    GEMINI_TEMPERATURE: float = 0.3
    GEMINI_MAX_OUTPUT_TOKENS: int = 8192


@lru_cache
def get_settings() -> Settings:
    settings = Settings()

    Path(settings.DATA_DIR).mkdir(parents=True, exist_ok=True)
    Path(settings.TEMP_DIR).mkdir(parents=True, exist_ok=True)
    Path(settings.CHROMA_DIR).mkdir(parents=True, exist_ok=True)

    return settings


settings = get_settings()