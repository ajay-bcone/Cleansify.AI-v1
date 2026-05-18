"""
Enterprise-grade analytics service for data cleaning insights.

This module provides comprehensive analytics including:
- Data quality scoring (before/after comparison)
- Missing values and duplicate metrics
- Column-level health insights
- Transformation impact analysis
- Business-friendly smart summaries
"""

from collections import defaultdict, Counter
from typing import List, Dict, Any, Tuple
from services.metadata_service import compute_cleaning_metadata
from services.transformation_service import TransformationService

class DataQualityAnalyzer:
    """
    Advanced data quality scoring engine.
    
    Quality Score Formula (0-100):
    - Completeness: 30% weight (% of non-missing values)
    - Uniqueness: 25% weight (% of non-duplicate rows)
    - Consistency: 25% weight (standardization of values)
    - Validity: 20% weight (data type consistency)
    """
    
    @staticmethod
    def calculate_completeness(data: List[Dict[str, Any]]) -> float:
        """Calculate % of non-missing values across all cells."""
        if not data:
            return 100.0
        
        total_cells = 0
        filled_cells = 0
        
        for row in data:
            for value in row.values():
                total_cells += 1
                if value is not None and str(value).strip() != "":
                    filled_cells += 1
        
        return (filled_cells / total_cells * 100) if total_cells > 0 else 100.0
    
    @staticmethod
    def calculate_uniqueness(data: List[Dict[str, Any]]) -> float:
        """Calculate % of non-duplicate rows."""
        if not data:
            return 100.0
        
        unique_rows = set()
        for row in data:
            # Create hashable representation of row
            row_tuple = tuple(sorted(row.items()))
            unique_rows.add(row_tuple)
        
        return (len(unique_rows) / len(data) * 100) if len(data) > 0 else 100.0
    
    @staticmethod
    def calculate_consistency(data: List[Dict[str, Any]]) -> float:
        """
        Calculate consistency score based on value standardization.
        Lower variance in similar values = higher consistency.
        """
        if not data or len(data) < 2:
            return 100.0
        
        # Get all columns
        columns = list(data[0].keys()) if data else []
        
        consistency_scores = []
        
        for column in columns:
            values = [str(row.get(column, "")).strip() for row in data]
            values = [v for v in values if v]  # Remove empty
            
            if len(values) < 2:
                consistency_scores.append(100.0)
                continue
            
            # Calculate uniqueness ratio (lower = more consistent)
            unique_count = len(set(values))
            total_count = len(values)
            
            # Consistency = 100% when all values are same, decreases as variance increases
            # We expect some uniqueness, so we scale it
            if total_count > 0:
                uniqueness_ratio = unique_count / total_count
                # Score: high when uniqueness is reasonable (not too high, not too low)
                # Penalize when every value is different
                consistency = max(0, 100 - (uniqueness_ratio * 50))
                consistency_scores.append(consistency)
        
        return sum(consistency_scores) / len(consistency_scores) if consistency_scores else 100.0
    
    @staticmethod
    def calculate_validity(data: List[Dict[str, Any]]) -> float:
        """
        Calculate validity score based on data type consistency within columns.
        """
        if not data:
            return 100.0
        
        columns = list(data[0].keys()) if data else []
        validity_scores = []
        
        for column in columns:
            values = [row.get(column) for row in data if row.get(column) is not None]
            
            if not values:
                validity_scores.append(100.0)
                continue
            
            # Detect dominant type
            type_counts = Counter([type(v).__name__ for v in values])
            most_common_type, count = type_counts.most_common(1)[0]
            
            # Calculate type consistency
            type_consistency = (count / len(values) * 100) if len(values) > 0 else 100.0
            validity_scores.append(type_consistency)
        
        return sum(validity_scores) / len(validity_scores) if validity_scores else 100.0
    
    @staticmethod
    def calculate_quality_score(data: List[Dict[str, Any]]) -> Tuple[float, Dict[str, float]]:
        """
        Calculate overall data quality score with breakdown.
        
        Returns:
            Tuple of (overall_score, breakdown_dict)
        """
        completeness = DataQualityAnalyzer.calculate_completeness(data)
        uniqueness = DataQualityAnalyzer.calculate_uniqueness(data)
        consistency = DataQualityAnalyzer.calculate_consistency(data)
        validity = DataQualityAnalyzer.calculate_validity(data)
        
        # Weighted average
        overall_score = (
            completeness * 0.30 +
            uniqueness * 0.25 +
            consistency * 0.25 +
            validity * 0.20
        )
        
        breakdown = {
            "completeness": round(completeness, 1),
            "uniqueness": round(uniqueness, 1),
            "consistency": round(consistency, 1),
            "validity": round(validity, 1)
        }
        
        return round(overall_score, 1), breakdown


