from pydantic import BaseModel
from typing import Any, Dict, List, Optional


class AnalyzeColumnRequest(BaseModel):
    column: str
    data: List[Dict[str, Any]]
    existingRule: Optional[Dict[str, Any]] = None
    isAiEnabled: bool = True


class ExtractEntitiesRequest(BaseModel):
    column: str
    data: List[Dict[str, Any]]
    description: str


class StandardizeFormatRequest(BaseModel):
    column: str
    data: List[Dict[str, Any]]
    description: str