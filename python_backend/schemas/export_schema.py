from pydantic import BaseModel
from typing import List, Dict, Any, Optional


class ExportRequest(BaseModel):
    data: List[Dict[str, Any]]

    format: str

    file_name: Optional[str] = "export"

    sheet_name: Optional[str] = "Sheet1"


class ExportResponse(BaseModel):
    success: bool
    message: str
    