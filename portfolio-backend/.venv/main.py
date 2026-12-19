from fastapi import FastAPI,Body,HTTPException
from fastapi.middleware.cors import CORSMiddleware
from data import profile,skills,projects
from config import ALLOWED_ORIGIN
from schemas import ChatRequest
from routers.profile import router as profile_router
from routers.projects import router as projects_router
from llm import ask_llm
from rag import retrieve,load_chunks

app=FastAPI()
app.include_router(profile_router)
app.include_router(projects_router)

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGIN,
    allow_methods=["*"], 
    allow_headers=["*"],
)   
@app.get("/")
def home():
    

    # print('home() was called')
    return {"message": "Hello, World!"}


@app.get("/skills")
def get_skills(q: str=None):
    chosen_skill=[]
    if not q:
        return {"skills": skills}
    for skill in skills:
        if q.lower() in skill.lower():
            chosen_skill.append(skill)
    if len(chosen_skill) == 0:
        return {"error": "Skill not found"}
    
    return {"skills": chosen_skill}
    # return {'error': 'Skill not found'}

@app.get('/skills/{index}')
def skills_index(index:int):
    if 0 <= index < len(skills):
        return {"skill": skills[index]}
    raise HTTPException(status_code=404)


@app.get("/info")
def intro():
    return {"Name":"Iam Pranjal Sapkota", "Skills":skills}

@app.get("/hello")
def hello():
    return {"message": "Hello, World!, iam from /hello"}


chunks=load_chunks("knowledge.md")
@app.post('/chat')
def chat(request:ChatRequest):
    context_chunks=retrieve(request.message,chunks)
    reply=ask_llm(request.message,request.history,context_chunks)
    return {'reply':reply}