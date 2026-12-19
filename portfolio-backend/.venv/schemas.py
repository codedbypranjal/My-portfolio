from pydantic import BaseModel, Field
from typing import Literal

class Message(BaseModel):
    role:Literal['user','assistant','system']
    content:str= Field(min_length=1,max_length=2000)

class ChatRequest(BaseModel):  
    username:str= Field(default="There")
    message:str= Field(min_length=1, max_length=500)

    history:list[Message]=Field(default_factory=list,max_length=20)  #nested class: every element of history must satisfy the json format with role and content as keys
    #default_factory:if nothing given , empty list. no more than 20 values per history


