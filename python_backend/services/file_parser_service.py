import io
import os

import pandas as pd

from fastapi import UploadFile


SUPPORTED_EXCEL_EXTENSIONS = (
    ".xlsx",
    ".xls"
)

SUPPORTED_CSV_EXTENSIONS = (
    ".csv",
)


async def parse_uploaded_file(
    file: UploadFile,
    is_sap_template: bool = False
):

    try:

        contents = await file.read()

        if not file.filename:

            raise Exception(
                "Missing filename"
            )

        file_name = (
            file.filename.lower()
        )

        if file_name.endswith(
            SUPPORTED_CSV_EXTENSIONS
        ):

            return await parse_csv(
                contents=contents,
                file_name=file.filename,
                is_sap_template=is_sap_template
            )

        elif file_name.endswith(
            SUPPORTED_EXCEL_EXTENSIONS
        ):

            return await parse_excel(
                contents=contents,
                file_name=file.filename,
                is_sap_template=is_sap_template
            )

        else:

            raise Exception(
                "Unsupported file type"
            )

    except Exception as e:

        print(
            "Upload parsing error:",
            str(e)
        )

        return {
            "success": False,
            "results": [],
            "error": str(e)
        }

async def parse_csv(
    contents: bytes,
    file_name: str,
    is_sap_template: bool = False
):

    encodings = [
        "utf-8",
        "cp1252",
        "latin1"
    ]

    df = None

    for encoding in encodings:

        try:

            csv_buffer = io.BytesIO(
                contents
            )

            if is_sap_template:

                df = pd.read_csv(
                    csv_buffer,
                    encoding=encoding,
                    header=None,
                    dtype=str,
                    keep_default_na=False
                )

            else:

                df = pd.read_csv(
                    csv_buffer,
                    encoding=encoding,
                    dtype=str,
                    keep_default_na=False
                )

            break

        except UnicodeDecodeError:

            continue

    if df is None:

        raise Exception(
            "Unable to decode CSV file"
        )

    # =====================================
    # SAP TEMPLATE CSV
    # =====================================

    if is_sap_template:

        rows = df.values.tolist()

        if len(rows) < 9:

            raise Exception(
                "Invalid SAP template format"
            )

        pre_headers = rows[:7]

        headers = [

            str(h).strip()

            for h in rows[7]

            if str(h).strip() != ""

        ]

        data_rows = rows[8:]

        parsed_data = []

        for row in data_rows:

            obj = {}

            for idx, header in enumerate(headers):

                value = ""

                if idx < len(row):

                    value = row[idx]

                obj[header] = value

            if any(
                str(v).strip() != ""
                for v in obj.values()
            ):

                parsed_data.append(obj)

        return {
            "success": True,
            "results": [
                {
                    "data": parsed_data,
                    "headers": headers,
                    "fileName": file_name,
                    "sourceFile": file_name,
                    "sheetName": "Sheet1",
                    "sapMetadata": {
                        "isSapTemplate": True,
                        "preHeaders": pre_headers,
                        "postHeaders": []
                    }
                }
            ]
        }

    # =====================================
    # NORMAL CSV
    # =====================================

    df = clean_dataframe(df)

    records = (
        df.to_dict(orient="records")
        if not df.empty
        else []
    )

    headers = (
        list(df.columns)
        if len(df.columns) > 0
        else []
    )

    return {
        "success": True,
        "results": [
            {
                "data": records,
                "headers": headers,
                "fileName": file_name,
                "sourceFile": file_name,
                "sheetName": "Sheet1",
                "sapMetadata": {
                    "isSapTemplate": False
                }
            }
        ]
    }


async def parse_excel(
    contents: bytes,
    file_name: str,
    is_sap_template: bool = False
):

    excel_buffer = io.BytesIO(
        contents
    )

    workbook = pd.ExcelFile(
        excel_buffer
    )

    results = []

    for sheet_name in workbook.sheet_names:

        try:

            # =====================================
            # SAP TEMPLATE EXCEL
            # =====================================

            if is_sap_template:

                raw_df = pd.read_excel(
                    workbook,
                    sheet_name=sheet_name,
                    header=None,
                    dtype=str
                )

                rows = raw_df.fillna(
                    ""
                ).values.tolist()

                if len(rows) < 9:

                    continue

                pre_headers = rows[:7]

                headers = [

                    str(h).strip()

                    for h in rows[7]

                    if str(h).strip() != ""

                ]

                data_rows = rows[8:]

                parsed_data = []

                for row in data_rows:

                    obj = {}

                    for idx, header in enumerate(headers):

                        value = ""

                        if idx < len(row):

                            value = row[idx]

                        obj[header] = value

                    if any(
                        str(v).strip() != ""
                        for v in obj.values()
                    ):

                        parsed_data.append(obj)

                first_word_file = (
                    os.path.splitext(
                        file_name
                    )[0]
                    .split()[0]
                )

                first_word_sheet = (
                    sheet_name.split()[0]
                )

                display_name = (
                    f"{first_word_file}_{first_word_sheet}"
                )

                results.append(
                    {
                        "data": parsed_data,
                        "headers": headers,
                        "fileName": display_name,
                        "sourceFile": file_name,
                        "sheetName": sheet_name,
                        "sapMetadata": {
                            "isSapTemplate": True,
                            "preHeaders": pre_headers,
                            "postHeaders": [],
                            "sheetName": sheet_name,
                            "originalFileName": file_name
                        }
                    }
                )

            # =====================================
            # NORMAL EXCEL
            # =====================================

            else:

                df = pd.read_excel(
                    workbook,
                    sheet_name=sheet_name,
                    dtype=str
                )

                df = clean_dataframe(df)

                records = (
                    df.to_dict(
                        orient="records"
                    )
                    if not df.empty
                    else []
                )

                headers = (
                    list(df.columns)
                    if len(df.columns) > 0
                    else []
                )

                results.append(
                    {
                        "data": records,
                        "headers": headers,
                        "fileName": file_name,
                        "sourceFile": file_name,
                        "sheetName": sheet_name,
                        "sapMetadata": {
                            "isSapTemplate": False,
                            "sheetName": sheet_name,
                            "originalFileName": file_name
                        }
                    }
                )

        except Exception as sheet_error:

            print(
                f"Sheet parsing failed: {sheet_name}",
                str(sheet_error)
            )

    return {
        "success": True,
        "results": results
    }

def clean_dataframe(
    df: pd.DataFrame
):

    if df is None:

        return pd.DataFrame()

    df = df.dropna(
        how="all"
    )

    df.columns = [
        str(col).strip()
        for col in df.columns
    ]

    df = df.fillna("")

    return df