from pydantic import BaseModel
from typing import List, Any


class ProposedFixSchema(BaseModel):
    rowIndex: int
    recordId: str
    column: str
    originalValue: Any
    newValue: Any
    confidence: int
    ruleApplied: str


class SapAutoCleanResponse(BaseModel):
    fixes: List[ProposedFixSchema]