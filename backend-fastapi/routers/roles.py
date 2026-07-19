from fastapi import APIRouter, Depends, HTTPException
from config.supabase import supabase
from schemas.models import RoleCreate, RoleUpdate, SuccessResponse
from dependencies import require_permission

router = APIRouter(prefix="/api/roles", tags=["Roles"])

@router.get("")
def get_roles(current_user: dict = Depends(require_permission(''))):
    response = supabase.table('roles').select('*').order('created_at').execute()
    return {"success": True, "data": response.data}

@router.post("", response_model=SuccessResponse)
def create_role(role: RoleCreate, current_user: dict = Depends(require_permission(''))):
    existing = supabase.table('roles').select('id').eq('name', role.name).execute()
    if existing.data:
        raise HTTPException(status_code=400, detail="Role name already exists")
        
    response = supabase.table('roles').insert(role.model_dump()).execute()
    if not response.data:
        raise HTTPException(status_code=400, detail="Failed to create role")
        
    return {"success": True, "message": "Role created successfully"}

@router.put("/{id}", response_model=SuccessResponse)
def update_role(id: str, role: RoleUpdate, current_user: dict = Depends(require_permission(''))):
    # Protect default roles
    existing_role = supabase.table('roles').select('name').eq('id', id).execute()
    if existing_role.data and existing_role.data[0]['name'] == 'Admin':
        raise HTTPException(status_code=403, detail="Cannot modify the Admin role")

    data = {k: v for k, v in role.model_dump().items() if v is not None}
    
    if role.name:
        existing = supabase.table('roles').select('id').eq('name', role.name).neq('id', id).execute()
        if existing.data:
            raise HTTPException(status_code=400, detail="Role name already exists")
            
    if not data:
        return {"success": True, "message": "No changes to update"}
        
    response = supabase.table('roles').update(data).eq('id', id).execute()
    if not response.data:
        raise HTTPException(status_code=404, detail="Role not found")
        
    return {"success": True, "message": "Role updated successfully"}

@router.delete("/{id}", response_model=SuccessResponse)
def delete_role(id: str, current_user: dict = Depends(require_permission(''))):
    existing_role = supabase.table('roles').select('name').eq('id', id).execute()
    if existing_role.data and existing_role.data[0]['name'] in ['Admin', 'Editor', 'Viewer']:
        raise HTTPException(status_code=403, detail="Cannot delete default system roles")
        
    response = supabase.table('roles').delete().eq('id', id).execute()
    if not response.data:
        raise HTTPException(status_code=404, detail="Role not found")
        
    return {"success": True, "message": "Role deleted successfully"}
