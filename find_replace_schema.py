from pydantic import BaseModel
from typing import List, Optional, Union, Any


class FindReplaceRequest(BaseModel):
    data: List[dict]
    headers: List[str]

    find_text: str
    replace_text: str

    selected_column: Union[str, List[str]]

    use_regex: bool = False
    case_sensitive: bool = False
    whole_word: bool = False
    match_entire_cell: bool = True


class PreviewRecord(BaseModel):
    column: str
    old_value: Any
    new_value: Any


class FindReplaceResponse(BaseModel):
    matchCount: int
    warnings: List[str]
    preview: List[PreviewRecord]