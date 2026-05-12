
import { DataRow, Transformation, ColumnStats, JoinType, AggregationType, PivotValue, ValidationRule, CellViolation } from '../types';

export interface CleaningMetadata {
    recordId: string;
    column: string;
    oldValue: any;
    newValue: any;
    transformationId: string;
    timestamp?: string;
    userId?: string;
}

export function computeCleaningMetadata(originalData: DataRow[], transformations: Transformation[]): CleaningMetadata[] {
    let currentData = originalData.map(row => ({...row}));
    const metadata: CleaningMetadata[] = [];

    for (const t of transformations) {
        const nextData = applyTransformations(currentData, [t]);
        
        const nextDataMap = new Map(nextData.map(r => [r._recordId, r]));
        
        for (const oldRow of currentData) {
            const newRow = nextDataMap.get(oldRow._recordId as string);
            if (newRow) {
                const allKeys = new Set([...Object.keys(oldRow), ...Object.keys(newRow)]);
                for (const key of allKeys) {
                    if (key.startsWith('_')) continue; 
                    if (oldRow[key] !== newRow[key]) {
                        metadata.push({
                            recordId: oldRow._recordId as string,
                            column: key,
                            oldValue: oldRow[key],
                            newValue: newRow[key],
                            transformationId: t.id,
                            timestamp: t.timestamp,
                            userId: t.userId
                        });
                    }
                }
            }
        }
        currentData = nextData;
    }
    
    return metadata;
}

