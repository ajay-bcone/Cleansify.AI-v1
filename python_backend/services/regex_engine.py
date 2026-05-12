import re


def escape_regex(text: str) -> str:
    return re.escape(text)


def build_regex(
    find_text: str,
    use_regex: bool,
    case_sensitive: bool,
    whole_word: bool,
    match_entire_cell: bool
):

    pattern = find_text if use_regex else escape_regex(find_text)

    if match_entire_cell:
        pattern = f"^{pattern}$"

    elif whole_word and not use_regex:
        pattern = rf"\b{pattern}\b"

    flags = 0 if case_sensitive else re.IGNORECASE

    return re.compile(pattern, flags)