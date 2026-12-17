import os
from dotenv import load_dotenv
load_dotenv()





ALLOWED_ORIGIN = os.getenv("ALLOWED_ORIGIN", "http://127.0.0.1:5000")
LLM_API_KEY = os.getenv("LLM_API_KEY")