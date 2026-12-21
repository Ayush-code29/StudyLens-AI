
from contextlib import asynccontextmanager

from fastapi import (
    FastAPI,
    Depends,
    HTTPException,
)
from fastapi.concurrency import run_in_threadpool
from pydantic import BaseModel, Field

from app.core.config import settings
from app.core.security import verify_internal_api_key
from app.core.storage import initialize_storage, get_asset

from app.services.study_service import ask_study_ai
from app.services.pdf_service import (
    process_pdf,
    ask_pdf_question,
    generate_pdf_notes,
)
from app.services.youtube_service import (
    process_youtube,
    ask_video_question,
    generate_video_notes,
)


class HistoryMessage(BaseModel):
    role: str = "user"
    content: str


class StudyChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=12000)
    history: list[HistoryMessage] = Field(default_factory=list)
    language: str | None = None


class PdfProcessRequest(BaseModel):
    assetId: str
    pdfUrl: str


class YoutubeProcessRequest(BaseModel):
    assetId: str
    url: str


class AssetChatRequest(BaseModel):
    assetId: str
    question: str = Field(min_length=1, max_length=12000)
    history: list[HistoryMessage] = Field(default_factory=list)


class NotesRequest(BaseModel):
    assetId: str
    startIndex: int = Field(default=0, ge=0)
    requirements: str = Field(default="", max_length=3000)
    pageBatchSize: int | None = Field(default=None, ge=1, le=15)


@asynccontextmanager
async def lifespan(app: FastAPI):
    initialize_storage()
    yield


app = FastAPI(
    title="StudyLens AI Service",
    description="AI learning, PDF RAG and YouTube lecture processing.",
    version="1.0.0",
    lifespan=lifespan,
)


@app.get("/health")
async def health():
    return {
        "success": True,
        "message": "StudyLens AI service is running.",
    }


@app.post(
    "/api/v1/study/chat",
    dependencies=[Depends(verify_internal_api_key)],
)
async def study_chat(request: StudyChatRequest):
    try:
        result = await run_in_threadpool(
            ask_study_ai,
            request.message,
            [item.model_dump() for item in request.history],
            request.language,
        )

        return {
            "success": True,
            **result,
        }

    except Exception as error:
        raise HTTPException(
            status_code=502,
            detail="Study AI could not generate a response.",
        ) from error


@app.post(
    "/api/v1/pdf/process",
    dependencies=[Depends(verify_internal_api_key)],
)
async def pdf_process(request: PdfProcessRequest):
    try:
        result = await run_in_threadpool(
            process_pdf,
            request.assetId,
            request.pdfUrl,
        )

        return {
            "success": True,
            **result,
        }

    except ValueError as error:
        raise HTTPException(
            status_code=422,
            detail=str(error),
        ) from error

    except Exception as error:
        raise HTTPException(
            status_code=502,
            detail="PDF processing failed.",
        ) from error


@app.post(
    "/api/v1/youtube/process",
    dependencies=[Depends(verify_internal_api_key)],
)
async def youtube_process(request: YoutubeProcessRequest):
    try:
        result = await run_in_threadpool(
            process_youtube,
            request.assetId,
            request.url,
        )

        return {
            "success": True,
            **result,
        }

    except ValueError as error:
        raise HTTPException(
            status_code=422,
            detail=str(error),
        ) from error

    except Exception as error:
        raise HTTPException(
            status_code=502,
            detail="YouTube processing failed.",
        ) from error


@app.post(
    "/api/v1/assets/chat",
    dependencies=[Depends(verify_internal_api_key)],
)
async def asset_chat(request: AssetChatRequest):
    try:
        asset = get_asset(request.assetId)

        if not asset:
            raise HTTPException(
                status_code=404,
                detail="Study asset not found.",
            )

        history = [
            item.model_dump()
            for item in request.history
        ]

        if asset["asset_type"] == "pdf":
            result = await run_in_threadpool(
                ask_pdf_question,
                request.assetId,
                request.question,
                history,
            )

        elif asset["asset_type"] == "youtube":
            result = await run_in_threadpool(
                ask_video_question,
                request.assetId,
                request.question,
                history,
            )

        else:
            raise HTTPException(
                status_code=400,
                detail="Unsupported study asset type.",
            )

        return {
            "success": True,
            **result,
        }

    except HTTPException:
        raise

    except ValueError as error:
        raise HTTPException(
            status_code=404,
            detail=str(error),
        ) from error

    except Exception as error:
        raise HTTPException(
            status_code=502,
            detail="Could not answer the asset question.",
        ) from error


@app.post(
    "/api/v1/assets/notes",
    dependencies=[Depends(verify_internal_api_key)],
)
@app.post(
    "/api/v1/assets/continue",
    dependencies=[Depends(verify_internal_api_key)],
)
async def continue_asset_notes(request: NotesRequest):
    try:
        asset = get_asset(request.assetId)

        if not asset:
            raise HTTPException(
                status_code=404,
                detail="Study asset not found.",
            )

        if asset["asset_type"] == "pdf":
            result = await run_in_threadpool(
                generate_pdf_notes,
                request.assetId,
                request.startIndex,
                request.pageBatchSize,
                request.requirements,
            )

        elif asset["asset_type"] == "youtube":
            result = await run_in_threadpool(
                generate_video_notes,
                request.assetId,
                request.startIndex,
                request.requirements,
            )

        else:
            raise HTTPException(
                status_code=400,
                detail="Unsupported asset type.",
            )

        return {
            "success": True,
            **result,
        }

    except HTTPException:
        raise

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error),
        ) from error

    except Exception as error:
        raise HTTPException(
            status_code=502,
            detail="Could not generate study notes.",
        ) from error
