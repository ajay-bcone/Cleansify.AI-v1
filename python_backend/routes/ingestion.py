from fastapi import APIRouter, Depends
from fastapi import UploadFile
from fastapi import File
from fastapi import Form

from services.file_parser_service import (
    parse_uploaded_file
)
from auth.dependencies import get_current_user
from models.user import UserContext
from utils.storage import get_user_storage

router = APIRouter()


@router.post("/upload")
async def upload_file(
    file: UploadFile = File(...),
    is_sap_template: bool = Form(False),
    save_to_server: bool = Form(False),
    current_user: UserContext = Depends(get_current_user)
):
    """
    Upload and parse file with user isolation.
    
    - Data is parsed and returned to client
    - If save_to_server=True, file is saved to user's storage directory
    - Each user has isolated storage: storage/{user_id}/uploads/
    """
    
    # Parse the file
    parsed_data = await parse_uploaded_file(
        file,
        is_sap_template
    )
    
    # Optionally save to user's storage
    if save_to_server and file.filename:
        storage = get_user_storage(current_user.id)
        file_content = await file.read()
        saved_path = storage.save_upload(file.filename, file_content)
        
        parsed_data["saved_to"] = str(saved_path)
        parsed_data["user_id"] = current_user.id
    
    return parsed_data


@router.get("/files")
async def list_user_files(current_user: UserContext = Depends(get_current_user)):
    """
    List all files uploaded by current user.
    User isolation: Only shows files in user's directory.
    """
    storage = get_user_storage(current_user.id)
    
    uploads = storage.list_files("uploads")
    exports = storage.list_files("exports")
    
    return {
        "success": True,
        "user_id": current_user.id,
        "uploads": uploads,
        "exports": exports
    }