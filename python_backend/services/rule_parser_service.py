from services.fuzzy_mapping_service import get_fuzzy_column


def parse_rules(rules_df):

    active_rules = {}

    for _, row in rules_df.iterrows():

        columns = row.index.tolist()

        field_col = get_fuzzy_column(
            columns,
            "Field"
        )

        if not field_col:
            continue

        field_name = str(row[field_col]).strip()

        if not field_name:
            continue

        rule = {}

        required_col = get_fuzzy_column(columns, "Required")

        if required_col:
            value = str(row[required_col]).lower()

            rule["required"] = value in [
                "true",
                "yes",
                "1"
            ]

        maxlength_col = get_fuzzy_column(
            columns,
            "MaxLength"
        )

        if maxlength_col:
            try:
                rule["maxLength"] = int(row[maxlength_col])
            except:
                pass

        uppercase_col = get_fuzzy_column(
            columns,
            "Uppercase"
        )

        if uppercase_col:
            value = str(row[uppercase_col]).lower()

            rule["uppercase"] = value in [
                "true",
                "yes",
                "1"
            ]

        active_rules[field_name] = rule

    return active_rules