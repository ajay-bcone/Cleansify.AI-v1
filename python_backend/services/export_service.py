import io
import pandas as pd
from pathlib import Path

from fastapi.responses import StreamingResponse


def export_csv(
    data,
    file_name="export"
):

    df = pd.DataFrame(data)

    stream = io.StringIO()

    df.to_csv(
        stream,
        index=False
    )

    response = StreamingResponse(
        iter([stream.getvalue()]),
        media_type="text/csv"
    )

    response.headers[
        "Content-Disposition"
    ] = f"attachment; filename={file_name}.csv"

    return response


def export_excel(
    data,
    file_name="export",
    sheet_name="Sheet1"
):

    df = pd.DataFrame(data)

    output = io.BytesIO()

    with pd.ExcelWriter(
        output,
        engine="openpyxl"
    ) as writer:

        df.to_excel(
            writer,
            index=False,
            sheet_name=sheet_name
        )

    output.seek(0)

    response = StreamingResponse(
        output,
        media_type=(
            "application/vnd.openxmlformats-officedocument."
            "spreadsheetml.sheet"
        )
    )

    response.headers[
        "Content-Disposition"
    ] = f"attachment; filename={file_name}.xlsx"

    return response


def export_csv_to_file(
    data,
    file_name: str,
    directory: Path
) -> Path:
    """
    Save data as CSV file to specified directory.
    
    Args:
        data: Data to export
        file_name: Base filename (without extension)
        directory: Target directory path
    
    Returns:
        Path to saved file
    """
    df = pd.DataFrame(data)
    
    file_path = directory / f"{file_name}.csv"
    df.to_csv(file_path, index=False)
    
    return file_path


def export_excel_to_file(
    data,
    file_name: str,
    directory: Path,
    sheet_name: str = "Sheet1"
) -> Path:
    """
    Save data as Excel file to specified directory.
    
    Args:
        data: Data to export
        file_name: Base filename (without extension)
        directory: Target directory path
        sheet_name: Excel sheet name
    
    Returns:
        Path to saved file
    """
    df = pd.DataFrame(data)
    
    file_path = directory / f"{file_name}.xlsx"
    
    with pd.ExcelWriter(file_path, engine="openpyxl") as writer:
        df.to_excel(writer, index=False, sheet_name=sheet_name)
    
    return file_path