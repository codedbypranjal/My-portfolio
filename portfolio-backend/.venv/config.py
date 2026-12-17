import os
from dotenv import load_dotenv
load_dotenv()





ALLOWED_ORIGIN = os.getenv("ALLOWED_ORIGIN", "http://127.0.0.1:5000")
LLM_API_KEY = os.getenv("LLM_API_KEY")

if  LLM_API_KEY is None:
     raise ValueError("LLM_API_KEY is not set in the environment variables. Please set it before running the application.")
print("Key loaded:", LLM_API_KEY is not None)