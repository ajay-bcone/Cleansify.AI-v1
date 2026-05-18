"""
Enterprise-grade data cleaning utilities with intelligent matching and standardization.

Features:
- Fuzzy matching for typo correction
- Case normalization
- Whitespace cleanup
- Frequency-based standardization
- Pattern-based cleaning
"""

from typing import List, Dict, Any, Optional, Tuple
from collections import Counter
import re


class DataCleaningEngine:
    """
    Advanced data cleaning engine with multiple strategies.
    """
    
    @staticmethod
    def normalize_string(value: Any) -> str:
        """
        Normalize a value to a clean string.
        
        Steps:
        1. Convert to string
        2. Strip leading/trailing whitespace
        3. Collapse multiple spaces to single space
        4. Handle None/empty values
        
        Args:
            value: Any value to normalize
            
        Returns:
            Normalized string
        """
        if value is None or value == "":
            return ""
        
        # Convert to string
        text = str(value)
        
        # Remove leading/trailing whitespace
        text = text.strip()
        
        # Collapse multiple spaces to single space
        text = re.sub(r'\s+', ' ', text)
        
        return text
    
    @staticmethod
    def normalize_case(value: str, strategy: str = 'lower') -> str:
        """
        Normalize string case.
        
        Args:
            value: String to normalize
            strategy: 'lower', 'upper', 'title', 'original'
            
        Returns:
            Case-normalized string
        """
        if not value:
            return value
            
        if strategy == 'lower':
            return value.lower()
        elif strategy == 'upper':
            return value.upper()
        elif strategy == 'title':
            return value.title()
        else:
            return value
    
    @staticmethod
    def remove_special_chars(value: str, keep_spaces: bool = True) -> str:
        """
        Remove special characters, keep only alphanumeric.
        
        Args:
            value: String to clean
            keep_spaces: Whether to keep spaces
            
        Returns:
            Cleaned string
        """
        if not value:
            return value
        
        if keep_spaces:
            # Keep alphanumeric and spaces
            return re.sub(r'[^a-zA-Z0-9\s]', '', value)
        else:
            # Keep only alphanumeric
            return re.sub(r'[^a-zA-Z0-9]', '', value)
    
    @staticmethod
    def fuzzy_match(value: str, candidates: List[str], threshold: float = 0.8) -> Optional[Tuple[str, float]]:
        """
        Find the best fuzzy match from candidates.
        
        Uses rapidfuzz for high-performance fuzzy string matching.
        
        Args:
            value: String to match
            candidates: List of candidate strings
            threshold: Minimum similarity score (0-1)
            
        Returns:
            Tuple of (best_match, score) or None if no match above threshold
        """
        try:
            from rapidfuzz import fuzz, process
            
            if not value or not candidates:
                return None
            
            # Normalize value for matching
            normalized_value = DataCleaningEngine.normalize_string(value)
            normalized_candidates = [DataCleaningEngine.normalize_string(c) for c in candidates]
            
            # Use token_sort_ratio for better matching of reordered words
            result = process.extractOne(
                normalized_value,
                normalized_candidates,
                scorer=fuzz.token_sort_ratio,
                score_cutoff=threshold * 100  # rapidfuzz uses 0-100 scale
            )
            
            if result:
                matched_candidate = candidates[normalized_candidates.index(result[0])]
                score = result[1] / 100.0  # Convert back to 0-1 scale
                return (matched_candidate, score)
            
            return None
            
        except ImportError:
            # Fallback: exact match only if rapidfuzz not available
            normalized_value = DataCleaningEngine.normalize_string(value).lower()
            for candidate in candidates:
                if DataCleaningEngine.normalize_string(candidate).lower() == normalized_value:
                    return (candidate, 1.0)
            return None
    
    @staticmethod
    def get_most_frequent_value(values: List[Any], min_frequency: int = 2) -> Optional[Any]:
        """
        Get the most frequent value from a list.
        
        Args:
            values: List of values
            min_frequency: Minimum frequency to consider
            
        Returns:
            Most frequent value or None
        """
        if not values:
            return None
        
        # Filter out None and empty strings
        clean_values = [v for v in values if v is not None and str(v).strip() != ""]
        
        if not clean_values:
            return None
        
        # Count frequencies
        counter = Counter(clean_values)
        most_common = counter.most_common(1)
        
        if most_common and most_common[0][1] >= min_frequency:
            return most_common[0][0]
        
        return None
    
    @staticmethod
    def build_standardization_map(
        column_values: List[Any],
        strategy: str = 'frequency',
        threshold: float = 0.8,
        case_strategy: str = 'lower'
    ) -> Dict[str, str]:
        """
        Build a standardization map for a column.
        
        Args:
            column_values: All values in the column
            strategy: 'frequency', 'fuzzy', 'exact'
            threshold: Fuzzy matching threshold
            case_strategy: Case normalization strategy
            
        Returns:
            Dictionary mapping original values to standardized values
        """
        standardization_map = {}
        
        # Filter out None and empty values
        clean_values = [v for v in column_values if v is not None and str(v).strip() != ""]
        
        if not clean_values:
            return standardization_map
        
        if strategy == 'frequency':
            # Group similar values and standardize to most frequent
            value_groups = {}
            
            for value in clean_values:
                normalized = DataCleaningEngine.normalize_string(value)
                case_normalized = DataCleaningEngine.normalize_case(normalized, case_strategy)
                
                if case_normalized not in value_groups:
                    value_groups[case_normalized] = []
                value_groups[case_normalized].append(value)
            
            # For each group, use the most frequent as standard
            for group_values in value_groups.values():
                if len(group_values) > 1:
                    most_frequent = DataCleaningEngine.get_most_frequent_value(group_values)
                    if most_frequent:
                        for value in group_values:
                            if value != most_frequent:
                                standardization_map[str(value)] = str(most_frequent)
        
        elif strategy == 'fuzzy':
            # Use fuzzy matching to group similar values
            unique_values = list(set([str(v) for v in clean_values]))
            processed = set()
            
            for value in unique_values:
                if value in processed:
                    continue
                
                # Find all similar values
                similar_values = [value]
                for candidate in unique_values:
                    if candidate != value and candidate not in processed:
                        match = DataCleaningEngine.fuzzy_match(candidate, [value], threshold)
                        if match and match[1] >= threshold:
                            similar_values.append(candidate)
                            processed.add(candidate)
                
                # Standardize to most frequent in group
                if len(similar_values) > 1:
                    # Count occurrences in original data
                    value_counts = {v: clean_values.count(v) for v in similar_values}
                    standard = max(value_counts.items(), key=lambda x: x[1])[0]
                    
                    for v in similar_values:
                        if v != standard:
                            standardization_map[v] = standard
                
                processed.add(value)
        
        elif strategy == 'exact':
            # No standardization, just normalize whitespace and case
            for value in clean_values:
                normalized = DataCleaningEngine.normalize_string(value)
                case_normalized = DataCleaningEngine.normalize_case(normalized, case_strategy)
                
                if str(value) != case_normalized:
                    standardization_map[str(value)] = case_normalized
        
        return standardization_map
    
    @staticmethod
    def clean_value(
        value: Any,
        config: Optional[Dict[str, Any]] = None
    ) -> Any:
        """
        Clean a single value based on configuration.
        
        Args:
            value: Value to clean
            config: Cleaning configuration with keys:
                - normalize_whitespace: bool
                - normalize_case: str ('lower', 'upper', 'title', 'original')
                - remove_special_chars: bool
                - trim: bool
                
        Returns:
            Cleaned value
        """
        if value is None:
            return value
        
        config = config or {}
        result = str(value)
        
        # Trim whitespace
        if config.get('trim', True):
            result = result.strip()
        
        # Normalize whitespace
        if config.get('normalize_whitespace', True):
            result = re.sub(r'\s+', ' ', result)
        
        # Remove special characters
        if config.get('remove_special_chars', False):
            result = DataCleaningEngine.remove_special_chars(result, keep_spaces=True)
        
        # Normalize case
        case_strategy = config.get('normalize_case', 'original')
        if case_strategy != 'original':
            result = DataCleaningEngine.normalize_case(result, case_strategy)
        
        return result if result != "" else value


