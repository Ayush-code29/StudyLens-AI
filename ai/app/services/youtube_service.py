import json
import logging
import math
import re

from pathlib import Path
from tempfile import TemporaryDirectory
from urllib.parse import urlparse, parse_qs
from functools import lru_cache

import httpx
import yt_dlp
from youtube_transcript_api import YouTubeTranscriptApi

from app.core.config import settings
from app.core.gemini import generate_text, generate_json
from app.core.prompts import (
    EDUCATIONAL_CLASSIFIER_PROMPT,
    VIDEO_NOTES_PROMPT,
    YOUTUBE_RAG_SYSTEM_PROMPT,
)
from app.core.storage import (
    save_asset,
    save_units,
    get_asset,
    get_units,
    delete_asset,
)
from app.core.vector_store import (
    index_documents,
    search_documents,
    delete_collection,
)


logger = logging.getLogger("studylens.ai.youtube")


def _extract_video_id(url: str) -> str:
    parsed = urlparse(url)

    if parsed.scheme not in ("https", "http"):
        raise ValueError("Invalid YouTube URL.")

    host = (parsed.hostname or "").lower()

    allowed_hosts = {
        "youtube.com",
        "www.youtube.com",
        "m.youtube.com",
        "youtu.be",
        "www.youtube-nocookie.com",
    }

    if host not in allowed_hosts:
        raise ValueError("Please provide a valid YouTube URL.")

    if host == "youtu.be":
        video_id = parsed.path.strip("/")
    elif parsed.path == "/watch":
        video_id = parse_qs(parsed.query).get("v", [""])[0]
    else:
        parts = parsed.path.strip("/").split("/")
        video_id = parts[1] if len(parts) > 1 else ""

    if not re.fullmatch(r"[a-zA-Z0-9_-]{11}", video_id or ""):
        raise ValueError("Invalid YouTube video ID.")

    return video_id


def _check_duration(seconds: float):
    if seconds > settings.MAX_VIDEO_DURATION_MINUTES * 60:
        raise ValueError("Video exceeds the maximum allowed duration.")


def _fetch_captions(video_id: str) -> list[dict]:
    """Fast path: use YouTube's own captions (seconds, not minutes)."""
    try:
        tracks = list(YouTubeTranscriptApi().list(video_id))

        if not tracks:
            return []

        # Prefer human-written, then English/Hindi.
        tracks.sort(key=lambda t: (
            t.is_generated,
            t.language_code.split("-")[0] not in ("en", "hi"),
        ))

        return [
            {
                "start": round(item.start, 2),
                "end": round(item.start + item.duration, 2),
                "text": " ".join(item.text.split()),
            }
            for item in tracks[0].fetch()
            if item.text.strip()
        ]

    except Exception as error:
        logger.warning("Captions unavailable (%s), using Whisper.", error)
        return []


def _fetch_title(url: str) -> str:
    try:
        response = httpx.get(
            "https://www.youtube.com/oembed",
            params={"url": url, "format": "json"},
            timeout=15,
        )
        response.raise_for_status()
        return response.json().get("title") or "YouTube Lecture"
    except Exception:
        return "YouTube Lecture"


@lru_cache
def get_whisper_model():
    # Imported lazily: only needed for videos without captions.
    from faster_whisper import WhisperModel

    return WhisperModel(
        settings.WHISPER_MODEL,
        device=settings.WHISPER_DEVICE,
        compute_type=settings.WHISPER_COMPUTE_TYPE,
    )


def _download_audio(url: str, directory: str):
    options = {
        "format": "bestaudio/best",
        "outtmpl": str(Path(directory) / "source.%(ext)s"),
        "noplaylist": True,
        "quiet": True,
        "no_warnings": True,
        "max_filesize": settings.MAX_VIDEO_SIZE_MB * 1024 * 1024,
        "extractor_retries": 2,
        "socket_timeout": 30,
    }

    if settings.YOUTUBE_COOKIES_FILE:
        options["cookiefile"] = settings.YOUTUBE_COOKIES_FILE

    try:
        with yt_dlp.YoutubeDL(options) as ydl:
            info = ydl.extract_info(url, download=False)
            _check_duration(info.get("duration") or 0)
            info = ydl.extract_info(url, download=True)

    except yt_dlp.utils.DownloadError as error:
        logger.warning("yt-dlp failed: %s", error)
        raise ValueError(
            "This video has no readable captions and its audio could not be "
            f"downloaded: {str(error)[:300]}"
        ) from error

    files = [p for p in Path(directory).glob("source.*") if p.suffix != ".part"]

    if not files:
        raise ValueError("Audio download failed (the file may be too large).")

    return files[0], info.get("duration") or 0


