from pydantic import BaseModel
from typing import List, Dict, Any, Literal


class JoinRequest(BaseModel):
    left_data: List[Dict[str, Any]]
    right_data: List[Dict[str, Any]]

    left_key: str
    right_key: str

    join_type: Literal[
        "inner",
        "left",
        "right",
        "outer"
    ]


class JoinResponse(BaseModel):
    data: List[Dict[str, Any]]
    row_count: int
    