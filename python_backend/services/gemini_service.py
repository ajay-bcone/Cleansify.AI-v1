import os
import json
import google.generativeai as genai

from typing import List, Dict, Any


# =========================================================
# GEMINI CONFIGURATION
# =========================================================

api_key = os.environ.get("GEMINI_API_KEY")

if api_key:
    genai.configure(api_key=api_key)


def get_model():
    return genai.GenerativeModel("gemini-2.5-flash")

async def get_cleaning_suggestions(
    column: str,
    stats: Dict[str, Any],
    sample_data: List[Any]
):
    return await generate_column_suggestions(
        column=column,
        stats=stats,
        sample_data=sample_data
    )

# =========================================================
# COLUMN SUGGESTIONS
# =========================================================

async def generate_column_suggestions(
    column: str,
    stats: Dict[str, Any],
    sample_data: List[Any]
) -> List[Dict[str, Any]]:

    if not api_key:
        print("Warning: GEMINI_API_KEY not found")
        return []

    prompt = f"""
    You are a senior data quality engineer.

    Analyze this dataset column and provide smart cleaning suggestions.

    COLUMN NAME:
    {column}

    COLUMN STATS:
    {json.dumps(stats)}

    SAMPLE DATA:
    {json.dumps(sample_data)}

    Return ONLY valid JSON array.

    Each suggestion must follow this structure:

    {{
        "title": "Short issue title",
        "description": "Detailed explanation",
        "action": {{
            "type": "UPPERCASE",
            "params": {{}}
        }}
    }}

    Allowed action types:
    - UPPERCASE
    - LOWERCASE
    - REMOVE_WHITESPACE
    - REMOVE_SPECIAL_CHARS
    - REMOVE_ROWS_WITH_MISSING
    - DEDUPLICATE_ROWS
    - REPLACE_VALUE
    """

    try:
        model = get_model()

        response = model.generate_content(
            prompt,
            generation_config=genai.GenerationConfig(
                response_mime_type="application/json"
            )
        )

        text = response.text.strip()

        if not text:
            return []

        parsed = json.loads(text)

        if isinstance(parsed, list):
            return parsed

        return []

    except Exception as e:
        print(f"Gemini suggestion error: {e}")
        return []


# =========================================================
# ENTITY EXTRACTION
# =========================================================

async def extract_entities_ai(
    column: str,
    data: List[Dict[str, Any]],
    description: str
):

    if not api_key:
        print("Warning: GEMINI_API_KEY not found")
        return []

    sample_rows = data[:20]

    values = [
        row.get(column)
        for row in sample_rows
    ]

    prompt = f"""
    Extract the following entity from these values.

    ENTITY DESCRIPTION:
    {description}

    VALUES:
    {json.dumps(values)}

    Return ONLY valid JSON array.

    Example:
    [
        {{
            "extractedValue": "john@gmail.com"
        }}
    ]

    Keep array order same as input.
    Return null if extraction not possible.
    """

    try:
        model = get_model()

        response = model.generate_content(
            prompt,
            generation_config=genai.GenerationConfig(
                response_mime_type="application/json"
            )
        )

        parsed = json.loads(response.text)

        results = []

        for index, item in enumerate(parsed):

            results.append({
                "extractedValue": item.get("extractedValue"),
                "rowIndex": index,
                "recordId": data[index].get("id")
            })

        return results

    except Exception as e:
        print(f"Entity extraction error: {e}")
        return []


# =========================================================
# FORMAT STANDARDIZATION
# =========================================================

async def standardize_format_ai(
    column: str,
    data: List[Dict[str, Any]],
    description: str
):

    if not api_key:
        print("Warning: GEMINI_API_KEY not found")
        return []

    sample_rows = data[:20]

    values = [
        row.get(column)
        for row in sample_rows
    ]

    prompt = f"""
    Standardize these values into the requested format.

    FORMAT DESCRIPTION:
    {description}

    VALUES:
    {json.dumps(values)}

    Return ONLY valid JSON array.

    Example:
    [
        {{
            "formattedValue": "2025-01-01"
        }}
    ]

    Keep same order as input.
    """

    try:
        model = get_model()

        response = model.generate_content(
            prompt,
            generation_config=genai.GenerationConfig(
                response_mime_type="application/json"
            )
        )

        parsed = json.loads(response.text)

        results = []

        for index, item in enumerate(parsed):

            results.append({
                "formattedValue": item.get("formattedValue"),
                "rowIndex": index,
                "recordId": data[index].get("id")
            })

        return results

    except Exception as e:
        print(f"Format standardization error: {e}")
        return []