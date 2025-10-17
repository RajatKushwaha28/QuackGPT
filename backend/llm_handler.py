import subprocess
from dotenv import load_dotenv
import os

load_dotenv()

MODEL_NAME = os.getenv("MODEL_NAME", "mistral:7b-instruct-q4_K_M")


def query_llm(prompt: str) -> str:
    """
    Queries the local Ollama LLM and returns text output.
    """
    try:
        # Note: Ollama CLI changed; prompt passed as argument
        result = subprocess.run(
            ["ollama", "run", MODEL_NAME, prompt],
            capture_output=True,
            text=True
        )
        print(MODEL_NAME)
        return result.stdout.strip()
    except Exception as e:
        return f"Error: {e}"
