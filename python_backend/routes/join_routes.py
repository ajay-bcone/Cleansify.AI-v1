from fastapi import APIRouter

from schemas.join_schema import (
    JoinRequest
)

from services.join_service import (
    perform_join
)

router = APIRouter()


@router.post("/execute")
async def execute_join(
    request: JoinRequest
):

    result = perform_join(
        left_data=request.left_data,
        right_data=request.right_data,
        left_key=request.left_key,
        right_key=request.right_key,
        join_type=request.join_type
    )

    return result