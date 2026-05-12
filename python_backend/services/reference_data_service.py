def build_reference_sets(reference_df):

    allowed_sets = {}

    for column in reference_df.columns:

        values = set()

        for value in reference_df[column]:

            if value is not None and str(value).strip() != "":
                values.add(str(value))

        allowed_sets[column] = values

    return allowed_sets