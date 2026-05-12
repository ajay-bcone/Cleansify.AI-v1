def validateCell(value, rule):

    errors = []

    if rule.get("required"):

        if value is None or str(value).strip() == "":

            errors.append(
                "Value is required"
            )

    if (
        rule.get("maxLength")
        and value is not None
    ):

        if len(str(value)) > rule["maxLength"]:

            errors.append(
                "Exceeds max length"
            )

    if (
        rule.get("noSpecialChars")
        and value is not None
    ):

        import re

        if not re.match(
            r'^[a-zA-Z0-9\s%.\-]*$',
            str(value)
        ):

            errors.append(
                "Contains special characters"
            )

    return errors