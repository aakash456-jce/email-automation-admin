from fastapi import APIRouter, Depends
import psutil
import platform
import sys
import time

from config.supabase import supabase
from dependencies import require_permission

router = APIRouter(prefix="/api/monitor", tags=["Monitor"])

start_time = time.time()

@router.get("/health")
def get_health(current_user: dict = Depends(require_permission(''))):
    # 1. Check Database
    db_status = 'up'
    db_latency = 0
    try:
        ping_start = time.time()
        supabase.table('users').select('id').limit(1).execute()
        db_latency = int((time.time() - ping_start) * 1000)
    except Exception:
        db_status = 'down'

    # 2. Memory metrics
    mem = psutil.virtual_memory()
    mem_usage = mem.percent
    mem_status = 'up'
    if mem_usage > 90:
        mem_status = 'warning'
        
    # 3. CPU metrics
    cpu_usage = psutil.cpu_percent(interval=0.1)

    # Compile services
    services = [
        {
            "name": "API Server",
            "status": "up",
            "value": "Running",
            "detail": f"Port 5000"
        },
        {
            "name": "Database (Supabase)",
            "status": db_status,
            "value": f"{db_latency}ms" if db_status == 'up' else "Offline",
            "detail": "PostgreSQL connection"
        },
        {
            "name": "Memory",
            "status": mem_status,
            "value": f"{mem_usage}%",
            "detail": f"{round(mem.used / (1024**3), 1)}GB / {round(mem.total / (1024**3), 1)}GB"
        },
        {
            "name": "Server",
            "status": "up",
            "value": f"{cpu_usage}%",
            "detail": "CPU Load"
        }
    ]
    
    overall = 'healthy'
    if any(s['status'] == 'down' for s in services):
        overall = 'degraded'
    elif any(s['status'] == 'warning' for s in services):
        overall = 'warning'

    return {
        "success": True,
        "overall": overall,
        "timestamp": datetime.utcnow().isoformat() if 'datetime' in globals() else time.strftime('%Y-%m-%dT%H:%M:%S.000Z', time.gmtime()),
        "services": services,
        "system": {
            "platform": platform.system(),
            "arch": platform.machine(),
            "nodeVersion": f"Python {sys.version.split(' ')[0]}",
            "uptime": int(time.time() - start_time),
            "memory": {
                "total": mem.total,
                "free": mem.available,
                "usagePct": mem_usage
            },
            "cpu": {
                "cores": psutil.cpu_count(logical=True),
                "usagePct": cpu_usage
            }
        }
    }
