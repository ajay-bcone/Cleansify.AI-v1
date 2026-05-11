from pydantic import BaseModel
from typing import Any, Dict, List


class PreviewRequest(BaseModel):
    dataSets: List[Dict[str, Any]]
    rule: Dict[str, Any]
    targets: List[Dict[str, Any]]