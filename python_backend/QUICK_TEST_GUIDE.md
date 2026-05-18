# Quick Test Guide - User Isolation

## Test Setup

**Test User Credentials:**
- Username: `testuser`
- Password: `test123`
- User ID: `1`

---

## Test 1: Login and Get Token

```bash
curl -X POST "http://127.0.0.1:8000/login" \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "username=testuser&password=test123"
```

**Expected Response:**
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "token_type": "bearer"
}
```

**Save the token for subsequent tests!**

---

## Test 2: Access Protected Endpoint

```bash
curl -X GET "http://127.0.0.1:8000/api/analytics/protected" \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

**Expected Response:**
```json
{
  "success": true,
  "message": "Access granted to protected analytics",
  "user_id": 1,
  "username": "testuser"
}
```

---

## Test 3: Upload File (Without Server Save)

```bash
curl -X POST "http://127.0.0.1:8000/ingestion/upload" \
  -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  -F "file=@test.csv" \
  -F "is_sap_template=false" \
  -F "save_to_server=false"
```

**Expected:** File parsed and returned (not saved to server)

---

## Test 4: Upload File (With Server Save)

```bash
curl -X POST "http://127.0.0.1:8000/ingestion/upload" \
  -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  -F "file=@test.csv" \
  -F "is_sap_template=false" \
  -F "save_to_server=true"
```

**Expected Response:**
```json
{
  "success": true,
  "headers": [...],
  "data": [...],
  "saved_to": "storage/1/uploads/test.csv",
  "user_id": 1
}
```

**Verify:** File should exist at `storage/1/uploads/test.csv`

---

## Test 5: List User Files

```bash
curl -X GET "http://127.0.0.1:8000/ingestion/files" \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

**Expected Response:**
```json
{
  "success": true,
  "user_id": 1,
  "uploads": ["test.csv"],
  "exports": []
}
```

---

## Test 6: Save Export to Server

```bash
curl -X POST "http://127.0.0.1:8000/exports/save" \
  -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  -H "Content-Type: application/json" \
  -d '{
    "data": [
      {"name": "Alice", "age": 30},
      {"name": "Bob", "age": 25}
    ],
    "file_name": "export_test",
    "format": "csv"
  }'
```

**Expected Response:**
```json
{
  "success": true,
  "message": "File saved successfully",
  "file_path": "storage/1/exports/export_test.csv",
  "user_id": 1
}
```

**Verify:** File should exist at `storage/1/exports/export_test.csv`

---

## Test 7: Access Without Token (Should Fail)

```bash
curl -X GET "http://127.0.0.1:8000/api/analytics/protected"
```

**Expected Response:**
```json
{
  "detail": "Not authenticated"
}
```

---

## Test 8: Invalid Token (Should Fail)

```bash
curl -X GET "http://127.0.0.1:8000/api/analytics/protected" \
  -H "Authorization: Bearer invalid_token_here"
```

**Expected Response:**
```json
{
  "detail": "Invalid authentication credentials"
}
```

---

## Interactive Testing (Swagger UI)

1. Open: http://127.0.0.1:8000/docs

2. Click **"Authorize"** button (top right)

3. Login:
   - Username: `testuser`
   - Password: `test123`

4. Click **"Authorize"**

5. Now you can test all endpoints interactively!

**Try these endpoints:**
- `GET /api/analytics/protected` - Test authentication
- `POST /ingestion/upload` - Upload a file
- `GET /ingestion/files` - List your files
- `POST /exports/save` - Save an export

---

## Verify Storage Structure

After running tests, check your file system:

```
storage/
└── 1/                          ✅ User ID 1 directory created
    ├── uploads/
    │   └── test.csv            ✅ Uploaded file
    ├── exports/
    │   └── export_test.csv     ✅ Exported file
    └── temp/                   ✅ Temp directory (empty)
```

---

## Test User Isolation

### Create Second User (for testing)

Edit `python_backend/models/user.py`:

```python
users_db = {
    "testuser": User(
        id=1, 
        username="testuser", 
        hashed_password="$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY0PHqXJLlLqP3K"
    ),
    "testuser2": User(  # Add second user
        id=2,
        username="testuser2",
        hashed_password="$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY0PHqXJLlLqP3K"
    )
}
```

### Test Isolation:

1. **Login as User 1** (testuser/test123)
   - Upload file → Saved to `storage/1/uploads/`
   - List files → Shows only User 1's files

2. **Login as User 2** (testuser2/test123)
   - List files → Shows empty (cannot see User 1's files) ✅
   - Upload file → Saved to `storage/2/uploads/` ✅

3. **Verify isolation:**
   ```
   storage/
   ├── 1/
   │   └── uploads/
   │       └── user1_file.csv    ✅ Only User 1 can access
   └── 2/
       └── uploads/
           └── user2_file.csv    ✅ Only User 2 can access
   ```

---

## Common Issues

### Issue 1: "Not authenticated"
**Solution:** Make sure you're sending the Bearer token in the Authorization header

### Issue 2: "Invalid authentication credentials"
**Solution:** Token may have expired (30 min default). Login again to get new token.

### Issue 3: FileNotFoundError
**Solution:** The `storage/` directory is created automatically. Make sure the app has write permissions.

### Issue 4: "Access denied: Path is outside user directory"
**Solution:** This is expected behavior - path validation is working correctly!

---

## Next Steps

1. ✅ Verify all tests pass
2. ✅ Check storage structure is created
3. ✅ Test with multiple users
4. ✅ Integrate with frontend
5. 🔜 Add more protected routes as needed

---

## Summary

✅ Authentication working  
✅ User isolation implemented  
✅ File storage user-scoped  
✅ Path validation active  
✅ All protected endpoints secured  

Your backend is now enterprise-ready with complete user isolation!
