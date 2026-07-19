from supabase import create_client, Client
from app.core.config import settings

def get_supabase_client() -> Client:
    # Initialize the Supabase client using pydantic-settings
    return create_client(settings.SUPABASE_URL, settings.SUPABASE_SERVICE_ROLE_KEY)

supabase = get_supabase_client()
