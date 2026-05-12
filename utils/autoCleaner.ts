import { DataRow, ValidationRule, CellViolation } from '../types';
import { validateCell } from './dataProcessor';

export interface ProposedFix {
    rowIndex: number;
    recordId: string;
    column: string;
    originalValue: any;
    newValue: any;
    ruleApplied: string;
    confidence: number;
    autoApplied: boolean;
}

export function generateRuleBasedFixes(
    data: DataRow[], 
    rules: Record<string, ValidationRule>, 
    allowedValueSets: Record<string, Set<any>>,
    missingValueStrategy: 'mode' | 'mean' | 'median' | 'custom' | 'unknown' = 'unknown',
    customMissingValue: any = ''
): ProposedFix[] {
    const fixes: ProposedFix[] = [];
    
    // Pre-calculate column stats for missing value imputation
    const columnStats: Record<string, { mode: any, mean: any, median: any }> = {};
    Object.keys(rules).forEach(col => {
        const values = data.map(row => row[col]).filter(v => v !== null && v !== undefined && v !== '');
        
        let mode: any = 'UNKNOWN';
        let mean: any = 'UNKNOWN';
        let median: any = 'UNKNOWN';

        if (values.length > 0) {
            const counts: Record<string, number> = {};
            let maxCount = 0;
            values.forEach(v => {
                const strV = String(v);
                counts[strV] = (counts[strV] || 0) + 1;
                if (counts[strV] > maxCount) {
                    maxCount = counts[strV];
                    mode = v;
                }
            });

            const numericValues = values.map(v => Number(v)).filter(v => !isNaN(v));
            if (numericValues.length > 0) {
                const sum = numericValues.reduce((a, b) => a + b, 0);
                mean = Number((sum / numericValues.length).toFixed(2));
                
                const sorted = [...numericValues].sort((a, b) => a - b);
                const mid = Math.floor(sorted.length / 2);
                median = sorted.length % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
            } else {
                mean = mode; // Fallback to mode for non-numeric
                median = mode; // Fallback to mode for non-numeric
            }
        }
        
        columnStats[col] = { mode, mean, median };
    });
    
    data.forEach((row, rowIndex) => {
        Object.entries(rules).forEach(([col, rule]) => {
            const val = row[col];
            const initialViolations = validateCell(val, rule, allowedValueSets[col]);
            if (initialViolations.length > 0) {
                let currentValue = val;
                let combinedConfidence = 100;
                const appliedRules: string[] = [];
                const allViolatedRules = new Set(initialViolations.map(v => v.rule));
                let hasFix = false;

                let currentViolations = [...initialViolations];
                let iterations = 0;
                
                while (currentViolations.length > 0 && iterations < 5) {
                    iterations++;
                    
                    // Sort violations to apply them in a logical order
                    const order = ['trimWhitespace', 'titleCase', 'booleanFormat', 'type', 'noSpecialChars', 'uppercase', 'padZeros', 'maxLength', 'minValue', 'maxValue', 'minDecimals', 'maxDecimals', 'pattern', 'reference', 'required'];
                    const sortedViolations = [...currentViolations].sort((a, b) => {
                        const indexA = order.indexOf(a.rule);
                        const indexB = order.indexOf(b.rule);
                        return (indexA !== -1 ? indexA : 99) - (indexB !== -1 ? indexB : 99);
                    });

                    let fixAppliedInIteration = false;
                    for (const violation of sortedViolations) {
                        allViolatedRules.add(violation.rule);

                        // Only try to fix if we haven't already applied a fix for this rule in a previous iteration
                        // UNLESS it's a reference rule, which we might need to re-apply if the string changed
                        if (appliedRules.includes(violation.rule) && violation.rule !== 'reference') {
                            continue;
                        }

                        let fixValue: any = undefined;
                        let fixConfidence = 0;

                        if (violation.rule === 'required') {
                            if (missingValueStrategy === 'mode') {
                                fixValue = columnStats[col].mode;
                                fixConfidence = 70;
                            } else if (missingValueStrategy === 'mean') {
                                fixValue = columnStats[col].mean;
                                fixConfidence = 70;
                            } else if (missingValueStrategy === 'median') {
                                fixValue = columnStats[col].median;
                                fixConfidence = 70;
                            } else if (missingValueStrategy === 'custom') {
                                fixValue = customMissingValue;
                                fixConfidence = 100;
                            } else {
                                fixValue = 'UNKNOWN';
                                fixConfidence = 10;
                            }
                            const fix = { value: fixValue, confidence: fixConfidence };
                            if (fix.value !== currentValue) {
                                currentValue = fix.value;
                                combinedConfidence = Math.min(combinedConfidence, fix.confidence);
                                if (!appliedRules.includes(violation.rule)) {
                                    appliedRules.push(violation.rule);
                                }
                                hasFix = true;
                                fixAppliedInIteration = true;
                                break;
                            }
                        } else {
                            const fix = proposeFixForRule(currentValue, violation, rule, allowedValueSets[col]);
                            if (fix && fix.value !== currentValue) { // Only apply if it actually changes the value
                                currentValue = fix.value;
                                combinedConfidence = Math.min(combinedConfidence, fix.confidence);
                                if (!appliedRules.includes(violation.rule)) {
                                    appliedRules.push(violation.rule);
                                }
                                hasFix = true;
                                fixAppliedInIteration = true;
                                break; // Break and re-evaluate violations after a fix
                            } else if (fix && fix.value === currentValue && violation.rule === 'reference') {
                                // Mark reference as applied so we don't infinite loop if we can't fix it
                                if (!appliedRules.includes(violation.rule)) {
                                    appliedRules.push(violation.rule);
                                }
                            }
                        }
                    }
                    
                    if (!fixAppliedInIteration) {
                        break; // No more fixes can be applied
                    }
                    
                    // Re-evaluate violations after fix
                    currentViolations = validateCell(currentValue, rule, allowedValueSets[col]);
                    currentViolations.forEach(v => allViolatedRules.add(v.rule));
                }

                fixes.push({
                    rowIndex,
                    recordId: row._recordId as string || String(rowIndex),
                    column: col,
                    originalValue: val,
                    newValue: currentValue,
                    ruleApplied: Array.from(allViolatedRules).join(', '),
                    confidence: hasFix ? combinedConfidence : 0,
                    autoApplied: hasFix && combinedConfidence >= 90
                });
            }
        });
    });
    
    return fixes;
}

