from fastapi import APIRouter, Depends, Query
from typing import Optional

from config.supabase import supabase
from dependencies import require_permission

router = APIRouter(prefix="/api/logs", tags=["Logs"])

@router.get("")
def get_logs(
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
    type: Optional[str] = None,
    q: Optional[str] = None,
    from_date: Optional[str] = Query(None, alias="from"),
    to_date: Optional[str] = Query(None, alias="to"),
    current_user: dict = Depends(require_permission(''))
):
    offset = (page - 1) * limit
    
    query = supabase.table('logs').select('*, users(email)', count='exact')
    
    if type and type != 'all':
        query = query.eq('type', type)
    if q:
        query = query.ilike('message', f'%{q}%')
    if from_date:
        query = query.gte('created_at', f"{from_date}T00:00:00Z")
    if to_date:
        query = query.lte('created_at', f"{to_date}T23:59:59Z")
        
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
