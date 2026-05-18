from typing import Optional
from pydantic import BaseModel

class User(BaseModel):
    id: int
    username: str
    hashed_password: str

class UserContext(BaseModel):
    """User context for authenticated requests (without password)."""
    id: int
    username: str

# Temporary in-memory storage
# Default test user: username="testuser", password="test123"
# Password hash generated with bcrypt for "test123"
users_db = {
    "testuser": User(
        id=1, 
        username="testuser", 
        hashed_password="$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY0PHqXJLlLqP3K"
    )
}

def get_user_by_id(user_id: int) -> Optional[User]:
    """Get user by ID from in-memory storage."""
    for user in users_db.values():
        if user.id == user_id:
            return user
    return None