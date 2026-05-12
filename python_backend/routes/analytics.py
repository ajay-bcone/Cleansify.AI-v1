from fastapi import APIRouter

from schemas.analytics_schema import AnalyticsDashboardRequest

from services.analytics_service import generate_dashboard_analytics

router = APIRouter()


@router.post("/api/analytics/dashboard")
async def analytics_dashboard(
    request: AnalyticsDashboardRequest
):

    result = generate_dashboard_analytics(
        request.dataSets
    )

    return {
        "success": True,
        "data": result
    }