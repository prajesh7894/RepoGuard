from pydantic import BaseModel, EmailStr
from typing import Optional, List
import datetime

class UserCreate(BaseModel):
    name: Optional[str] = None
    email: EmailStr
    password: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class ChatMessage(BaseModel):
    role: str
    text: str

class ChatRequest(BaseModel):
    message: str
    history: List[ChatMessage] = []

class AIReviewRequest(BaseModel):
    code: str

class WebhookCreate(BaseModel):
    webhook_url: str

class SlackWebhookUpdate(BaseModel):
    slackWebhook: Optional[str] = None

class RepoCreate(BaseModel):
    url: str
    name: Optional[str] = None
    lang: Optional[str] = "Unknown"
    visibility: Optional[str] = "Public"

class UserResponse(BaseModel):
    id: int
    email: str
    name: Optional[str] = None
    hasGithubToken: bool = False

    class Config:
        orm_mode = True

class OrganizationCreate(BaseModel):
    name: str

class OrganizationResponse(BaseModel):
    id: int
    name: str

    class Config:
        orm_mode = True

class OrganizationMemberResponse(BaseModel):
    id: int
    orgId: int
    userId: int
    role: str
    user: Optional[UserResponse] = None

    class Config:
        orm_mode = True

class NotificationResponse(BaseModel):
    id: int
    userId: int
    type: str
    title: str
    message: str
    unread: bool
    createdAt: datetime.datetime

    class Config:
        orm_mode = True

class PreferencesUpdate(BaseModel):
    preferences: str

class IgnoreFindingRequest(BaseModel):
    findingHash: str
    reason: str

class CustomRuleCreate(BaseModel):
    name: str
    description: Optional[str] = None
    pattern: str
    severity: str

class CustomRuleResponse(BaseModel):
    id: int
    name: str
    description: Optional[str] = None
    pattern: str
    severity: str
    createdAt: datetime.datetime

    class Config:
        orm_mode = True