class ColumnAnalyzer:
    """Analyze individual column health and statistics."""
    
    @staticmethod
    def analyze_column(data: List[Dict[str, Any]], column: str) -> Dict[str, Any]:
        """
        Comprehensive column analysis.
        
        Returns metrics:
        - missing_count & missing_percentage
        - unique_values_count
        - most_frequent_value
        - inconsistency_score (variation in value formats)
        """
        if not data:
            return {}
        
        values = [row.get(column) for row in data]
        total_count = len(values)
        
        # Missing values
        missing_count = sum(1 for v in values if v is None or str(v).strip() == "")
        missing_percentage = (missing_count / total_count * 100) if total_count > 0 else 0
        
        # Non-missing values
        valid_values = [v for v in values if v is not None and str(v).strip() != ""]
        
        # Unique values
        unique_values_count = len(set(str(v) for v in valid_values))
        
        # Most frequent value
        if valid_values:
            value_counts = Counter(str(v) for v in valid_values)
            most_frequent = value_counts.most_common(1)[0]
            most_frequent_value = most_frequent[0]
            most_frequent_count = most_frequent[1]
        else:
            most_frequent_value = None
            most_frequent_count = 0
        
        # Inconsistency score (higher = more inconsistent)
        # Based on ratio of unique values to total values
        if len(valid_values) > 0:
            inconsistency_score = (unique_values_count / len(valid_values)) * 100
        else:
            inconsistency_score = 0
        
        return {
            "column": column,
            "total_count": total_count,
            "missing_count": missing_count,
            "missing_percentage": round(missing_percentage, 1),
            "unique_values_count": unique_values_count,
            "most_frequent_value": most_frequent_value,
            "most_frequent_count": most_frequent_count,
            "inconsistency_score": round(inconsistency_score, 1)
        }


class SmartSummaryGenerator:
    """Generate business-friendly insights from analytics."""
    
    @staticmethod
    def generate_summary(analytics: Dict[str, Any]) -> str:
        """
        Generate a smart, business-friendly summary.
        
        Example output:
        "Data quality improved from 65% to 94%. Major cleaning performed on 
        Name and Address columns, reducing inconsistencies by 78%. 
        15 duplicate records removed."
        """
        summary_parts = []
        
        # Quality improvement
        quality_before = analytics.get("dataQualityBefore", 0)
        quality_after = analytics.get("dataQualityAfter", 0)
        improvement = quality_after - quality_before
        
        if improvement > 0:
            summary_parts.append(
                f"Data quality improved from {quality_before:.0f}% to {quality_after:.0f}%"
            )
        else:
            summary_parts.append(
                f"Current data quality: {quality_after:.0f}%"
            )
        
        # Most impacted columns
        column_insights = analytics.get("columnLevelInsights", {})
        if "mostImprovedColumns" in column_insights:
            improved_cols = column_insights["mostImprovedColumns"][:2]
            if improved_cols:
                col_names = ", ".join([c["column"] for c in improved_cols])
                summary_parts.append(
                    f"Major cleaning performed on {col_names} columns"
                )
        
        # Standardization impact
        standardization = analytics.get("standardizationMetrics", {})
        if standardization.get("totalStandardized", 0) > 0:
            reduction = standardization.get("uniqueValuesReduction", 0)
            if reduction > 0:
                summary_parts.append(
                    f"reducing inconsistencies by {reduction:.0f}%"
                )
        
        # Duplicates removed
        duplicate_metrics = analytics.get("duplicateMetrics", {})
        duplicates_removed = duplicate_metrics.get("duplicatesRemovedCount", 0)
        if duplicates_removed > 0:
            summary_parts.append(
                f"{duplicates_removed} duplicate records removed"
            )
        
        # Missing values filled
        missing_metrics = analytics.get("missingValueMetrics", {})
        filled = missing_metrics.get("missingValuesFilled", 0)
        if filled > 0:
            summary_parts.append(
                f"{filled} missing values filled"
            )
        
        # Combine into natural sentence
        if len(summary_parts) == 0:
            return "No significant data cleaning operations performed yet."
        
        summary = ". ".join(summary_parts)
        if not summary.endswith("."):
            summary += "."
        
        return summary


