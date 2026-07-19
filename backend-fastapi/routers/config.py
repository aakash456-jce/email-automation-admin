from fastapi import APIRouter, Depends, HTTPException
import smtplib
from email.mime.text import MIMEText

from config.supabase import supabase
from schemas.models import ConfigUpdate, SuccessResponse
from dependencies import require_permission

router = APIRouter(prefix="/api/config", tags=["Config"])

@router.get("/{group}")
def get_config(group: str, current_user: dict = Depends(require_permission(''))):
    response = supabase.table('config').select('*').eq('group_name', group).execute()
    
    config_obj = {}
    for item in response.data:
        if item.get('is_secret'):
            config_obj[item['key']] = '••••••••'
        else:
            config_obj[item['key']] = item['value']
            
    return {"success": True, "config": config_obj}

@router.put("/{group}", response_model=SuccessResponse)
def update_config(group: str, updates: ConfigUpdate, current_user: dict = Depends(require_permission(''))):
    update_data = updates.model_dump()
    
    for key, value in update_data.items():
        if value == '••••••••':
            continue
            
        supabase.table('config').update({'value': value}).eq('group_name', group).eq('key', key).execute()
        
    # Log activity
    supabase.table('logs').insert({
        'type': 'audit',
        'message': f'Configuration updated for group "{group}"',
        'user_id': current_user['id']
    }).execute()
        
    return {"success": True, "message": f"{group.capitalize()} configuration updated successfully"}

@router.post("/smtp/test", response_model=SuccessResponse)
def test_smtp(current_user: dict = Depends(require_permission(''))):
    # Get raw config from DB (not masked)
    response = supabase.table('config').select('*').eq('group_name', 'smtp').execute()
    
    config = {}
    for item in response.data:
        config[item['key']] = item['value']
        
    if not config.get('host') or not config.get('port') or not config.get('user'):
        raise HTTPException(status_code=400, detail="SMTP configuration is incomplete")
        
    try:
        msg = MIMEText("This is a test email from your Email Automation Admin panel.")
        msg['Subject'] = "SMTP Connection Test"
        msg['From'] = f"{config.get('from_name', 'Admin')} <{config.get('from_email', config.get('user'))}>"
        msg['To'] = current_user['email']
        
        server = smtplib.SMTP(config['host'], int(config['port']), timeout=10)
        
        if config.get('secure') == 'true':
            server.starttls()
            
        if config.get('password'):
            server.login(config['user'], config['password'])
            
        server.send_message(msg)
        server.quit()
        
        return {"success": True, "message": f"Test email sent successfully to {current_user['email']}"}
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to send test email: {str(e)}")
