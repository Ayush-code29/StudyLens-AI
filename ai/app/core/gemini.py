
import logging
import time
from functools import lru_cache
from typing import Iterator, Optional

from google import genai
from google.genai import errors, types

from app.core.config import settings


logger = logging.getLogger("studylens.ai.gemini")

# Rate limits and temporary overloads are worth retrying.
RETRY_CODES = {429, 500, 503}
RETRY_DELAYS = (2, 6, 20, 45)


def _with_retry(call):
    for delay in RETRY_DELAYS:
        try:
            return call()
        except errors.APIError as error:
            if error.code not in RETRY_CODES:
                raise
            logger.warning("Gemini %s, retrying in %ss", error.code, delay)
            time.sleep(delay)
    return call()


def _config(system_instruction, temperature, max_output_tokens):
    return types.GenerateContentConfig(
        system_instruction=system_instruction,
        temperature=(
            temperature
            if temperature is not None
            else settings.GEMINI_TEMPERATURE
        ),
        max_output_tokens=(
            max_output_tokens or settings.GEMINI_MAX_OUTPUT_TOKENS
        ),
    )


@lru_cache
def get_gemini_client():
    if not settings.GEMINI_API_KEY:
        raise RuntimeError("GEMINI_API_KEY is missing.")

    return genai.Client(api_key=settings.GEMINI_API_KEY)


def generate_text(
    prompt: str,
    system_instruction: Optional[str] = None,
    temperature: Optional[float] = None,
    max_output_tokens: Optional[int] = None,
) -> str:
    client = get_gemini_client()

    response = _with_retry(lambda: client.models.generate_content(
        model=settings.GEMINI_MODEL,
        contents=prompt,
        config=_config(system_instruction, temperature, max_output_tokens),
    ))

    result = response.text

    if not result or not result.strip():
        raise RuntimeError("Gemini returned an empty response.")

    return result.strip()


def stream_text(
    prompt: str,
    system_instruction: Optional[str] = None,
    temperature: Optional[float] = None,
    max_output_tokens: Optional[int] = None,
) -> Iterator[str]:
    client = get_gemini_client()

    def open_stream():
        # The request is only sent when the first chunk is read,
        # so read it here to make rate limits retryable.
        stream = iter(client.models.generate_content_stream(
            model=settings.GEMINI_MODEL,
            contents=prompt,
            config=_config(
                system_instruction, temperature, max_output_tokens
            ),
        ))
        return next(stream, None), stream

    first, stream = _with_retry(open_stream)
    produced = False

    if first is not None and first.text:
        produced = True
        yield first.text

    for chunk in stream:
        if chunk.text:
            produced = True
            yield chunk.text

    if not produced:
        raise RuntimeError("Gemini returned an empty response.")


def generate_json(prompt: str, system_instruction: str) -> str:
    client = get_gemini_client()

    response = _with_retry(lambda: client.models.generate_content(
        model=settings.GEMINI_MODEL,
        contents=prompt,
        config=types.GenerateContentConfig(
            system_instruction=system_instruction,
            temperature=0.1,
            max_output_tokens=4096,
            response_mime_type="application/json",
        ),
    ))

    if not response.text:
        raise RuntimeError("Gemini returned an empty JSON response.")

    return response.text.strip()


def embed_texts(
    texts: list[str],
    task_type: str = "RETRIEVAL_DOCUMENT",
) -> list[list[float]]:
    if not texts:
        return []

    client = get_gemini_client()
    all_embeddings = []

    # Keep batches small to avoid oversized embedding requests.
    for start in range(0, len(texts), 32):
        batch = texts[start:start + 32]

        response = _with_retry(lambda: client.models.embed_content(
            model=settings.GEMINI_EMBEDDING_MODEL,
            contents=batch,
            config=types.EmbedContentConfig(
                task_type=task_type,
                output_dimensionality=settings.GEMINI_EMBEDDING_DIMENSIONS,
            ),
        ))

        if not response.embeddings:
            raise RuntimeError("Gemini returned no embeddings.")

        for item in response.embeddings:
            all_embeddings.append(item.values)

    if len(all_embeddings) != len(texts):
        raise RuntimeError("Embedding count does not match input count.")

    return all_embeddings