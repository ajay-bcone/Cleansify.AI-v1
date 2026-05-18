from typing import List, Dict, Any
import re
from utils.data_cleaning_utils import AutoCleanEngine, DataCleaningEngine


class TransformationService:

    @staticmethod
    def apply_transformations(
        data: List[Dict[str, Any]],
        transformations: List[Dict[str, Any]]
    ):

        transformed_data = data.copy()

        for transformation in transformations:

            action_type = transformation["type"]
            payload = transformation["payload"]

            # ===== COLUMN OPERATIONS =====
            
            if action_type == "RENAME_COLUMN":
                old_name = payload["oldName"]
                new_name = payload["newName"]

                for row in transformed_data:
                    if old_name in row:
                        row[new_name] = row.pop(old_name)

            elif action_type == "DELETE_COLUMN" or action_type == "REMOVE_COLUMN":
                column = payload["column"]

                for row in transformed_data:
                    row.pop(column, None)

            elif action_type == "ADD_COLUMN":
                column_name = payload["columnName"]
                default_value = payload.get("defaultValue", None)

                for row in transformed_data:
                    row[column_name] = default_value

            # ===== STRING TRANSFORMATIONS =====

            elif action_type == "UPPERCASE":
                column = payload["column"]

                for row in transformed_data:
                    if column in row and row[column] is not None:
                        row[column] = str(row[column]).upper()

            elif action_type == "LOWERCASE":
                column = payload["column"]

                for row in transformed_data:
                    if column in row and row[column] is not None:
                        row[column] = str(row[column]).lower()

            elif action_type == "REMOVE_WHITESPACE":
                column = payload["column"]

                for row in transformed_data:
                    if column in row and row[column] is not None:
                        # Remove all whitespace
                        row[column] = str(row[column]).replace(" ", "")

            elif action_type == "REMOVE_SPECIAL_CHARS":
                column = payload["column"]

                for row in transformed_data:
                    if column in row and row[column] is not None:
                        # Keep only alphanumeric and spaces
                        row[column] = re.sub(r'[^a-zA-Z0-9\s]', '', str(row[column]))

            elif action_type == "REPLACE_VALUE":
                columns = payload.get("column")
                if isinstance(columns, str):
                    columns = [columns]
                
                find_value = payload["find"]
                replace_value = payload["replace"]
                use_regex = payload.get("useRegex", False)
                case_sensitive = payload.get("caseSensitive", True)
                match_entire_cell = payload.get("matchEntireCell", False)

                for row in transformed_data:
                    for column in columns:
                        if column in row:
                            cell_value = row[column]
                            
                            if cell_value is None:
                                continue
                            
                            cell_str = str(cell_value)
                            
                            if use_regex:
                                flags = 0 if case_sensitive else re.IGNORECASE
                                row[column] = re.sub(find_value, replace_value, cell_str, flags=flags)
                            else:
                                if match_entire_cell:
                                    if case_sensitive:
                                        if cell_str == find_value:
                                            row[column] = replace_value
                                    else:
                                        if cell_str.lower() == str(find_value).lower():
                                            row[column] = replace_value
                                else:
                                    if case_sensitive:
                                        row[column] = cell_str.replace(find_value, replace_value)
                                    else:
                                        # Case-insensitive replacement
                                        pattern = re.compile(re.escape(find_value), re.IGNORECASE)
                                        row[column] = pattern.sub(replace_value, cell_str)

            # ===== DATA CLEANING =====

            elif action_type == "AUTO_CLEAN":
                # Enterprise-grade AUTO_CLEAN with intelligent standardization
                # Supports two modes:
                # 1. Manual replacements (backward compatible): payload is list of {column, find, replace, rowIndex}
                # 2. Intelligent cleaning (new): payload is {column, strategy, threshold, config}
                
                print(f"\n=== AUTO_CLEAN DEBUG ===")
                print(f"Payload type: {type(payload)}")
                print(f"Payload content: {payload}")
                
                if isinstance(payload, list):
                    # Mode 1: Manual replacements (backward compatible)
                    print(f"Using Mode 1: Manual replacements")
                    print(f"Number of replacements: {len(payload)}")
                    
                    transformed_data = AutoCleanEngine.apply_manual_replacements(
                        transformed_data,
                        payload
                    )
                
                elif isinstance(payload, dict):
                    # Mode 2: Intelligent auto-clean
                    print(f"Using Mode 2: Intelligent cleaning")
                    column = payload.get("column")
                    strategy = payload.get("strategy", "fuzzy")  # 'fuzzy', 'frequency', 'exact'
                    threshold = payload.get("threshold", 0.8)  # Fuzzy matching threshold
                    case_strategy = payload.get("case_strategy", "original")  # 'lower', 'upper', 'title', 'original'
                    
                    # Additional cleaning config
                    clean_config = payload.get("config", {})
                    
                    if column:
                        # Apply intelligent cleaning
                        transformed_data, stats = AutoCleanEngine.auto_clean_column(
                            transformed_data,
                            column=column,
                            strategy=strategy,
                            threshold=threshold,
                            case_strategy=case_strategy,
                            clean_config=clean_config
                        )
                        
                        # Log statistics (can be used for debugging)
                        print(f"AUTO_CLEAN Stats: {stats.get('changes_made')} changes made using {strategy} strategy")
                
                print(f"=== AUTO_CLEAN COMPLETE ===\n")

            elif action_type == "FILL_MISSING":
                column = payload["column"]
                fill_value = payload["value"]

                for row in transformed_data:
                    if column in row:
                        if row[column] is None or row[column] == "" or str(row[column]).strip() == "":
                            row[column] = fill_value

            elif action_type == "REMOVE_ROWS_WITH_MISSING":
                column = payload["column"]
                transformed_data = [
                    row for row in transformed_data
                    if column in row and row[column] is not None and str(row[column]).strip() != ""
                ]

            elif action_type == "DEDUPLICATE_ROWS":
                columns = payload["columns"]
                seen = set()
                unique_data = []

                for row in transformed_data:
                    # Create a tuple of values from specified columns
                    key = tuple(row.get(col) for col in columns)
                    if key not in seen:
                        seen.add(key)
                        unique_data.append(row)

                transformed_data = unique_data

            elif action_type == "DEDUPLICATE_ENTIRE_ROWS":
                seen = set()
                unique_data = []

                for row in transformed_data:
                    # Create a tuple of all values
                    key = tuple(sorted(row.items()))
                    if key not in seen:
                        seen.add(key)
                        unique_data.append(row)

                transformed_data = unique_data

            # ===== FILTERING =====

            elif action_type == "FILTER_ROWS":
                column = payload["column"]
                value = payload["value"]
                condition = payload["condition"]

                if condition == "equals":
                    transformed_data = [
                        row for row in transformed_data
                        if str(row.get(column)) == str(value)
                    ]
                elif condition == "not_equals":
                    transformed_data = [
                        row for row in transformed_data
                        if str(row.get(column)) != str(value)
                    ]
                elif condition == "contains":
                    transformed_data = [
                        row for row in transformed_data
                        if str(value).lower() in str(row.get(column, "")).lower()
                    ]
                elif condition == "greater_than":
                    transformed_data = [
                        row for row in transformed_data
                        if TransformationService._to_number(row.get(column)) > TransformationService._to_number(value)
                    ]
                elif condition == "less_than":
                    transformed_data = [
                        row for row in transformed_data
                        if TransformationService._to_number(row.get(column)) < TransformationService._to_number(value)
                    ]

            # ===== TYPE CONVERSION =====

            elif action_type == "CHANGE_TYPE":
                column = payload["column"]
                new_type = payload["newType"]

                for row in transformed_data:
                    if column in row and row[column] is not None:
                        try:
                            if new_type == "number":
                                row[column] = float(row[column])
                            elif new_type == "string":
                                row[column] = str(row[column])
                            elif new_type == "boolean":
                                row[column] = bool(row[column])
                        except (ValueError, TypeError):
                            pass  # Keep original value if conversion fails

            # ===== MATH OPERATIONS =====

            elif action_type == "MATH_OPERATION":
                column1 = payload["column1"]
                operator = payload["operator"]
                column2 = payload.get("column2")
                constant = payload.get("constant")
                new_column = payload["newColumn"]

                for row in transformed_data:
                    try:
                        val1 = TransformationService._to_number(row.get(column1))
                        
                        if column2:
                            val2 = TransformationService._to_number(row.get(column2))
                        elif constant is not None:
                            val2 = constant
                        else:
                            continue

                        if operator == "+":
                            result = val1 + val2
                        elif operator == "-":
                            result = val1 - val2
                        elif operator == "*":
                            result = val1 * val2
                        elif operator == "/":
                            result = val1 / val2 if val2 != 0 else None
                        else:
                            result = None

                        row[new_column] = result
                    except (ValueError, TypeError, ZeroDivisionError):
                        row[new_column] = None

            # ===== PATTERN EXTRACTION =====

            elif action_type == "EXTRACT_PATTERN":
                column = payload["column"]
                pattern = payload["pattern"]
                new_column = payload["newColumn"]

                for row in transformed_data:
                    if column in row and row[column] is not None:
                        match = re.search(pattern, str(row[column]))
                        row[new_column] = match.group(0) if match else None
                    else:
                        row[new_column] = None

            # ===== DATE CONVERSION =====

            elif action_type == "CONVERT_DATE_FORMAT":
                column = payload["column"]
                input_format = payload["inputFormat"]
                output_format = payload["outputFormat"]
                separator = payload.get("separator", "/")

                for row in transformed_data:
                    if column in row and row[column] is not None:
                        try:
                            date_str = str(row[column])
                            # Parse based on input format
                            if input_format == "DMY":
                                parts = re.split(r'[-/.]', date_str)
                                day, month, year = parts[0], parts[1], parts[2]
                            elif input_format == "MDY":
                                parts = re.split(r'[-/.]', date_str)
                                month, day, year = parts[0], parts[1], parts[2]
                            elif input_format == "YMD":
                                parts = re.split(r'[-/.]', date_str)
                                year, month, day = parts[0], parts[1], parts[2]
                            else:
                                continue

                            # Format based on output format
                            if output_format == "DMY":
                                row[column] = f"{day}{separator}{month}{separator}{year}"
                            elif output_format == "MDY":
                                row[column] = f"{month}{separator}{day}{separator}{year}"
                            elif output_format == "YMD":
                                row[column] = f"{year}{separator}{month}{separator}{day}"
                        except (ValueError, IndexError):
                            pass  # Keep original value if parsing fails

            # ===== USPS ABBREVIATION =====

            elif action_type == "USPS_ABBREVIATION":
                column = payload["column"]
                
                usps_abbreviations = {
                    "street": "ST", "avenue": "AVE", "road": "RD", "boulevard": "BLVD",
                    "drive": "DR", "lane": "LN", "court": "CT", "circle": "CIR",
                    "place": "PL", "square": "SQ", "terrace": "TER", "parkway": "PKWY",
                    "apartment": "APT", "suite": "STE", "building": "BLDG", "floor": "FL",
                    "north": "N", "south": "S", "east": "E", "west": "W",
                    "northeast": "NE", "northwest": "NW", "southeast": "SE", "southwest": "SW"
                }

                for row in transformed_data:
                    if column in row and row[column] is not None:
                        value = str(row[column])
                        for full, abbr in usps_abbreviations.items():
                            value = re.sub(r'\b' + full + r'\b', abbr, value, flags=re.IGNORECASE)
                        row[column] = value

            # Note: PIVOT, SET_VALIDATION_RULE, and PREDICT_DUPLICATES are handled separately
            # as they require more complex processing or are handled on the frontend

        headers = []
        if transformed_data:
            headers = list(transformed_data[0].keys())

        return {
            "success": True,
            "data": transformed_data,
            "headers": headers
        }

    @staticmethod
    def _to_number(value):
        """Helper method to convert a value to a number"""
        if value is None:
            return 0
        try:
            return float(value)
        except (ValueError, TypeError):
            return 0