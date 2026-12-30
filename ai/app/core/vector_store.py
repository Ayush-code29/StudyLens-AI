import re
from concurrent.futures import ThreadPoolExecutor

import chromadb

from app.core.config import settings
from app.core.gemini import embed_texts


client = chromadb.PersistentClient(
    path=settings.CHROMA_DIR
)


def _collection_name(asset_id: str) -> str:
    safe_id = re.sub(r"[^a-zA-Z0-9_]", "_", asset_id)

    if not safe_id:
        raise ValueError("Invalid asset ID.")

    return f"asset_{safe_id}"


def get_collection(asset_id: str):
    return client.get_or_create_collection(
        name=_collection_name(asset_id),
        metadata={"hnsw:space": "cosine"},
    )


def delete_collection(asset_id: str):
    name = _collection_name(asset_id)

    try:
        client.delete_collection(name=name)
    except Exception:
        pass


def index_documents(
    asset_id: str,
    documents: list[dict],
):
    if not documents:
        raise ValueError("No documents available for indexing.")

    collection = get_collection(asset_id)

    # Reprocessing replaces the old index.
    delete_collection(asset_id)
    collection = get_collection(asset_id)

    batch_size = 32
    batches = [
        documents[start:start + batch_size]
        for start in range(0, len(documents), batch_size)
    ]

    def embed(batch):
        return embed_texts(
            [item["text"] for item in batch],
            task_type="RETRIEVAL_DOCUMENT",
        )

    # Embed several batches at once. Chroma writes stay on this thread.
    with ThreadPoolExecutor(max_workers=3) as pool:
        for batch, embeddings in zip(batches, pool.map(embed, batches)):
            collection.add(
                ids=[item["id"] for item in batch],
                documents=[item["text"] for item in batch],
                embeddings=embeddings,
                metadatas=[item["metadata"] for item in batch],
            )


def search_documents(
    asset_id: str,
    query: str,
    top_k: int | None = None,
):
    collection = get_collection(asset_id)

    if collection.count() == 0:
        return []

    query_embedding = embed_texts(
        [query],
        task_type="RETRIEVAL_QUERY",
    )[0]

    results = collection.query(
        query_embeddings=[query_embedding],
        n_results=min(
            top_k or settings.RETRIEVAL_TOP_K,
            collection.count(),
        ),
        include=[
            "documents",
            "metadatas",
            "distances",
        ],
    )

    documents = results.get("documents", [[]])[0]
    metadatas = results.get("metadatas", [[]])[0]
    distances = results.get("distances", [[]])[0]

    matches = []

    for document, metadata, distance in zip(
        documents,
        metadatas,
        distances,
    ):
        if distance > settings.RETRIEVAL_DISTANCE_THRESHOLD:
            continue

        matches.append({
            "text": document,
            "metadata": metadata,
            "distance": distance,
        })

    return matches