def generate_dashboard_analytics(data_sets):
    """
    Generate comprehensive enterprise-level analytics dashboard.
    
    New features:
    - Before/after data quality comparison
    - Missing values and duplicate metrics
    - Column-level health insights
    - Transformation impact analysis
    - Smart business summary
    """
    
    # ===== BASIC METRICS (Existing) =====
    total_records = 0
    total_cleaned_records = 0
    type_counts = defaultdict(int)
    dataset_stats = []
    column_counts = defaultdict(int)
    recent = []
    
    # ===== NEW: ENTERPRISE METRICS =====
    all_original_data = []
    all_current_data = []
    
    # Missing value tracking
    missing_before_total = 0
    missing_after_total = 0
    missing_filled = 0
    
    # Duplicate tracking
    duplicates_before = 0
    duplicates_after = 0
    
    # Standardization tracking
    unique_values_before = defaultdict(set)
    unique_values_after = defaultdict(set)
    
    # Column-level tracking
    column_level_data = defaultdict(lambda: {
        "before": [],
        "after": [],
        "transformations": []
    })
    
    # Transformation impact tracking
    transformation_impacts = []
    
    for ds in data_sets.values():
        original_data = ds.get("originalData", [])
        history = ds.get("history", {})
        transformations = history.get("present", [])
        
        # Calculate current state by applying transformations
        current_data = original_data.copy()
        if transformations:
            try:
                result = TransformationService.apply_transformations(
                    original_data,
                    [t.get("action", {}) for t in transformations]
                )
                current_data = result.get("data", original_data)
            except Exception as e:
                print(f"Error applying transformations: {e}")
                current_data = original_data
        
        # Aggregate data for quality scoring
        all_original_data.extend(original_data)
        all_current_data.extend(current_data)
        
        # Count missing values
        for row in original_data:
            for value in row.values():
                if value is None or str(value).strip() == "":
                    missing_before_total += 1
        
        for row in current_data:
            for value in row.values():
                if value is None or str(value).strip() == "":
                    missing_after_total += 1
        
        # Count duplicates (simplified check)
        original_unique = set(tuple(sorted(row.items())) for row in original_data)
        current_unique = set(tuple(sorted(row.items())) for row in current_data)
        duplicates_before += len(original_data) - len(original_unique)
        duplicates_after += len(current_data) - len(current_unique)
        
        # Track unique values per column
        if original_data:
            for column in original_data[0].keys():
                orig_values = {str(row.get(column, "")) for row in original_data}
                curr_values = {str(row.get(column, "")) for row in current_data}
                unique_values_before[column].update(orig_values)
                unique_values_after[column].update(curr_values)
                
                # Store for column-level analysis
                column_level_data[column]["before"].extend(original_data)
                column_level_data[column]["after"].extend(current_data)
        
        # Basic metrics (existing logic)
        total_records += len(original_data)
        
        metadata = compute_cleaning_metadata(original_data, transformations)
        unique_records = set(m["recordId"] for m in metadata)
        total_cleaned_records += len(unique_records)
        
        dataset_stats.append({
            "name": ds.get("name"),
            "total": len(original_data),
            "cleaned": len(unique_records),
            "prc": round((len(unique_records) / len(original_data)) * 100) if len(original_data) > 0 else 0
        })
        
        # Track transformation types and impacts
        for transformation in transformations:
            action = transformation.get("action", {})
            transformation_type = action.get("type", "UNKNOWN")
            type_counts[transformation_type] += 1
            
            # NEW: Track transformation impact (records affected)
            # This is simplified - in reality would need per-transformation tracking
            transformation_impacts.append({
                "type": transformation_type,
                "description": transformation.get("description", transformation_type),
                "dataset": ds.get("name"),
                "recordsAffected": len(unique_records)  # Simplified
            })
            
            recent.append({
                "action": transformation_type,
                "desc": transformation.get("description", transformation_type),
                "dataset": ds.get("name"),
                "time": transformation.get("timestamp") or ""
            })
        
        for m in metadata:
            col_name = f"{ds.get('name')}: {m['column']}"
            column_counts[col_name] += 1
    
    # ===== CALCULATE DATA QUALITY SCORES =====
    quality_before, breakdown_before = DataQualityAnalyzer.calculate_quality_score(all_original_data)
    quality_after, breakdown_after = DataQualityAnalyzer.calculate_quality_score(all_current_data)
    quality_improvement = quality_after - quality_before
    
    # ===== MISSING VALUE METRICS =====
    total_cells_before = sum(len(row) for row in all_original_data)
    total_cells_after = sum(len(row) for row in all_current_data)
    
    missing_percentage_before = (missing_before_total / total_cells_before * 100) if total_cells_before > 0 else 0
    missing_percentage_after = (missing_after_total / total_cells_after * 100) if total_cells_after > 0 else 0
    missing_filled = max(0, missing_before_total - missing_after_total)
    
    # ===== DUPLICATE METRICS =====
    duplicates_removed = max(0, duplicates_before - duplicates_after)
    duplicate_percentage_before = (duplicates_before / total_records * 100) if total_records > 0 else 0
    duplicate_percentage_after = (duplicates_after / len(all_current_data) * 100) if len(all_current_data) > 0 else 0
    
    # ===== STANDARDIZATION METRICS =====
    total_unique_before = sum(len(values) for values in unique_values_before.values())
    total_unique_after = sum(len(values) for values in unique_values_after.values())
    unique_values_reduction = ((total_unique_before - total_unique_after) / total_unique_before * 100) if total_unique_before > 0 else 0
    
    # ===== COLUMN-LEVEL INSIGHTS =====
    column_insights = []
    for column, data in column_level_data.items():
        before_analysis = ColumnAnalyzer.analyze_column(data["before"], column)
        after_analysis = ColumnAnalyzer.analyze_column(data["after"], column)
        
        improvement = after_analysis.get("missing_percentage", 0) - before_analysis.get("missing_percentage", 100)
        
        column_insights.append({
            "column": column,
            "before": before_analysis,
            "after": after_analysis,
            "improvement": round(-improvement, 1)  # Negative improvement = good
        })
    
    # Sort by improvement
    most_improved = sorted(column_insights, key=lambda x: x["improvement"], reverse=True)[:5]
    
    # ===== TRANSFORMATION IMPACT =====
    # Find most impactful transformations
    transformation_type_impact = defaultdict(int)
    for impact in transformation_impacts:
        transformation_type_impact[impact["type"]] += impact["recordsAffected"]
    
    most_impactful_transformations = sorted([
        {"type": k, "recordsAffected": v}
        for k, v in transformation_type_impact.items()
    ], key=lambda x: x["recordsAffected"], reverse=True)[:5]
    
    # ===== EXISTING METRICS (formatted) =====
    transformations_by_type = sorted([
        {"name": k.replace("_", " "), "value": v}
        for k, v in type_counts.items()
    ], key=lambda x: x["value"], reverse=True)
    
    top_cleaned_columns = sorted([
        {"name": k, "count": v}
        for k, v in column_counts.items()
    ], key=lambda x: x["count"], reverse=True)[:10]
    
    recent.sort(key=lambda x: x.get("time") or "", reverse=True)
    
    # ===== COMPILE ANALYTICS =====
    analytics = {
        # Existing metrics (backward compatible)
        "totalRecords": total_records,
        "totalCleanedRecords": total_cleaned_records,
        "transformationsByType": transformations_by_type,
        "cleaningByDataset": dataset_stats,
        "topCleanedColumns": top_cleaned_columns,
        "recentTransformations": recent[:5],
        
        # NEW: Data Quality Metrics
        "dataQualityBefore": quality_before,
        "dataQualityAfter": quality_after,
        "dataQualityImprovement": round(quality_improvement, 1),
        "qualityBreakdownBefore": breakdown_before,
        "qualityBreakdownAfter": breakdown_after,
        
        # NEW: Missing Value Metrics
        "missingValueMetrics": {
            "missingPercentageBefore": round(missing_percentage_before, 1),
            "missingPercentageAfter": round(missing_percentage_after, 1),
            "missingValuesFilled": missing_filled,
            "improvement": round(missing_percentage_before - missing_percentage_after, 1)
        },
        
        # NEW: Duplicate Metrics
        "duplicateMetrics": {
            "duplicatesBeforeCount": duplicates_before,
            "duplicatesAfterCount": duplicates_after,
            "duplicatesRemovedCount": duplicates_removed,
            "duplicatePercentageBefore": round(duplicate_percentage_before, 1),
            "duplicatePercentageAfter": round(duplicate_percentage_after, 1)
        },
        
        # NEW: Standardization Metrics
        "standardizationMetrics": {
            "uniqueValuesBeforeCount": total_unique_before,
            "uniqueValuesAfterCount": total_unique_after,
            "uniqueValuesReduction": round(unique_values_reduction, 1),
            "totalStandardized": total_unique_before - total_unique_after
        },
        
        # NEW: Column-Level Insights
        "columnLevelInsights": {
            "allColumns": column_insights,
            "mostImprovedColumns": most_improved
        },
        
        # NEW: Transformation Impact
        "transformationImpact": {
            "mostImpactfulTransformations": most_impactful_transformations,
            "totalTransformations": sum(type_counts.values())
        }
    }
    
    # NEW: Generate Smart Summary
    analytics["smartSummary"] = SmartSummaryGenerator.generate_summary(analytics)
    
    # Keep legacy field for backward compatibility (but now calculated properly)
    analytics["dataQualityScore"] = quality_after
    
    return analytics