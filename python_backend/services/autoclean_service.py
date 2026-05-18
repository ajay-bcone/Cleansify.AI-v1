"""
Enterprise-grade auto-clean service with intelligent rule-based fixes.

Migrated from frontend utils/autoCleaner.ts to centralize business logic.
"""

from typing import List, Dict, Any, Optional, Set
from collections import Counter
import re


class ProposedFix:
    def __init__(self, row_index: int, record_id: str, column: str, 
                 original_value: Any, new_value: Any, rule_applied: str, 
                 confidence: int, auto_applied: bool = True):
        self.row_index = row_index
        self.record_id = record_id
        self.column = column
        self.original_value = original_value
        self.new_value = new_value
        self.rule_applied = rule_applied
        self.confidence = confidence
        self.auto_applied = auto_applied

    def to_dict(self):
        return {
            "rowIndex": self.row_index,
            "recordId": self.record_id,
            "column": self.column,
            "originalValue": self.original_value,
            "newValue": self.new_value,
            "ruleApplied": self.rule_applied,
            "confidence": self.confidence,
            "autoApplied": self.auto_applied
        }


def validate_cell(value: Any, rule: Dict[str, Any], allowed_values: Optional[Set[Any]] = None) -> List[Dict[str, Any]]:
    """
    Validates a single cell value against a set of rules.
    Returns list of violations.
    """
    violations = []
    if not rule:
        return violations

    val_str = str(value or "").strip()
    is_empty = val_str == ""

    # Required check
    if rule.get("required") and is_empty:
        violations.append({"rule": "required", "message": "Mandatory field is empty", "severity": "error"})

    if is_empty:
        return violations

    # Reference data check
    has_reference_rule = bool(rule.get("referenceDataSetId"))
    if has_reference_rule and allowed_values:
        if value not in allowed_values and val_str not in allowed_values:
            violations.append({"rule": "reference", "message": f"'{val_str}' not found in master data", "severity": "error"})

    # Max length
    if rule.get("maxLength") and len(val_str) > rule["maxLength"]:
        violations.append({"rule": "maxLength", "message": f"Too long ({len(val_str)}/{rule['maxLength']})", "severity": "error"})

    # Trim whitespace
    if rule.get("trimWhitespace"):
        trimmed = val_str.strip()
        trimmed = re.sub(r'\s+', ' ', trimmed)
        if val_str != trimmed:
            violations.append({"rule": "trimWhitespace", "message": "Contains extra whitespace", "severity": "warning"})

    # Title case
    if rule.get("titleCase"):
        title_cased = val_str.title()
        if val_str != title_cased:
            violations.append({"rule": "titleCase", "message": "Must be Title Case", "severity": "warning"})

    # Boolean format
    if rule.get("booleanFormat"):
        lower = val_str.lower()
        is_bool_like = lower in ['yes', 'no', 'true', 'false', '1', '0', 'y', 'n']
        if is_bool_like:
            expected = ""
            if rule["booleanFormat"] == "Yes/No":
                expected = "Yes" if lower in ['yes', 'true', '1', 'y'] else "No"
            elif rule["booleanFormat"] == "True/False":
                expected = "True" if lower in ['yes', 'true', '1', 'y'] else "False"
            elif rule["booleanFormat"] == "1/0":
                expected = "1" if lower in ['yes', 'true', '1', 'y'] else "0"
            
            if val_str != expected:
                violations.append({"rule": "booleanFormat", "message": f"Must be formatted as {rule['booleanFormat']}", "severity": "warning"})

    # Type validation
    rule_type = rule.get("type")
    if rule_type == "number":
        try:
            num = float(value)
        except (ValueError, TypeError):
            violations.append({"rule": "type", "message": "Must be a valid number", "severity": "error"})

    # Uppercase
    if rule.get("uppercase") and val_str != val_str.upper():
        violations.append({"rule": "uppercase", "message": "Must be uppercase", "severity": "warning"})

    # No special chars
    if rule.get("noSpecialChars"):
        illegal_regex = r'[^a-zA-Z0-9\s%.]|\.(?!\d)'
        if re.search(illegal_regex, val_str):
            violations.append({"rule": "noSpecialChars", "message": "Invalid characters detected", "severity": "error"})

    # Pad zeros
    if rule.get("padZeros") and len(val_str) < rule["padZeros"]:
        violations.append({"rule": "padZeros", "message": f"Must be padded to {rule['padZeros']} characters", "severity": "warning"})

    # Min/Max value (numeric)
    if rule_type == "number":
        try:
            num = float(value)
            if rule.get("minValue") is not None and num < rule["minValue"]:
                violations.append({"rule": "minValue", "message": f"Below min {rule['minValue']}", "severity": "error"})
            if rule.get("maxValue") is not None and num > rule["maxValue"]:
                violations.append({"rule": "maxValue", "message": f"Above max {rule['maxValue']}", "severity": "error"})
        except (ValueError, TypeError):
            pass

    # Pattern
    if rule.get("pattern"):
        try:
            if not re.match(rule["pattern"], val_str):
                violations.append({"rule": "pattern", "message": rule.get("message", "Format mismatch"), "severity": "error"})
        except re.error:
            pass

    return violations


