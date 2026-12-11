import os
import pickle

import faiss
import fitz
import numpy as np

from sentence_transformers import SentenceTransformer
from sqlalchemy.orm import Session

import models
from database import SessionLocal


# Folder for subject-specific indexes
INDEX_FOLDER = "subject_indexes"
os.makedirs(INDEX_FOLDER, exist_ok=True)


# Load the embedding model
model = SentenceTransformer("all-MiniLM-L6-v2")


# Split text into chunks
def split_text(text, chunk_size=1000):
    chunks = []

    for i in range(0, len(text), chunk_size):
        chunk = text[i:i + chunk_size].strip()

        if chunk:
            chunks.append(chunk)

    return chunks


def create_subject_indexes():
    db: Session = SessionLocal()

    try:
        # Get uploaded study materials
        materials = db.query(models.StudyMaterial).all()

        if not materials:
            print("No uploaded study materials found.")
            return

        # Group PDFs by user ID and subject ID
        subject_materials = {}

        for material in materials:
            key = (material.user_id, material.subject_id)

            if key not in subject_materials:
                subject_materials[key] = []

            subject_materials[key].append(material)

        # Create an index for each user and subject
        for (user_id, subject_id), materials in subject_materials.items():

            print(
                f"\nProcessing user ID: {user_id}, "
                f"subject ID: {subject_id}"
            )

            subject_chunks = []

            # Read PDFs belonging to this subject
            for material in materials:
                pdf_path = material.file_path

                if not os.path.exists(pdf_path):
                    print(f"PDF not found: {pdf_path}")
                    continue

                print(f"Reading: {material.filename}")

                try:
                    with fitz.open(pdf_path) as document:
                        text = ""

                        for page in document:
                            text += page.get_text() + "\n"

                    chunks = split_text(text)
                    subject_chunks.extend(chunks)

                except Exception as error:
                    print(
                        f"Could not read {material.filename}: {error}"
                    )

            # Skip subjects without readable text
            if not subject_chunks:
                print(
                    f"No readable text for subject ID {subject_id}."
                )
                continue

            print("Total chunks:", len(subject_chunks))

            # Create embeddings
            embeddings = model.encode(subject_chunks)

            embeddings = np.array(embeddings).astype("float32")

            # Create FAISS index
            dimension = embeddings.shape[1]
            index = faiss.IndexFlatL2(dimension)
            index.add(embeddings)

            # Save index and chunks separately for each user and subject
            index_path = os.path.join(
                INDEX_FOLDER,
                f"study_index_{user_id}_{subject_id}.faiss"
            )

            chunks_path = os.path.join(
                INDEX_FOLDER,
                f"chunks_{user_id}_{subject_id}.pkl"
            )

            faiss.write_index(index, index_path)

            with open(chunks_path, "wb") as file:
                pickle.dump(subject_chunks, file)

            print(f"Index saved: {index_path}")
            print(f"Chunks saved: {chunks_path}")
            print("Number of vectors:", index.ntotal)

        print("\nAll subject indexes processed.")

    finally:
        db.close()


if __name__ == "__main__":
    create_subject_indexes()