"""
AI/Gemini proxy routes - centralizes AI calls through backend.

Migrated from frontend services/geminiService.ts for:
- API key security
- Rate limiting control
- Caching capability
- Cost monitoring
"""

from fastapi import APIRouter, HTTPException
from schemas.ai_schema import (
    CleaningSuggestionsRequest,
    NaturalLanguageRequest
)
from services.gemini_proxy_service import (
    get_cleaning_suggestions_proxy,
    get_nl_transformations_proxy
)

router = APIRouter()


@router.post("/suggestions")
async def get_ai_cleaning_suggestions(
    request: CleaningSuggestionsRequest
):
    """
    Get AI-powered cleaning suggestions for a column.
    Proxies to Gemini API with rate limiting and retry logic.
    """
    try:
        suggestions = await get_cleaning_suggestions_proxy(
            column_name=request.columnName,
            stats=request.stats,
            sample_data=request.sampleData
        )
        
        return {
            "success": True,
            "suggestions": suggestions
        }
    
    except Exception as e:
        error_msg = str(e)
        if "RATE_LIMIT" in error_msg or "429" in error_msg:
            raise HTTPException(status_code=429, detail="AI service rate limited. Please try again in a moment.")
        raise HTTPException(status_code=500, detail=f"AI service error: {error_msg}")


@router.post("/nl-transform")
async def get_nl_transformations(
    request: NaturalLanguageRequest
):
    """
    Convert natural language commands to transformation actions.
    """
    try:
        transformations = await get_nl_transformations_proxy(
            command=request.command,
            headers=request.headers,
            sample_data=request.sampleData
        )
        
        return {
            "success": True,
            "transformations": transformations
        }
    
    except Exception as e:
        error_msg = str(e)
        if "RATE_LIMIT" in error_msg or "429" in error_msg:
            raise HTTPException(status_code=429, detail="AI service rate limited. Please try again in a moment.")
        raise HTTPException(status_code=500, detail=f"AI service error: {error_msg}")
