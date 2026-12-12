from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from database import get_db
from models import Skills
from schemas import SkillOut

router = APIRouter(
    prefix="/skills",
    tags=["Skills"]
)


@router.get("/", response_model=list[SkillOut])
async def get_skills(db: Session = Depends(get_db)):
    return db.query(Skills).order_by(Skills.id).all()

