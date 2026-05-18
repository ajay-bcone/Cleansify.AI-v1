import pandas as pd
from typing import List, Dict, Any


def perform_join(
    left_data: List[Dict[str, Any]],
    right_data: List[Dict[str, Any]],
    left_key: str,
    right_key: str,
    join_type: str
):

    left_df = pd.DataFrame(left_data)

    right_df = pd.DataFrame(right_data)

    result_df = pd.merge(
        left_df,
        right_df,
        how=join_type,
        left_on=left_key,
        right_on=right_key
    )

    result = result_df.to_dict(
        orient="records"
    )

    return {
        "data": result,
        "row_count": len(result)
    }