function escapeRegExp(string: string) {
    return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Escapes replacement strings to treat $ literally.
 * Required when using regex.replace(pattern, replacement) for literal matches.
 */
function escapeReplacementString(val: any) {
    const str = String(val ?? '');
    return str.replace(/\$/g, '$$$$');
}

/**
 * Validates a single cell value against a set of rules.
 */
export function validateCell(value: any, rule: ValidationRule, allowedValues?: Set<any>): CellViolation[] {
    const violations: CellViolation[] = [];
    if (!rule) return violations;

    const valStr = String(value ?? '').trim();
    const isEmpty = valStr === '';

    if (rule.required && isEmpty) {
        violations.push({ column: '', rule: 'required', message: 'Mandatory field is empty.', severity: 'error' });
    }

    if (isEmpty) return violations;

    const hasReferenceRule = !!rule.referenceDataSetId;
    
    if (hasReferenceRule) {
        if (allowedValues && !allowedValues.has(value) && !allowedValues.has(valStr)) {
            violations.push({
                column: '',
                rule: 'reference',
                message: `'${valStr}' not found in master data`,
                severity: 'error'
            });
        }
        
        if (!allowedValues) {
             violations.push({
                column: '',
                rule: 'reference',
                message: `Master data check pending...`,
                severity: 'warning'
            });
        }
    }

    if (rule.maxLength !== undefined && valStr.length > rule.maxLength) {
        violations.push({ 
            column: '', 
            rule: 'maxLength', 
            message: `Too long (${valStr.length}/${rule.maxLength})`,
            severity: 'error'
        });
    }

    if (rule.noSpecialChars) {
        // Allows letters, numbers, spaces, %, and . (only if followed by a number)
        const illegalSymbolsRegex = /[^a-zA-Z0-9\s%.]|\.(?!\d)/;
        if (illegalSymbolsRegex.test(valStr)) {
            violations.push({
                column: '',
                rule: 'noSpecialChars',
                message: 'Invalid characters detected (only letters, numbers, spaces, %, and decimals allowed)',
                severity: 'error'
            });
        }
    }

    if (rule.uppercase && valStr !== valStr.toUpperCase()) {
        violations.push({
            column: '',
            rule: 'uppercase',
            message: 'Must be uppercase',
            severity: 'warning'
        });
    }

    if (rule.trimWhitespace) {
        const trimmed = valStr.trim().replace(/\s+/g, ' ');
        if (valStr !== trimmed) {
            violations.push({
                column: '',
                rule: 'trimWhitespace',
                message: 'Contains extra whitespace',
                severity: 'warning'
            });
        }
    }

    if (rule.titleCase) {
        const toTitleCase = (str: string) => str.replace(
            /\w\S*/g,
            (txt) => txt.charAt(0).toUpperCase() + txt.substr(1).toLowerCase()
        );
        if (valStr !== toTitleCase(valStr)) {
            violations.push({
                column: '',
                rule: 'titleCase',
                message: 'Must be Title Case',
                severity: 'warning'
            });
        }
    }

    if (rule.booleanFormat) {
        const lower = valStr.toLowerCase();
        const isBoolLike = ['yes', 'no', 'true', 'false', '1', '0', 'y', 'n'].includes(lower);
        if (isBoolLike) {
            let expected = '';
            if (rule.booleanFormat === 'Yes/No') {
                expected = ['yes', 'true', '1', 'y'].includes(lower) ? 'Yes' : 'No';
            } else if (rule.booleanFormat === 'True/False') {
                expected = ['yes', 'true', '1', 'y'].includes(lower) ? 'True' : 'False';
            } else if (rule.booleanFormat === '1/0') {
                expected = ['yes', 'true', '1', 'y'].includes(lower) ? '1' : '0';
            }
            
            if (valStr !== expected) {
                violations.push({
                    column: '',
                    rule: 'booleanFormat',
                    message: `Must be formatted as ${rule.booleanFormat}`,
                    severity: 'warning'
                });
            }
        } else if (valStr !== '') {
             violations.push({
                column: '',
                rule: 'booleanFormat',
                message: `Not a recognizable boolean value`,
                severity: 'error'
            });
        }
    }

    if (rule.padZeros !== undefined && valStr.length < rule.padZeros) {
        // Check if it's numeric before padding? Usually SAP pads numeric strings.
        // Let's just flag if length is less than padZeros.
        violations.push({
            column: '',
            rule: 'padZeros',
            message: `Must be padded to ${rule.padZeros} characters`,
            severity: 'warning'
        });
    }

    if (rule.type === 'text') {
        const textRegex = /^[a-zA-Z\s]*$/;
        if (!textRegex.test(valStr)) {
            violations.push({
                column: '',
                rule: 'type',
                message: 'Must contain only alphabetic characters',
                severity: 'error'
            });
        }
    } else if (rule.type === 'number') {
        const num = Number(value);
        if (isNaN(num) || valStr === '') {
            violations.push({
                column: '',
                rule: 'type',
                message: 'Must be a valid number',
                severity: 'error'
            });
        }
    } else if (rule.type === 'date') {
        // Basic date validation (can be improved based on specific formats)
        const date = new Date(valStr);
        if (isNaN(date.getTime())) {
            violations.push({
                column: '',
                rule: 'type',
                message: 'Must be a valid date',
                severity: 'error'
            });
        }
    } else if (rule.type === 'time') {
        // Basic time validation (e.g., HH:MM or HH:MM:SS)
        const timeRegex = /^([01]\d|2[0-3]):([0-5]\d)(:([0-5]\d))?$/;
        if (!timeRegex.test(valStr)) {
            violations.push({
                column: '',
                rule: 'type',
                message: 'Must be a valid time (HH:MM or HH:MM:SS)',
                severity: 'error'
            });
        }
    }

    if (rule.pattern) {
        try {
            const regex = new RegExp(rule.pattern);
            if (!regex.test(valStr)) {
                violations.push({
                    column: '',
                    rule: 'pattern',
                    message: `Does not match required format`,
                    severity: 'error'
                });
            }
        } catch (e) {
            // Invalid regex
        }
    }

    const num = Number(value);
    const isNumeric = !isNaN(num) && value !== null && value !== '';
    const hasNumericRules = rule.minValue !== undefined || rule.maxValue !== undefined || rule.minDecimals !== undefined || rule.maxDecimals !== undefined;

    if (hasNumericRules) {
        if (!isNumeric) {
            violations.push({
                column: '',
                rule: 'type',
                message: 'Must be a number',
                severity: 'error'
            });
        } else {
            if (rule.minValue !== undefined && num < rule.minValue) {
                violations.push({ 
                    column: '', 
                    rule: 'minValue', 
                    message: `Below min ${rule.minValue}`,
                    severity: 'error'
                });
            }
            if (rule.maxValue !== undefined && num > rule.maxValue) {
                violations.push({ 
                    column: '', 
                    rule: 'maxValue', 
                    message: `Above max ${rule.maxValue}`,
                    severity: 'error'
                });
            }

            const parts = valStr.split('.');
            const decimals = parts.length > 1 ? parts[1].length : 0;

            if (rule.minDecimals !== undefined && decimals < rule.minDecimals) {
                violations.push({ 
                    column: '', 
                    rule: 'minDecimals', 
                    message: `Needs ${rule.minDecimals} decimals`,
                    severity: 'error'
                });
            }
            if (rule.maxDecimals !== undefined && decimals > rule.maxDecimals) {
                violations.push({ 
                    column: '', 
                    rule: 'maxDecimals', 
                    message: `Max ${rule.maxDecimals} decimals`,
                    severity: 'error'
                });
            }
        }
    }

    if (rule.pattern) {
        try {
            const regex = new RegExp(rule.pattern);
            if (!regex.test(valStr)) {
                violations.push({
                    column: '',
                    rule: 'pattern',
                    message: rule.message || 'Format mismatch',
                    severity: 'error'
                });
            }
        } catch (e) {
            console.warn("Invalid validation regex:", rule.pattern);
        }
    }

    return violations;
}

export function calculateColumnStats(data: DataRow[], column: string): ColumnStats {
    let valid = 0;
    let missing = 0;
    const valueCounts: { [key: string]: number } = {};
    let isNumber = true;
    let isBoolean = true;

    for (const row of data) {
        const value = row[column];
        if (value === null || value === undefined || String(value).trim() === '') {
            missing++;
        } else {
            valid++;
            const valueStr = String(value);
            valueCounts[valueStr] = (valueCounts[valueStr] || 0) + 1;

            if (typeof value !== 'number' && isNaN(Number(value))) {
                isNumber = false;
            }
             if (typeof value !== 'boolean' && valueStr.toLowerCase() !== 'true' && valueStr.toLowerCase() !== 'false') {
                isBoolean = false;
            }
        }
    }
    
    let dataType: 'string' | 'number' | 'boolean' | 'mixed' = 'mixed';
    if (valid > 0) {
        if(isNumber) dataType = 'number';
        else if (isBoolean) dataType = 'boolean';
        else dataType = 'string';
    }

    const valueDistribution = Object.entries(valueCounts)
        .map(([value, count]) => ({ value, count }))
        .sort((a, b) => b.count - a.count);

    return {
        total: data.length,
        valid,
        missing,
        unique: Object.keys(valueCounts).length,
        dataType,
        valueDistribution,
    };
}

export function applyTransformations(data: DataRow[], transformations: Transformation[]): DataRow[] {
    if (transformations.length === 0) return data;
    let processedData = data.map(row => ({...row}));
    for (const t of transformations) {
        const { type, payload } = t.action;
        switch (type) {
            case 'ADD_COLUMN':
                processedData.forEach(row => { row[payload.columnName] = payload.defaultValue; });
                break;
            case 'REMOVE_COLUMN':
                processedData.forEach(row => { delete row[payload.column]; });
                break;
            case 'RENAME_COLUMN':
                processedData.forEach(row => {
                    if (Object.prototype.hasOwnProperty.call(row, payload.oldName)) {
                        row[payload.newName] = row[payload.oldName];
                        delete row[payload.oldName];
                    }
                });
                break;
            case 'CHANGE_TYPE':
                processedData.forEach(row => {
                    const val = row[payload.column];
                    if (val !== null && val !== undefined) {
                        if (payload.newType === 'number') {
                            const num = Number(val);
                            row[payload.column] = isNaN(num) ? null : num;
                        } else if (payload.newType === 'string') {
                            row[payload.column] = String(val);
                        } else if (payload.newType === 'boolean') {
                            const strVal = String(val).toLowerCase();
                            row[payload.column] = strVal === 'true' || strVal === '1';
                        }
                    }
                });
                break;
            case 'FILL_MISSING':
                processedData.forEach(row => {
                    const val = row[payload.column];
                    if (val === null || val === undefined || String(val).trim() === '') {
                        row[payload.column] = payload.value;
                    }
                });
                break;
            case 'REMOVE_ROWS_WITH_MISSING':
                 processedData = processedData.filter(row => {
                    const val = row[payload.column];
                    return val !== null && val !== undefined && String(val).trim() !== '';
                });
                break;
            case 'FILTER_ROWS':
                processedData = processedData.filter(row => {
                    const val = row[payload.column];
                    if (val === null || val === undefined) return false;
                    const valStr = String(val).toLowerCase();
                    const targetStr = String(payload.value).toLowerCase();
                    
                    switch (payload.condition) {
                        case 'equals': return valStr === targetStr;
                        case 'not_equals': return valStr !== targetStr;
                        case 'contains': return valStr.includes(targetStr);
                        case 'greater_than': return Number(val) > Number(payload.value);
                        case 'less_than': return Number(val) < Number(payload.value);
                        default: return true;
                    }
                });
                break;
            case 'DEDUPLICATE_ROWS':
                const seen = new Set<string>();
                processedData = processedData.filter(row => {
                    const compositeKey = payload.columns.map(col => row[col]).join('||');
                    if (seen.has(compositeKey)) return false;
                    seen.add(compositeKey);
                    return true;
                });
                break;
            case 'DEDUPLICATE_ENTIRE_ROWS':
                const seenEntire = new Set<string>();
                processedData = processedData.filter(row => {
                    // Exclude internal metadata fields from the deduplication check
                    const cleanRow = { ...row };
                    Object.keys(cleanRow).forEach(k => {
                        if (k.startsWith('_')) delete cleanRow[k];
                    });
                    const compositeKey = JSON.stringify(cleanRow);
                    if (seenEntire.has(compositeKey)) return false;
                    seenEntire.add(compositeKey);
                    return true;
                });
                break;
            case 'UPPERCASE':
                processedData.forEach(row => {
                    const val = row[payload.column];
                    if (val !== null && val !== undefined) row[payload.column] = String(val).toUpperCase();
                });
                break;
            case 'LOWERCASE':
                processedData.forEach(row => {
                    const val = row[payload.column];
                    if (val !== null && val !== undefined) row[payload.column] = String(val).toLowerCase();
                });
                break;
            case 'CONVERT_DATE_FORMAT':
                processedData.forEach(row => {
                    const val = row[payload.column];
                    if (val !== null && val !== undefined) {
                        const strVal = String(val).trim();
                        // If the field contains alphabetic characters, skip it
                        if (/[a-zA-Z]/.test(strVal)) return;

                        // Extract numbers
                        const parts = strVal.split(/[^0-9]+/).filter(Boolean);
                        if (parts.length === 3) {
                            let d = '', m = '', y = '';
                            if (payload.inputFormat === 'DMY') {
                                d = parts[0]; m = parts[1]; y = parts[2];
                            } else if (payload.inputFormat === 'MDY') {
                                m = parts[0]; d = parts[1]; y = parts[2];
                            } else if (payload.inputFormat === 'YMD') {
                                y = parts[0]; m = parts[1]; d = parts[2];
                            }

                            // Pad day and month
                            d = d.padStart(2, '0');
                            m = m.padStart(2, '0');
                            
                            // Handle 2-digit year
                            if (y.length === 2) {
                                y = (parseInt(y, 10) > 50 ? '19' : '20') + y;
                            }

                            let out = '';
                            if (payload.outputFormat === 'DMY') {
                                out = `${d}${payload.separator}${m}${payload.separator}${y}`;
                            } else if (payload.outputFormat === 'MDY') {
                                out = `${m}${payload.separator}${d}${payload.separator}${y}`;
                            } else if (payload.outputFormat === 'YMD') {
                                out = `${y}${payload.separator}${m}${payload.separator}${d}`;
                            }
                            row[payload.column] = out;
                        }
                    }
                });
                break;
            case 'USPS_ABBREVIATION':
                const uspsMap: Record<string, string> = {
                    'st': 'Street',
                    'ave': 'Avenue',
                    'blvd': 'Boulevard',
                    'rd': 'Road',
                    'ln': 'Lane',
                    'dr': 'Drive',
                    'ct': 'Court',
                    'pl': 'Place',
                    'sq': 'Square',
                    'ter': 'Terrace',
                    'pkwy': 'Parkway',
                    'cir': 'Circle',
                    'hwy': 'Highway',
                    'apt': 'Apartment',
                    'ste': 'Suite',
                    'bldg': 'Building',
                    'fl': 'Floor',
                    'rm': 'Room',
                    'dept': 'Department',
                    'n': 'North',
                    's': 'South',
                    'e': 'East',
                    'w': 'West',
                    'ne': 'North East',
                    'nw': 'North West',
                    'se': 'South East',
                    'sw': 'South West'
                };
                
                processedData.forEach(row => {
                    const val = row[payload.column];
                    if (val !== null && val !== undefined) {
                        let strVal = String(val);
                        // Replace whole words, ignoring case
                        Object.keys(uspsMap).forEach(abbr => {
                            const regex = new RegExp(`\\b${abbr}\\b\\.?(?=\\s|$)`, 'gi');
                            strVal = strVal.replace(regex, uspsMap[abbr]);
                        });
                        row[payload.column] = strVal;
                    }
                });
                break;
            case 'REMOVE_WHITESPACE':
                 processedData.forEach(row => {
                    const val = row[payload.column];
                    if (val !== null && val !== undefined) row[payload.column] = String(val).trim();
                });
                break;
            case 'REMOVE_SPECIAL_CHARS':
                processedData.forEach(row => {
                    const val = row[payload.column];
                    if (val !== null && val !== undefined) {
                        // Keeps letters, numbers, spaces, %, and . (only if followed by a number)
                        row[payload.column] = String(val).replace(/[^a-zA-Z0-9\s%.]|\.(?!\d)/g, '');
                    }
                });
                break;
            case 'REPLACE_VALUE':
                const targetCols = Array.isArray(payload.column) ? payload.column : [payload.column];
                const { find, replace, matchEntireCell, useRegex, caseSensitive, wholeWord } = payload;

                processedData.forEach(row => {
                    targetCols.forEach(col => {
                        const val = row[col];
                        if (val === null || val === undefined) return;

                        let updated = false;
                        let newVal: any = val;

                        if (matchEntireCell && !useRegex) {
                            // ULTRA PRECISION MODE: Direct Equality Check.
                            const valStr = String(val);
                            const findStr = String(find);
                            
                            const isMatch = caseSensitive 
                                ? (valStr === findStr) 
                                : (valStr.toLowerCase() === findStr.toLowerCase());
                                
                            if (isMatch) {
                                newVal = replace;
                                updated = true;
                            }
                        } else {
                            // Regex or Partial Match Mode
                            const valStr = String(val);
                            const flags = 'g' + (caseSensitive ? '' : 'i');
                            
                            let pattern = useRegex ? find : escapeRegExp(find);
                            // Literal replacement string escaping (handles $ symbols correctly)
                            const finalReplace = useRegex ? replace : escapeReplacementString(replace);
                            
                            if (matchEntireCell) pattern = `^${pattern}$`;
                            else if (wholeWord && !useRegex) pattern = `\\b${pattern}\\b`;

                            try {
                                const regex = new RegExp(pattern, flags);
                                const newValStr = valStr.replace(regex, finalReplace);
                                if (newValStr !== valStr) {
                                    newVal = newValStr;
                                    updated = true;
                                }
                            } catch (e) {
                                console.warn("Invalid regex pattern in replacement", e);
                            }
                        }

                        if (updated) {
                            // CONSERVATIVE TYPE RETENTION: 
                            // If user is doing string replacement, keep the result as a string 
                            // unless it's a very clear boolean conversion. 
                            // This prevents "007" becoming 7.
                            if (typeof newVal === 'string') {
                                if (newVal.toLowerCase() === 'true') row[col] = true;
                                else if (newVal.toLowerCase() === 'false') row[col] = false;
                                else {
                                    // Only cast to number if the original was a number, 
                                    // otherwise stick to string for precision.
                                    if (typeof val === 'number') {
                                        const num = Number(newVal);
                                        row[col] = !isNaN(num) ? num : newVal;
                                    } else {
                                        row[col] = newVal;
                                    }
                                }
                            } else {
                                row[col] = newVal;
                            }
                        }
                    });
                });
                break;
            case 'PIVOT':
                const pivotResult = performPivot(processedData, payload.rows, payload.columns, payload.values);
                if (pivotResult.length > 0) processedData = pivotResult;
                break;
            case 'AUTO_CLEAN':
                const fixes = t.action.payload as { column: string; find: any; replace: any; rowIndex: number; recordId: string }[];
                const fixMap = new Map<string, any>();
                fixes.forEach(f => {
                    fixMap.set(`${f.recordId}-${f.column}`, f.replace);
                });
                processedData = processedData.map((row, index) => {
                    const newRow = { ...row };
                    const recordId = row._recordId as string || String(index);
                    Object.keys(row).forEach(col => {
                        const key = `${recordId}-${col}`;
                        if (fixMap.has(key)) {
                            newRow[col] = fixMap.get(key);
                        }
                    });
                    return newRow;
                });
                break;
            case 'MATH_OPERATION':
                processedData.forEach(row => {
                    const val1 = Number(row[payload.column1]);
                    const val2 = payload.column2 ? Number(row[payload.column2]) : (payload.constant ?? 0);
                    
                    if (!isNaN(val1) && !isNaN(val2)) {
                        let result: number | null = null;
                        switch (payload.operator) {
                            case '+': result = val1 + val2; break;
                            case '-': result = val1 - val2; break;
                            case '*': result = val1 * val2; break;
                            case '/': result = val2 !== 0 ? val1 / val2 : null; break;
                        }
                        row[payload.newColumn] = result;
                    } else {
                        row[payload.newColumn] = null;
                    }
                });
                break;
            case 'EXTRACT_PATTERN':
                processedData.forEach(row => {
                    const val = row[payload.column];
                    if (val !== null && val !== undefined) {
                        try {
                            const regex = new RegExp(payload.pattern);
                            const match = String(val).match(regex);
                            row[payload.newColumn] = match ? match[0] : null;
                        } catch (e) {
                            row[payload.newColumn] = null;
                        }
                    } else {
                        row[payload.newColumn] = null;
                    }
                });
                break;
            default:
                break;
        }
    }
    return processedData;
}

export function performJoin(
    leftData: DataRow[],
    rightData: DataRow[],
    leftKey: string,
    rightKey: string,
    joinType: JoinType
): DataRow[] {
    const joinedData: DataRow[] = [];
    const rightDataMap = new Map<string, DataRow[]>();
    const leftHeaders = Object.keys(leftData[0] || {}).filter(h => !h.startsWith('_'));
    const rightHeaders = Object.keys(rightData[0] || {}).filter(h => !h.startsWith('_'));
    const conflictingHeaders = leftHeaders.filter(h => rightHeaders.includes(h) && h !== rightKey);
    const renamedRightHeaders = rightHeaders.map(h => conflictingHeaders.includes(h) ? `right_${h}` : h);

    rightData.forEach(row => {
        const key = String(row[rightKey]);
        if (!rightDataMap.has(key)) rightDataMap.set(key, []);
        const renamedRow: DataRow = {};
        for (const header of rightHeaders) {
            const newHeader = conflictingHeaders.includes(header) ? `right_${header}` : header;
            renamedRow[newHeader] = row[header];
        }
        rightDataMap.get(key)!.push(renamedRow);
    });

    const rightMatchedKeys = new Set<string>();
    leftData.forEach(leftRow => {
        const key = String(leftRow[leftKey]);
        const rightRows = rightDataMap.get(key);
        if (rightRows) {
            rightMatchedKeys.add(key);
            rightRows.forEach(rightRow => { joinedData.push({ ...leftRow, ...rightRow }); });
        } else if (joinType === 'left' || joinType === 'full') {
            const emptyRightRow: DataRow = {};
            renamedRightHeaders.forEach(h => { if(h !== rightKey) emptyRightRow[h] = null; });
            joinedData.push({ ...leftRow, ...emptyRightRow });
        }
    });

    if (joinType === 'right' || joinType === 'full') {
         rightDataMap.forEach((rows, key) => {
            if (!rightMatchedKeys.has(key)) {
                rows.forEach(rightRow => {
                    const emptyLeftRow: DataRow = {};
                    leftHeaders.forEach(h => { if(h !== leftKey) emptyLeftRow[h] = null; });
                    joinedData.push({ ...emptyLeftRow, ...rightRow });
                });
            }
        });
    }
    return joinedData;
}

export function performPivot(data: DataRow[], rows: string[], columns: string[], values: PivotValue[]): DataRow[] {
    if (rows.length === 0 || values.length === 0) return [];
    const rowGroups = new Map<string, DataRow[]>();
    const colCombinations = new Set<string>();
    data.forEach(row => {
        const rowKey = rows.map(r => row[r]).join('|||');
        if (!rowGroups.has(rowKey)) rowGroups.set(rowKey, []);
        rowGroups.get(rowKey)!.push(row);
        if (columns.length > 0) {
            const colKey = columns.map(c => row[c]).join('|||');
            colCombinations.add(colKey);
        }
    });
    const sortedColKeys = Array.from(colCombinations).sort();
    const pivotResult: DataRow[] = [];
    rowGroups.forEach((groupRows) => {
        const newRow: DataRow = {};
        rows.forEach((rField) => { newRow[rField] = groupRows[0][rField]; });
        if (columns.length === 0) {
             values.forEach(valConfig => {
                newRow[`${valConfig.column}_${valConfig.aggregation}`] = aggregate(groupRows, valConfig.column, valConfig.aggregation);
            });
        } else {
             const subGroups = new Map<string, DataRow[]>();
             groupRows.forEach(r => {
                 const cKey = columns.map(c => r[c]).join('|||');
                 if(!subGroups.has(cKey)) subGroups.set(cKey, []);
                 subGroups.get(cKey)!.push(r);
             });
             sortedColKeys.forEach(cKey => {
                 const subGroup = subGroups.get(cKey) || [];
                 const prefix = cKey.replace(/\|\|\|/g, '_'); 
                 values.forEach(valConfig => {
                     const aggVal = aggregate(subGroup, valConfig.column, valConfig.aggregation);
                     newRow[`${prefix}_${valConfig.column}_${valConfig.aggregation}`] = aggVal;
                 });
             });
        }
        pivotResult.push(newRow);
    });
    return pivotResult;
}

function aggregate(rows: DataRow[], column: string, type: AggregationType): number {
    if (rows.length === 0) return 0;
    if (type === 'count') {
        return rows.filter(r => r[column] !== null && r[column] !== undefined && r[column] !== '').length;
    }
    const values = rows.map(r => {
        const val = r[column];
        const num = Number(val);
        return isNaN(num) ? 0 : num;
    });
    if (type === 'sum') return values.reduce((acc, curr) => acc + curr, 0);
    if (type === 'avg') return values.reduce((acc, curr) => acc + curr, 0) / values.length;
    if (type === 'min') return Math.min(...values);
    if (type === 'max') return Math.max(...values);
    return 0;
}
