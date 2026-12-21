
import json
import math
import re
import subprocess
import uuid

from pathlib import Path
from tempfile import TemporaryDirectory
from urllib.parse import urlparse
from functools import lru_cache

from pydub import AudioSegment
from faster_whisper import WhisperModel
import yt_dlp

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
)
from app.core.vector_store import (
    index_documents,
    search_documents,
    delete_collection,
)


def _validate_youtube_url(url: str):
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
    else:
        if parsed.path == "/watch":
            from urllib.parse import parse_qs
            video_id = parse_qs(parsed.query).get("v", [""])[0]
        else:
            parts = parsed.path.strip("/").split("/")
            video_id = parts[1] if len(parts) > 1 else ""

    if not re.fullmatch(r"[a-zA-Z0-9_-]{11}", video_id or ""):
        raise ValueError("Invalid YouTube video ID.")


@lru_cache
def get_whisper_model():
    return WhisperModel(
        settings.WHISPER_MODEL,
        device=settings.WHISPER_DEVICE,
        compute_type=settings.WHISPER_COMPUTE_TYPE,
    )


def _download_audio(url: str, directory: str):
    _validate_youtube_url(url)

    output_template = str(
        Path(directory) / "source.%(ext)s"
    )

    options = {
        "format": "bestaudio/best",
        "outtmpl": output_template,
        "noplaylist": True,
        "quiet": True,
        "no_warnings": True,
        "max_filesize": settings.MAX_VIDEO_SIZE_MB * 1024 * 1024,
        "extractor_retries": 2,
        "socket_timeout": 30,
    }

    try:
        with yt_dlp.YoutubeDL(options) as ydl:
            info = ydl.extract_info(url, download=False)

            duration = int(info.get("duration") or 0)

            if duration <= 0:
                raise ValueError("Unable to determine video duration.")

            max_seconds = (
                settings.MAX_VIDEO_DURATION_MINUTES * 60
            )

            if duration > max_seconds:
                raise ValueError(
                    "Video exceeds the maximum allowed duration."
                )

            downloaded_info = ydl.extract_info(
                url,
                download=True,
            )

            filepath = (
                downloaded_info.get("requested_downloads", [{}])[0]
                .get("filepath")
            )

            if not filepath:
                filepath = ydl.prepare_filename(downloaded_info)

            source = Path(filepath)

            if not source.exists():
                candidates = list(Path(directory).glob("source.*"))

                if not candidates:
                    raise RuntimeError("Audio download failed.")

                source = candidates[0]

            return (
                source,
                downloaded_info.get("title") or "YouTube Lecture",
                duration,
            )

    except yt_dlp.utils.DownloadError as error:
        raise ValueError(
            "Unable to access this video. Check its availability "
            "and ensure you have permission to process its audio."
        ) from error


def _convert_to_wav(source: Path, output: Path):
    command = [
        "ffmpeg",
        "-y",
        "-i", str(source),
        "-vn",
        "-ac", "1",
        "-ar", "16000",
        "-c:a", "pcm_s16le",
        str(output),
    ]

    result = subprocess.run(
        command,
        capture_output=True,
        text=True,
        timeout=1800,
    )

    if result.returncode != 0 or not output.exists():
        raise RuntimeError(
            "Audio conversion failed. Verify FFmpeg installation."
        )


def _chunk_audio(wav_path: Path, directory: str):
    audio = AudioSegment.from_wav(wav_path)

    chunk_ms = settings.AUDIO_CHUNK_MINUTES * 60 * 1000
    chunks = []

    for index, start in enumerate(range(0, len(audio), chunk_ms)):
        end = min(start + chunk_ms, len(audio))

        chunk = audio[start:end]

        chunk_path = Path(directory) / f"chunk_{index}.wav"

        chunk.export(
            chunk_path,
            format="wav",
            parameters=["-ac", "1", "-ar", "16000"],
        )

        chunks.append({
            "path": chunk_path,
            "start_ms": start,
            "end_ms": end,
        })

    return chunks, len(audio)


