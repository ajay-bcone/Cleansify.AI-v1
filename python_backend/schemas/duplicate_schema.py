from pydantic import BaseModel
from typing import Dict, List, Any, Optional


class DuplicateAnalysisRequest(BaseModel):
    data: List[Dict[str, Any]]
    mapping: Dict[str, str]
    threshold: Optional[float] = 0.75


class SimilarityScoreSchema(BaseModel):
    name: float
    address: float
    tax_id: float
    total: float


class DuplicateGroupSchema(BaseModel):
    representative_index: int
    member_indices: List[int]


class DuplicateAnalysisResponse(BaseModel):
    duplicate_groups: List[DuplicateGroupSchema]
    similarity_scores: Dict[str, SimilarityScoreSchema]
    total_groups: int
    