class AutoCleanEngine:
    """
    Enterprise-grade auto-clean engine with intelligent standardization.
    """
    
    @staticmethod
    def auto_clean_column(
        data: List[Dict[str, Any]],
        column: str,
        strategy: str = 'fuzzy',
        threshold: float = 0.8,
        case_strategy: str = 'original',
        clean_config: Optional[Dict[str, Any]] = None
    ) -> Tuple[List[Dict[str, Any]], Dict[str, Any]]:
        """
        Auto-clean a column with intelligent standardization.
        
        Args:
            data: List of data rows
            column: Column name to clean
            strategy: 'fuzzy', 'frequency', 'exact'
            threshold: Fuzzy matching threshold (0-1)
            case_strategy: 'lower', 'upper', 'title', 'original'
            clean_config: Additional cleaning configuration
            
        Returns:
            Tuple of (cleaned_data, statistics)
        """
        if not data or column not in data[0]:
            return data, {}
        
        # Extract column values
        column_values = [row.get(column) for row in data]
        
        # Build standardization map
        standardization_map = DataCleaningEngine.build_standardization_map(
            column_values,
            strategy=strategy,
            threshold=threshold,
            case_strategy=case_strategy
        )
        
        # Apply cleaning
        changes_made = 0
        cleaned_data = []
        
        for row in data:
            new_row = row.copy()
            original_value = row.get(column)
            
            if original_value is not None:
                # Apply standardization map
                str_value = str(original_value)
                if str_value in standardization_map:
                    new_row[column] = standardization_map[str_value]
                    changes_made += 1
                else:
                    # Apply basic cleaning
                    cleaned = DataCleaningEngine.clean_value(original_value, clean_config)
                    if cleaned != original_value:
                        new_row[column] = cleaned
                        changes_made += 1
            
            cleaned_data.append(new_row)
        
        # Statistics
        stats = {
            'changes_made': changes_made,
            'total_rows': len(data),
            'standardization_map': standardization_map,
            'strategy': strategy,
            'threshold': threshold
        }
        
        return cleaned_data, stats
    
    @staticmethod
    def apply_manual_replacements(
        data: List[Dict[str, Any]],
        replacements: List[Dict[str, Any]]
    ) -> List[Dict[str, Any]]:
        """
        Apply manual replacements (backward compatibility).
        
        Args:
            data: List of data rows
            replacements: List of {column, find, replace, rowIndex, recordId}
            
        Returns:
            Data with replacements applied
        """
        cleaned_data = data.copy()
        
        for change in replacements:
            column = change["column"]
            find_value = change["find"]
            replace_value = change["replace"]
            row_index = change.get("rowIndex")
            
            print(f"  Processing change: column={column}, find={find_value}, replace={replace_value}, rowIndex={row_index}")
            
            if row_index is not None and row_index < len(cleaned_data):
                row = cleaned_data[row_index]
                
                if column in row:
                    old_value = row[column]
                    
                    # If find_value is None/null, just set the value (don't check old value)
                    # This is what frontend expects when it sends find: null
                    if find_value is None:
                        print(f"    find is None, setting value directly: {old_value} → {replace_value}")
                        row[column] = replace_value
                    # Otherwise, check if old value matches before replacing
                    elif str(row[column]) == str(find_value):
                        print(f"    Match found, replacing: {old_value} → {replace_value}")
                        row[column] = replace_value
                    else:
                        print(f"    No match: {old_value} != {find_value}, skipping")
                else:
                    print(f"    Column '{column}' not found in row")
            else:
                print(f"    Invalid rowIndex: {row_index} (data has {len(cleaned_data)} rows)")
        
        return cleaned_data
