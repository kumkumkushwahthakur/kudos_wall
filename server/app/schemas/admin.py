from pydantic import BaseModel, Field
from typing import Literal


class CampusCreateSchema(BaseModel):
    name: str = Field(min_length=2, max_length=100)


class RoleUpdateSchema(BaseModel):
    role: Literal["member", "campus_admin", "org_admin"]


class UserStatusSchema(BaseModel):
    is_active: bool