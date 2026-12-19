import os
from dotenv import load_dotenv
load_dotenv()

ALLOWED_ORIGIN = os.getenv("ALLOWED_ORIGIN", "http://127.0.0.1:5000")
OLLAMA_MODEL = os.getenv("OLLAMA_MODEL") 
OLLAMA_BASE_URL = os.getenv("OLLAMA_BASE_URL") or "http://localhost:11434"


if  OLLAMA_MODEL is None:
     raise ValueError("LLM_API_KEY is not set in the environment variables. Please set it before running the application.")
print("Key loaded:", OLLAMA_MODEL is not None)