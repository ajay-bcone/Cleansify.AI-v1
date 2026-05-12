from typing import List, Dict, Any


def apply_basic_transformation(
    current_data,
    transformation
):

    action = transformation.get("action", {})

    transformation_type = action.get("type")

    payload = action.get("payload", {})

    updated_data = [row.copy() for row in current_data]

    # UPPERCASE
    if transformation_type == "UPPERCASE":

        column = payload.get("column")

        for row in updated_data:

            value = row.get(column)

            if value is not None:

                row[column] = str(value).upper()

    # LOWERCASE
    elif transformation_type == "LOWERCASE":

        column = payload.get("column")

        for row in updated_data:

            value = row.get(column)

            if value is not None:

                row[column] = str(value).lower()

    # REMOVE WHITESPACE
    elif transformation_type == "REMOVE_WHITESPACE":

        column = payload.get("column")

        for row in updated_data:

            value = row.get(column)

            if value is not None:

                row[column] = str(value).strip()

    # FILL MISSING
    elif transformation_type == "FILL_MISSING":

        column = payload.get("column")

        fill_value = payload.get("value")

        for row in updated_data:

            value = row.get(column)

            if (
                value is None
                or str(value).strip() == ""
            ):

                row[column] = fill_value

    # REPLACE VALUE
    elif transformation_type == "REPLACE_VALUE":

        target_column = payload.get("column")

        find_value = str(
            payload.get("find", "")
        )

        replace_value = payload.get("replace", "")

        columns = (
            target_column
            if isinstance(target_column, list)
            else [target_column]
        )

        for row in updated_data:

            for col in columns:

                value = row.get(col)

                if value is not None:

                    row[col] = str(value).replace(
                        find_value,
                        str(replace_value)
                    )

    return updated_data


def compute_cleaning_metadata(
    original_data,
    transformations
):

    current_data = [
        row.copy()
        for row in original_data
    ]

    metadata = []

    for transformation in transformations:

        next_data = apply_basic_transformation(
            current_data,
            transformation
        )

        next_data_map = {
            row.get("_recordId"): row
            for row in next_data
        }

        transformation_id = transformation.get("id")

        timestamp = transformation.get("timestamp")

        user_id = transformation.get("userId")

        for old_row in current_data:

            record_id = old_row.get("_recordId")

            new_row = next_data_map.get(record_id)

            if not new_row:
                continue

            all_keys = set(
                list(old_row.keys()) +
                list(new_row.keys())
            )

            for key in all_keys:

                # Skip internal fields
                if str(key).startswith("_"):
                    continue

                old_value = old_row.get(key)

                new_value = new_row.get(key)

                if old_value != new_value:

                    metadata.append({

                        "recordId": record_id,

                        "column": key,

                        "oldValue": old_value,

                        "newValue": new_value,

                        "transformationId": transformation_id,

                        "timestamp": timestamp,

                        "userId": user_id
                    })

        current_data = next_data

    return metadata