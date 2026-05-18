from typing import Dict, List, Any
from difflib import SequenceMatcher


def similarity(a: str, b: str) -> float:

    return SequenceMatcher(
        None,
        str(a).lower(),
        str(b).lower()
    ).ratio()


def analyze_duplicates(
    data: List[Dict[str, Any]],
    mapping: Dict[str, str],
    threshold: float = 0.75
):

    duplicate_groups = []
    similarity_scores = {}

    visited = set()

    for i in range(len(data)):

        if i in visited:
            continue

        current_group = [i]

        for j in range(i + 1, len(data)):

            score_name = similarity(
                data[i].get(mapping.get("name", ""), ""),
                data[j].get(mapping.get("name", ""), "")
            )

            score_address = similarity(
                data[i].get(mapping.get("address", ""), ""),
                data[j].get(mapping.get("address", ""), "")
            )

            score_tax = similarity(
                data[i].get(mapping.get("tax_id", ""), ""),
                data[j].get(mapping.get("tax_id", ""), "")
            )

            total = (
                score_name * 0.5 +
                score_address * 0.3 +
                score_tax * 0.2
            )

            pair_key = f"{i}-{j}"

            similarity_scores[pair_key] = {
                "name": score_name,
                "address": score_address,
                "tax_id": score_tax,
                "total": total
            }

            if total >= threshold:

                current_group.append(j)

                visited.add(j)

        if len(current_group) > 1:

            duplicate_groups.append({
                "representative_index": i,
                "member_indices": current_group
            })

    return {
        "duplicate_groups": duplicate_groups,
        "similarity_scores": similarity_scores,
        "total_groups": len(duplicate_groups)
    }
