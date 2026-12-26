
import re
import uuid
from pathlib import Path
from urllib.parse import urlparse

import pymupdf as fitz
import httpx

from app.core.config import settings
from app.core.gemini import generate_text
from app.core.prompts import (
    PDF_RAG_SYSTEM_PROMPT,
    PDF_NOTES_PROMPT,
)
from app.core.storage import (
    save_asset,
    save_units,
    get_asset,
    get_units,
    save_unit_notes,
    delete_asset,
)
from app.core.vector_store import (
    index_documents,
    search_documents,
    delete_collection,
)


def _validate_pdf_url(url: str):
    parsed = urlparse(url)

    if parsed.scheme != "https":
        raise ValueError("PDF URL must use HTTPS.")

    host = (parsed.hostname or "").lower()

    if not (
        host == "cloudinary.com"
        or host.endswith(".cloudinary.com")
    ):
        raise ValueError("Unsupported PDF storage URL.")


def _download_pdf(url: str) -> Path:
    _validate_pdf_url(url)

    target = Path(settings.TEMP_DIR) / f"{uuid.uuid4()}.pdf"
    max_bytes = settings.MAX_PDF_SIZE_MB * 1024 * 1024

    total = 0

    try:
        with httpx.stream(
            "GET",
            url,
            follow_redirects=True,
            timeout=120,
        ) as response:
            if response.status_code in (401, 403):
                raise ValueError(
                    "Cloudinary blocked the PDF download. Enable 'Allow "
                    "delivery of PDF and ZIP files' in Cloudinary Settings > "
                    "Security, then upload the PDF again."
                )

            response.raise_for_status()

            with target.open("wb") as file:
                for chunk in response.iter_bytes(1024 * 1024):
                    total += len(chunk)

                    if total > max_bytes:
                        raise ValueError(
                            "PDF exceeds the maximum allowed size."
                        )

                    file.write(chunk)

        if total == 0:
            raise ValueError("Downloaded PDF is empty.")

        with target.open("rb") as file:
            if b"%PDF-" not in file.read(1024):
                raise ValueError("Invalid PDF file.")

    except Exception:
        target.unlink(missing_ok=True)
        raise

    return target


def _split_text(text: str, chunk_size: int, overlap: int):
    text = re.sub(r"\s+", " ", text).strip()

    if not text:
        return []

    chunks = []
    start = 0

    while start < len(text):
        end = min(start + chunk_size, len(text))

        # Prefer breaking at a sentence or word boundary.
        if end < len(text):
            boundary = max(
                text.rfind(". ", start, end),
                text.rfind("? ", start, end),
                text.rfind("! ", start, end),
                text.rfind(" ", start, end),
            )

            if boundary > start + chunk_size // 2:
                end = boundary + 1

        piece = text[start:end].strip()

        if piece:
            chunks.append(piece)

        if end >= len(text):
            break

        start = max(end - overlap, start + 1)

    return chunks


def _batch_text(parts: list[str], limit: int):
    batch, size = [], 0

    for part in parts:
        if batch and size + len(part) > limit:
            yield "\n\n".join(batch)
            batch, size = [], 0

        batch.append(part)
        size += len(part)

    if batch:
        yield "\n\n".join(batch)


def _extract_pdf(pdf_path: Path):
    document = fitz.open(pdf_path)

    if document.is_encrypted:
        document.close()
        raise ValueError("Password-protected PDFs are not supported.")

    page_count = len(document)

    if page_count < 1:
        document.close()
        raise ValueError("PDF has no pages.")

    if page_count > settings.MAX_PDF_PAGES:
        document.close()
        raise ValueError(
            f"PDF cannot contain more than "
            f"{settings.MAX_PDF_PAGES} pages."
        )

    pages = []

    try:
        for index, page in enumerate(document):
            text = page.get_text("text").strip()

            if text:
                pages.append({
                    "page": index + 1,
                    "content": text,
                })
    finally:
        document.close()

    if not pages:
        raise ValueError(
            "No readable text found. Scanned PDFs require OCR."
        )

    return page_count, pages


