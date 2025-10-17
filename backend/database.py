import sqlite3
from dotenv import load_dotenv
import os


load_dotenv()

DB_PATH = os.getenv("DB_PATH", "chat.db")

def init_db():
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS conversations (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT DEFAULT 'New Chat'
    )
    """)
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS messages (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        conversation_id INTEGER,
        sender TEXT,
        text TEXT,
        FOREIGN KEY(conversation_id) REFERENCES conversations(id)
    )
    """)
    conn.commit()
    conn.close()

def create_new_conversation():
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    cursor.execute("INSERT INTO conversations (title) VALUES ('New Chat')")
    conn.commit()
    conv_id = cursor.lastrowid
    conn.close()
    return conv_id

def list_conversations():
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    cursor.execute("SELECT id, title FROM conversations")
    rows = cursor.fetchall()
    conn.close()
    return [{"id": r[0], "title": r[1]} for r in rows]

def save_message(conversation_id, sender, text):
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    cursor.execute("INSERT INTO messages (conversation_id, sender, text) VALUES (?, ?, ?)", (conversation_id, sender, text))
    
    # If this is the first user message, update the conversation title
    if sender == "user":
        cursor.execute("SELECT COUNT(*) FROM messages WHERE conversation_id=? AND sender='user'", (conversation_id,))
        count = cursor.fetchone()[0]
        if count == 1:
            # Generate a 5-word summary from text
            words = text.split()
            summary = " ".join(words[:5])
            cursor.execute("UPDATE conversations SET title=? WHERE id=?", (summary, conversation_id))
    
    conn.commit()
    conn.close()

def get_messages_by_conversation(conversation_id):
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    cursor.execute("SELECT sender, text FROM messages WHERE conversation_id = ? ORDER BY id", (conversation_id,))
    rows = cursor.fetchall()
    conn.close()
    return [{"sender": r[0], "text": r[1]} for r in rows]

def delete_conversation(conversation_id: int) -> bool:
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    cursor.execute("SELECT id FROM conversations WHERE id = ?", (conversation_id,))
    row = cursor.fetchone()
    if not row:
        conn.close()
        return False
    cursor.execute("DELETE FROM messages WHERE conversation_id = ?", (conversation_id,))
    cursor.execute("DELETE FROM conversations WHERE id = ?", (conversation_id,))
    conn.commit()
    conn.close()
    return True


init_db()
