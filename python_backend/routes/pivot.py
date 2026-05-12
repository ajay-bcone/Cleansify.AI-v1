from fastapi import APIRouter

from schemas.pivot_schema import (
    PivotRequest,
    PivotResponse
)

from services.pivot_service import perform_pivot

router = APIRouter(
    prefix="/pivot",
    tags=["Pivot"]
)


@router.post(
    "/preview",
    response_model=PivotResponse
)
async def preview_pivot(
    request: PivotRequest
):

    preview_data = perform_pivot(
        data=request.data,
        rows=request.rows,
        columns=request.columns,
        values=[v.dict() for v in request.values],
        filters=request.filters or {},
        sort_config=request.sort_config
    )

    return PivotResponse(
        preview_data=preview_data
    )