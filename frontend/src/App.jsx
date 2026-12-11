import { useState } from "react";

function App() {
  console.log("NEW APP CODE IS RUNNING");
  const [isLogin, setIsLogin] = useState(true);
  const [loggedIn, setLoggedIn] = useState(false);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [userName, setUserName] = useState("");
  const [userId, setUserId] = useState(null);

  const [message, setMessage] = useState("");
  const [chatQuestion, setChatQuestion] = useState("");
  const [chatAnswer, setChatAnswer] = useState("");
  const [chatHistory, setChatHistory] = useState([]);
  const [isThinking, setIsThinking] = useState(false);
  const [selectedSubjectId, setSelectedSubjectId] = useState("");
  const askQuestion = async () => {
  if (!chatQuestion.trim() || isThinking) {
    return;
  }

  const currentQuestion = chatQuestion.trim();

  setChatHistory((previous) => [
    ...previous,
    {
      role: "user",
      content: currentQuestion,
    },
  ]);

  setChatQuestion("");
  setChatAnswer("Thinking...");
  setIsThinking(true);

  try {
  const response = await fetch(
  `http://127.0.0.1:8000/ask?question=${encodeURIComponent(currentQuestion)}&subject_id=${selectedSubjectId}&user_id=${userId}`
);

  const data = await response.json();

    if (!response.ok) {
      throw new Error(data.detail || "Something went wrong.");
    }

    setChatHistory((previous) => [
      ...previous,
      {
        role: "assistant",
        content: data.answer,
      },
    ]);

    setChatAnswer("");
  } catch (error) {
  console.error("Chatbot error:", error);

  setChatHistory((previous) => [
    ...previous,
    {
      role: "assistant",
      content: "Error: " + error.message,
    },
  ]);

    setChatAnswer("");
  } finally {
    setIsThinking(false);
  }
};

  const [subjects, setSubjects] = useState([]);
  const [materials, setMaterials] = useState([]);
  // Study Planner states
  const [studyTasks, setStudyTasks] = useState([]);
  const [taskTitle, setTaskTitle] = useState("");
  const [taskDueDate, setTaskDueDate] = useState("");
  const [taskSubjectId, setTaskSubjectId] = useState("");
  // Subject states
  const [subjectName, setSubjectName] = useState("");
  const [semester, setSemester] = useState("");
  const [selectedFile, setSelectedFile] = useState(null);
  const [selectedSubject, setSelectedSubject] = useState("");
  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      let url;

      if (isLogin) {
        url = `http://127.0.0.1:8000/login?email=${encodeURIComponent(
          email
        )}&password=${encodeURIComponent(password)}`;
      } else {
        url = `http://127.0.0.1:8000/register?name=${encodeURIComponent(
          name
        )}&email=${encodeURIComponent(email)}&password=${encodeURIComponent(
          password
        )}`;
      }

      const response = await fetch(url, {
        method: "POST",
      });

      const data = await response.json();

     if (isLogin && data.message === "Login successful!") {
       setLoggedIn(true);
       setUserName(data.name);
       setUserId(data.user_id);
       setMessage("");

       console.log("Logged in user ID:", data.user_id);

       loadSubjects(data.user_id);
       loadMaterials(data.user_id);
       loadStudyTasks(data.user_id);
        
      } else {
        setMessage(data.message);

        if (!isLogin && data.user_id) {
          setIsLogin(true);
          setMessage("Registration successful! Please login.");
        }
      }
    } catch (error) {
      setMessage("Cannot connect to backend.");
    }
  };
// Get subjects from backend
// Get subjects from backend
const loadSubjects = async (id) => {
  try {
    const response = await fetch(
      `http://127.0.0.1:8000/subjects?user_id=${id}`
    );

    if (!response.ok) {
      throw new Error("Failed to load subjects");
    }

    const data = await response.json();

    setSubjects(data);
  } catch (error) {
    console.log("Error loading subjects:", error);
  }
};
// Get study materials from backend
const loadMaterials = async (id) => {
  try {
    const response = await fetch(
      `http://127.0.0.1:8000/materials?user_id=${id}`
    );

    if (!response.ok) {
      throw new Error("Failed to load study materials");
    }

    const data = await response.json();

    setMaterials(data);
  } catch (error) {
    console.log("Error loading materials:", error);
  }
};
// Load study tasks
const loadStudyTasks = async (id) => {
  try {
    const response = await fetch(
      `http://127.0.0.1:8000/study-tasks?user_id=${id}`
    );

    if (!response.ok) {
      throw new Error("Failed to load study tasks");
    }

    const data = await response.json();
    setStudyTasks(data);
  } catch (error) {
    console.error("Error loading study tasks:", error);
  }
};

