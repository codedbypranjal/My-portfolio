from fastapi import FastAPI,Body,HTTPException
from fastapi.middleware.cors import CORSMiddleware
from data import profile,skills,projects
from config import ALLOWED_ORIGIN
from schemas import ChatRequest
from routers.profile import router as profile_router


app=FastAPI()
app.include_router(profile_router)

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







@app.get('/projects')
def list_projects(limit : int = 10):
    return projects[:limit]

@app.get('/projects/{project_id}')
def get_project(project_id:int):
    for project in projects:
        if project['id'] == project_id:
            return project
    raise HTTPException(status_code=404, detail="Project not found")

@app.post('/chat')
def chat(request:ChatRequest):
    print("chat() was called") 
    # Here you can implement your chat logic, for now, we will just echo the message
    return {"response": f"Hey {request.username}!, you said: {request.message}"}