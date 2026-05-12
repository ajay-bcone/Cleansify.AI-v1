import pandas as pd

from services.rule_parser_service import parse_rules

from services.reference_data_service import build_reference_sets

from services.fix_generation_service import (
    generate_rule_based_fixes
)


async def process_sap_autoclean(
    data,
    rules_file,
    reference_file
):

    rules_df = pd.read_excel(rules_file.file)

    reference_df = pd.read_excel(reference_file.file)

    rules = parse_rules(rules_df)

    allowed_sets = build_reference_sets(reference_df)

    fixes = generate_rule_based_fixes(
        data,
        rules,
        allowed_sets
    )

    return {
        "fixes": fixes
    }