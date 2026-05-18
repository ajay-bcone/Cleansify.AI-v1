from pydantic import BaseModel
from typing import List, Dict, Any, Optional


class AutoCleanRequest(BaseModel):
    data: List[Dict[str, Any]]
    rules: Dict[str, Dict[str, Any]]
    allowedValueSets: Dict[str, List[Any]]
    missingValueStrategy: Optional[str] = "unknown"
    customMissingValue: Optional[Any] = ""
