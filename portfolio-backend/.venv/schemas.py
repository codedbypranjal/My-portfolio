from pydantic import BaseModel, Field
class ChatRequest(BaseModel):
    username:str= Field(default="There")
    message:str= Field(min_length=1, max_length=500)