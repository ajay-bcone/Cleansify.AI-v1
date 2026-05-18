from fastapi import APIRouter, Depends

from schemas.export_schema import (
    ExportRequest
)

from services.export_service import (
    export_csv,
    export_excel,
    export_csv_to_file,
    export_excel_to_file
)

from auth.dependencies import get_current_user
from models.user import UserContext
from utils.storage import get_user_storage

router = APIRouter()


@router.post("/download")
async def download_export(
    request: ExportRequest,
    current_user: UserContext = Depends(get_current_user)
):
    """
    Export data with user context.
    
    User-scoped: Only exports data provided by authenticated user.
    Streams file directly to client.
    """

    if request.format == "csv":

        return export_csv(
            request.data,
            request.file_name
        )

    if request.format == "xlsx":

        return export_excel(
            request.data,
            request.file_name,
            request.sheet_name
        )

    return {
        "success": False,
        "message": "Unsupported export format"
    }


@router.post("/save")
async def save_export(
    request: ExportRequest,
    current_user: UserContext = Depends(get_current_user)
):
    """
    Save export to user's storage directory.
    
    User isolation: Files saved to storage/{user_id}/exports/
    """
    storage = get_user_storage(current_user.id)
    export_dir = storage.get_export_dir()
    
    file_path = None
    
    if request.format == "csv":
        file_path = export_csv_to_file(
            request.data,
            request.file_name,
            export_dir
        )
    
    elif request.format == "xlsx":
        file_path = export_excel_to_file(
            request.data,
            request.file_name,
            export_dir,
            request.sheet_name
        )
    
    if file_path:
        return {
            "success": True,
            "message": "File saved successfully",
            "file_path": str(file_path),
            "user_id": current_user.id
        }
    
    return {
        "success": False,
        "message": "Unsupported export format"
    }