def generate_autoclean_fixes(
    data: List[Dict[str, Any]],
    rules: Dict[str, Dict[str, Any]],
    allowed_value_sets: Dict[str, List[Any]],
    missing_value_strategy: str = "unknown",
    custom_missing_value: Any = ""
) -> List[Dict[str, Any]]:
    """
    Generate rule-based auto-clean fixes for data quality issues.
    
    Migrated from frontend utils/autoCleaner.ts
    """
    fixes = []
    
    # Convert allowed_value_sets lists to sets for faster lookup
    allowed_sets = {col: set(vals) for col, vals in allowed_value_sets.items()}
    
    # Pre-calculate column stats for missing value imputation
    column_stats = {}
    for col in rules.keys():
        values = [row.get(col) for row in data if row.get(col) not in [None, "", " "]]
        
        mode_val = "UNKNOWN"
        mean_val = "UNKNOWN"
        median_val = "UNKNOWN"
        
        if values:
            # Mode calculation
            counts = Counter(values)
            mode_val = counts.most_common(1)[0][0] if counts else "UNKNOWN"
            
            # Mean/median for numeric values
            numeric_values = []
            for v in values:
                try:
                    numeric_values.append(float(v))
                except (ValueError, TypeError):
                    pass
            
            if numeric_values:
                mean_val = round(sum(numeric_values) / len(numeric_values), 2)
                sorted_vals = sorted(numeric_values)
                mid = len(sorted_vals) // 2
                median_val = sorted_vals[mid] if len(sorted_vals) % 2 != 0 else (sorted_vals[mid - 1] + sorted_vals[mid]) / 2
            else:
                mean_val = mode_val
                median_val = mode_val
        
        column_stats[col] = {"mode": mode_val, "mean": mean_val, "median": median_val}
    
    # Process each row
    for row_index, row in enumerate(data):
        record_id = row.get("_recordId", str(row_index))
        
        for col, rule in rules.items():
            val = row.get(col)
            initial_violations = validate_cell(val, rule, allowed_sets.get(col))
            
            if not initial_violations:
                continue
            
            current_value = val
            combined_confidence = 100
            applied_rules = []
            all_violated_rules = {v["rule"] for v in initial_violations}
            
            # Iterative fix application (max 5 iterations)
            current_violations = initial_violations[:]
            iterations = 0
            
            while current_violations and iterations < 5:
                iterations += 1
                
                # Sort violations by priority
                priority_order = ['trimWhitespace', 'titleCase', 'booleanFormat', 'type', 'noSpecialChars', 
                                'uppercase', 'padZeros', 'maxLength', 'minValue', 'maxValue', 'pattern', 
                                'reference', 'required']
                current_violations.sort(key=lambda v: priority_order.index(v["rule"]) if v["rule"] in priority_order else 99)
                
                fix_applied = False
                for violation in current_violations:
                    rule_name = violation["rule"]
                    
                    if rule_name in applied_rules and rule_name != "reference":
                        continue
                    
                    fix_value = None
                    fix_confidence = 0
                    
                    # Apply fixes based on rule type
                    if rule_name == "required":
                        stats = column_stats[col]
                        if missing_value_strategy == "mode":
                            fix_value = stats["mode"]
                            fix_confidence = 95
                        elif missing_value_strategy == "mean":
                            fix_value = stats["mean"]
                            fix_confidence = 90
                        elif missing_value_strategy == "median":
                            fix_value = stats["median"]
                            fix_confidence = 90
                        elif missing_value_strategy == "custom":
                            fix_value = custom_missing_value
                            fix_confidence = 100
                        else:
                            fix_value = "UNKNOWN"
                            fix_confidence = 70
                    
                    elif rule_name == "trimWhitespace":
                        fix_value = str(current_value).strip()
                        fix_value = re.sub(r'\s+', ' ', fix_value)
                        fix_confidence = 100
                    
                    elif rule_name == "titleCase":
                        fix_value = str(current_value).title()
                        fix_confidence = 100
                    
                    elif rule_name == "booleanFormat":
                        lower = str(current_value).lower()
                        bool_format = rule.get("booleanFormat", "Yes/No")
                        if bool_format == "Yes/No":
                            fix_value = "Yes" if lower in ['yes', 'true', '1', 'y'] else "No"
                        elif bool_format == "True/False":
                            fix_value = "True" if lower in ['yes', 'true', '1', 'y'] else "False"
                        elif bool_format == "1/0":
                            fix_value = "1" if lower in ['yes', 'true', '1', 'y'] else "0"
                        fix_confidence = 100
                    
                    elif rule_name == "type" and rule.get("type") == "number":
                        try:
                            fix_value = float(str(current_value).replace(",", ""))
                            fix_confidence = 95
                        except (ValueError, TypeError):
                            pass
                    
                    elif rule_name == "noSpecialChars":
                        fix_value = re.sub(r'[^a-zA-Z0-9\s%.]', '', str(current_value))
                        fix_confidence = 90
                    
                    elif rule_name == "uppercase":
                        fix_value = str(current_value).upper()
                        fix_confidence = 100
                    
                    elif rule_name == "padZeros":
                        pad_length = rule.get("padZeros", 0)
                        fix_value = str(current_value).zfill(pad_length)
                        fix_confidence = 100
                    
                    elif rule_name == "maxLength":
                        max_len = rule.get("maxLength", 0)
                        fix_value = str(current_value)[:max_len]
                        fix_confidence = 80
                    
                    elif rule_name == "reference" and allowed_sets.get(col):
                        # Fuzzy matching for reference values
                        current_str = str(current_value).lower()
                        best_match = None
                        best_score = 0
                        
                        for allowed_val in allowed_sets[col]:
                            allowed_str = str(allowed_val).lower()
                            # Simple similarity score
                            if current_str == allowed_str:
                                best_match = allowed_val
                                best_score = 1.0
                                break
                            elif allowed_str in current_str or current_str in allowed_str:
                                score = min(len(current_str), len(allowed_str)) / max(len(current_str), len(allowed_str))
                                if score > best_score:
                                    best_match = allowed_val
                                    best_score = score
                        
                        if best_match and best_score >= 0.8:
                            fix_value = best_match
                            fix_confidence = int(best_score * 100)
                    
                    # Apply fix if found
                    if fix_value is not None and fix_value != current_value:
                        current_value = fix_value
                        combined_confidence = min(combined_confidence, fix_confidence)
                        applied_rules.append(rule_name)
                        fix_applied = True
                        
                        # Re-validate after fix
                        current_violations = validate_cell(current_value, rule, allowed_sets.get(col))
                        break
                
                if not fix_applied:
                    break
            
            # If we have fixes, add to results
            if applied_rules and current_value != val:
                fix = ProposedFix(
                    row_index=row_index,
                    record_id=record_id,
                    column=col,
                    original_value=val,
                    new_value=current_value,
                    rule_applied=", ".join(applied_rules),
                    confidence=combined_confidence,
                    auto_applied=combined_confidence >= 90
                )
                fixes.append(fix.to_dict())
    
    return fixes
