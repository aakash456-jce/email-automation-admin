from fastapi import APIRouter, Depends, HTTPException
import bcrypt
from jose import jwt
from datetime import datetime, timedelta
import uuid

from config.supabase import supabase, JWT_SECRET, JWT_EXPIRES_IN
from schemas.models import LoginRequest, LoginResponse, MeResponse, ErrorResponse
from dependencies import get_current_user

router = APIRouter(prefix="/api/auth", tags=["Auth"])

def create_access_token(data: dict, expires_delta: timedelta):
    to_encode = data.copy()
    expire = datetime.utcnow() + expires_delta
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, JWT_SECRET, algorithm="HS256")

def get_expires_timedelta(expires_in: str):
    if expires_in.endswith('d'):
        return timedelta(days=int(expires_in[:-1]))
    if expires_in.endswith('h'):
        return timedelta(hours=int(expires_in[:-1]))
    return timedelta(days=7) # Default

@router.post("/login", response_model=LoginResponse, responses={401: {"model": ErrorResponse}})
def login(req: LoginRequest):
    response = supabase.table('users').select('*, roles(name, permissions)').eq('email', req.email).execute()
    if not response.data:
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    user = response.data[0]
    
    # Check password using pure bcrypt
    try:
        if not bcrypt.checkpw(req.password.encode('utf-8'), user['password_hash'].encode('utf-8')):
            raise ValueError()
    except:
        raise HTTPException(status_code=401, detail="Invalid email or password")
        
    if not user.get('is_active'):
        raise HTTPException(status_code=403, detail="Account is deactivated")
        
    # Update last login
    supabase.table('users').update({'last_login': datetime.utcnow().isoformat()}).eq('id', user['id']).execute()
    
    # Generate token
    expires_delta = get_expires_timedelta(JWT_EXPIRES_IN)
    token = create_access_token({"id": user['id'], "role": user.get('roles', {}).get('name', 'Viewer')}, expires_delta)
    
    # Format response user
    role_data = user.get('roles') or {}
    formatted_user = {
        "id": user['id'],
        "name": user['name'],
        "email": user['email'],
        "role": role_data.get('name', 'Viewer'),
        "permissions": role_data.get('permissions', [])
    }
    
    return {"success": True, "token": token, "user": formatted_user}

@router.post("/logout")
def logout():
    return {"success": True, "message": "Logged out successfully"}

@router.get("/me", response_model=MeResponse)
def get_me(current_user: dict = Depends(get_current_user)):
    formatted_user = {
        "id": current_user['id'],
        "name": current_user['name'],
        "email": current_user['email'],
        "role": current_user.get('role_name', 'Viewer'),
        "permissions": current_user.get('permissions', [])
    }
    return {"success": True, "user": formatted_user}
