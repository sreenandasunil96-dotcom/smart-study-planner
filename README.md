# Smart Study Planner and AI-Powered Study Material Organizer

## About the Project

Smart Study Planner is a web-based application designed to help students organize their study activities and manage learning materials efficiently.

It combines study task management with AI-powered question answering, allowing students to upload PDF study materials and ask questions based on their content.

## Features

- **User Registration and Login:** Allows students to create accounts and access their study workspace.
- **Subject Management:** Organize study materials according to subjects.
- **PDF Upload:** Upload and manage study materials in PDF format.
- **AI-Powered Question Answering:** Ask questions and receive answers based on uploaded study materials.
- **Study Task Management:** Create, view, complete, and delete study tasks.
- **Progress Dashboard:** Track total, completed, and pending tasks along with completion percentage.

## Technologies Used

### Frontend
- React.js
- JavaScript
- HTML
- CSS
- Vite

### Backend
- Python
- FastAPI

### AI and Document Processing
- PyMuPDF – PDF text extraction
- Sentence Transformers – Text embeddings
- FAISS – Vector similarity search
- Ollama – Local language model execution
- Llama 3.2 – AI-powered answer generation

## System Workflow

1. Students upload PDF study materials.
2. The system extracts text from the PDFs.
3. Extracted text is divided into smaller chunks.
4. Sentence Transformers generate embeddings for the chunks.
5. FAISS stores and retrieves relevant information.
6. When a student asks a question, relevant content is retrieved.
7. Ollama and Llama generate an answer using the retrieved context.

## Project Structure

```text
smart-study-planner/
│
├── backend/
│   ├── main.py
│   ├── database.py
│   ├── models.py
│   ├── rag.py
│   ├── create_index.py
│   └── create_index_backup.py
│
├── frontend/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── App.css
│   │   ├── index.css
│   │   └── main.jsx
│   ├── package.json
│   └── vite.config.js
│
├── .gitignore
└── README.md
```

## Future Enhancements

- Personalized study recommendations.
- Study reminders and notifications.
- Improved AI-generated summaries.
- Performance analytics.
- Enhanced user interface.

## Project Objective

The main objective of this project is to make studying more organized and efficient by combining task planning, study material management, and AI-powered learning assistance in one platform.