from fastapi import FastAPI, APIRouter, HTTPException, Depends, File, UploadFile, Form
from fastapi.security import HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from typing import List
import uuid
from datetime import datetime, timezone

from models import (
    UserCreate, UserLogin, User, Token, UserRole,
    MedicalRecordCreate, MedicalRecord,
    AccessRequest, AccessRequestCreate, AccessRequestUpdate, AccessStatus,
    BlockchainLog
)
from auth import (
    get_password_hash, verify_password, create_access_token, 
    get_current_user, security
)
from encryption import encryption_service
from ipfs_service import ipfs_service

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# ============= AUTH ENDPOINTS =============

@api_router.post("/auth/register", response_model=User)
async def register(user: UserCreate):
    # Check if user exists
    existing_user = await db.users.find_one({"email": user.email}, {"_id": 0})
    if existing_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    # Create user
    user_dict = user.model_dump()
    user_dict['id'] = str(uuid.uuid4())
    user_dict['created_at'] = datetime.now(timezone.utc).isoformat()
    user_dict['password_hash'] = get_password_hash(user_dict.pop('password'))
    
    await db.users.insert_one(user_dict.copy())
    
    # Return user without password_hash
    user_dict.pop('password_hash', None)
    return User(**user_dict)

@api_router.post("/auth/login", response_model=Token)
async def login(credentials: UserLogin):
    user = await db.users.find_one({"email": credentials.email}, {"_id": 0})
    if not user or not verify_password(credentials.password, user['password_hash']):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    token = create_access_token(data={"sub": user['id'], "email": user['email'], "role": user['role']})
    return Token(access_token=token)

@api_router.get("/user/me", response_model=User)
async def get_current_user_info(credentials: HTTPAuthorizationCredentials = Depends(security)):
    payload = get_current_user(credentials)
    user = await db.users.find_one({"id": payload['sub']}, {"_id": 0, "password_hash": 0})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return User(**user)

# ============= RECORDS ENDPOINTS =============