def _transcribe(url: str):
    with TemporaryDirectory(
        prefix="studylens_",
        dir=settings.TEMP_DIR,
    ) as directory:
        source, duration = _download_audio(url, directory)

        # faster-whisper decodes the audio itself, so no FFmpeg step.
        segments, _ = get_whisper_model().transcribe(
            str(source),
            beam_size=3,
            vad_filter=True,
            condition_on_previous_text=False,
        )

        return [
            {
                "start": round(item.start, 2),
                "end": round(item.end, 2),
                "text": item.text.strip(),
            }
            for item in segments
            if item.text.strip()
        ], duration


def _merge_segments(segments: list[dict], limit: int):
    """Join tiny caption lines into larger searchable passages."""
    merged = []

    for item in segments:
        if merged and len(merged[-1]["text"]) + len(item["text"]) < limit:
            merged[-1]["text"] += " " + item["text"]
            merged[-1]["end"] = item["end"]
        else:
            merged.append(dict(item))

    return merged


def _format_time(seconds: float):
    total = max(0, int(seconds))

    hours = total // 3600
    minutes = (total % 3600) // 60
    secs = total % 60

    if hours:
        return f"{hours:02}:{minutes:02}:{secs:02}"

    return f"{minutes:02}:{secs:02}"


def _format_transcript(segments: list[dict]):
    return "\n".join(
        f"[{_format_time(item['start'])}] {item['text']}"
        for item in segments
    )


def _validate_educational_content(transcript: str):
    sample = transcript[:18000]

    if len(sample.strip()) < 100:
        raise ValueError(
            "Not enough speech was detected to process this video."
        )

    raw = generate_json(
        prompt=f"""
Classify this video transcript.

TRANSCRIPT:
{sample}
""",
        system_instruction=EDUCATIONAL_CLASSIFIER_PROMPT,
    )

    try:
        result = json.loads(raw)
    except json.JSONDecodeError as error:
        raise RuntimeError(
            "Could not validate the video content."
        ) from error

    if not result.get("is_educational", False):
        raise ValueError(
            "This video does not appear to be educational. "
            "Please upload a valid study-related video."
        )

    return result.get("reason", "Educational content detected.")


def _create_video_units(
    asset_id: str,
    segments: list[dict],
    duration_seconds: int,
):
    interval = settings.VIDEO_NOTES_INTERVAL_MINUTES * 60

    total_units = math.ceil(duration_seconds / interval)

    units = []

    for index in range(total_units):
        start = index * interval
        end = min((index + 1) * interval, duration_seconds)

        selected = [
            item for item in segments
            if item["start"] >= start and item["start"] < end
        ]

        content = "\n".join(
            f"[{_format_time(item['start'])}] {item['text']}"
            for item in selected
        )

        units.append({
            "unit_index": index,
            "start_value": start,
            "end_value": end,
            "content": content,
        })

    return units


def process_youtube(asset_id: str, url: str):
    video_id = _extract_video_id(url)
    title = _fetch_title(url)

    segments = _fetch_captions(video_id)

    if segments:
        duration = segments[-1]["end"]
    else:
        segments, duration = _transcribe(url)

    if not segments:
        raise ValueError("No useful speech was detected.")

    actual_duration = int(math.ceil(max(duration, segments[-1]["end"])))
    _check_duration(actual_duration)

    transcript = _format_transcript(segments)

    _validate_educational_content(transcript)

    passages = _merge_segments(segments, 900)

    vector_documents = [
        {
            "id": f"video_{index}",
            "text": passage["text"],
            "metadata": {
                "asset_id": asset_id,
                "source_type": "youtube",
                "start_seconds": passage["start"],
                "end_seconds": passage["end"],
                "chunk_index": index,
            },
        }
        for index, passage in enumerate(passages)
    ]

    try:
        index_documents(asset_id, vector_documents)

        # Map-reduce summary (about 20k characters per request).
        partial_summaries = []

        for batch in _merge_segments(
            [
                {**p, "text": f"[{_format_time(p['start'])}] {p['text']}"}
                for p in passages
            ],
            20000,
        ):
            partial_summaries.append(generate_text(
                prompt=f"""
Create a faithful study summary of this lecture segment.

Preserve important definitions, explanations, examples and formulas.
Do not invent information.

TRANSCRIPT:
{batch['text']}
""",
                temperature=0.2,
                max_output_tokens=8192,
            ))

        summary = generate_text(
            prompt="""
Combine these partial lecture summaries into one coherent,
well-structured overview for a student.

Avoid repetition and preserve important concepts.

PARTIAL SUMMARIES:
""" + "\n\n".join(partial_summaries),
            temperature=0.2,
            max_output_tokens=8192,
        )

        units = _create_video_units(asset_id, segments, actual_duration)

        metadata = {
            "durationSeconds": actual_duration,
            "durationMinutes": round(actual_duration / 60, 2),
            "transcriptSegments": len(segments),
            "indexedChunks": len(vector_documents),
            "educational": True,
        }

        # The parent row must be saved BEFORE its units (foreign key).
        save_asset(
            asset_id=asset_id,
            asset_type="youtube",
            title=title[:255],
            total_units=len(units),
            unit_label="15-minute interval",
            summary=summary,
            metadata=metadata,
        )

        save_units(asset_id, units)

    except Exception:
        delete_collection(asset_id)
        delete_asset(asset_id)
        raise

    return {
        "title": title[:255],
        "transcript": transcript,
        "summary": summary,
        "metadata": metadata,
    }


