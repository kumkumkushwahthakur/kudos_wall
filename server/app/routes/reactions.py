from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_user
from app.models.user import User
from app.models.kudos import Kudos
from app.models.reaction import Reaction
from app.schemas.reaction import ReactionSchema


router = APIRouter(
    prefix="/api/reactions",
    tags=["Reactions"]
)



@router.post("/{kudos_id}")
def toggle_reaction(
    kudos_id: int,
    data: ReactionSchema,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    kudos = db.query(Kudos).filter(
        Kudos.id == kudos_id,
        Kudos.is_hidden == False,
        Kudos.withdrawn_at.is_(None)
    ).first()

    if not kudos:
<<<<<<< HEAD
        raise HTTPException(404, "Kudos not found")

    if kudos.giver_id == current_user.id:
        raise HTTPException(409, "You cannot react to your own kudos")
=======
        raise HTTPException(
            status_code=404,
            detail="Kudos not found"
        )

    if kudos.giver_id == current_user.id:
        raise HTTPException(
            status_code=409,
            detail="You cannot react to your own kudos"
        )
>>>>>>> ac738c3e75036b5b9ea56ac94b7f1333e24c3dea

    reaction = db.query(Reaction).filter(
        Reaction.kudos_id == kudos_id,
        Reaction.user_id == current_user.id
    ).first()

    if reaction and reaction.reaction_type == data.reaction_type:
        db.delete(reaction)
        db.commit()
        return {"message": "Reaction removed", "reaction": None}

<<<<<<< HEAD
    if reaction:
        reaction.reaction_type = data.reaction_type
    else:
        reaction = Reaction(
            kudos_id=kudos_id,
            user_id=current_user.id,
            reaction_type=data.reaction_type
        )
        db.add(reaction)

    db.commit()

    return {
        "message": "Reaction saved",
        "reaction": data.reaction_type
    }
=======
        return {
            "message": "Reaction removed",
            "reaction": None
        }
>>>>>>> ac738c3e75036b5b9ea56ac94b7f1333e24c3dea

    if reaction:
        reaction.reaction_type = data.reaction_type
    else:
        reaction = Reaction(
            kudos_id=kudos_id,
            user_id=current_user.id,
            reaction_type=data.reaction_type
        )
        db.add(reaction)

    db.commit()

    return {
        "message": "Reaction saved",
        "reaction": data.reaction_type
    }


@router.get("/{kudos_id}")
def get_reactions(
    kudos_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    reactions = db.query(Reaction).filter(
        Reaction.kudos_id == kudos_id
    ).all()

    counts = {
        "clap": 0,
        "fire": 0,
        "bulb": 0,
        "heart": 0
    }

    for reaction in reactions:
        counts[reaction.reaction_type] = (
            counts.get(reaction.reaction_type, 0) + 1
        )

    return counts