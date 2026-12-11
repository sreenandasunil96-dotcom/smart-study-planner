import os
import pickle

import faiss
import numpy as np
from sentence_transformers import SentenceTransformer


# Folder containing subject-specific indexes
INDEX_FOLDER = "subject_indexes"


# Load the embedding model
model = SentenceTransformer("all-MiniLM-L6-v2")


def search_documents(question, user_id, subject_id, k=3):
    index_path = os.path.join(
        INDEX_FOLDER,
        f"study_index_{user_id}_{subject_id}.faiss"
    )

    chunks_path = os.path.join(
        INDEX_FOLDER,
        f"chunks_{user_id}_{subject_id}.pkl"
    )

    if not os.path.exists(index_path) or not os.path.exists(chunks_path):
        return []

    index = faiss.read_index(index_path)

    with open(chunks_path, "rb") as file:
        chunks = pickle.load(file)

    question_embedding = model.encode([question])
    question_embedding = np.array(question_embedding).astype("float32")

    k = min(k, index.ntotal)

    if k == 0:
        return []

    distances, indices = index.search(question_embedding, k)

    results = []
    seen_chunks = set()

    for i in indices[0]:
        if 0 <= i < len(chunks):
            chunk = chunks[i]
            normalized_chunk = " ".join(chunk.split())

            if normalized_chunk not in seen_chunks:
                results.append(chunk)
                seen_chunks.add(normalized_chunk)

    return results