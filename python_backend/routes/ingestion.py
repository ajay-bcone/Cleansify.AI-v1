from fastapi import APIRouter
from fastapi import UploadFile
from fastapi import File
from fastapi import Form

from services.file_parser_service import (
    parse_uploaded_file
)

router = APIRouter()


@router.post("/upload")
async def upload_file(
    file: UploadFile = File(...),
    is_sap_template: bool = Form(False)
):

    return await parse_uploaded_file(
        file,
        is_sap_template
    )