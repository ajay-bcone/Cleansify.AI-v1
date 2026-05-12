from services.regex_engine import build_regex


def generate_warnings(
    find_text: str,
    match_entire_cell: bool,
    use_regex: bool
):

    warnings = []

    if (
        not match_entire_cell
        and find_text.strip() != ""
        and (len(find_text) <= 3 or find_text.isnumeric())
    ):
        warnings.append(
            "Substring search may replace partial values."
        )

    if "$" in find_text and not use_regex:
        warnings.append(
            "Special symbols will be treated literally."
        )

    return warnings


def preview_find_replace(payload):

    regex = build_regex(
        payload.find_text,
        payload.use_regex,
        payload.case_sensitive,
        payload.whole_word,
        payload.match_entire_cell
    )

    target_cols = (
        payload.headers
        if payload.selected_column == "ALL_COLUMNS"
        else [payload.selected_column]
    )

    match_count = 0

    preview = []

    for row in payload.data:

        for col in target_cols:

            value = str(row.get(col, ""))

            matches = regex.findall(value)

            if matches:

                match_count += len(matches)

                replaced = regex.sub(
                    payload.replace_text,
                    value
                )

                preview.append({
                    "column": col,
                    "old_value": value,
                    "new_value": replaced
                })

    warnings = generate_warnings(
        payload.find_text,
        payload.match_entire_cell,
        payload.use_regex
    )

    return {
        "matchCount": match_count,
        "warnings": warnings,
        "preview": preview[:20]
    }