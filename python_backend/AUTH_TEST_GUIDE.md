# Authentication Test Guide

## Setup Complete

Your FastAPI backend now has JWT authentication with the following structure:

```
python_backend/
├── auth/
│   ├── auth.py              # JWT + password hashing
│   ├── dependencies.py      # Token validation
│   └── __init__.py
├── models/
│   ├── user.py              # User model + in-memory storage
│   └── __init__.py
└── routes/
    └── login.py             # Login endpoint
```

## Test User Credentials

- **Username**: `testuser`
- **Password**: `test123`

## API Endpoints

### 1. Login (Get Token)

```bash
curl -X POST "http://127.0.0.1:8000/login" \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "username=testuser&password=test123"
```

**Response:**
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "token_type": "bearer"
}
```

### 2. Access Protected Endpoint

```bash
curl -X GET "http://127.0.0.1:8000/api/analytics/protected" \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

**Response:**
```json
{
  "success": true,
  "message": "Access granted to protected analytics",
  "user_id": 1
}
```

### 3. Test Without Token (Should Fail)

```bash
curl -X GET "http://127.0.0.1:8000/api/analytics/protected"
```

**Response:**
```json
{
  "detail": "Not authenticated"
}
```

## Next Steps

To protect other APIs, add this to any route:

```python
from auth.dependencies import get_current_user
from fastapi import Depends

@router.get("/your-endpoint")
async def your_protected_endpoint(user_id: int = Depends(get_current_user)):
    return {"message": "Protected", "user_id": user_id}
```

## Interactive API Documentation

Visit: http://127.0.0.1:8000/docs

1. Click "Authorize" button (top right)
2. Login with: username=`testuser`, password=`test123`
3. Test protected endpoints interactively