def process_pdf(asset_id: str, pdf_url: str):
    pdf_path = _download_pdf(pdf_url)

    try:
        page_count, pages = _extract_pdf(pdf_path)

        vector_documents = []
        units = []
        full_text = []

        chunk_index = 0

        for page in pages:
            page_number = page["page"]
            page_text = page["content"]

            full_text.append(
                f"[Page {page_number}]\n{page_text}"
            )

            units.append({
                "unit_index": page_number - 1,
                "start_value": page_number,
                "end_value": page_number,
                "content": page_text,
            })

            chunks = _split_text(
                page_text,
                settings.PDF_CHUNK_SIZE,
                settings.PDF_CHUNK_OVERLAP,
            )

            for chunk in chunks:
                vector_documents.append({
                    "id": f"p{page_number}_c{chunk_index}",
                    "text": chunk,
                    "metadata": {
                        "asset_id": asset_id,
                        "source_type": "pdf",
                        "page": page_number,
                        "chunk_index": chunk_index,
                    },
                })

                chunk_index += 1

        index_documents(asset_id, vector_documents)

        # A hierarchical map-reduce summary keeps individual prompts
        # within a manageable context size.
        partial_summaries = []

        for context in _batch_text(full_text, 24000):
            partial_summaries.append(generate_text(
                prompt=f"""
Create a faithful summary of the following PDF excerpts.

Preserve important concepts, definitions, examples and formulas.
Do not add outside knowledge.

CONTENT:
{context}
""",
                temperature=0.2,
                max_output_tokens=8192,
            ))

        summary = generate_text(
            prompt="""
Combine the following partial PDF summaries into one coherent
overview. Preserve the important ideas and avoid repetition.

PARTIAL SUMMARIES:
""" + "\n\n".join(partial_summaries),
            temperature=0.2,
            max_output_tokens=8192,
        )

        title = generate_text(
            prompt=(
                "Generate a concise title for this PDF. "
                "Return only the title, maximum 12 words.\n\n"
                + summary[:5000]
            ),
            temperature=0.2,
            max_output_tokens=2048,
        )

        save_asset(
            asset_id=asset_id,
            asset_type="pdf",
            title=title[:255],
            total_units=page_count,
            unit_label="page",
            summary=summary,
            metadata={
                "pageCount": page_count,
                "indexedChunks": len(vector_documents),
                "isSearchable": True,
            },
        )

        save_units(asset_id, units)

        return {
            "title": title[:255],
            "extractedText": "\n\n".join(full_text),
            "summary": summary,
            "metadata": {
                "pageCount": page_count,
                "indexedChunks": len(vector_documents),
                "isSearchable": True,
            },
        }

    except Exception:
        delete_collection(asset_id)
        delete_asset(asset_id)
        raise

    finally:
        pdf_path.unlink(missing_ok=True)


def prepare_pdf_answer(
    asset_id: str,
    question: str,
    history: list[dict] | None = None,
):
    """Retrieve context and return (generation arguments, sources)."""
    asset = get_asset(asset_id)

    if not asset or asset["asset_type"] != "pdf":
        raise ValueError("PDF asset not found. Please upload it again.")

    matches = search_documents(asset_id, question)

    context = "\n\n".join(
        f"[PDF Page {match['metadata'].get('page', '?')}]\n{match['text']}"
        for match in matches
    )

    history_text = "\n".join(
        f"{item.get('role', 'user')}: "
        f"{str(item.get('content', ''))[:2000]}"
        for item in (history or [])[-6:]
    )

    # The overview lets requests like "summarize my document" work,
    # which similarity search alone cannot answer well.
    prompt = f"""
STUDENT CONVERSATION:
{history_text or "No previous conversation."}

QUESTION:
{question}

DOCUMENT OVERVIEW (summary of the whole PDF):
{asset.get("summary") or "Not available."}

RETRIEVED PDF CONTEXT:
{context or "No closely matching passages."}

Answer the question using only the overview and context above.
If they do not support an answer, use the required fallback.
Mention relevant page numbers when they are available.
"""

    pages = []

    for match in matches:
        page = match["metadata"].get("page")

        if page is not None and page not in pages:
            pages.append(page)

    return (
        {
            "prompt": prompt,
            "system_instruction": PDF_RAG_SYSTEM_PROMPT,
            "temperature": 0.1,
            "max_output_tokens": 8192,
        },
        [{"page": page} for page in pages],
    )


def generate_pdf_notes(
    asset_id: str,
    start_index: int = 0,
    page_batch_size: int | None = None,
    requirements: str = "",
):
    asset = get_asset(asset_id)

    if not asset or asset["asset_type"] != "pdf":
        raise ValueError("PDF asset not found.")

    if start_index < 0 or start_index >= asset["total_units"]:
        raise ValueError("No more PDF pages available.")

    batch_size = min(
        page_batch_size or settings.PDF_NOTES_PAGE_BATCH,
        15,
    )

    units = get_units(asset_id, start_index, batch_size)

    if not units:
        raise ValueError("No PDF pages available in this range.")

    first_page = int(units[0]["start_value"])
    last_page = int(units[-1]["end_value"])

    content = "\n\n".join(
        f"[Page {unit['start_value']}]\n{unit['content']}"
        for unit in units
    )

    notes = generate_text(
        prompt=f"""
STUDENT REQUIREMENTS:
{requirements or "Explain in easy, structured language."}

PDF PAGE RANGE:
{first_page} to {last_page}

PDF CONTENT:
{content}

Create notes for this range only.
""",
        system_instruction=PDF_NOTES_PROMPT,
        temperature=0.25,
        max_output_tokens=8192,
    )

    for unit in units:
        save_unit_notes(
            asset_id,
            unit["unit_index"],
            notes if len(units) == 1 else "",
        )

    next_index = start_index + len(units)

    return {
        "notes": notes,
        "range": {
            "startPage": first_page,
            "endPage": last_page,
        },
        "nextStartIndex": next_index,
        "hasMore": next_index < asset["total_units"],
        "totalPages": asset["total_units"],
    }