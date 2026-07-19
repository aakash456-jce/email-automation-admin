from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Optional
from datetime import datetime

from config.supabase import supabase
from schemas.models import TemplateCreate, TemplateUpdate, SuccessResponse
from dependencies import require_permission, get_current_user

router = APIRouter(prefix="/api/templates", tags=["Templates"])

@router.get("")
def get_templates(
    page: int = Query(1, ge=1),
    limit: int = Query(10, ge=1, le=100),
    q: Optional[str] = None,
    category: Optional[str] = None,
    current_user: dict = Depends(require_permission(''))
):
    offset = (page - 1) * limit
    
    query = supabase.table('templates').select('*', count='exact')
    
    if q:
        query = query.ilike('name', f'%{q}%')
    if category:
        query = query.eq('category', category)
        
    response = query.order('created_at', desc=True).range(offset, offset + limit - 1).execute()
    
    total = response.count if response.count is not None else 0
    pages = (total + limit - 1) // limit
    
    return {
        "success": True,
        "data": response.data,
        "pagination": {
            "total": total,
            "page": page,
            "limit": limit,
            "pages": pages
        }
    }

@router.get("/categories")
def get_categories(current_user: dict = Depends(require_permission(''))):
    response = supabase.table('templates').select('category').execute()
    categories = list(set([item['category'] for item in response.data if item.get('category')]))
    return {"success": True, "data": categories}

@router.get("/{id}")
def get_template(id: str, current_user: dict = Depends(require_permission(''))):
    response = supabase.table('templates').select('*').eq('id', id).execute()
    if not response.data:
        raise HTTPException(status_code=404, detail="Template not found")
    return {"success": True, "data": response.data[0]}

@router.post("", response_model=SuccessResponse)
def create_template(template: TemplateCreate, current_user: dict = Depends(require_permission(''))):
    data = template.model_dump()
    data['created_by'] = current_user['id']
    
    response = supabase.table('templates').insert(data).execute()
    if not response.data:
        raise HTTPException(status_code=400, detail="Failed to create template")
        
    return {"success": True, "message": "Template created successfully"}

@router.put("/{id}", response_model=SuccessResponse)
def update_template(id: str, template: TemplateUpdate, current_user: dict = Depends(require_permission(''))):
    data = {k: v for k, v in template.model_dump().items() if v is not None}
    if not data:
        return {"success": True, "message": "No changes to update"}
        
    data['updated_at'] = datetime.utcnow().isoformat()
    
    response = supabase.table('templates').update(data).eq('id', id).execute()
    if not response.data:
        raise HTTPException(status_code=404, detail="Template not found")
        
    return {"success": True, "message": "Template updated successfully"}

@router.delete("/{id}", response_model=SuccessResponse)
def delete_template(id: str, current_user: dict = Depends(require_permission(''))):
    response = supabase.table('templates').delete().eq('id', id).execute()
    if not response.data:
        raise HTTPException(status_code=404, detail="Template not found")
        
    return {"success": True, "message": "Template deleted successfully"}