// Add a study task
const addStudyTask = async () => {
  if (!taskTitle.trim() || !taskDueDate || !taskSubjectId) {
    alert("Please enter a task, select a subject, and choose a due date.");
    return;
  }

  try {
    const params = new URLSearchParams({
      title: taskTitle.trim(),
      due_date: taskDueDate,
      subject_id: taskSubjectId,
      user_id: String(userId),
    });

    const response = await fetch(
      `http://127.0.0.1:8000/study-tasks?${params}`,
      { method: "POST" }
    );

    const data = await response.json();

    if (!response.ok) {
      alert(data.detail || "Failed to add study task.");
      return;
    }

    setTaskTitle("");
    setTaskDueDate("");
    setTaskSubjectId("");

    await loadStudyTasks(userId);
    alert("Study task added successfully!");
  } catch (error) {
    console.error("Error adding study task:", error);
    alert("Cannot connect to backend.");
  }
};

// Mark a task as completed
const completeStudyTask = async (taskId) => {
  try {
    const response = await fetch(
      `http://127.0.0.1:8000/study-tasks/${taskId}/complete?user_id=${userId}`,
      { method: "PUT" }
    );

    const data = await response.json();

    if (!response.ok) {
      alert(data.detail || "Failed to complete task.");
      return;
    }

    await loadStudyTasks(userId);
  } catch (error) {
    console.error("Error completing study task:", error);
    alert("Cannot connect to backend.");
  }
};

// Delete a study task
const deleteStudyTask = async (taskId) => {
  if (!window.confirm("Are you sure you want to delete this task?")) {
    return;
  }

  try {
    const response = await fetch(
      `http://127.0.0.1:8000/study-tasks/${taskId}?user_id=${userId}`,
      { method: "DELETE" }
    );

    const data = await response.json();

    if (!response.ok) {
      alert(data.detail || "Failed to delete task.");
      return;
    }

    await loadStudyTasks(userId);
  } catch (error) {
    console.error("Error deleting study task:", error);
    alert("Cannot connect to backend.");
  }
};
  // Add subject
  const addSubject = async () => {
    if (!subjectName || !semester) {
      alert("Please enter subject name and semester.");
      return;
    }

    try {
      const url = `http://127.0.0.1:8000/subjects?name=${encodeURIComponent(
        subjectName
      )}&semester=${semester}&user_id=${userId}`;

      const response = await fetch(url, {
        method: "POST",
      });

      const data = await response.json();

      if (response.ok) {
        alert("Subject added successfully!");

        setSubjectName("");
        setSemester("");

        loadSubjects(userId);
      
      } else {
        alert("Error adding subject.");
      }
    } catch (error) {
      alert("Cannot connect to backend.");
    }
  };
  // Upload study material
