from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from backend.llm_handler import query_llm
from backend.file_processor import process_file
from backend.database import save_message, get_messages_by_conversation, create_new_conversation, list_conversations, delete_conversation
import json
import os
from dotenv import load_dotenv

load_dotenv()

ALLOWED_ORIGINS = os.getenv("ALLOWED_ORIGINS", "*").split(",")

app = FastAPI(title="QuackGPT")

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.post("/ask")
async def ask_question(
    question: str = Form(...),
    conversation_id: int = Form(...),
    file: UploadFile | None = None,
    history: str = Form("[]")
):
    chat_history = json.loads(history)
    chat_history.append({"sender": "user", "text": question})
    save_message(conversation_id, "user", question)

    file_text = ""
    if file:
        file_text = await process_file(file)

    context_text = """You are a helpful AI assistant named QuackGPT.  
Always respond concisely, politely, and naturally in a conversational manner.  
Do not include reasoning, internal thoughts, or instructions to yourself.  
Greet the user politely and offer further assistance when appropriate.  
Format your answers clearly for all situations."""
    previous_messages = get_messages_by_conversation(conversation_id)[-5:]
    for msg in previous_messages:
        context_text += f"{msg['text']}\n"

    if file_text:
        context_text += f"\nExtra file content:\n{file_text}\n"

    context_text += f"{question}\nAssistant:"

    raw_answer = query_llm(context_text)
    clean_answer = raw_answer.replace("User:", "").replace("Bot:", "").replace("User 1:", "").replace("Assistant:", "").strip()

    save_message(conversation_id, "bot", clean_answer)

    return {"answer": clean_answer}

@app.get("/conversations")
def conversations():
    return list_conversations()

@app.get("/history/{conversation_id}")
def history(conversation_id: int):
    return get_messages_by_conversation(conversation_id)

@app.post("/new_conversation")
def new_conversation():
    return {"conversation_id": create_new_conversation()}

@app.delete("/conversation/{conversation_id}")
def delete_conv(conversation_id: int):
    success = delete_conversation(conversation_id)
    if not success:
        raise HTTPException(status_code=404, detail="Conversation not found")
    return {"detail": "Conversation deleted"}
