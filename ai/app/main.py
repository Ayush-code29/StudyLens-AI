import logging
from contextlib import asynccontextmanager

from fastapi import (
    FastAPI,
    Depends,
    HTTPException,
)
from fastapi.concurrency import run_in_threadpool
from pydantic import BaseModel, Field

from app.core.security import verify_internal_api_key
from app.core.storage import initialize_storage, get_asset, delete_asset
from app.core.vector_store import delete_collection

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


# --------------------------------------------------
# LOGGING
# --------------------------------------------------

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)s | %(name)s | %(message)s",
)

logger = logging.getLogger("studylens.ai")


# --------------------------------------------------
# REQUEST MODELS
# --------------------------------------------------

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


# --------------------------------------------------
# APPLICATION LIFECYCLE
# --------------------------------------------------

@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Initializing StudyLens AI storage...")

    initialize_storage()

    logger.info("StudyLens AI storage initialized successfully.")

    yield

    logger.info("StudyLens AI service shutting down.")


# --------------------------------------------------
# FASTAPI APPLICATION
# --------------------------------------------------

app = FastAPI(
    title="StudyLens AI Service",
    description="AI learning, PDF RAG and YouTube lecture processing.",
    version="1.0.0",
    lifespan=lifespan,
)


# --------------------------------------------------
# HEALTH CHECK
# --------------------------------------------------

@app.get("/health")
async def health():
    return {
        "success": True,
        "message": "StudyLens AI service is running.",
    }


@app.delete(
    "/api/v1/assets/{asset_id}",
    dependencies=[Depends(verify_internal_api_key)],
)
def remove_asset(asset_id: str):
    delete_collection(asset_id)
    delete_asset(asset_id)
    return {"success": True}


# --------------------------------------------------
# STUDY AI
# --------------------------------------------------

@app.post(
    "/api/v1/study/chat",
    dependencies=[Depends(verify_internal_api_key)],
)
async def study_chat(request: StudyChatRequest):
    logger.info("Study AI request received.")

    try:
        result = await run_in_threadpool(
            ask_study_ai,
            request.message,
            [item.model_dump() for item in request.history],
            request.language,
        )

        logger.info("Study AI response generated successfully.")

        return {
            "success": True,
            **result,
        }

    except Exception as error:
        logger.exception("Study AI generation failed.")

        raise HTTPException(
            status_code=502,
            detail="Study AI could not generate a response.",
        ) from error


# --------------------------------------------------
# PDF PROCESSING
# --------------------------------------------------

@app.post(
    "/api/v1/pdf/process",
    dependencies=[Depends(verify_internal_api_key)],
)
async def pdf_process(request: PdfProcessRequest):
    logger.info("PDF processing started: %s", request.assetId)

    try:
        result = await run_in_threadpool(
            process_pdf,
            request.assetId,
            request.pdfUrl,
        )

        logger.info("PDF processing completed: %s", request.assetId)

        return {
            "success": True,
            **result,
        }

    except ValueError as error:
        logger.warning("PDF validation failed: %s", error)

        raise HTTPException(
            status_code=422,
            detail=str(error),
        ) from error

    except Exception as error:
        logger.exception("PDF processing failed: %s", request.assetId)

        raise HTTPException(
            status_code=502,
            detail="PDF processing failed.",
        ) from error


# --------------------------------------------------
# YOUTUBE PROCESSING
# --------------------------------------------------

@app.post(
    "/api/v1/youtube/process",
    dependencies=[Depends(verify_internal_api_key)],
)
async def youtube_process(request: YoutubeProcessRequest):
    logger.info("YouTube processing started: %s", request.assetId)

    try:
        result = await run_in_threadpool(
            process_youtube,
            request.assetId,
            request.url,
        )

        logger.info("YouTube processing completed: %s", request.assetId)

        return {
            "success": True,
            **result,
        }

    except ValueError as error:
        logger.warning("YouTube validation failed: %s", error)

        raise HTTPException(
            status_code=422,
            detail=str(error),
        ) from error

    except Exception as error:
        logger.exception("YouTube processing failed: %s", request.assetId)

        raise HTTPException(
            status_code=502,
            detail="YouTube processing failed.",
        ) from error


# --------------------------------------------------
# ASSET CHAT (PDF + YOUTUBE)
# --------------------------------------------------

@app.post(
    "/api/v1/assets/chat",
    dependencies=[Depends(verify_internal_api_key)],
)
async def asset_chat(request: AssetChatRequest):
    logger.info("Asset chat request received: %s", request.assetId)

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
        logger.warning("Asset chat validation failed: %s", error)

        raise HTTPException(
            status_code=404,
            detail=str(error),
        ) from error

    except Exception as error:
        logger.exception("Asset chat failed: %s", request.assetId)

        raise HTTPException(
            status_code=502,
            detail="Could not answer the asset question.",
        ) from error


# --------------------------------------------------
# ASSET NOTES + CONTINUATION
# --------------------------------------------------

@app.post(
    "/api/v1/assets/notes",
    dependencies=[Depends(verify_internal_api_key)],
)
@app.post(
    "/api/v1/assets/continue",
    dependencies=[Depends(verify_internal_api_key)],
)
async def continue_asset_notes(request: NotesRequest):
    logger.info("Asset notes requested: %s", request.assetId)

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
        logger.warning("Notes generation validation failed: %s", error)

        raise HTTPException(
            status_code=400,
            detail=str(error),
        ) from error

    except Exception as error:
        logger.exception("Asset notes generation failed: %s", request.assetId)

        raise HTTPException(
            status_code=502,
            detail="Could not generate study notes.",
        ) from error