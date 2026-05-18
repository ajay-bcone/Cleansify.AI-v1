from fastapi import APIRouter, Depends

from schemas.transformation_schema import (
    ApplyTransformationRequest
)

from services.transformation_service import (
    TransformationService
)

from auth.dependencies import get_current_user
from models.user import UserContext

router = APIRouter()


@router.post("/apply")
async def apply_transformations(
    request: ApplyTransformationRequest,
    current_user: UserContext = Depends(get_current_user)
):
    """
    Apply transformations to user's data.
    
    User-scoped: Transformations are applied only to data provided by authenticated user.
    User context is tracked for audit purposes.
    """

    print("REQUEST RECEIVED")
    print(f"User: {current_user.username} (ID: {current_user.id})")
    print(request.dict())

    result = (
        TransformationService
        .apply_transformations(
            request.data,
            [
                transformation.dict()
                for transformation
                in request.transformations
            ]
        )
    )
    
    # Add user context to response
    result["user_id"] = current_user.id

    return result