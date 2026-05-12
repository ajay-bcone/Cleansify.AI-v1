import React, { useState, useEffect, useMemo } from 'react';
import { DataSet, DataRow, ValidationRule } from '../types';
import { validateCell } from '../utils/dataProcessor';
import { getAutoCleanSuggestions } from '../services/geminiService';
import { generateRuleBasedFixes, ProposedFix } from '../utils/autoCleaner';
import { CheckCircle, AlertTriangle, XCircle, Wand2, Loader2, CheckSquare, Square } from 'lucide-react';

interface AutoCleanModalProps {
    isOpen: boolean;
    onClose: () => void;
    dataSet: DataSet;
    transformedData: DataRow[];
    activeRules: Record<string, ValidationRule>;
    allowedValueSets: Record<string, Set<any>>;
    onApplyFixes: (fixes: ProposedFix[]) => void;
}

interface GroupedFix {
    id: string;
    column: string;
    ruleApplied: string;
    originalValue: any;
    newValue: any;
    confidence: number;
    occurrences: number;
    fixes: ProposedFix[];
}

const AutoCleanModal: React.FC<AutoCleanModalProps> = ({ isOpen, onClose, transformedData, activeRules, allowedValueSets, onApplyFixes }) => {
    const [useAI, setUseAI] = useState(false);
    const [missingValueStrategy, setMissingValueStrategy] = useState<'mode' | 'mean' | 'median' | 'custom' | 'unknown'>('unknown');
    const [customMissingValue, setCustomMissingValue] = useState<string>('');
    const [isScanning, setIsScanning] = useState(false);
    const [proposedFixes, setProposedFixes] = useState<ProposedFix[]>([]);
    const [selectedGroups, setSelectedGroups] = useState<Set<string>>(new Set());
    const [manualOverrides, setManualOverrides] = useState<Record<string, string>>({});
    const [hasScanned, setHasScanned] = useState(false);

    useEffect(() => {
        if (isOpen) {
            setHasScanned(false);
            setProposedFixes([]);
            setSelectedGroups(new Set());
            setManualOverrides({});
        }
    }, [isOpen]);

    const groupedFixes = useMemo(() => {
        const groups = new Map<string, GroupedFix>();

        proposedFixes.forEach(fix => {
            const key = `${fix.column}-${fix.ruleApplied}-${fix.originalValue}`;
            if (!groups.has(key)) {
                groups.set(key, {
                    id: key,
                    column: fix.column,
                    ruleApplied: fix.ruleApplied,
                    originalValue: fix.originalValue,
                    newValue: manualOverrides[key] !== undefined ? manualOverrides[key] : fix.newValue,
                    confidence: fix.confidence,
                    occurrences: 0,
                    fixes: []
                });
            }
            const group = groups.get(key)!;
            group.occurrences++;
            group.fixes.push(fix);
        });

        return Array.from(groups.values()).sort((a, b) => b.occurrences - a.occurrences);
    }, [proposedFixes, manualOverrides]);

    const handleScan = async () => {
        setIsScanning(true);
        setHasScanned(true);
        
        try {
            // First, get rule-based fixes
            let fixes = generateRuleBasedFixes(transformedData, activeRules, allowedValueSets, missingValueStrategy, customMissingValue);
            
            if (useAI) {
                // Find violations that couldn't be fixed with high confidence
                const lowConfidenceFixes = fixes.filter(f => f.confidence < 90);
                const unfixableViolations: any[] = [];
                
                // Track which cells have a proposed fix
                const cellsWithFixes = new Set(fixes.map(f => `${f.rowIndex}-${f.column}`));
                
                transformedData.forEach((row, rowIndex) => {
                    Object.entries(activeRules).forEach(([col, rule]) => {
                        const val = row[col];
                        const violations = validateCell(val, rule, allowedValueSets[col]);
                        if (violations.length > 0) {
                            // If this cell doesn't have a proposed fix at all, it's unfixable by rules
                            if (!cellsWithFixes.has(`${rowIndex}-${col}`)) {
                                unfixableViolations.push({
                                    rowIndex,
                                    recordId: row._recordId as string || String(rowIndex),
                                    column: col,
                                    value: val,
                                    rule: violations.map(v => v.rule).join(', '),
                                    message: violations.map(v => v.message).join(' | ')
                                });
                            }
                        }
                    });
                });
                
                // Combine low confidence and unfixable for AI
                const rawAiTargets = [
                    ...lowConfidenceFixes.map(f => ({
                        rowIndex: f.rowIndex,
                        recordId: f.recordId,
                        column: f.column,
                        value: f.originalValue,
                        rule: f.ruleApplied,
                        message: `Failed rules: ${f.ruleApplied}`
                    })),
                    ...unfixableViolations
                ];
                
                if (rawAiTargets.length > 0) {
                    // Group by column, value, and rule to reduce AI payload and handle many violations independently
                    const uniqueTargetsMap = new Map<string, any>();
                    rawAiTargets.forEach(t => {
                        const key = `${t.column}-|-${t.value}-|-${t.rule}`;
                        if (!uniqueTargetsMap.has(key)) {
                            uniqueTargetsMap.set(key, { ...t, rowIndices: [t.rowIndex], recordIds: [t.recordId] });
                        } else {
                            const existing = uniqueTargetsMap.get(key);
                            existing.rowIndices.push(t.rowIndex);
                            existing.recordIds.push(t.recordId);
                        }
                    });
                    
                    const aiTargets = Array.from(uniqueTargetsMap.values()).map(t => ({
                        column: t.column,
                        value: t.value,
                        rule: t.rule,
                        message: t.message
                    }));
                    
                    const aiSuggestions: any[] = [];
                    const chunkSize = 200;
                    for (let i = 0; i < aiTargets.length; i += chunkSize) {
                        const chunk = aiTargets.slice(i, i + chunkSize);
                        const chunkSuggestions = await getAutoCleanSuggestions(chunk);
                        aiSuggestions.push(...chunkSuggestions);
                    }
                    
                    // Merge AI suggestions
                    const aiFixMap = new Map(aiSuggestions.map(s => [`${s.column}-|-${s.value}-|-${s.rule}`, s]));
                    
                    // Update existing low confidence fixes or add new ones
                    fixes = fixes.filter(f => {
                        const key = `${f.column}-|-${f.originalValue}-|-${f.ruleApplied}`;
                        if (aiFixMap.has(key)) {
                            return false; // We'll replace it with AI suggestion
                        }
                        return true;
                    });
                    
                    Array.from(uniqueTargetsMap.values()).forEach(t => {
                        const key = `${t.column}-|-${t.value}-|-${t.rule}`;
                        const suggestion = aiFixMap.get(key);
                        if (suggestion && String(suggestion.newValue) !== String(t.value)) {
                            t.rowIndices.forEach((rowIndex: number, i: number) => {
                                fixes.push({
                                    rowIndex,
                                    recordId: t.recordIds[i],
                                    column: t.column,
                                    originalValue: t.value,
                                    newValue: suggestion.newValue,
                                    ruleApplied: suggestion.rule,
                                    confidence: suggestion.confidence,
                                    autoApplied: suggestion.confidence >= 90
                                });
                            });
                        } else {
                            t.rowIndices.forEach((rowIndex: number, i: number) => {
                                fixes.push({
                                    rowIndex,
                                    recordId: t.recordIds[i],
                                    column: t.column,
                                    originalValue: t.value,
                                    newValue: '',
                                    ruleApplied: t.rule,
                                    confidence: 0,
                                    autoApplied: false
                                });
                            });
                        }
                    });
                } else {
                    unfixableViolations.forEach(v => {
                        fixes.push({
                            rowIndex: v.rowIndex,
                            recordId: v.recordId,
                            column: v.column,
                            originalValue: v.value,
                            newValue: '',
                            ruleApplied: v.rule,
                            confidence: 0,
                            autoApplied: false
                        });
                    });
                }
            } else {
                // If not using AI, add unfixable violations to fixes so user can manually fix them
                const cellsWithFixes = new Set(fixes.map(f => `${f.rowIndex}-${f.column}`));
                
                transformedData.forEach((row, rowIndex) => {
                    Object.entries(activeRules).forEach(([col, rule]) => {
                        const val = row[col];
                        const violations = validateCell(val, rule, allowedValueSets[col]);
                        if (violations.length > 0 && !cellsWithFixes.has(`${rowIndex}-${col}`)) {
                            fixes.push({
                                rowIndex,
                                recordId: row._recordId as string || String(rowIndex),
                                column: col,
                                originalValue: val,
                                newValue: '',
                                ruleApplied: violations.map(v => v.rule).join(', '),
                                confidence: 0,
                                autoApplied: false
                            });
                        }
                    });
                });
            }
            
            // Sort fixes by confidence descending
            fixes.sort((a, b) => b.confidence - a.confidence);
            
            setProposedFixes(fixes);
            
            // Auto-select highest confidence groups
            const initialSelected = new Set<string>();
            const groups = new Map<string, GroupedFix>();
            fixes.forEach(fix => {
                const key = `${fix.column}-${fix.ruleApplied}-${fix.originalValue}`;
                if (!groups.has(key)) {
                    groups.set(key, {
                        id: key,
                        column: fix.column,
                        ruleApplied: fix.ruleApplied,
                        originalValue: fix.originalValue,
                        newValue: fix.newValue,
                        confidence: fix.confidence,
                        occurrences: 0,
                        fixes: []
                    });
                }
                const group = groups.get(key)!;
                group.occurrences++;
                group.fixes.push(fix);
            });
            
            Array.from(groups.values()).forEach(group => {
                if (group.confidence >= 90) {
                    initialSelected.add(group.id);
                }
            });
            
            setSelectedGroups(initialSelected);
            
        } catch (error) {
            console.error("Error during auto-clean scan:", error);
            alert("An error occurred during scanning. Please try again.");
            setHasScanned(false);
        } finally {
            setIsScanning(false);
        }
    };

    const toggleGroupSelection = (groupId: string) => {
        const newSelected = new Set(selectedGroups);
        if (newSelected.has(groupId)) {
            newSelected.delete(groupId);
        } else {
            newSelected.add(groupId);
        }
        setSelectedGroups(newSelected);
    };

    const handleApply = () => {
        const fixesToApply = groupedFixes
            .filter(g => selectedGroups.has(g.id))
            .flatMap(g => g.fixes.map(f => ({ ...f, newValue: g.newValue })));
        onApplyFixes(fixesToApply);
        onClose();
    };

    const getConfidenceColor = (confidence: number) => {
        if (confidence >= 90) return 'text-green-600 bg-green-50 dark:bg-green-900/20 dark:text-green-400';
        if (confidence >= 70) return 'text-amber-600 bg-amber-50 dark:bg-amber-900/20 dark:text-amber-400';
        return 'text-red-600 bg-red-50 dark:bg-red-900/20 dark:text-red-400';
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
            <div className="bg-white dark:bg-slate-900 rounded-xl shadow-2xl w-full max-w-5xl max-h-[90vh] flex flex-col overflow-hidden">
                <div className="p-4 border-b dark:border-slate-800 flex justify-between items-center bg-slate-50 dark:bg-slate-950">
                    <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                        <Wand2 className="text-indigo-500" /> Auto-Clean Data
                    </h2>
                    <button onClick={onClose} className="text-slate-500 hover:text-slate-700 dark:hover:text-slate-300">
                        <XCircle size={24} />
                    </button>
                </div>
                
                <div className="p-6 overflow-y-auto flex-grow">
                    {!hasScanned ? (
                        <div className="flex flex-col items-center justify-center h-full space-y-6 py-12">
                            <div className="text-center max-w-lg">
                                <h3 className="text-2xl font-semibold text-slate-800 dark:text-slate-200 mb-2">Ready to clean your data?</h3>
                                <p className="text-slate-600 dark:text-slate-400 mb-6">
                                    Our Auto-Clean engine will scan your dataset for validation violations and propose fixes based on your active rules.
                                </p>
                                
                                <div className="flex flex-col gap-4 mb-8 bg-slate-50 dark:bg-slate-800 p-5 rounded-lg border border-slate-200 dark:border-slate-700 max-w-md mx-auto text-left">
                                    <div className="flex flex-col gap-2">
                                        <label className="flex items-start gap-3 cursor-pointer">
                                            <input 
                                                type="checkbox" 
                                                checked={useAI} 
                                                onChange={(e) => setUseAI(e.target.checked)}
                                                className="w-5 h-5 mt-0.5 text-indigo-600 rounded focus:ring-indigo-500"
                                            />
                                            <div className="flex flex-col">
                                                <span className="font-medium text-slate-700 dark:text-slate-300">Use AI for advanced fixes</span>
                                                <span className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                                                    (Slower, but can fix typos, format dates, and infer missing values)
                                                </span>
                                            </div>
                                        </label>
                                    </div>
                                    <div className="border-t border-slate-200 dark:border-slate-700 pt-4 mt-1">
                                        <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Missing Value Strategy</label>
                                        <p className="text-xs text-slate-500 dark:text-slate-400 mb-2 mt-1">How should we fill in missing values for required fields?</p>
                                        <select 
                                            value={missingValueStrategy}
                                            onChange={(e) => setMissingValueStrategy(e.target.value as any)}
                                            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200"
                                        >
                                            <option value="unknown">Default (Mark as UNKNOWN)</option>
                                            <option value="mode">Mode (Most frequent value)</option>
                                            <option value="mean">Mean (Average, numeric only)</option>
                                            <option value="median">Median (Middle value, numeric only)</option>
                                            <option value="custom">Custom Value</option>
                                        </select>
                                        {missingValueStrategy === 'custom' && (
                                            <input 
                                                type="text"
                                                value={customMissingValue}
                                                onChange={(e) => setCustomMissingValue(e.target.value)}
                                                placeholder="Enter custom value..."
                                                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm mt-2 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200"
                                            />
                                        )}
                                    </div>
                                </div>
                                
                                <button
                                    onClick={handleScan}
                                    disabled={isScanning}
                                    className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-lg shadow-md transition-all flex items-center gap-2 mx-auto disabled:opacity-70"
                                >
                                    {isScanning ? <><Loader2 className="animate-spin" /> Scanning...</> : <><Wand2 /> Start Auto-Clean</>}
                                </button>
                            </div>
                        </div>
                    ) : isScanning ? (
                        <div className="flex flex-col items-center justify-center h-full space-y-4 py-20">
                            <Loader2 className="animate-spin text-indigo-500" size={48} />
                            <h3 className="text-xl font-medium text-slate-700 dark:text-slate-300">Scanning for violations and generating fixes...</h3>
                            <p className="text-slate-500">This may take a moment, especially if AI is enabled.</p>
                        </div>
                    ) : (
                        <div className="space-y-6">
                            <div className="flex justify-between items-center">
                                <div>
                                    <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200">Proposed Fixes</h3>
                                    <p className="text-sm text-slate-500">
                                        Found {groupedFixes.length} unique fix patterns across {proposedFixes.length} cells. {selectedGroups.size} patterns selected.
                                    </p>
                                </div>
                                <div className="flex gap-2">
                                    <button 
                                        onClick={() => {
                                            const newSelected = new Set(groupedFixes.map(g => g.id));
                                            setSelectedGroups(newSelected);
                                        }}
                                        className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 rounded hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                                    >
                                        Select All
                                    </button>
                                    <button 
                                        onClick={() => setSelectedGroups(new Set())}
                                        className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 rounded hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                                    >
                                        Deselect All
                                    </button>
                                </div>
                            </div>

                            {groupedFixes.length === 0 ? (
                                <div className="text-center py-12 bg-slate-50 dark:bg-slate-800/50 rounded-lg border border-slate-200 dark:border-slate-700">
                                    <CheckCircle className="mx-auto text-green-500 mb-3" size={48} />
                                    <h4 className="text-lg font-medium text-slate-800 dark:text-slate-200">No fixes needed!</h4>
                                    <p className="text-slate-500 mt-1">Your data looks clean based on the current rules.</p>
                                </div>
                            ) : (
                                <div className="overflow-x-auto border border-slate-200 dark:border-slate-700 rounded-lg">
                                    <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-700 text-sm">
                                        <thead className="bg-slate-50 dark:bg-slate-800">
                                            <tr>
                                                <th className="px-4 py-3 text-left w-10">
                                                    {/* Checkbox header */}
                                                </th>
                                                <th className="px-4 py-3 text-left font-medium text-slate-500">Column</th>
                                                <th className="px-4 py-3 text-left font-medium text-slate-500">Rule Failed</th>
                                                <th className="px-4 py-3 text-left font-medium text-slate-500">Original Value</th>
                                                <th className="px-4 py-3 text-left font-medium text-slate-500">Proposed Fix</th>
                                                <th className="px-4 py-3 text-left font-medium text-slate-500">Occurrences</th>
                                                <th className="px-4 py-3 text-left font-medium text-slate-500">Confidence</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-200 dark:divide-slate-700 bg-white dark:bg-slate-900">
                                            {groupedFixes.map((group) => {
                                                const isSelected = selectedGroups.has(group.id);
                                                return (
                                                    <tr 
                                                        key={group.id} 
                                                        className={`hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors cursor-pointer ${isSelected ? 'bg-indigo-50/30 dark:bg-indigo-900/10' : ''}`}
                                                        onClick={() => toggleGroupSelection(group.id)}
                                                    >
                                                        <td className="px-4 py-3">
                                                            {isSelected ? (
                                                                <CheckSquare className="text-indigo-600" size={18} />
                                                            ) : (
                                                                <Square className="text-slate-400" size={18} />
                                                            )}
                                                        </td>
                                                        <td className="px-4 py-3 whitespace-nowrap font-medium text-slate-800 dark:text-slate-200">{group.column}</td>
                                                        <td className="px-4 py-3 whitespace-nowrap text-slate-500">
                                                            <span className="bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded text-xs">
                                                                {group.ruleApplied}
                                                            </span>
                                                        </td>
                                                        <td className="px-4 py-3 whitespace-nowrap text-red-500 line-through decoration-red-300 max-w-[150px] truncate" title={String(group.originalValue ?? 'null')}>
                                                            {String(group.originalValue ?? 'null')}
                                                        </td>
                                                        <td className="px-4 py-3 whitespace-nowrap text-green-600 font-medium">
                                                            <input
                                                                type="text"
                                                                value={String(group.newValue ?? '')}
                                                                onChange={(e) => setManualOverrides(prev => ({ ...prev, [group.id]: e.target.value }))}
                                                                onClick={(e) => e.stopPropagation()}
                                                                className="w-full bg-transparent border-b border-transparent hover:border-slate-300 focus:border-indigo-500 focus:ring-0 px-1 py-0.5 outline-none transition-colors"
                                                                placeholder="Enter fix..."
                                                            />
                                                        </td>
                                                        <td className="px-4 py-3 whitespace-nowrap text-slate-600 dark:text-slate-400">
                                                            <span className="bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded-full text-xs font-medium">
                                                                {group.occurrences} rows
                                                            </span>
                                                        </td>
                                                        <td className="px-4 py-3 whitespace-nowrap">
                                                            <span className={`px-2 py-1 rounded-full text-xs font-medium flex items-center gap-1 w-fit ${getConfidenceColor(group.confidence)}`}>
                                                                {group.confidence >= 90 ? <CheckCircle size={12} /> : group.confidence >= 70 ? <AlertTriangle size={12} /> : <XCircle size={12} />}
                                                                {group.confidence}%
                                                            </span>
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </div>
                    )}
                </div>
                
                {hasScanned && !isScanning && groupedFixes.length > 0 && (
                    <div className="p-4 border-t dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex justify-end gap-3">
                        <button 
                            onClick={onClose}
                            className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 shadow-sm"
                        >
                            Cancel
                        </button>
                        <button 
                            onClick={handleApply}
                            disabled={selectedGroups.size === 0}
                            className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 shadow-sm disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                        >
                            <CheckCircle size={16} />
                            Apply {selectedGroups.size} Patterns ({groupedFixes.filter(g => selectedGroups.has(g.id)).reduce((acc, g) => acc + g.occurrences, 0)} fixes)
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
};

export default AutoCleanModal;