const uploadMaterial = async () => {
  if (!selectedFile || !selectedSubject) {
    alert("Please select a PDF and a subject.");
    return;
  }

  try {
    const formData = new FormData();

    formData.append("file", selectedFile);

    const response = await fetch(
      `http://127.0.0.1:8000/upload-material?user_id=${userId}&subject_id=${selectedSubject}`,
      {
        method: "POST",
        body: formData,
      }
    );

    const data = await response.json();

    if (response.ok) {
      alert("PDF uploaded successfully!");

      setSelectedFile(null);
      setSelectedSubject("");

      loadMaterials(userId);
    } else {
      alert(data.detail || "Error uploading PDF.");
    }
  } catch (error) {
    alert("Cannot connect to backend.");
  }
};
  // Dashboard
  if (loggedIn) {
    return (
      <div
        style={{
          maxWidth: "800px",
          margin: "40px auto",
          fontFamily: "Arial",
        }}
      >
        <h1>📚 Smart Study Planner</h1>

        <h2>Welcome, {userName}!</h2>

        <hr />

        <h2>📚 Subjects</h2>
        {subjects.length === 0 ? (
  <p>No subjects added yet.</p>
) : (
  <div>
    {subjects.map((subject) => (
      <div
        key={subject.id}
        style={{
          padding: "10px",
          margin: "10px 0",
          border: "1px solid #ccc",
          borderRadius: "8px",
        }}
      >
        <strong>{subject.name}</strong>
        <br />
        Semester {subject.semester}
      </div>
    ))}
  </div>
)}
        <hr />

        <h2>📖 Study Materials</h2>

{materials.length === 0 ? (
  <p>No study materials uploaded yet.</p>
) : (
  <div>
    {materials.map((material) => (
      <div
        key={material.id}
        style={{
          padding: "10px",
          margin: "10px 0",
          border: "1px solid #ccc",
          borderRadius: "8px",
        }}
      >
        📄 <strong>{material.filename}</strong>
        <br />
        Subject ID: {material.subject_id}
      </div>
    ))}
  </div>
)} 
        <input
          type="text"
          placeholder="Enter subject name"
          value={subjectName}
          onChange={(e) => setSubjectName(e.target.value)}
          style={{
            padding: "10px",
            marginRight: "10px",
            width: "220px",
          }}
        />

        <select
          value={semester}
          onChange={(e) => setSemester(e.target.value)}
          style={{
            padding: "10px",
            marginRight: "10px",
          }}
        >
          <option value="">Select Semester</option>
          <option value="1">Semester 1</option>
          <option value="2">Semester 2</option>
          <option value="3">Semester 3</option>
          <option value="4">Semester 4</option>
          <option value="5">Semester 5</option>
          <option value="6">Semester 6</option>
          <option value="7">Semester 7</option>
          <option value="8">Semester 8</option>
        </select>

        <button onClick={addSubject}>Add Subject</button>
        <br />
<br />
<hr />
{/* Study Planner Section */}
<hr />

<h2>📅 Study Planner</h2>

<p>Organize your study tasks and track your progress.</p>

{/* Add a new study task */}
<div
  style={{
    padding: "15px",
    border: "1px solid #ccc",
    borderRadius: "8px",
    marginBottom: "20px",
  }}
>
  <input
    type="text"
    placeholder="Enter study task"
    value={taskTitle}
    onChange={(e) => setTaskTitle(e.target.value)}
    style={{
      padding: "10px",
      margin: "5px",
      width: "200px",
    }}
  />

  <select
    value={taskSubjectId}
    onChange={(e) => setTaskSubjectId(e.target.value)}
    style={{
      padding: "10px",
      margin: "5px",
    }}
  >
    <option value="">Select Subject</option>

    {subjects.map((subject) => (
      <option key={subject.id} value={subject.id}>
        {subject.name}
      </option>
    ))}
  </select>

  <input
    type="date"
    value={taskDueDate}
    onChange={(e) => setTaskDueDate(e.target.value)}
    style={{
      padding: "10px",
      margin: "5px",
    }}
  />

  <button
    onClick={addStudyTask}
    style={{
      padding: "10px 15px",
      margin: "5px",
      backgroundColor: "#2563eb",
      color: "white",
      border: "none",
      borderRadius: "5px",
      cursor: "pointer",
    }}
  >
    ➕ Add Task
  </button>
</div>

{/* Display study tasks */}
<h3>📋 My Study Tasks</h3>

{studyTasks.length === 0 ? (
  <p>No study tasks yet. Add your first task!</p>
) : (
  <div>
    {studyTasks.map((task) => {
      const subject = subjects.find(
        (item) => item.id === task.subject_id
      );

      return (
        <div
          key={task.id}
          style={{
            padding: "15px",
            margin: "10px 0",
            border: "1px solid #ccc",
            borderRadius: "8px",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "10px",
            backgroundColor: task.is_completed
              ? "#f0fdf4"
              : "#ffffff",
          }}
        >
          <div>
            <strong
              style={{
                textDecoration: task.is_completed
                  ? "line-through"
                  : "none",
              }}
            >
              {task.title}
            </strong>

            <p>
              📚 Subject: {subject ? subject.name : "Unknown"}
            </p>

            <p>📅 Due Date: {task.due_date}</p>

            <p>
              Status:{" "}
              {task.is_completed
                ? "✅ Completed"
                : "⏳ Pending"}
            </p>
          </div>

          <div>
            {!task.is_completed && (
              <button
                onClick={() => completeStudyTask(task.id)}
                style={{
                  padding: "8px 12px",
                  margin: "5px",
                  backgroundColor: "#16a34a",
                  color: "white",
                  border: "none",
                  borderRadius: "5px",
                  cursor: "pointer",
                }}
              >
                ✓ Complete
              </button>
            )}

            <button
              onClick={() => deleteStudyTask(task.id)}
              style={{
                padding: "8px 12px",
                margin: "5px",
                backgroundColor: "#dc2626",
                color: "white",
                border: "none",
                borderRadius: "5px",
                cursor: "pointer",
              }}
            >
              🗑 Delete
            </button>
          </div>
        </div>
      );
    })}
  </div>
)}

<hr />
{/* Progress Dashboard */}
<hr />

<h2>📊 Progress Dashboard</h2>

<p>Track your study progress at a glance.</p>

{/* Calculate task statistics */}
<div
  style={{
    display: "flex",
    flexWrap: "wrap",
    gap: "15px",
    margin: "20px 0",
  }}
>
  {/* Total Tasks */}
  <div
    style={{
      flex: "1",
      minWidth: "140px",
      padding: "20px",
      border: "1px solid #ccc",
      borderRadius: "10px",
      textAlign: "center",
      backgroundColor: "#eff6ff",
      color: "#1e3a8a",
    }}
  >
    <h3>📚 Total Tasks</h3>
    <h2 style={{ color: "#1e3a8a", fontSize: "32px" }}>
      {studyTasks.length}
    </h2>
  </div>

  {/* Completed Tasks */}
  <div
    style={{
      flex: "1",
      minWidth: "140px",
      padding: "20px",
      border: "1px solid #ccc",
      borderRadius: "10px",
      textAlign: "center",
      backgroundColor: "#f0fdf4",
      color: "#166534",
    }}
  >
    <h3>✅ Completed</h3>
    <h2 style={{ color: "#166534", fontSize: "32px" }}>
      {studyTasks.filter((task) => task.is_completed).length}
    </h2>
  </div>

    {/* Pending Tasks */}
  <div
    style={{
      flex: "1",
      minWidth: "140px",
      padding: "20px",
      border: "1px solid #ccc",
      borderRadius: "10px",
      textAlign: "center",
      backgroundColor: "#fff7ed",
      color: "#9a3412",
    }}
  >
    <h3>⏳ Pending</h3>

    <h2
      style={{
        color: "#9a3412",
        fontSize: "32px",
        fontWeight: "bold",
        margin: "10px 0",
      }}
    >
      {studyTasks.filter((task) => !task.is_completed).length}
    </h2>
  </div>
</div>

{/* Completion Percentage */}
<div
  style={{
    padding: "20px",
    border: "1px solid #ccc",
    borderRadius: "10px",
    marginBottom: "20px",
  }}
>
  <h3>📈 Overall Completion</h3>

  <h2
  style={{
    fontSize: "32px",
    color: "#22c55e",
    margin: "10px 0",
  }}
>
    {studyTasks.length === 0
      ? 0
      : Math.round(
          (studyTasks.filter((task) => task.is_completed).length /
            studyTasks.length) *
            100
        )}
    %
  </h2>

  {/* Progress Bar */}
  <div
    style={{
      width: "100%",
      height: "20px",
      backgroundColor: "#e5e7eb",
      borderRadius: "10px",
      overflow: "hidden",
    }}
  >
    <div
      style={{
        width: `${
          studyTasks.length === 0
            ? 0
            : (studyTasks.filter((task) => task.is_completed).length /
                studyTasks.length) *
              100
        }%`,
        height: "100%",
        backgroundColor: "#22c55e",
        boxShadow: "0 0 8px rgba(34, 197, 94, 0.4)",
        transition: "width 0.4s ease",
      }}
    />
  </div>

  <p>
    {studyTasks.length === 0
      ? "Add a study task to start tracking your progress!"
      : "Keep going! Complete more tasks to improve your progress."}
  </p>
</div>

<hr />

{/* Upload Study Material - kept above Ask My Notes */}
<h2>📤 Upload Study Material</h2>
<p>Upload a PDF and connect it to one of your subjects.</p>

<div style={{ marginBottom: "20px" }}>
  <select
    value={selectedSubject}
    onChange={(e) => setSelectedSubject(e.target.value)}
    style={{ padding: "10px", marginRight: "10px", marginBottom: "10px" }}
  >
    <option value="">Select Subject</option>
    {subjects.map((subject) => (
      <option key={subject.id} value={subject.id}>
        {subject.name} - Semester {subject.semester}
      </option>
    ))}
  </select>

  <input
    type="file"
    accept=".pdf,application/pdf"
    onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
    style={{ marginRight: "10px", marginBottom: "10px" }}
  />

  <button onClick={uploadMaterial} disabled={!selectedFile || !selectedSubject}>
    Upload PDF
  </button>
</div>

<hr />

<h2>🤖 Ask My Notes</h2>
<p>Ask questions about your uploaded study materials.</p>

<div style={{ marginBottom: "15px" }}>
  <label
    htmlFor="chat-subject"
    style={{ marginRight: "10px", fontWeight: "bold" }}
  >
    Choose Subject:
  </label>
  <select
    id="chat-subject"
    value={selectedSubjectId}
    onChange={(e) => setSelectedSubjectId(e.target.value)}
    style={{ padding: "10px", borderRadius: "6px", border: "1px solid #ccc" }}
  >
    <option value="">Select a subject</option>
    {subjects.map((subject) => (
      <option key={subject.id} value={subject.id}>
        {subject.name}
      </option>
    ))}
  </select>
</div>

<textarea
  value={chatQuestion}
  onChange={(e) => setChatQuestion(e.target.value)}
  placeholder="Example: What is a DBMS?"
  rows={4}
  style={{
    width: "100%",
    maxWidth: "500px",
    boxSizing: "border-box",
    padding: "12px",
    display: "block",
    marginBottom: "10px",
    borderRadius: "8px",
    border: "1px solid #ccc",
  }}
/>

<div style={{ marginBottom: "15px" }}>
  <button
    onClick={askQuestion}
    disabled={isThinking || !chatQuestion.trim() || !selectedSubjectId}
    style={{
      padding: "10px 20px",
      marginRight: "10px",
      backgroundColor: "#2563eb",
      color: "white",
      border: "none",
      borderRadius: "6px",
      cursor: isThinking ? "wait" : "pointer",
      opacity: isThinking || !chatQuestion.trim() || !selectedSubjectId ? 0.6 : 1,
    }}
  >
    {isThinking ? "Thinking..." : "Ask AI"}
  </button>

  <button
    onClick={() => {
      setChatHistory([]);
      setChatAnswer("");
      setChatQuestion("");
    }}
    disabled={chatHistory.length === 0 && !chatQuestion}
    style={{
      padding: "10px 20px",
      backgroundColor: "#dc2626",
      color: "white",
      border: "none",
      borderRadius: "6px",
      cursor: "pointer",
    }}
  >
    Clear Chat
  </button>
</div>

{/* Chat conversation */}
<div style={{ marginTop: "20px", maxWidth: "650px" }}>
  {chatHistory.map((chat, index) => (
    <div
      key={index}
      style={{
        display: "flex",
        justifyContent: chat.role === "user" ? "flex-end" : "flex-start",
        marginBottom: "12px",
      }}
    >
      <div
        style={{
          padding: "12px 16px",
          maxWidth: "80%",
          borderRadius: "12px",
          backgroundColor: chat.role === "user" ? "#dbeafe" : "#f0f0f0",
          whiteSpace: "pre-wrap",
          overflowWrap: "anywhere",
        }}
      >
        <strong>{chat.role === "user" ? "You" : "🤖 AI Assistant"}</strong>
        <p style={{ marginBottom: "0" }}>{chat.content}</p>
      </div>
    </div>
  ))}
</div>

{chatAnswer === "Thinking..." && <p>🤖 AI is thinking...</p>}

<hr />

<h3>Other Features</h3>

        <div>
          📖 Study Materials
        </div>

        <div>
          📅 Study Planner
        </div>

        <div>
          📊 Progress
        </div>

        <div>
          🤖 AI Study Assistant
        </div>

        <br />

        <button
          onClick={() => {
            setLoggedIn(false);
            setUserId(null);
            setUserName("");
          }}
        >
          Logout
        </button>
      </div>
    );
  }

  // Login / Register
  return (
    <div
      style={{
        maxWidth: "400px",
        margin: "100px auto",
        fontFamily: "Arial",
      }}
    >
      <h1>📚 Smart Study Planner</h1>

      <h2>{isLogin ? "Login" : "Register"}</h2>

      <form onSubmit={handleSubmit}>
        {!isLogin && (
          <input
            type="text"
            placeholder="Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            style={{
              display: "block",
              width: "100%",
              padding: "10px",
              marginBottom: "10px",
            }}
          />
        )}

        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          style={{
            display: "block",
            width: "100%",
            padding: "10px",
            marginBottom: "10px",
          }}
        />

        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          style={{
            display: "block",
            width: "100%",
            padding: "10px",
            marginBottom: "10px",
          }}
        />

        <button type="submit">
          {isLogin ? "Login" : "Register"}
        </button>
      </form>

      <p>{message}</p>

      <button
        onClick={() => {
          setIsLogin(!isLogin);
          setMessage("");
        }}
      >
        {isLogin ? "Create an account" : "Already have an account? Login"}
      </button>
    </div>
  );
}

export default App;