@api_router.post("/records/upload")
async def upload_record(
    title: str = Form(...),
    description: str = Form(None),
    file: UploadFile = File(...),
    blockchain_tx: str = Form(...),
    ipfs_hash: str = Form(...),
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    payload = get_current_user(credentials)
    user = await db.users.find_one({"id": payload['sub']}, {"_id": 0})
    
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    if user['role'] != UserRole.PATIENT:
        raise HTTPException(status_code=403, detail="Only patients can upload records")
    
    # Read file
    file_data = await file.read()
    
    # Encrypt file
    encrypted_data, encryption_key = encryption_service.encrypt_file(file_data)
    
    # Create record
    record_dict = {
        'id': str(uuid.uuid4()),
        'owner_id': user['id'],
        'owner_address': user.get('wallet_address', ''),
        'title': title,
        'description': description,
        'ipfs_hash': ipfs_hash,
        'encrypted_key': encryption_key,
        'blockchain_tx': blockchain_tx,
        'created_at': datetime.now(timezone.utc).isoformat()
    }
    
    await db.medical_records.insert_one(record_dict.copy())
    
    # Log blockchain event
    await db.blockchain_logs.insert_one({
        'id': str(uuid.uuid4()),
        'tx_hash': blockchain_tx,
        'event_type': 'RecordAdded',
        'user_address': user.get('wallet_address', ''),
        'timestamp': datetime.now(timezone.utc).isoformat()
    })
    
    return {"message": "Record uploaded successfully", "record_id": record_dict['id']}

@api_router.get("/records/list", response_model=List[MedicalRecord])
async def list_records(credentials: HTTPAuthorizationCredentials = Depends(security)):
    payload = get_current_user(credentials)
    user = await db.users.find_one({"id": payload['sub']}, {"_id": 0})
    
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    if user['role'] == UserRole.PATIENT:
        # Patient sees their own records
        records = await db.medical_records.find({"owner_id": user['id']}, {"_id": 0}).to_list(100)
    elif user['role'] == UserRole.DOCTOR:
        # Doctor sees records they have access to
        # Find patients who granted access
        access_requests = await db.access_requests.find({
            "doctor_id": user['id'],
            "status": AccessStatus.APPROVED
        }, {"_id": 0}).to_list(100)
        
        patient_ids = [req['patient_id'] for req in access_requests]
        records = await db.medical_records.find({"owner_id": {"$in": patient_ids}}, {"_id": 0}).to_list(100)
    else:
        # Admin sees all records
        records = await db.medical_records.find({}, {"_id": 0}).to_list(100)
    
    return records

@api_router.get("/records/{record_id}")
async def get_record(record_id: str, credentials: HTTPAuthorizationCredentials = Depends(security)):
    payload = get_current_user(credentials)
    user = await db.users.find_one({"id": payload['sub']}, {"_id": 0})
    
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    record = await db.medical_records.find_one({"id": record_id}, {"_id": 0})
    if not record:
        raise HTTPException(status_code=404, detail="Record not found")
    
    # Check access permissions
    if user['role'] == UserRole.PATIENT:
        if record['owner_id'] != user['id']:
            raise HTTPException(status_code=403, detail="Access denied")
    elif user['role'] == UserRole.DOCTOR:
        # Check if doctor has access
        access = await db.access_requests.find_one({
            "doctor_id": user['id'],
            "patient_id": record['owner_id'],
            "status": AccessStatus.APPROVED
        }, {"_id": 0})
        if not access:
            raise HTTPException(status_code=403, detail="Access denied")
    
    return record

@api_router.get("/records/{record_id}/download")
async def download_record(record_id: str, credentials: HTTPAuthorizationCredentials = Depends(security)):
    payload = get_current_user(credentials)
    user = await db.users.find_one({"id": payload['sub']}, {"_id": 0})
    
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    record = await db.medical_records.find_one({"id": record_id}, {"_id": 0})
    if not record:
        raise HTTPException(status_code=404, detail="Record not found")
    
    # Check access permissions
    if user['role'] == UserRole.PATIENT:
        if record['owner_id'] != user['id']:
            raise HTTPException(status_code=403, detail="Access denied")
    elif user['role'] == UserRole.DOCTOR:
        access = await db.access_requests.find_one({
            "doctor_id": user['id'],
            "patient_id": record['owner_id'],
            "status": AccessStatus.APPROVED
        }, {"_id": 0})
        if not access:
            raise HTTPException(status_code=403, detail="Access denied")
    
    try:
        # Download from IPFS
        encrypted_data = ipfs_service.download_file(record['ipfs_hash'])
        # Decrypt
        decrypted_data = encryption_service.decrypt_file(encrypted_data, record['encrypted_key'])
        
        return {
            "ipfs_hash": record['ipfs_hash'],
            "data": decrypted_data.decode('latin-1'),
            "title": record['title']
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to download record: {str(e)}")

# ============= ACCESS MANAGEMENT ENDPOINTS =============

@api_router.post("/access/request")
async def request_access(
    request: AccessRequestCreate,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    payload = get_current_user(credentials)
    user = await db.users.find_one({"id": payload['sub']}, {"_id": 0})
    
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    if user['role'] != UserRole.DOCTOR:
        raise HTTPException(status_code=403, detail="Only doctors can request access")
    
    patient = await db.users.find_one({"id": request.patient_id}, {"_id": 0})
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    
    # Check if request already exists
    existing = await db.access_requests.find_one({
        "doctor_id": user['id'],
        "patient_id": request.patient_id,
        "status": {"$in": [AccessStatus.PENDING, AccessStatus.APPROVED]}
    }, {"_id": 0})
    
    if existing:
        raise HTTPException(status_code=400, detail="Access request already exists")
    
    access_dict = {
        'id': str(uuid.uuid4()),
        'doctor_id': user['id'],
        'patient_id': request.patient_id,
        'patient_address': patient.get('wallet_address', ''),
        'status': AccessStatus.PENDING,
        'blockchain_tx': None,
        'created_at': datetime.now(timezone.utc).isoformat(),
        'updated_at': datetime.now(timezone.utc).isoformat()
    }
    
    await db.access_requests.insert_one(access_dict.copy())
    
    return {"message": "Access request sent", "request_id": access_dict['id']}

@api_router.get("/access/requests/incoming", response_model=List[AccessRequest])
async def get_incoming_requests(credentials: HTTPAuthorizationCredentials = Depends(security)):
    payload = get_current_user(credentials)
    user = await db.users.find_one({"id": payload['sub']}, {"_id": 0})
    
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    if user['role'] != UserRole.PATIENT:
        raise HTTPException(status_code=403, detail="Only patients can view incoming requests")
    
    requests = await db.access_requests.find({"patient_id": user['id']}, {"_id": 0}).to_list(100)
    return requests

@api_router.get("/access/requests/outgoing", response_model=List[AccessRequest])
async def get_outgoing_requests(credentials: HTTPAuthorizationCredentials = Depends(security)):
    payload = get_current_user(credentials)
    user = await db.users.find_one({"id": payload['sub']}, {"_id": 0})
    
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    \n    if user['role'] != UserRole.DOCTOR:\n        raise HTTPException(status_code=403, detail=\"Only doctors can view outgoing requests\")\n    \n    requests = await db.access_requests.find({\"doctor_id\": user['id']}, {\"_id\": 0}).to_list(100)\n    return requests\n\n@api_router.post(\"/access/grant/{request_id}\")\nasync def grant_access(\n    request_id: str,\n    blockchain_tx: str = Form(...),\n    credentials: HTTPAuthorizationCredentials = Depends(security)\n):\n    payload = get_current_user(credentials)\n    user = await db.users.find_one({\"id\": payload['sub']}, {\"_id\": 0})\n    \n    if not user:\n        raise HTTPException(status_code=404, detail=\"User not found\")\n    \n    if user['role'] != UserRole.PATIENT:\n        raise HTTPException(status_code=403, detail=\"Only patients can grant access\")\n    \n    access_req = await db.access_requests.find_one({\"id\": request_id}, {\"_id\": 0})\n    if not access_req:\n        raise HTTPException(status_code=404, detail=\"Request not found\")\n    \n    if access_req['patient_id'] != user['id']:\n        raise HTTPException(status_code=403, detail=\"Access denied\")\n    \n    # Update request status\n    await db.access_requests.update_one(\n        {\"id\": request_id},\n        {\"$set\": {\n            \"status\": AccessStatus.APPROVED,\n            \"blockchain_tx\": blockchain_tx,\n            \"updated_at\": datetime.now(timezone.utc).isoformat()\n        }}\n    )\n    \n    # Log blockchain event\n    await db.blockchain_logs.insert_one({\n        'id': str(uuid.uuid4()),\n        'tx_hash': blockchain_tx,\n        'event_type': 'AccessGranted',\n        'user_address': user.get('wallet_address', ''),\n        'timestamp': datetime.now(timezone.utc).isoformat()\n    })\n    \n    return {\"message\": \"Access granted successfully\"}\n\n@api_router.post(\"/access/revoke/{request_id}\")\nasync def revoke_access(\n    request_id: str,\n    blockchain_tx: str = Form(...),\n    credentials: HTTPAuthorizationCredentials = Depends(security)\n):\n    payload = get_current_user(credentials)\n    user = await db.users.find_one({\"id\": payload['sub']}, {\"_id\": 0})\n    \n    if not user:\n        raise HTTPException(status_code=404, detail=\"User not found\")\n    \n    if user['role'] != UserRole.PATIENT:\n        raise HTTPException(status_code=403, detail=\"Only patients can revoke access\")\n    \n    access_req = await db.access_requests.find_one({\"id\": request_id}, {\"_id\": 0})\n    if not access_req:\n        raise HTTPException(status_code=404, detail=\"Request not found\")\n    \n    if access_req['patient_id'] != user['id']:\n        raise HTTPException(status_code=403, detail=\"Access denied\")\n    \n    # Update request status\n    await db.access_requests.update_one(\n        {\"id\": request_id},\n        {\"$set\": {\n            \"status\": AccessStatus.REVOKED,\n            \"blockchain_tx\": blockchain_tx,\n            \"updated_at\": datetime.now(timezone.utc).isoformat()\n        }}\n    )\n    \n    # Log blockchain event\n    await db.blockchain_logs.insert_one({\n        'id': str(uuid.uuid4()),\n        'tx_hash': blockchain_tx,\n        'event_type': 'AccessRevoked',\n        'user_address': user.get('wallet_address', ''),\n        'timestamp': datetime.now(timezone.utc).isoformat()\n    })\n    \n    return {\"message\": \"Access revoked successfully\"}\n\n@api_router.get(\"/users/search\")\nasync def search_users(\n    role: str = None,\n    email: str = None,\n    credentials: HTTPAuthorizationCredentials = Depends(security)\n):\n    payload = get_current_user(credentials)\n    \n    query = {}\n    if role:\n        query['role'] = role\n    if email:\n        query['email'] = {\"$regex\": email, \"$options\": \"i\"}\n    \n    users = await db.users.find(query, {\"_id\": 0, \"password_hash\": 0}).to_list(100)\n    return users\n\n# Include the router in the main app\napp.include_router(api_router)\n\napp.add_middleware(\n    CORSMiddleware,\n    allow_credentials=True,\n    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),\n    allow_methods=[\"*\"],\n    allow_headers=[\"*\"],\n)\n\n@app.on_event(\"shutdown\")\nasync def shutdown_db_client():\n    client.close()\n