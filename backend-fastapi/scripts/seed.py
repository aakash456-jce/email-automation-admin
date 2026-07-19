import os
import sys
from dotenv import load_dotenv
from supabase import create_client, Client
from passlib.context import CryptContext
from datetime import datetime, timedelta

# Add parent dir to path so we can import from config
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

load_dotenv()

SUPABASE_URL = os.getenv("SUPABASE_URL", "")
SUPABASE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY", "")

supabase: Client = create_client(SUPABASE_URL, SUPABASE_KEY)
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

def run_seed():
    print('🌱 Starting seed...\n')

    # 1. Create roles
    print('Creating roles...')
    roles = [
        { "name": 'Admin', "permissions": ['templates:read','templates:write','templates:delete','users:read','users:write','users:delete','logs:read','config:read','config:write','monitoring:read'] },
        { "name": 'Editor', "permissions": ['templates:read','templates:write','logs:read','monitoring:read'] },
        { "name": 'Viewer', "permissions": ['templates:read','logs:read','monitoring:read'] },
    ]

    role_data = []
    for role in roles:
        res = supabase.table('roles').upsert(role, on_conflict='name').execute()
        if res.data:
            role_data.append(res.data[0])

    print(f"  ✅ {len(role_data)} roles created")

    admin_role = next((r for r in role_data if r['name'] == 'Admin'), None)
    if not admin_role:
        print("Admin role not found")
        sys.exit(1)

    # 2. Create admin user
    print('Creating admin user...')
    password_hash = pwd_context.hash('Admin@123')

    user_data = {
        "name": 'System Admin', 
        "email": 'admin@system.com', 
        "password_hash": password_hash, 
        "role_id": admin_role['id'], 
        "is_active": True
    }

    res = supabase.table('users').upsert(user_data, on_conflict='email').execute()
    print('  ✅ Admin user: admin@system.com / Admin@123')
    
    admin_user_id = res.data[0]['id']

    # 3. Seed sample templates
    print('Creating sample templates...')
    templates = [
        { "name": 'Welcome Email', "subject": 'Welcome to {{company_name}}!', "body": '<h1>Welcome!</h1><p>Hi {{name}}, glad to have you on board.</p>', "category": 'Onboarding', "type": 'html', "created_by": admin_user_id },
        { "name": 'Password Reset', "subject": 'Reset Your Password', "body": '<p>Click <a href="{{reset_link}}">here</a> to reset your password.</p>', "category": 'Security', "type": 'html', "created_by": admin_user_id },
        { "name": 'Monthly Newsletter', "subject": 'Your {{month}} Update', "body": '<h2>This Month in Review</h2><p>Here are the highlights...</p>', "category": 'Newsletter', "type": 'rich', "created_by": admin_user_id },
    ]

    supabase.table('templates').delete().neq('id', '00000000-0000-0000-0000-000000000000').execute()
    res = supabase.table('templates').insert(templates).execute()
    print(f"  ✅ {len(templates)} templates created")

    # 4. Logs
    log_types = ['workflow', 'email', 'error', 'audit', 'activity']
    log_messages = {
        'workflow': ['Workflow "Daily Digest" executed successfully', 'Workflow "Welcome Series" triggered', 'Scheduled workflow started'],
        'email': ['Email sent to john@example.com', 'Batch of 150 emails dispatched', 'Email delivery confirmed'],
        'error': ['SMTP connection timeout', 'Template variable {{name}} not found', 'Rate limit exceeded for API key'],
        'audit': ['Config updated by admin@system.com', 'User "jane@example.com" created', 'Role permissions modified'],
        'activity': ['Admin logged in', 'Template "Welcome Email" edited', 'User account deactivated'],
    }

    logs = []
    for i in range(50):
        ltype = log_types[i % 5]
        messages = log_messages[ltype]
        dt = datetime.utcnow() - timedelta(hours=i)
        logs.append({
            'type': ltype,
            'message': messages[i % len(messages)],
            'meta': { 'source': 'seed', 'index': i },
            'user_id': admin_user_id,
            'created_at': dt.isoformat() + "Z"
        })
        
    supabase.table('logs').insert(logs).execute()
    print(f"  ✅ {len(logs)} log entries created")

    # 5. Config
    print('Creating default config...')
    configs = [
        { "group_name": 'smtp', "key": 'host', "value": 'smtp.gmail.com', "is_secret": False },
        { "group_name": 'smtp', "key": 'port', "value": '587', "is_secret": False },
        { "group_name": 'smtp', "key": 'user', "value": '', "is_secret": False },
        { "group_name": 'smtp', "key": 'password', "value": '', "is_secret": True },
        { "group_name": 'smtp', "key": 'secure', "value": 'false', "is_secret": False },
        { "group_name": 'smtp', "key": 'from_name', "value": 'Email Automation Admin', "is_secret": False },
        { "group_name": 'smtp', "key": 'from_email', "value": '', "is_secret": False },
        { "group_name": 'scheduler', "key": 'timezone', "value": 'UTC', "is_secret": False },
        { "group_name": 'scheduler', "key": 'daily_digest_cron', "value": '0 8 * * *', "is_secret": False },
        { "group_name": 'scheduler', "key": 'cleanup_cron', "value": '0 0 * * 0', "is_secret": False },
        { "group_name": 'api', "key": 'api_key', "value": 'api-123456789', "is_secret": True },
        { "group_name": 'api', "key": 'rate_limit', "value": '100', "is_secret": False },
        { "group_name": 'api', "key": 'rate_limit_window', "value": '15', "is_secret": False },
        { "group_name": 'notifications', "key": 'alert_email', "value": 'admin@system.com', "is_secret": False },
        { "group_name": 'notifications', "key": 'notify_on_error', "value": 'true', "is_secret": False },
        { "group_name": 'notifications', "key": 'notify_on_workflow_fail', "value": 'true', "is_secret": False },
    ]

    for cfg in configs:
        supabase.table('config').upsert(cfg, on_conflict='group_name,key').execute()
        
    print(f"  ✅ {len(configs)} config entries created")

    print('\n✨ Seed complete!\n')
    print('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━')
    print('  Login: admin@system.com')
    print('  Password: Admin@123')
    print('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n')

if __name__ == "__main__":
    try:
        run_seed()
    except Exception as e:
        print(f"Seed failed: {e}")
        sys.exit(1)
