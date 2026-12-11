import fitz
import faiss
import numpy as np
from sentence_transformers import SentenceTransformer


# PDF file path
PDF_PATH = "uploads/DBMS UNIT I  Notes.pdf"


# 1. Read PDF
document = fitz.open(PDF_PATH)

text = ""

for page in document:
    text += page.get_text()

document.close()


# 2. Split text into chunks
def split_text(text, chunk_size=1000):
    chunks = []

    for i in range(0, len(text), chunk_size):
        chunks.append(text[i:i + chunk_size])

    return chunks


chunks = split_text(text)

print("Total chunks:", len(chunks))


# 3. Load embedding model
model = SentenceTransformer("all-MiniLM-L6-v2")


# 4. Create embeddings
embeddings = model.encode(chunks)


# 5. Convert embeddings to NumPy array
embeddings = np.array(embeddings).astype("float32")


# 6. Create FAISS index
dimension = embeddings.shape[1]

index = faiss.IndexFlatL2(dimension)


# 7. Add embeddings to FAISS
index.add(embeddings)


# 8. Save FAISS index
faiss.write_index(index, "study_index.faiss")
import pickle

with open("chunks.pkl", "wb") as f:
    pickle.dump(chunks, f)

print("Chunks saved successfully!")


print("FAISS index created successfully!")
print("Number of vectors:", index.ntotal)
print("FAISS index saved successfully!")


# 9. Test semantic search
query = "What is DBMS?"


# Convert question into embedding
query_embedding = model.encode([query])

query_embedding = np.array(query_embedding).astype("float32")


# Search for the 3 most relevant chunks
distances, indices = index.search(
    query_embedding,
    k=3
)


# 10. Display search results
print("\nSearch results:")


for i in indices[0]:
    if i < len(chunks):
        print("\n---")
        print(chunks[i])