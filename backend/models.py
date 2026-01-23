from pydantic import BaseModel, EmailStr, Field, ConfigDict
from typing import Optional, List
from datetime import datetime
from enum import Enum

class UserRole(str, Enum):
    PATIENT = "patient"
    DOCTOR = "doctor"
    ADMIN = "admin"

class AccessStatus(str, Enum):
    PENDING = "pending"
    APPROVED = "approved"
    REJECTED = "rejected"
    REVOKED = "revoked"

class UserBase(BaseModel):
    email: EmailStr
    name: str
    role: UserRole
    wallet_address: Optional[str] = None

class UserCreate(UserBase):
    password: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class User(UserBase):
    model_config = ConfigDict(extra="ignore")
    id: str
    created_at: datetime

class MedicalRecordCreate(BaseModel):
    title: str
    description: Optional[str] = None

class MedicalRecord(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    owner_id: str
    owner_address: str
    title: str
    description: Optional[str] = None
    ipfs_hash: str
    encrypted_key: str
    blockchain_tx: str
    created_at: datetime

class AccessRequest(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    doctor_id: str
    patient_id: str
    patient_address: str
    status: AccessStatus
    blockchain_tx: Optional[str] = None
    created_at: datetime
    updated_at: datetime

class AccessRequestCreate(BaseModel):
    patient_id: str

class AccessRequestUpdate(BaseModel):
    status: AccessStatus
    blockchain_tx: Optional[str] = None

class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"

class BlockchainLog(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    tx_hash: str
    event_type: str
    user_address: str
    timestamp: datetime