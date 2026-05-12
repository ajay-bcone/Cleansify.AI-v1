from pydantic import BaseModel
from typing import List
from typing import Dict
from typing import Any
from typing import Optional


class ParsedResult(BaseModel):

    data: List[Dict[str, Any]]

    headers: List[str]

    fileName: str

    sourceFile: Optional[str] = None

    sheetName: Optional[str] = None

    sapMetadata: Optional[Dict[str, Any]] = None


class UploadResponse(BaseModel):

    success: bool

    results: List[ParsedResult]