function proposeFixForRule(value: any, violation: CellViolation, rule: ValidationRule, allowedValues?: Set<any>): { value: any, confidence: number } | null {
    const valStr = String(value ?? '').trim();
    
    if (violation.rule === 'required') {
        return { value: 'UNKNOWN', confidence: 10 };
    }
    
    if (violation.rule === 'type') {
        if (rule.type === 'number' || !rule.type) {
            const num = parseFloat(valStr.replace(/[^0-9.-]/g, ''));
            if (!isNaN(num)) {
                return { value: num, confidence: 85 };
            }
        } else if (rule.type === 'date') {
            const d = new Date(valStr);
            if (!isNaN(d.getTime())) {
                return { value: d.toISOString().split('T')[0], confidence: 80 };
            }
        } else if (rule.type === 'text') {
            const cleaned = valStr.replace(/[^a-zA-Z\s]/g, '');
            if (cleaned) {
                return { value: cleaned, confidence: 80 };
            }
        }
    }
    
    if (violation.rule === 'noSpecialChars') {
        const cleaned = valStr.replace(/[^a-zA-Z0-9\s%.]|\.(?!\d)/g, '').replace(/\s+/g, ' ').trim();
        return { value: cleaned, confidence: 90 };
    }
    
    if (violation.rule === 'uppercase') {
        return { value: valStr.toUpperCase(), confidence: 100 };
    }

    if (violation.rule === 'trimWhitespace') {
        return { value: valStr.trim().replace(/\s+/g, ' '), confidence: 100 };
    }

    if (violation.rule === 'titleCase') {
        const toTitleCase = (str: string) => str.replace(
            /\w\S*/g,
            (txt) => txt.charAt(0).toUpperCase() + txt.substr(1).toLowerCase()
        );
        return { value: toTitleCase(valStr), confidence: 100 };
    }

    if (violation.rule === 'booleanFormat' && rule.booleanFormat) {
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
            return { value: expected, confidence: 100 };
        }
    }

    if (violation.rule === 'padZeros' && rule.padZeros !== undefined) {
        return { value: valStr.padStart(rule.padZeros, '0'), confidence: 100 };
    }
    
    if (violation.rule === 'maxLength' && rule.maxLength !== undefined) {
        return { value: valStr.substring(0, rule.maxLength), confidence: 80 };
    }
    
    if (violation.rule === 'minValue' && rule.minValue !== undefined) {
        return { value: rule.minValue, confidence: 95 };
    }
    
    if (violation.rule === 'maxValue' && rule.maxValue !== undefined) {
        return { value: rule.maxValue, confidence: 95 };
    }
    
    if (violation.rule === 'minDecimals' && rule.minDecimals !== undefined) {
        const num = parseFloat(valStr);
        if (!isNaN(num)) {
            return { value: num.toFixed(rule.minDecimals), confidence: 95 };
        }
    }

    if (violation.rule === 'maxDecimals' && rule.maxDecimals !== undefined) {
        const num = parseFloat(valStr);
        if (!isNaN(num)) {
            return { value: Number(num.toFixed(rule.maxDecimals)), confidence: 95 };
        }
    }
    
    if (violation.rule === 'reference' && allowedValues) {
        let bestMatch = '';
        let bestScore = 0;
        const valLower = valStr.toLowerCase();
        
        allowedValues.forEach(allowed => {
            const allowedStr = String(allowed);
            const score = similarity(valLower, allowedStr.toLowerCase());
            if (score > bestScore) {
                bestScore = score;
                bestMatch = allowedStr;
            }
        });
        
        if (bestScore > 0.4) {
            return { value: bestMatch, confidence: Math.round(bestScore * 100) };
        } else if (bestMatch) {
            return { value: bestMatch, confidence: Math.round(bestScore * 100) };
        } else {
            // If no match at all, we can't really propose a fix that changes the value to something valid.
            // Returning the original value means no fix is applied.
            return { value: valStr, confidence: 0 };
        }
    }
    
    return null;
}

function similarity(s1: string, s2: string) {
    let longer = s1;
    let shorter = s2;
    if (s1.length < s2.length) {
        longer = s2;
        shorter = s1;
    }
    const longerLength = longer.length;
    if (longerLength === 0) {
        return 1.0;
    }
    return (longerLength - editDistance(longer, shorter)) / parseFloat(String(longerLength));
}

function editDistance(s1: string, s2: string) {
    s1 = s1.toLowerCase();
    s2 = s2.toLowerCase();

    const costs = new Array();
    for (let i = 0; i <= s1.length; i++) {
        let lastValue = i;
        for (let j = 0; j <= s2.length; j++) {
            if (i == 0)
                costs[j] = j;
            else {
                if (j > 0) {
                    let newValue = costs[j - 1];
                    if (s1.charAt(i - 1) != s2.charAt(j - 1))
                        newValue = Math.min(Math.min(newValue, lastValue),
                            costs[j]) + 1;
                    costs[j - 1] = lastValue;
                    lastValue = newValue;
                }
            }
        }
        if (i > 0)
            costs[s2.length] = lastValue;
    }
    return costs[s2.length];
}
