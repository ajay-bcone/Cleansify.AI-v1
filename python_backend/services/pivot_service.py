from collections import defaultdict
from typing import Dict, List, Any


def aggregate(values, aggregation_type):

    cleaned_values = [
        v for v in values
        if v is not None and v != ''
    ]

    if aggregation_type == "count":
        return len(cleaned_values)

    numeric_values = []

    for v in cleaned_values:

        try:
            numeric_values.append(float(v))
        except:
            continue

    if len(numeric_values) == 0:
        return 0

    if aggregation_type == "sum":
        return sum(numeric_values)

    elif aggregation_type == "avg":
        return round(
            sum(numeric_values) / len(numeric_values),
            2
        )

    elif aggregation_type == "min":
        return min(numeric_values)

    elif aggregation_type == "max":
        return max(numeric_values)

    return 0

def perform_pivot(
    data: List[Dict[str, Any]],
    rows: List[str],
    columns: List[str],
    values: List[Dict[str, str]],
    filters: Dict[str, List[str]] = None,
    sort_config: Dict[str, str] = None
):

    if filters:
        filtered_data = []

        for row in data:

            include = True

            for field, selected_values in filters.items():

                row_value = str(row.get(field, "(Blank)"))

                if row_value not in selected_values:
                    include = False
                    break

            if include:
                filtered_data.append(row)

        data = filtered_data

    grouped = defaultdict(list)

    for row in data:

        row_key = tuple(
            str(row.get(r, "(Blank)"))
            for r in rows
        )

        col_key = tuple(
            str(row.get(c, "(Blank)"))
            for c in columns
        )

        grouped[(row_key, col_key)].append(row)

    result_map = {}

    for (row_key, col_key), records in grouped.items():

        row_id = tuple(row_key)

        if row_id not in result_map:

            result_map[row_id] = {}

            for i, r in enumerate(rows):
                result_map[row_id][r] = row_key[i]

        for value_conf in values:

            value_col = value_conf["column"]
            agg_type = value_conf["aggregation"]

            agg_values = [
                rec.get(value_col)
                for rec in records
            ]

            agg_result = aggregate(
                agg_values,
                agg_type
            )

            if columns:

                col_name = "_".join(col_key)
                final_col = f"{col_name}_{agg_type}_{value_col}"

            else:

                final_col = f"{agg_type}_{value_col}"

            result_map[row_id][final_col] = agg_result

    final_result = list(result_map.values())

    if sort_config:

        key = sort_config.get("key")
        direction = sort_config.get("direction", "asc")

        final_result.sort(
            key=lambda x: str(x.get(key, "")),
            reverse=direction == "desc"
        )

    return final_result