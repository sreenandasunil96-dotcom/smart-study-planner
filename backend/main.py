from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from database import Base, engine, SessionLocal
from rag import search_documents
import ollama
import models
from fastapi import FastAPI, UploadFile, File, HTTPException
import os
import shutil
import fitz
app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Create database tables
Base.metadata.create_all(bind=engine)


@app.get("/")
def home():
    return {"message": "Smart Study Planner Backend is running!"}


@app.post("/register")
def register_user(name: str, email: str, password: str):
    db = SessionLocal()

    new_user = models.User(
        name=name,
        email=email,
        password=password
    )

    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    db.close()

    return {
        "message": "User registered successfully!",
        "user_id": new_user.id
    }


@app.post("/login")
def login_user(email: str, password: str):
    db = SessionLocal()

    user = db.query(models.User).filter(
        models.User.email == email
    ).first()

    if user is None:
        db.close()
        return {"message": "User not found"}

    if user.password != password:
        db.close()
        return {"message": "Incorrect password"}

    db.close()

    return {
        "message": "Login successful!",
        "user_id": user.id,
        "name": user.name,
        "email": user.email
    }
@app.post("/subjects")
def create_subject(name: str, semester: int, user_id: int):
    db = SessionLocal()

    new_subject = models.Subject(
        name=name,
        semester=semester,
        user_id=user_id
    )

    db.add(new_subject)
    db.commit()
    db.refresh(new_subject)
    db.close()

    return {
        "message": "Subject added successfully!",
        "subject_id": new_subject.id
    }
@app.get("/subjects")
def get_subjects(user_id: int):
    db = SessionLocal()

    subjects = db.query(models.Subject).filter(
        models.Subject.user_id == user_id
    ).all()

    result = []

    for subject in subjects:
        result.append({
            "id": subject.id,
            "name": subject.name,
            "semester": subject.semester
        })

    db.close()

    return result

@app.post("/upload-material")
def upload_material(
    user_id: int,
    subject_id: int,
    file: UploadFile = File(...)
):
    upload_folder = "uploads"

    os.makedirs(upload_folder, exist_ok=True)

    file_path = os.path.join(upload_folder, file.filename)

    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    db = SessionLocal()

    new_material = models.StudyMaterial(
        filename=file.filename,
        file_path=file_path,
        subject_id=subject_id,
        user_id=user_id
    )

    db.add(new_material)
    db.commit()
    db.refresh(new_material)
    db.close()

    return {
        "message": "Study material uploaded successfully!",
        "material_id": new_material.id,
        "filename": file.filename
    }
@app.get("/materials")
def get_materials(user_id: int):
    db = SessionLocal()

    materials = db.query(models.StudyMaterial).filter(
        models.StudyMaterial.user_id == user_id
    ).all()

    result = []

    for material in materials:
        result.append({
            "id": material.id,
            "filename": material.filename,
            "file_path": material.file_path,
            "subject_id": material.subject_id
        })

    db.close()

    return result  
@app.delete("/materials/{material_id}")
def delete_material(material_id: int, user_id: int):
    db = SessionLocal()

    material = db.query(models.StudyMaterial).filter(
        models.StudyMaterial.id == material_id,
        models.StudyMaterial.user_id == user_id
    ).first()

    if not material:
        db.close()
        raise HTTPException(
            status_code=404,
            detail="Study material not found"
        )

    db.delete(material)
    db.commit()
    db.close()

    return {
        "message": "Study material deleted successfully!"
    }
@app.get("/read-pdf/{material_id}")
def read_pdf(material_id: int, user_id: int):
    db = SessionLocal()

    material = db.query(models.StudyMaterial).filter(
        models.StudyMaterial.id == material_id,
        models.StudyMaterial.user_id == user_id
    ).first()

    if not material:
        db.close()
        raise HTTPException(
            status_code=404,
            detail="Study material not found"
        )

    pdf_path = material.file_path

    db.close()

    if not os.path.exists(pdf_path):
        raise HTTPException(
            status_code=404,
            detail="PDF file not found"
        )

    document = fitz.open(pdf_path)

    text = ""

    for page in document:
        text += page.get_text()

    document.close()

    return {
        "filename": material.filename,
        "text": text
    }  
def split_text(text, chunk_size=1000):
    chunks = []

    for i in range(0, len(text), chunk_size):
        chunks.append(text[i:i + chunk_size])

    return chunks 
