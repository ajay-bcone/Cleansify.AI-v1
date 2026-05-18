from fastapi import APIRouter

from schemas.autoclean_schema import (
    AutoCleanRequest
)

from services.autoclean_service import (
    generate_autoclean_fixes
)

router = APIRouter()


@router.post("/analyze")
async def analyze_autoclean(
    request: AutoCleanRequest
):
    """
    Generate rule-based auto-clean fixes for data quality issues.
    """

    result = generate_autoclean_fixes(
        data=request.data,
        rules=request.rules,
        allowed_value_sets=request.allowedValueSets,
        missing_value_strategy=request.missingValueStrategy,
        custom_missing_value=request.customMissingValue
    )

    return {
        "success": True,
        "fixes": result
    }
