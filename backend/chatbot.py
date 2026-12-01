from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from pydantic import BaseModel
import requests
import sqlite3
import re
from datetime import datetime

app = FastAPI()

# Allow HTML frontend to talk to FastAPI backend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

DB_NAME = "student_assistant.db"

# ==========================================
# 1. SQLITE DATABASE INITIALIZATION
# ==========================================
def init_db():
    conn = sqlite3.connect(DB_NAME)
    cursor = conn.cursor()
    
    # Table 1: Stores all student questions and AI answers
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS chat_history (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            mode TEXT,
            question TEXT,
            answer TEXT,
            timestamp TEXT
        )
    """)
    
    # Table 2: Stores your college's official knowledge base
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS college_info (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            category TEXT,
            topic TEXT,
            details TEXT
        )
    """)
    
    # Insert initial college data if table is empty
    cursor.execute("SELECT COUNT(*) FROM college_info")
    if cursor.fetchone()[0] == 0:
        sample_data = [
            ("Name","Pandit G","your ai student assistant")
            ("Timings", "PBL 2nd review", "PBL second review is on 4th december 2026"),
            ("Timings", "Collection of hall tickets for end semister", "Collection of hall tickets for end semister from 21st to 24th make sure the submissions are done otherwise you won't receive your hall ticket."),
            ("Exams", "END-Semester Exams", "END-semester exams begin on 11th january, 2027 onwards. Hall tickets are available on the erp portal."),
            ("Rules", "Attendance Policy", "Students must maintain at least 75% attendance in every subject to appear for final exams."),
            ("Faculty", "HOD", "Dr. kiran Devade is the Head of the basis science engineering Department (Room A203)."),
            ("Contact", "Exam Cell", "For exam queries, email exams@icemcollege.edu.in or visit student council room.")
        ]
        cursor.executemany(
            "INSERT INTO college_info (category, topic, details) VALUES (?, ?, ?)",
            sample_data
        )

    conn.commit()
    conn.close()

init_db()

# ==========================================
# 2. DATA MODELS
# ==========================================
class StudentRequest(BaseModel):
    question: str
    mode: str = "tutor"

class CollegeDataInput(BaseModel):
    category: str
    topic: str
    details: str

# ==========================================
# 3. NLP KEYWORD EXTRACTION & SQL SEARCH
# ==========================================
def search_college_db(question: str) -> str:
    # Stop-word removal & tokenization (NLP preprocessing)
    stop_words = {
        "what", "when", "where", "who", "is", "are", "the", "a", "an",
        "in", "on", "for", "to", "of", "tell", "me", "about", "can", "you", "how"
    }
    words = re.findall(r'\b\w+\b', question.lower())
    keywords = [w for w in words if w not in stop_words and len(w) > 2]

    conn = sqlite3.connect(DB_NAME)
    cursor = conn.cursor()

    matched_rows = []
    if keywords:
        query_parts = []
        params = []
        for kw in keywords:
            query_parts.append("(LOWER(category) LIKE ? OR LOWER(topic) LIKE ? OR LOWER(details) LIKE ?)")
            params.extend([f"%{kw}%", f"%{kw}%", f"%{kw}%"])
        
        sql = f"SELECT DISTINCT category, topic, details FROM college_info WHERE {' OR '.join(query_parts)} LIMIT 5"
        cursor.execute(sql, params)
        matched_rows = cursor.fetchall()

    # Fallback: load general college records if no keyword matched
    if not matched_rows:
        cursor.execute("SELECT category, topic, details FROM college_info LIMIT 5")
        matched_rows = cursor.fetchall()

    conn.close()

    if not matched_rows:
        return "No college records found."

    return "\n".join([f"- [{row}] {row}: {row}" for row in matched_rows])

# ==========================================
# 4. NLP PROMPT BUILDER
# ==========================================
def build_nlp_prompt(question: str, mode: str) -> str:
    college_context = search_college_db(question)
    
    base_prompt = (
        "You are a helpful Student Assistant AI. Use the Official College Database records below "
        "to answer college-related questions accurately. If the question is a general academic subject "
        "not in the database, explain it clearly using your general knowledge.\n\n"
        f"=== OFFICIAL COLLEGE DATABASE ===\n{college_context}\n=================================\n\n"
    )

    if mode == "summarize":
        return base_prompt + "Summarize these study notes into clear, concise bullet points:\n\n" + question
    elif mode == "quiz":
        return base_prompt + "Create 3 short practice questions with answers at the end based on:\n\n" + question
    else:
        return base_prompt + "Student Question: " + question

# ==========================================
# 5. API ENDPOINTS
# ==========================================
@app.get("/")
def serve_frontend():
    return FileResponse("index.html")

@app.get("/history")
def get_history():
    conn = sqlite3.connect(DB_NAME)
    cursor = conn.cursor()
    cursor.execute("SELECT mode, question, answer, timestamp FROM chat_history ORDER BY id DESC LIMIT 10")
    rows = cursor.fetchall()
    conn.close()
    return [{"mode": r, "question": r, "answer": r, "timestamp": r} for r in rows]

@app.post("/add-college-info")
def add_college_info(data: CollegeDataInput):
    conn = sqlite3.connect(DB_NAME)
    cursor = conn.cursor()
    cursor.execute(
        "INSERT INTO college_info (category, topic, details) VALUES (?, ?, ?)",
        (data.category, data.topic, data.details)
    )
    conn.commit()
    conn.close()
    return {"message": "College record successfully saved to SQL database!"}

@app.post("/ask")
def ask_ai(request: StudentRequest):
    nlp_prompt = build_nlp_prompt(request.question, request.mode)
    
    ollama_url = "http://localhost:11434/api/generate"
    payload = {
        "model": "llama3.2",
        "prompt": nlp_prompt,
        "stream": False
    }

    try:
        response = requests.post(ollama_url, json=payload)
        response.raise_for_status()
        ai_answer = response.json().get("response", "No response from AI.")

        # Save Q&A into SQLite chat_history table
        conn = sqlite3.connect(DB_NAME)
        cursor = conn.cursor()
        cursor.execute(
            "INSERT INTO chat_history (mode, question, answer, timestamp) VALUES (?, ?, ?, ?)",
            (request.mode, request.question, ai_answer, datetime.now().strftime("%Y-%m-%d %H:%M:%S"))
        )
        conn.commit()
        conn.close()

        return {"answer": ai_answer}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Ollama connection error: {str(e)}")
