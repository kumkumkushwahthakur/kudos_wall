from typing import Literal

from pydantic import BaseModel, EmailStr, Field, ConfigDict


CampusName = Literal[
    "Sarjapur",
    "Pune",
    "Dantewada",
    "Jashpur",
    "Raipur",
    "Kishanganj",
    "Himachal Pradesh"
]


class SignupSchema(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    email: EmailStr
    campus: CampusName
    password: str = Field(min_length=8, max_length=72)


class LoginSchema(BaseModel):
    email: EmailStr
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    email: EmailStr
    campus: str
    role: str
    is_active: bool