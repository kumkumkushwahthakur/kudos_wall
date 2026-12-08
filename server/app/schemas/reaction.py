from pydantic import BaseModel
from typing import Literal


class ReactionSchema(BaseModel):
    reaction_type: Literal["clap", "fire", "bulb", "heart"]