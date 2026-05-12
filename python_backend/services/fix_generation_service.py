def generate_rule_based_fixes(
    data,
    rules,
    allowed_sets
):

    fixes = []

    for row_index, row in enumerate(data):

        for column, rule in rules.items():

            if column not in row:
                continue

            value = row[column]

            if value is None:
                value = ""

            original_value = str(value)

            new_value = original_value

            applied_rules = []

            if rule.get("uppercase"):

                updated = original_value.upper()

                if updated != original_value:
                    new_value = updated
                    applied_rules.append("UPPERCASE")

            if rule.get("maxLength"):

                max_len = rule["maxLength"]

                if len(new_value) > max_len:
                    new_value = new_value[:max_len]
                    applied_rules.append("MAX_LENGTH")

            if rule.get("required"):

                if str(new_value).strip() == "":
                    applied_rules.append("REQUIRED")

            if applied_rules:

                fixes.append({
                    "rowIndex": row_index,
                    "recordId": str(row_index + 1),
                    "column": column,
                    "originalValue": original_value,
                    "newValue": new_value,
                    "confidence": 95,
                    "ruleApplied": ", ".join(applied_rules)
                })

    return fixes