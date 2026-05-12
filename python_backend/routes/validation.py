from fastapi import APIRouter
from fastapi import UploadFile
from fastapi import File
from fastapi import Form

import json

from services.validation_service import (
    parse_uploaded_file,
    build_rule_groups,
    validate_reference_structure,
    run_validation_preview
)

from schemas.validation_schema import (
    PreviewRequest
)

router = APIRouter()


@router.post("/import-rules")
async def import_rules(
    file: UploadFile = File(...),
    dataSets: str = Form(...)
):

    try:

        print("IMPORT RULES API CALLED")

        parsed_rows = await parse_uploaded_file(
            file
        )

        print(
            "PARSED ROWS:",
            len(parsed_rows)
        )

        data_sets = json.loads(
            dataSets
        )

        print(
            "DATASETS RECEIVED:",
            len(data_sets)
        )

        groups = build_rule_groups(
            parsed_rows,
            data_sets
        )

        print(
            "GROUPS CREATED:",
            len(groups)
        )

        return {
            "groups": groups
        }

    except Exception as e:

        print(
            "IMPORT RULES ERROR:",
            str(e)
        )

        return {
            "groups": [],
            "error": str(e)
        }


@router.post("/reference-upload")
async def reference_upload(
    file: UploadFile = File(...)
):

    try:

        parsed_rows = await parse_uploaded_file(
            file
        )

        headers = []

        if len(parsed_rows) > 0:

            headers = list(
                parsed_rows[0].keys()
            )

        errors = validate_reference_structure(
            parsed_rows,
            headers
        )

        return {
            "data": parsed_rows,
            "headers": headers,
            "errors": errors
        }

    except Exception as e:

        import traceback

        print(
            traceback.format_exc()
        )

        return {
            "error": str(e)
        }


@router.post("/preview")
async def preview_validation(
    request: PreviewRequest
):

    results = run_validation_preview(
        request.dataSets,
        request.rule,
        request.targets
    )

    return {
        "results": results
    }