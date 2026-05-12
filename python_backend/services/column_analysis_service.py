from collections import Counter
from typing import Any, Dict, List
import re

from services.gemini_service import (
    generate_column_suggestions,
    extract_entities_ai,
    standardize_format_ai,
)

from utils.validation_utils import validateCell


def detect_data_type(values: List[Any]) -> str:
    numeric_count = 0

    for value in values:
        if value is None:
            continue

        try:
            float(str(value))
            numeric_count += 1
        except:
            pass

    if numeric_count > len(values) * 0.8:
        return "number"

    return "string"


def calculate_column_stats(
    data: List[Dict[str, Any]],
    column: str
):
    values = [row.get(column) for row in data]

    non_null_values = [v for v in values if v not in [None, ""]]

    unique_values = len(set(map(str, non_null_values)))

    data_type = detect_data_type(non_null_values)

    return {
        "total": len(values),
        "valid": len(non_null_values),
        "missing": len(values) - len(non_null_values),
        "unique": unique_values,
        "dataType": data_type,
    }


async def analyze_column_service(
    column: str,
    data: List[Dict[str, Any]],
    existing_rule=None,
    is_ai_enabled: bool = True,
):
    stats = calculate_column_stats(data, column)

    violations_count = 0

    if existing_rule:
        for row in data:
            errors = validateCell(
                row.get(column),
                existing_rule
            )

            if len(errors) > 0:
                violations_count += 1

    quality_percentage = 0

    if stats["total"] > 0:
        quality_percentage = (
            (stats["valid"] - violations_count)
            / stats["total"]
        ) * 100

    suggestions = []

    if is_ai_enabled:
        sample_data = [
            row.get(column)
            for row in data[:10]
        ]

        suggestions = await generate_column_suggestions(
            column=column,
            stats=stats,
            sample_data=sample_data
        )

    return {
        "stats": stats,
        "violationsCount": violations_count,
        "qualityPercentage": round(quality_percentage, 2),
        "suggestions": suggestions,
    }


async def extract_entities_service(
    column: str,
    data: List[Dict[str, Any]],
    description: str,
):
    return await extract_entities_ai(
        column=column,
        data=data,
        description=description,
    )


async def standardize_format_service(
    column: str,
    data: List[Dict[str, Any]],
    description: str,
):
    return await standardize_format_ai(
        column=column,
        data=data,
        description=description,
    )