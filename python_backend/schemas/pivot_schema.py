from pydantic import BaseModel
from typing import List, Dict, Any, Optional


class PivotValue(BaseModel):
    column: str
    aggregation: str


class PivotRequest(BaseModel):
    data: List[Dict[str, Any]]
    rows: List[str]
    columns: List[str]
    values: List[PivotValue]
    filters: Optional[Dict[str, List[str]]] = None
    sort_config: Optional[Dict[str, str]] = None


class PivotResponse(BaseModel):
    preview_data: List[Dict[str, Any]]