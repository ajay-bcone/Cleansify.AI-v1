from fastapi import APIRouter, Depends

from schemas.analytics_schema import AnalyticsDashboardRequest

from services.analytics_service import generate_dashboard_analytics
from auth.dependencies import get_current_user
from models.user import UserContext

router = APIRouter()


@router.post("/api/analytics/dashboard")
async def analytics_dashboard(
    request: AnalyticsDashboardRequest,
    current_user: UserContext = Depends(get_current_user)
):
    """
    Generate analytics dashboard for current user's data.
    User-scoped: Only processes data provided by authenticated user.
    """
    result = generate_dashboard_analytics(
        request.dataSets
    )

    return {
        "success": True,
        "data": result,
        "user_id": current_user.id
    }


@router.get("/api/analytics/protected")
async def protected_analytics(current_user: UserContext = Depends(get_current_user)):
    """Protected endpoint requiring authentication"""
    return {
        "success": True,
        "message": "Access granted to protected analytics",
        "user_id": current_user.id,
        "username": current_user.username
    }