from fastapi import Depends, HTTPException, Request
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from jose import JWTError, jwt
from typing import Optional, List
from config.supabase import supabase, JWT_SECRET

security = HTTPBearer()

def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    token = credentials.credentials
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=["HS256"])
        user_id = payload.get("id")
        if user_id is None:
            raise HTTPException(status_code=401, detail="Invalid authentication credentials")
    except JWTError:
        raise HTTPException(status_code=401, detail="Invalid or expired token")

    response = supabase.table('users').select('*, roles(name, permissions)').eq('id', user_id).execute()
    if not response.data:
        raise HTTPException(status_code=401, detail="User not found")
    
    user = response.data[0]
    if not user.get('is_active'):
        raise HTTPException(status_code=403, detail="Account is deactivated")
        
    # Standardize roles/permissions access
    role_data = user.get('roles') or {}
    user['role_name'] = role_data.get('name', 'Viewer')
    user['permissions'] = role_data.get('permissions', [])
    
    return user

def require_permission(required_permission: str):
    def permission_checker(current_user: dict = Depends(get_current_user)):
        permissions = current_user.get('permissions', [])
        if required_permission not in permissions and current_user.get('role_name') != 'Admin':
            raise HTTPException(status_code=403, detail="Insufficient permissions")
        return current_user
    return permission_checker

def require_role(required_roles: List[str]):
    def role_checker(current_user: dict = Depends(get_current_user)):
        if current_user.get('role_name') not in required_roles and current_user.get('role_name') != 'Admin':
            raise HTTPException(status_code=403, detail="Insufficient role")
        return current_user
    return role_checker
