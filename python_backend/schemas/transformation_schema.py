from pydantic import BaseModel
from typing import List, Dict, Any, Optional, Union


class TransformationAction(BaseModel):
    type: str
    payload: Union[Dict[str, Any], List[Dict[str, Any]]]  # Allow both dict and list


class ApplyTransformationRequest(BaseModel):
    data: List[Dict[str, Any]]
    transformations: List[TransformationAction]


class ApplyTransformationResponse(BaseModel):
    success: bool
    data: List[Dict[str, Any]]
    headers: List[str]