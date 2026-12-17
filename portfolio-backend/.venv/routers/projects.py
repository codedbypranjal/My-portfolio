from fastapi import APIRouter, HTTPException
from data import projects

router=APIRouter(prefix="/projects")  #any router with this prefix will be accessed with /projects prefix in the url

@router.get('')
def list_projects(limit: int = 10):
    return projects[:limit]

@router.get('/{int:id}')
def get_project(int:id):
    for project in projects:
        if project['id'] == id:
            return project
    raise HTTPException(status_code=404, detail="Project not found")