from fastapi import APIRouter
from fastapi import UploadFile
from fastapi import File
from fastapi import Body

from services.sap_autoclean_service import (
    process_sap_autoclean
)

router = APIRouter()


@router.post("/sap-autoclean/analyze")
async def analyze_sap_autoclean(
    rules_file: UploadFile = File(...),
    reference_file: UploadFile = File(...),
    data: str = Body(...)
):

    import json

    parsed_data = json.loads(data)

    result = await process_sap_autoclean(
        parsed_data,
        rules_file,
        reference_file
    )

    return result