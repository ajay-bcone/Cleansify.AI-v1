import pandas as pd
import io
import re

from fastapi import UploadFile

from utils.validation_utils import validateCell


async def parse_uploaded_file(
    file: UploadFile
):

    try:

        contents = await file.read()

        if not file.filename:

            raise Exception(
                "Missing filename"
            )

        filename = file.filename.lower()

        if filename.endswith(".csv"):

            df = pd.read_csv(
                io.BytesIO(contents)
            )

        elif filename.endswith(".xlsx"):

            df = pd.read_excel(
                io.BytesIO(contents),
                engine="openpyxl"
            )

        elif filename.endswith(".xls"):

            df = pd.read_excel(
                io.BytesIO(contents),
                engine="xlrd"
            )

        else:

            raise Exception(
                "Unsupported file format"
            )

        df = df.replace(
            [
                float("inf"),
                float("-inf")
            ],
            None
        )

        df = df.where(
            pd.notnull(df),
            None
        )

        df = df.astype(object)

        df = df.where(
            pd.notnull(df),
            None
        )


        return df.to_dict(
            orient="records"
        )

    except Exception as e:

        print(
            "FILE PARSE ERROR:",
            str(e)
        )

        raise Exception(
            f"Failed to parse uploaded file: {str(e)}"
        )


def normalize(text):

    if text is None:

        return ""

    return re.sub(
        r'[^a-z0-9]',
        '',
        str(text).lower()
    )


def get_fuzzy_value(
    row,
    possible_names
):

    row_keys = list(
        row.keys()
    )

    for name in possible_names:

        normalized_name = normalize(
            name
        )

        found_key = next(
            (
                k for k in row_keys
                if normalize(k)
                == normalized_name
            ),
            None
        )

        if found_key:

            val = row.get(found_key)

            if val not in [
                None,
                ""
            ]:

                return val

    return None


def parse_boolean(value):

    return str(value).strip().lower() in [
        "yes",
        "true",
        "1"
    ]


def build_rule_groups(
    rows,
    data_sets
):

    grouped_rules = {}

    for index, row in enumerate(rows):

        if not isinstance(row, dict):

            continue

        field_name = str(
            get_fuzzy_value(
                row,
                [
                    "Field",
                    "Column",
                    "ColumnName",
                    "Name"
                ]
            ) or ""
        ).strip()

        if not field_name:

            continue

        normalized_field = normalize(
            field_name
        )

        if normalized_field not in grouped_rules:

            grouped_rules[normalized_field] = {

                "id": f"group-{index}",

                "fieldName": field_name,

                "name": f"Rule: {field_name}",

                "rule": {},

                "targets": []
            }

        rule = grouped_rules[
            normalized_field
        ]["rule"]

        # Required
        required_val = get_fuzzy_value(
            row,
            [
                "Required",
                "Mandatory",
                "IsRequired"
            ]
        )

        if required_val is not None:

            rule["required"] = parse_boolean(
                required_val
            )

        # Max Length
        max_length = get_fuzzy_value(
            row,
            [
                "MaxLength",
                "Length",
                "Max Length"
            ]
        )

        if max_length not in [None, ""]:

            try:

                rule["maxLength"] = int(
                    float(max_length)
                )

            except Exception as e:

                print(
                    "MAX LENGTH PARSE ERROR:",
                    str(e)
                )

        # No Special Characters
        special_chars = get_fuzzy_value(
            row,
            [
                "NoSpecialChars",
                "No Special Characters",
                "SpecialCharValidation"
            ]
        )

        if special_chars is not None:

            rule["noSpecialChars"] = parse_boolean(
                special_chars
            )

        # Trim Whitespace
        trim_whitespace = get_fuzzy_value(
            row,
            [
                "TrimWhitespace",
                "Trim Whitespace"
            ]
        )

        if trim_whitespace is not None:

            rule["trimWhitespace"] = parse_boolean(
                trim_whitespace
            )

        # Title Case
        title_case = get_fuzzy_value(
            row,
            [
                "TitleCase",
                "Title Case"
            ]
        )

        if title_case is not None:

            rule["titleCase"] = parse_boolean(
                title_case
            )

        # Min Value
        min_value = get_fuzzy_value(
            row,
            [
                "MinValue",
                "MinimumValue",
                "Min Value"
            ]
        )

        if min_value not in [None, ""]:

            try:

                rule["minValue"] = float(
                    min_value
                )

            except Exception as e:

                print(
                    "MIN VALUE PARSE ERROR:",
                    str(e)
                )

        # Max Value
        max_value = get_fuzzy_value(
            row,
            [
                "MaxValue",
                "MaximumValue",
                "Max Value"
            ]
        )

        if max_value not in [None, ""]:

            try:

                rule["maxValue"] = float(
                    max_value
                )

            except Exception as e:

                print(
                    "MAX VALUE PARSE ERROR:",
                    str(e)
                )

        # Boolean Format
        boolean_format = get_fuzzy_value(
            row,
            [
                "BooleanFormat",
                "Boolean Format"
            ]
        )

        if boolean_format:

            rule["booleanFormat"] = str(
                boolean_format
            ).strip()

        # Data Type
        data_type = get_fuzzy_value(
            row,
            [
                "Type",
                "DataType",
                "Datatype"
            ]
        )

        if data_type:

            rule["type"] = str(
                data_type
            ).strip().lower()

    # Build Targets
    for group in grouped_rules.values():

        field_name = group.get(
            "fieldName",
            ""
        )

        if not field_name:

            continue

        targets = []

        for ds in data_sets:

            headers = ds.get(
                "headers",
                []
            )

            matched_header = next(
                (
                    h for h in headers
                    if normalize(h)
                    == normalize(field_name)
                ),
                None
            )

            if matched_header:

                targets.append({

                    "dsId": ds.get("id"),

                    "col": matched_header
                })

        group["targets"] = targets

    return list(
        grouped_rules.values()
    )


def validate_reference_structure(
    data,
    headers
):

    errors = []

    if not isinstance(data, list):

        errors.append(
            "Reference data is invalid"
        )

    if len(data) == 0:

        errors.append(
            "Reference file is empty"
        )

    if len(headers) == 0:

        errors.append(
            "No headers found"
        )

    if len(headers) != len(set(headers)):

        errors.append(
            "Duplicate headers found"
        )

    return errors


def run_validation_preview(
    data_sets,
    rule,
    targets
):

    results = []

    for target in targets:

        ds = next(
            (
                d for d in data_sets
                if d.get("id")
                == target.get("dsId")
            ),
            None
        )

        if not ds:

            continue

        rows = ds.get(
            "originalData",
            []
        )

        if not isinstance(rows, list):

            rows = []

        failures = 0

        failed_rows = []

        sample = rows[:500]

        for row_index, row in enumerate(sample):

            if not isinstance(row, dict):

                continue

            column_name = target.get("col")

            value = row.get(
                column_name
            )

            errors = validateCell(
                value,
                rule
            )

            if len(errors) > 0:

                failures += 1

                failed_rows.append({

                    "row": row_index + 1,

                    "value": value,

                    "errors": errors
                })

        results.append({

            "dsName": ds.get(
                "name",
                "Unknown"
            ),

            "col": target.get("col"),

            "failures": failures,

            "total": len(sample),

            "failedRows": failed_rows[:25]
        })

    return results