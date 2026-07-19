from pydantic import BaseModel, EmailStr, Field
from typing import Optional, List, Any
from datetime import datetime


# ---- Auth ----
class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1)

class UserResponse(BaseModel):
    id: str
    name: str
    email: str
    role: str = "Viewer"
    permissions: List[str] = []

class LoginResponse(BaseModel):
    success: bool = True
    token: str
    user: UserResponse

class MeResponse(BaseModel):
    success: bool = True
    user: UserResponse


# ---- Templates ----
class TemplateCreate(BaseModel):
    name: str = Field(min_length=1)
    subject: str = Field(min_length=1)
    body: str = Field(min_length=1)
    category: str = "General"
    type: str = "rich"
    tags: List[str] = []

class TemplateUpdate(BaseModel):
    name: Optional[str] = None
    subject: Optional[str] = None
    body: Optional[str] = None
    category: Optional[str] = None
    type: Optional[str] = None
    tags: Optional[List[str]] = None


# ---- Users ----
class UserCreate(BaseModel):
    name: str = Field(min_length=1)
    email: EmailStr
    password: str = Field(min_length=8)
    role_id: Optional[str] = None

class UserUpdate(BaseModel):
    name: Optional[str] = None
    email: Optional[EmailStr] = None
    password: Optional[str] = None
    role_id: Optional[str] = None

class StatusUpdate(BaseModel):
    is_active: bool


# ---- Roles ----
class RoleCreate(BaseModel):
    name: str = Field(min_length=1)
    permissions: List[str] = []

class RoleUpdate(BaseModel):
    name: Optional[str] = None
    permissions: Optional[List[str]] = None


# ---- Config ----
class ConfigUpdate(BaseModel):
    """Accepts arbitrary key-value pairs"""
    class Config:
        extra = "allow"


# ---- Generic ----
class SuccessResponse(BaseModel):
    success: bool = True
    message: str = ""

class ErrorResponse(BaseModel):
    success: bool = False
    message: str
    errors: List[Any] = []

class PaginationMeta(BaseModel):
    total: int
    page: int
    limit: int
    pages: int
