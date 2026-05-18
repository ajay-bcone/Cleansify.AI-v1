from fastapi import APIRouter

from schemas.duplicate_schema import (
    DuplicateAnalysisRequest
)

from services.duplicate_service import (
    analyze_duplicates
)

router = APIRouter()


@router.post("/analyze")
async def analyze_duplicate_records(
    request: DuplicateAnalysisRequest
):

    result = analyze_duplicates(
        data=request.data,
        mapping=request.mapping,
        threshold=request.threshold
    )

    return result