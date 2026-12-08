from pydantic import BaseModel, Field
from typing import List


class KudosCreateSchema(BaseModel):
    receiver_id: int
    message: str = Field(min_length=10, max_length=280)
    tag_ids: List[int] = Field(min_length=1, max_length=3)


class KudosResponse(BaseModel):
    id: int
    giver_id: int
    receiver_id: int
    message: str
    week_key: str
    is_hidden: bool
    created_at: object
    tags: list

    class Config:
        from_attributes = True