from fastapi import APIRouter
from data import profile
router=APIRouter()
print("profile.py loaded")
@router.get('/profile')
def get_profile():
    print("get_profile called")

    return profile