def _transcribe_chunks(chunks: list[dict]):
    model = get_whisper_model()

    transcript_segments = []

    for chunk in chunks:
        segments, _ = model.transcribe(
            str(chunk["path"]),
            beam_size=3,
            vad_filter=True,
            condition_on_previous_text=False,
        )

        offset = chunk["start_ms"] / 1000

        for segment in segments:
            text = segment.text.strip()

            if not text:
                continue

            transcript_segments.append({
                "start": round(offset + segment.start, 2),
                "end": round(offset + segment.end, 2),
                "text": text,
            })

    return transcript_segments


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
    with TemporaryDirectory(
        prefix="studylens_",
        dir=settings.TEMP_DIR,
    ) as directory:
        source, title, duration = _download_audio(
            url,
            directory,
        )

        wav_path = Path(directory) / "audio_16khz.wav"

        _convert_to_wav(source, wav_path)

        chunks, actual_duration_ms = _chunk_audio(
            wav_path,
            directory,
        )

        segments = _transcribe_chunks(chunks)

        transcript = _format_transcript(segments)

        _validate_educational_content(transcript)

        if not transcript.strip():
            raise ValueError("No useful speech was detected.")

        vector_documents = []

        # Keep transcript context in small searchable pieces.
        for index, segment in enumerate(segments):
            vector_documents.append({
                "id": f"video_{index}",
                "text": segment["text"],
                "metadata": {
                    "asset_id": asset_id,
                    "source_type": "youtube",
                    "start_seconds": segment["start"],
                    "end_seconds": segment["end"],
                    "chunk_index": index,
                },
            })

        index_documents(asset_id, vector_documents)

        actual_duration = max(
            duration,
            int(actual_duration_ms / 1000),
        )

        units = _create_video_units(
            asset_id,
            segments,
            actual_duration,
        )

        save_units(asset_id, units)

        # Map-reduce summary.
        partial_summaries = []

        batch_size = 100

        for start in range(0, len(segments), batch_size):
            batch = segments[start:start + batch_size]

            content = "\n".join(
                f"[{_format_time(item['start'])}] {item['text']}"
                for item in batch
            )

            partial = generate_text(
                prompt=f"""
Create a faithful study summary of this lecture segment.

Preserve important definitions, explanations, examples and formulas.
Do not invent information.

TRANSCRIPT:
{content}
""",
                temperature=0.2,
                max_output_tokens=2500,
            )

            partial_summaries.append(partial)

        summary = generate_text(
            prompt="""
Combine these partial lecture summaries into one coherent,
well-structured overview for a student.

Avoid repetition and preserve important concepts.

PARTIAL SUMMARIES:
""" + "\n\n".join(partial_summaries),
            temperature=0.2,
            max_output_tokens=5000,
        )

        save_asset(
            asset_id=asset_id,
            asset_type="youtube",
            title=title[:255],
            total_units=len(units),
            unit_label="15-minute interval",
            summary=summary,
            metadata={
                "durationSeconds": actual_duration,
                "durationMinutes": round(actual_duration / 60, 2),
                "transcriptSegments": len(segments),
                "indexedChunks": len(vector_documents),
                "educational": True,
            },
        )

        return {
            "title": title[:255],
            "transcript": transcript,
            "summary": summary,
            "metadata": {
                "durationSeconds": actual_duration,
                "durationMinutes": round(actual_duration / 60, 2),
                "transcriptSegments": len(segments),
                "indexedChunks": len(vector_documents),
                "educational": True,
            },
        }


def ask_video_question(
    asset_id: str,
    question: str,
    history: list[dict] | None = None,
):
    asset = get_asset(asset_id)

    if not asset or asset["asset_type"] != "youtube":
        raise ValueError("YouTube asset not found.")

    matches = search_documents(asset_id, question)

    if not matches:
        return {
            "answer": (
                "Sorry, I couldn't find this in the video transcript."
            ),
            "sources": [],
        }

    context = "\n\n".join(
        (
            f"[{_format_time(item['metadata']['start_seconds'])}] "
            f"{item['text']}"
        )
        for item in matches
    )

    history_text = "\n".join(
        f"{item.get('role', 'user')}: "
        f"{str(item.get('content', ''))[:2000]}"
        for item in (history or [])[-6:]
    )

    answer = generate_text(
        prompt=f"""
STUDENT CONVERSATION:
{history_text or "No previous conversation."}

QUESTION:
{question}

RETRIEVED VIDEO TRANSCRIPT:
{context}

Answer using only the transcript context.
Mention relevant timestamps.
""",
        system_instruction=YOUTUBE_RAG_SYSTEM_PROMPT,
        temperature=0.1,
        max_output_tokens=5000,
    )

    sources = []

    for item in matches:
        timestamp = item["metadata"].get("start_seconds")

        if timestamp is not None and timestamp not in sources:
            sources.append(timestamp)

    return {
        "answer": answer,
        "sources": [
            {
                "timestampSeconds": timestamp,
                "timestamp": _format_time(timestamp),
            }
            for timestamp in sources
        ],
    }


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
