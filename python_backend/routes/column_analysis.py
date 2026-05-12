from fastapi import APIRouter

from schemas.column_analysis_schema import (
    AnalyzeColumnRequest,
    ExtractEntitiesRequest,
    StandardizeFormatRequest,
)

from services.column_analysis_service import (
    analyze_column_service,
    extract_entities_service,
    standardize_format_service,
)

router = APIRouter(
    prefix="/api/column-analysis",
    tags=["Column Analysis"]
)


@router.post("/analyze")
async def analyze_column(
    request: AnalyzeColumnRequest
):
    return await analyze_column_service(
        column=request.column,
        data=request.data,
        existing_rule=request.existingRule,
        is_ai_enabled=request.isAiEnabled,
    )


@router.post("/extract")
async def extract_entities(
    request: ExtractEntitiesRequest
):
    return await extract_entities_service(
        column=request.column,
        data=request.data,
        description=request.description,
    )


@router.post("/format")
async def standardize_format(
    request: StandardizeFormatRequest
):
    return await standardize_format_service(
        column=request.column,
        data=request.data,
        description=request.description,
    )