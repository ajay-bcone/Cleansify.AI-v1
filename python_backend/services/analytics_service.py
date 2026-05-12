from collections import defaultdict
from services.metadata_service import compute_cleaning_metadata


def generate_dashboard_analytics(data_sets):

    total_records = 0
    total_cleaned_records = 0

    type_counts = defaultdict(int)

    dataset_stats = []

    column_counts = defaultdict(int)

    recent = []

    for ds in data_sets.values():

        original_data = ds.get("originalData", [])

        history = ds.get("history", {})

        transformations = history.get("present", [])

        total_records += len(original_data)

        metadata = compute_cleaning_metadata(
            original_data,
            transformations
        )

        unique_records = set(
            m["recordId"]
            for m in metadata
        )

        total_cleaned_records += len(unique_records)

        dataset_stats.append({
            "name": ds.get("name"),
            "total": len(original_data),
            "cleaned": len(unique_records),
            "prc": round(
                (len(unique_records) / len(original_data)) * 100
            ) if len(original_data) > 0 else 0
        })

        for transformation in transformations:

            action = transformation.get("action", {})

            transformation_type = action.get("type", "UNKNOWN")

            type_counts[transformation_type] += 1

            recent.append({
                "action": transformation_type,
                "desc": transformation.get("description", transformation_type),
                "dataset": ds.get("name"),
                "time": transformation.get("timestamp") or ""
            })

        for m in metadata:

            col_name = f"{ds.get('name')}: {m['column']}"

            column_counts[col_name] += 1

    transformations_by_type = sorted([
        {
            "name": k.replace("_", " "),
            "value": v
        }
        for k, v in type_counts.items()
    ], key=lambda x: x["value"], reverse=True)

    top_cleaned_columns = sorted([
        {
            "name": k,
            "count": v
        }
        for k, v in column_counts.items()
    ], key=lambda x: x["count"], reverse=True)[:10]

    recent.sort(
        key=lambda x: x.get("time") or "",
        reverse=True
    )

    data_quality_score = (
        max(
            0,
            100 - round(
                (total_cleaned_records / total_records) * 100
            )
        )
        if total_records > 0
        else 100
    )

    return {
        "totalRecords": total_records,
        "totalCleanedRecords": total_cleaned_records,
        "transformationsByType": transformations_by_type,
        "cleaningByDataset": dataset_stats,
        "topCleanedColumns": top_cleaned_columns,
        "dataQualityScore": data_quality_score,
        "recentTransformations": recent[:5]
    }