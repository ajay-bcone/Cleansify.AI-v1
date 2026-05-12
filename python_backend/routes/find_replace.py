from fastapi import APIRouter

from schemas.find_replace_schema import (
    FindReplaceRequest
)

from services.find_replace_service import (
    preview_find_replace
)

router = APIRouter()


@router.post("/preview")
async def preview_find_replace_api(
    payload: FindReplaceRequest
):

    result = preview_find_replace(payload)

    return result