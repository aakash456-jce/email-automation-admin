from fastapi import APIRouter, Depends, HTTPException, Query
import bcrypt
from typing import Optional

from config.supabase import supabase
from schemas.models import UserCreate, UserUpdate, StatusUpdate, SuccessResponse
from dependencies import require_permission

router = APIRouter(prefix="/api/users", tags=["Users"])

@router.get("")
def get_users(
    page: int = Query(1, ge=1),
    limit: int = Query(10, ge=1, le=100),
    q: Optional[str] = None,
    current_user: dict = Depends(require_permission(''))
):
    offset = (page - 1) * limit
    
    query = supabase.table('users').select('*, roles(name)', count='exact')
    
    if q:
        query = query.or_(f"name.ilike.%{q}%,email.ilike.%{q}%")
        
    response = query.order('created_at', desc=True).range(offset, offset + limit - 1).execute()
    
    # Remove password hashes from response
    users = []
    for user in response.data:
        user_copy = user.copy()
        user_copy.pop('password_hash', None)
        users.append(user_copy)
        
    total = response.count if response.count is not None else 0
    pages = (total + limit - 1) // limit
    
    return {
        "success": True,
        "data": users,
        "pagination": {
            "total": total,
            "page": page,
            "limit": limit,
            "pages": pages
        }
    }

@router.post("", response_model=SuccessResponse)
def create_user(user: UserCreate, current_user: dict = Depends(require_permission(''))):
    # Check if email exists
    existing = supabase.table('users').select('id').eq('email', user.email).execute()
    if existing.data:
        raise HTTPException(status_code=400, detail="Email already in use")
        
    password_hash = bcrypt.hashpw(user.password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')
    
    data = {
        "name": user.name,
        "email": user.email,
        "password_hash": password_hash,
        "role_id": user.role_id,
        "is_active": True
    }
    
    response = supabase.table('users').insert(data).execute()
    if not response.data:
        raise HTTPException(status_code=400, detail="Failed to create user")
        
    # Log activity
    supabase.table('logs').insert({
        'type': 'audit',
        'message': f'User "{user.email}" created',
        'user_id': current_user['id']
    }).execute()
        
    return {"success": True, "message": "User created successfully"}

@router.put("/{id}", response_model=SuccessResponse)
def update_user(id: str, user: UserUpdate, current_user: dict = Depends(require_permission(''))):
    data = {k: v for k, v in user.model_dump().items() if v is not None and k != 'password'}
    
    if user.password:
        data['password_hash'] = bcrypt.hashpw(user.password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')
        
    if user.email:
        existing = supabase.table('users').select('id').eq('email', user.email).neq('id', id).execute()
        if existing.data:
            raise HTTPException(status_code=400, detail="Email already in use")
            
    if not data:
        return {"success": True, "message": "No changes to update"}
        
    response = supabase.table('users').update(data).eq('id', id).execute()
    if not response.data:
        raise HTTPException(status_code=404, detail="User not found")
        
    return {"success": True, "message": "User updated successfully"}

@router.patch("/{id}/status", response_model=SuccessResponse)
def update_user_status(id: str, status: StatusUpdate, current_user: dict = Depends(require_permission(''))):
    if id == current_user['id']:
        raise HTTPException(status_code=400, detail="Cannot change your own status")
        
    response = supabase.table('users').update({'is_active': status.is_active}).eq('id', id).execute()
    if not response.data:
        raise HTTPException(status_code=404, detail="User not found")
        
    return {"success": True, "message": "User status updated"}

@router.delete("/{id}", response_model=SuccessResponse)
def delete_user(id: str, current_user: dict = Depends(require_permission(''))):
    if id == current_user['id']:
        raise HTTPException(status_code=400, detail="Cannot delete your own account")
        
    response = supabase.table('users').delete().eq('id', id).execute()
    if not response.data:
        raise HTTPException(status_code=404, detail="User not found")
        
    # Log activity
    supabase.table('logs').insert({
        'type': 'audit',
        'message': f'User deleted',
        'user_id': current_user['id']
    }).execute()
        
    return {"success": True, "message": "User deleted successfully"}