def prepare_video_answer(
    asset_id: str,
    question: str,
    history: list[dict] | None = None,
):
    """Retrieve context and return (generation arguments, sources)."""
    asset = get_asset(asset_id)

    if not asset or asset["asset_type"] != "youtube":
        raise ValueError("YouTube asset not found. Please add the link again.")

    matches = search_documents(asset_id, question)

    context = "\n\n".join(
        f"[{_format_time(item['metadata']['start_seconds'])}] {item['text']}"
        for item in matches
    )

    history_text = "\n".join(
        f"{item.get('role', 'user')}: "
        f"{str(item.get('content', ''))[:2000]}"
        for item in (history or [])[-6:]
    )

    prompt = f"""
STUDENT CONVERSATION:
{history_text or "No previous conversation."}

QUESTION:
{question}

LECTURE OVERVIEW (summary of the whole video):
{asset.get("summary") or "Not available."}

RETRIEVED VIDEO TRANSCRIPT:
{context or "No closely matching passages."}

Answer using only the overview and transcript above.
Mention relevant timestamps when available.
"""

    times = []

    for item in matches:
        timestamp = item["metadata"].get("start_seconds")

        if timestamp is not None and timestamp not in times:
            times.append(timestamp)

    return (
        {
            "prompt": prompt,
            "system_instruction": YOUTUBE_RAG_SYSTEM_PROMPT,
            "temperature": 0.1,
            "max_output_tokens": 8192,
        },
        [
            {"timestampSeconds": t, "timestamp": _format_time(t)}
            for t in times
        ],
    )


def generate_video_notes(
    asset_id: str,
    start_index: int = 0,
    requirements: str = "",
):
    asset = get_asset(asset_id)

    if not asset or asset["asset_type"] != "youtube":
        raise ValueError("YouTube asset not found.")

    if start_index < 0 or start_index >= asset["total_units"]:
        raise ValueError("No more video segments available.")

    units = get_units(asset_id, start_index, 1)

    if not units:
        raise ValueError("No video transcript available.")

    unit = units[0]

    if not unit["content"].strip():
        return {
            "notes": "No speech was detected in this time interval.",
            "range": {
                "start": _format_time(unit["start_value"]),
                "end": _format_time(unit["end_value"]),
            },
            "nextStartIndex": start_index + 1,
            "hasMore": start_index + 1 < asset["total_units"],
        }

    notes = generate_text(
        prompt=f"""
STUDENT REQUIREMENTS:
{requirements or "Explain in easy, structured language."}

VIDEO INTERVAL:
{_format_time(unit['start_value'])}
to
{_format_time(unit['end_value'])}

TRANSCRIPT:
{unit['content']}

Create notes for this interval only.
""",
        system_instruction=VIDEO_NOTES_PROMPT,
        temperature=0.25,
        max_output_tokens=8192,
    )

    next_index = start_index + 1

    return {
        "notes": notes,
        "range": {
            "start": _format_time(unit["start_value"]),
            "end": _format_time(unit["end_value"]),
        },
        "nextStartIndex": next_index,
        "hasMore": next_index < asset["total_units"],
        "totalIntervals": asset["total_units"],
    }