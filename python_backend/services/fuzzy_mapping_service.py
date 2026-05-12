def normalize_text(text):
    return str(text).lower().replace(" ", "").replace("_", "")


def get_fuzzy_column(columns, target):
    normalized_target = normalize_text(target)

    for col in columns:
        if normalize_text(col) == normalized_target:
            return col

    return None