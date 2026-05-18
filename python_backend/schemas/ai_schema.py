from pydantic import BaseModel
from typing import List, Dict, Any, Optional


class CleaningSuggestionsRequest(BaseModel):
    columnName: str
    stats: Dict[str, Any]
    sampleData: List[Any]


class NaturalLanguageRequest(BaseModel):
    command: str
    headers: List[str]
    sampleData: List[Dict[str, Any]]
