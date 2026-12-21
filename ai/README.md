
# StudyLens AI Service

FastAPI microservice for StudyLens.

## Features

- Adaptive Study AI using Google Gemini
- PDF extraction and page-aware chunking
- Gemini embeddings
- ChromaDB vector search
- PDF-grounded RAG
- Sequential PDF notes
- YouTube audio processing
- Faster-Whisper transcription
- Timestamped lecture transcripts
- Educational content validation
- Sequential YouTube notes
- Internal API authentication
- SQLite processing state

## Requirements

- Python 3.12 recommended
- FFmpeg
- Google Gemini API key
- Internet connection for Gemini and authorized video processing

## Installation

Create and activate a virtual environment if desired.
The project does not require one, but using one is recommended.

Install dependencies:

    py -3.12 -m pip install -r requirements.txt

Create your .env file from .env.example.

Add:

    GEMINI_API_KEY=your_key
    INTERNAL_API_KEY=your_internal_key

Ensure FFmpeg is available:

    ffmpeg -version

## Start the service

Run from the ai directory:

    py -3.12 -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload

Health check:

    http://localhost:8000/health

Swagger documentation:

    http://localhost:8000/docs

## API endpoints

All API endpoints except /health require:

    x-internal-api-key: YOUR_INTERNAL_API_KEY

### Study AI

POST /api/v1/study/chat

    {
      "message": "Explain Redis Pub/Sub in detail using Hinglish.",
      "history": [],
      "language": "hinglish"
    }

### PDF processing

POST /api/v1/pdf/process

    {
      "assetId": "YOUR_ASSET_UUID",
      "pdfUrl": "YOUR_CLOUDINARY_PDF_URL"
    }

### YouTube processing

POST /api/v1/youtube/process

    {
      "assetId": "YOUR_ASSET_UUID",
      "url": "https://www.youtube.com/watch?v=VIDEO_ID"
    }

### Ask about an asset

POST /api/v1/assets/chat

    {
      "assetId": "YOUR_ASSET_UUID",
      "question": "Explain the main concept.",
      "history": []
    }

### Generate or continue notes

POST /api/v1/assets/continue

    {
      "assetId": "YOUR_ASSET_UUID",
      "startIndex": 0,
      "requirements": "Explain in easy Hinglish."
    }

For PDF:
- startIndex 0 = first page
- startIndex 15 = page 16
- startIndex 30 = page 31

For YouTube:
- startIndex 0 = first 15 minutes
- startIndex 1 = next 15 minutes
- startIndex 2 = next 15 minutes

Use nextStartIndex returned by the API instead of manually
calculating the next position.

## Storage

SQLite:
- Asset processing metadata
- Page and time intervals
- Generated notes

ChromaDB:
- PDF chunks
- YouTube transcript chunks
- Gemini embeddings

Do not delete data/ while users still have active study assets.

## Important

- Never expose GEMINI_API_KEY to the frontend.
- Never expose INTERNAL_API_KEY to the frontend.
- Do not process YouTube content unless you have the necessary rights
  and the processing complies with platform terms.
- Scanned PDFs require an OCR pipeline.
- Local Whisper processing needs sufficient CPU/RAM.
- Production deployment requires persistent storage.