@app.get("/test-chunks/{material_id}")
def test_chunks(material_id: int, user_id: int):
    db = SessionLocal()

    material = db.query(models.StudyMaterial).filter(
        models.StudyMaterial.id == material_id,
        models.StudyMaterial.user_id == user_id
    ).first()

    if not material:
        db.close()
        raise HTTPException(
            status_code=404,
            detail="Study material not found"
        )

    pdf_path = material.file_path

    db.close()

    if not os.path.exists(pdf_path):
        raise HTTPException(
            status_code=404,
            detail="PDF file not found"
        )

    document = fitz.open(pdf_path)

    text = ""

    for page in document:
        text += page.get_text()

    document.close()

    chunks = split_text(text)

    return {
        "filename": material.filename,
        "total_chunks": len(chunks),
        "first_chunk": chunks[0] if chunks else ""
    }       
@app.get("/ask")
def ask_question(
    question: str,
    subject_id: int,
    user_id: int
):
    # Search only the selected user's subject materials
    results = search_documents(
        question,
        user_id,
        subject_id
    )

    if not results:
        return {
            "question": question,
            "answer": (
                "I could not find any indexed study material "
                "for this subject. Please upload a PDF and "
                "make sure its index has been created."
            )
        }

    context = "\n\n".join(results)

    prompt = f"""
You are a study assistant.

Answer the student's question using ONLY the information
provided in the context below.

If the answer is not available in the context, say:
"I could not find the answer in your study material."

Context:
{context}

Student's question:
{question}

Give a clear and simple answer.
"""

    response = ollama.chat(
        model="llama3.2:3b",
        messages=[
            {
                "role": "user",
                "content": prompt
            }
        ]
    )

    answer = response["message"]["content"]

    return {
        "question": question,
        "answer": answer
    }
# ==============================
# STUDY PLANNER API
# ==============================

from datetime import date


@app.post("/study-tasks")
def create_study_task(
    title: str,
    due_date: date,
    subject_id: int,
    user_id: int
):
    db = SessionLocal()

    try:
        # Verify that the subject belongs to this user
        subject = db.query(models.Subject).filter(
            models.Subject.id == subject_id,
            models.Subject.user_id == user_id
        ).first()

        if not subject:
            raise HTTPException(
                status_code=404,
                detail="Subject not found for this user"
            )

        task = models.StudyTask(
            title=title,
            due_date=due_date.isoformat(),
            is_completed=0,
            subject_id=subject_id,
            user_id=user_id
        )

        db.add(task)
        db.commit()
        db.refresh(task)

        return {
            "message": "Study task created successfully",
            "id": task.id,
            "title": task.title,
            "due_date": task.due_date,
            "is_completed": bool(task.is_completed),
            "subject_id": task.subject_id
        }

    finally:
        db.close()


@app.get("/study-tasks")
def get_study_tasks(user_id: int):
    db = SessionLocal()

    try:
        tasks = db.query(models.StudyTask).filter(
            models.StudyTask.user_id == user_id
        ).order_by(
            models.StudyTask.due_date
        ).all()

        return [
            {
                "id": task.id,
                "title": task.title,
                "due_date": task.due_date,
                "is_completed": bool(task.is_completed),
                "subject_id": task.subject_id
            }
            for task in tasks
        ]

    finally:
        db.close()


@app.put("/study-tasks/{task_id}/complete")
def complete_study_task(task_id: int, user_id: int):
    db = SessionLocal()

    try:
        task = db.query(models.StudyTask).filter(
            models.StudyTask.id == task_id,
            models.StudyTask.user_id == user_id
        ).first()

        if not task:
            raise HTTPException(
                status_code=404,
                detail="Study task not found"
            )

        task.is_completed = 1
        db.commit()

        return {
            "message": "Study task marked as completed"
        }

    finally:
        db.close()


@app.delete("/study-tasks/{task_id}")
def delete_study_task(task_id: int, user_id: int):
    db = SessionLocal()

    try:
        task = db.query(models.StudyTask).filter(
            models.StudyTask.id == task_id,
            models.StudyTask.user_id == user_id
        ).first()

        if not task:
            raise HTTPException(
                status_code=404,
                detail="Study task not found"
            )

        db.delete(task)
        db.commit()

        return {
            "message": "Study task deleted successfully"
        }

    finally:
        db.close()    