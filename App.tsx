
import React, { useState, useCallback, useMemo, useEffect } from 'react';
import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import { DataRow, Transformation, TransformationAction, JoinType, DuplicatePredictionResult, SimilarityScore, SortConfig, DataSet, ValidationRule, CellViolation, SimilarityThresholdFilter } from './types';
import FileUploader from './components/FileUploader';
import DataTable from './components/DataTable';
import TransformationHistory from './components/TransformationHistory';
import ColumnAnalysisPanel from './components/ColumnAnalysisPanel';
import AICommandBar from './components/AICommandBar';
import JoinModal from './components/JoinModal';
import Login from './components/Login';
import LandingPage from './components/LandingPage';
import PivotModal from './components/PivotModal';
import ValidationModal from './components/ValidationModal';
import SupplierDuplicateModal from './components/SupplierDuplicateModal';
import FindReplaceModal from './components/FindReplaceModal';
import CleaningReportModal from './components/CleaningReportModal';
import AnalyticsDashboard from './components/AnalyticsDashboard';
import AutoCleanModal from './components/AutoCleanModal';
import SapAutoCleanModal from './components/SapAutoCleanModal';
import { performJoin, validateCell } from './utils/dataProcessor';
import { applyTransformationsApi} from './services/transformationService';
import { analyzeDuplicatesApi } from './services/duplicateService';
import { getNLTransformationsApi } from './services/aiApi';
import LoadingOverlay from './components/LoadingOverlay';
import { useDatasetManager } from './hooks/useDatasetManager';

import SolutionSelector from './components/SolutionSelector';

const LogoIcon = () => ( <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"> <path d="M12 20V10"/> <path d="M18 20V4"/> <path d="M6 20V16"/> </svg> );
const CloseFileIcon = () => ( <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path><polyline points="16 17 21 12 16 7"></polyline><line x1="21" y1="12" x2="9" y2="12"></line></svg> );
const FileIcon = () => (<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"></path><polyline points="14 2 14 8 20 8"></polyline></svg>);
const DuplicateIcon = () => (<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M7 12H17"/><path d="M7 16H17"/><path d="M7 8H17"/><path d="M3 20V4a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/></svg>);
const DownloadIcon = () => (<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>);
const UndoIcon = () => (<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-9-15 9 9 0 0 0-9 7.5"/></svg>);
const RedoIcon = () => (<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M21 7v6h-6"/><path d="M3 17a9 9 0 0 1 9-15 9 9 0 0 1 9 7.5"/></svg>);

const MAX_HISTORY_SIZE = 20;

const App: React.FC = () => {
    const [isActionsDropdownOpen, setIsActionsDropdownOpen] = useState(false);
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const { dataSets, activeDataSet, activeDataSetId, addDataset, removeDataset, switchDataset, clearWorkspace, updateDataset, setDataSets } = useDatasetManager();
    const [selectedColumnForAnalysis, setSelectedColumnForAnalysis] = useState<string | null>(null);
    const [isJoinModalOpen, setIsJoinModalOpen] = useState<boolean>(false);
    const [isPivotModalOpen, setIsPivotModalOpen] = useState<boolean>(false);
    const [isValidationModalOpen, setIsValidationModalOpen] = useState<boolean>(false);
    const [isDuplicateModalOpen, setIsDuplicateModalOpen] = useState<boolean>(false);
    const [isFindReplaceModalOpen, setIsFindReplaceModalOpen] = useState<boolean>(false);
    const [isCleaningReportModalOpen, setIsCleaningReportModalOpen] = useState<boolean>(false);
    const [isDashboardModalOpen, setIsDashboardModalOpen] = useState<boolean>(false);
    const [isAutoCleanModalOpen, setIsAutoCleanModalOpen] = useState<boolean>(false);
    const [sapWizardState, setSapWizardState] = useState<{ isOpen: boolean, command: string }>({ isOpen: false, command: '' });
    const [findReplaceInitialState, setFindReplaceInitialState] = useState<{ column: string, value: string } | null>(null);
    const [isJoining, setIsJoining] = useState<boolean>(false);
    const [isAICommandLoading, setIsAICommandLoading] = useState<boolean>(false);
    const [isRateLimited, setIsRateLimited] = useState<boolean>(false);
    const [selectedSolution, setSelectedSolution] = useState<'migration' | 'spend' | null>(null);
    
    const [duplicatePredictionResult, setDuplicatePredictionResult] = useState<DuplicatePredictionResult | null>(null);
    const [viewMode, setViewMode] = useState<'full' | 'duplicates'>('full');
    const [duplicateThreshold, setDuplicateThreshold] = useState<SimilarityThresholdFilter>('all');
    
    const [columnFilters, setColumnFilters] = useState<{ [key: string]: string }>({});
    const [sortConfig, setSortConfig] = useState<SortConfig | null>(null);
    const [violationFilterRule, setViolationFilterRule] = useState<string | null>(null);
    
    const [previewTransformation, setPreviewTransformation] = useState<TransformationAction | null>(null);
    const [isAiEnabled, setIsAiEnabled] = useState(false);

   

    const [transformedData,
    setTransformedData] =
        useState<DataRow[]>([]);

    useEffect(() => {

        const fetchTransformedData =
            async () => {

                if (!activeDataSet) {

                    setTransformedData([]);

                    return;
                }

                const currentDataSet =
                    activeDataSet;

                try {

                    const response =
                        await applyTransformationsApi({

                            data:
                                currentDataSet.originalData,

                            transformations:
                                currentDataSet.history.present
                                    .map(t => t.action)
                        });

                    const latestData =
                        response.data || [];

                    setTransformedData(
                        latestData
                    );

                    updateDataset(
                        currentDataSet.id,
                        {
                            transformedData:
                                latestData
                        }
                    );

                } catch (error) {

                    console.error(
                        "Transformation fetch failed:",
                        error
                    );
                }
            };

        fetchTransformedData();

    }, [
        activeDataSet?.id,
        activeDataSet?.history.present
    ]);


    // Group Color Map for Duplicates
    const groupColorMap = useMemo(() => {
        if (!duplicatePredictionResult) return new Map<number, string>();
        const colors = [
            'bg-blue-100/50 border-blue-300 dark:bg-blue-900/30 dark:border-blue-700',
            'bg-purple-100/50 border-purple-300 dark:bg-purple-900/30 dark:border-purple-700',
            'bg-teal-100/50 border-teal-300 dark:bg-teal-900/30 dark:border-teal-700',
            'bg-amber-100/50 border-amber-300 dark:bg-amber-900/30 dark:border-amber-700',
            'bg-rose-100/50 border-rose-300 dark:bg-rose-900/30 dark:border-rose-700',
            'bg-emerald-100/50 border-emerald-300 dark:bg-emerald-900/30 dark:border-emerald-700',
            'bg-indigo-100/50 border-indigo-300 dark:bg-indigo-900/30 dark:border-indigo-700',
        ];
        const map = new Map<number, string>();
        let i = 0;
        duplicatePredictionResult.duplicateGroups.forEach((_, groupKey) => {
            map.set(groupKey, colors[i % colors.length]);
            i++;
        });
        return map;
    }, [duplicatePredictionResult]);

    const activeRules = useMemo<Record<string, ValidationRule>>(() => {
        if (!activeDataSet) return {};
        const rules = { ...activeDataSet.rules };
        activeDataSet.history.present.forEach(t => {
            if (t.action.type === 'SET_VALIDATION_RULE') {
                rules[t.action.payload.column] = { ...rules[t.action.payload.column], ...t.action.payload.rule };
            }
        });
        return rules;
    }, [activeDataSet, transformedData]);

    const allowedValueSets = useMemo(() => {
        const sets: Record<string, Set<any>> = {};
        (Object.entries(activeRules) as [string, ValidationRule][]).forEach(([col, rule]) => {
            if (rule.referenceDataSetId && rule.referenceColumn) {
                const refDs = dataSets[rule.referenceDataSetId];
                if (refDs) {
                    const currentRefData = refDs.originalData;
                    const valSet = new Set();
                    currentRefData.forEach(row => {
                        const val = row[rule.referenceColumn!];
                        if (val !== null && val !== undefined && val !== '') {
                            valSet.add(val);
                            valSet.add(String(val).trim());
                        }
                    });
                    sets[col] = valSet;
                }
            }
        });
        return sets;
    }, [activeRules, dataSets]);


    const previewData = useMemo(() => transformedData, [transformedData]);

    const dataForTable = useMemo(() => {
        const dataToDisplay: DataRow[] = (viewMode === 'duplicates' && duplicatePredictionResult) 
            ? duplicatePredictionResult.combinedData 
            : (previewData || transformedData);

        let baseData: { 
            row: DataRow; 
            originalIndex: number; 
            duplicateGroupId?: number; 
            similarityScore?: SimilarityScore; 
            isRepresentative?: boolean;
            violations: Record<string, CellViolation[]>;
            groupColorClass?: string;
        }[];
    
        baseData = dataToDisplay.map((row, index) => {
            const rowViolations: Record<string, CellViolation[]> = {};
            Object.entries(activeRules).forEach(([col, rule]) => {
                if (row[col] !== undefined) {
                    const violations = validateCell(row[col], rule, allowedValueSets[col]);
                    if (violations.length > 0) {
                        rowViolations[col] = violations.map(v => ({ ...v, column: col }));
                    }
                }
            });

            let duplicateGroupId: number | undefined;
            let groupColorClass: string | undefined;
            let similarityScore: SimilarityScore | undefined;
            if (duplicatePredictionResult) {
                for (const [groupKey, indices] of duplicatePredictionResult.duplicateGroups.entries()) {
                    if (indices.includes(index)) {
                        duplicateGroupId = groupKey;
                        groupColorClass = groupColorMap.get(groupKey);
                        if (index !== groupKey) {
                            const pairKey = [index, groupKey].sort((a,b) => a-b).join('-');
                            similarityScore = duplicatePredictionResult.similarityScores.get(pairKey);
                        }
                        break;
                    }
                }
            }
            return { 
                row, 
                originalIndex: index,
                violations: rowViolations,
                duplicateGroupId,
                groupColorClass,
                similarityScore,
                isRepresentative: duplicateGroupId === index
            };
        });

        if (violationFilterRule) {
            baseData = baseData.filter(item => {
                if (violationFilterRule === 'All') {
                    return Object.keys(item.violations).length > 0;
                }
                return Object.values(item.violations).some(v => v.some(violation => violation.rule === violationFilterRule));
            });
        }

        if (viewMode === 'duplicates' && duplicatePredictionResult) {
            const validGroups = new Set<number>();
            
            if (duplicateThreshold === 'all') {
                for (const groupId of duplicatePredictionResult.duplicateGroups.keys()) {
                    validGroups.add(groupId);
                }
            } else {
                for (const [groupId, members] of duplicatePredictionResult.duplicateGroups.entries()) {
                    let meetsThreshold = false;
                    for (const memberIdx of members) {
                        if (memberIdx === groupId) continue;
                        const pairKey = [groupId, memberIdx].sort((a, b) => a - b).join('-');
                        const score = duplicatePredictionResult.similarityScores.get(pairKey)?.total ?? 0;
                        
                        if (duplicateThreshold === '100' && score >= 1.0) meetsThreshold = true;
                        else if (duplicateThreshold === '90' && score >= 0.9 && score < 1.0) meetsThreshold = true;
                        else if (duplicateThreshold === '75' && score >= 0.75 && score < 0.9) meetsThreshold = true;
                        
                        if (meetsThreshold) break;
                    }
                    
                    if (meetsThreshold) {
                        validGroups.add(groupId);
                    }
                }
            }

            baseData = baseData.filter(item => {
                if (item.duplicateGroupId === undefined) return false;
                return validGroups.has(item.duplicateGroupId);
            });
            baseData.sort((a, b) => (a.duplicateGroupId || 0) - (b.duplicateGroupId || 0));
        }
    
        const activeFilters = (Object.entries(columnFilters) as [string, string][]).filter(([, value]) => value && value.trim() !== '');
        let filteredData = baseData;
        if (activeFilters.length > 0) {
            filteredData = baseData.filter(item => {
                return activeFilters.every(([column, filterValue]) => {
                    const cellValue = item.row[column];
                    if (cellValue === null || cellValue === undefined) return false;
                    return String(cellValue).toLowerCase().includes(filterValue.toLowerCase());
                });
            });
        }

        if (sortConfig !== null && viewMode === 'full') {
            filteredData.sort((a, b) => {
                const aValue = a.row[sortConfig.key];
                const bValue = b.row[sortConfig.key];
                if (aValue === null || aValue === undefined) return 1;
                if (bValue === null || bValue === undefined) return -1;
                if (aValue < bValue) return sortConfig.direction === 'ascending' ? -1 : 1;
                if (aValue > bValue) return sortConfig.direction === 'ascending' ? 1 : -1;
                return 0;
            });
        }
        return filteredData;
    }, [transformedData, previewData, columnFilters, sortConfig, activeRules, allowedValueSets, duplicatePredictionResult, viewMode, duplicateThreshold, groupColorMap, violationFilterRule]);

    const currentHeaders = useMemo(() => {
        if (viewMode === 'duplicates' && duplicatePredictionResult) {
            const allHeaders = new Set<string>(['_sourceTable']);
            duplicatePredictionResult.combinedData.forEach(row => {
                Object.keys(row).forEach(k => {
                    if (!k.startsWith('_')) allHeaders.add(k);
                });
            });
            return Array.from(allHeaders);
        }
        if (transformedData.length > 0) {
            return Object.keys(transformedData[0]).filter(k => !k.startsWith('_'));
        }
        return activeDataSet?.headers || [];
    }, [transformedData, activeDataSet, viewMode, duplicatePredictionResult]);

    const resetViewState = useCallback(() => {
        setColumnFilters({});
        setSortConfig(null);
        setDuplicatePredictionResult(null);
        setViewMode('full');
        setViolationFilterRule(null);
        setSelectedColumnForAnalysis(null);
        setPreviewTransformation(null);
    }, []);

    const handleDataLoaded = useCallback((

        data: any,

        headers: any,

        fileName: string = 'Untitled Table',

        shouldSwitchFocus: boolean = true,

        sapMetadata?: any,

        sourceFile?: string,

        sheetName?: string

    ): string => {

        return addDataset({

            data,

            headers,

            fileName,

            sourceFile,

            sheetName,

            sapMetadata
        });

    }, [
        addDataset
    ]);


    const handleAnalyzeDuplicates = async (mapping: { [key: string]: string }, selectedIds: string[]) => {
        setIsDuplicateModalOpen(false);
        
        try {
            let combinedPool: DataRow[] = [];
            selectedIds.forEach(id => {
                const ds = dataSets[id];
                if (ds) {
                    const currentData = ds.originalData;
                    const taggedData = currentData.map(row => ({
                        ...row,
                        _sourceTable: ds.name,
                        _sourceId: ds.id
                    }));
                    combinedPool = [...combinedPool, ...taggedData];
                }
            });
            
            // Call backend API for duplicate detection
            const results = await analyzeDuplicatesApi({
                data: combinedPool,
                mapping: mapping,
                threshold: 0.75
            });
            
            // Transform backend response to match frontend expectations
            const duplicateIndices = new Set<number>();
            const duplicateGroups = new Map<number, number[]>();
            const similarityScores = new Map<string, any>();
            const groupTotalSpends = new Map<number, number>();
            const groupDirectSpends = new Map<number, number>();
            const groupIndirectSpends = new Map<number, number>();
            
            // Transform duplicate groups from backend format
            results.duplicate_groups.forEach((group: any) => {
                const representativeIndex = group.representative_index;
                const memberIndices = group.member_indices;
                
                // Add to duplicateGroups Map
                duplicateGroups.set(representativeIndex, memberIndices);
                
                // Add all members to duplicateIndices Set
                memberIndices.forEach((idx: number) => {
                    duplicateIndices.add(idx);
                });
                
                // Calculate spend aggregations for this group
                let totalSpend = 0;
                let directSpend = 0;
                let indirectSpend = 0;
                
                memberIndices.forEach((idx: number) => {
                    const row = combinedPool[idx];
                    if (row) {
                        const direct = parseFloat(String(row[mapping['directSpend'] || ''] || 0));
                        const indirect = parseFloat(String(row[mapping['indirectSpend'] || ''] || 0));
                        
                        if (!isNaN(direct)) {
                            directSpend += direct;
                            totalSpend += direct;
                        }
                        if (!isNaN(indirect)) {
                            indirectSpend += indirect;
                            totalSpend += indirect;
                        }
                    }
                });
                
                groupTotalSpends.set(representativeIndex, totalSpend);
                groupDirectSpends.set(representativeIndex, directSpend);
                groupIndirectSpends.set(representativeIndex, indirectSpend);
            });
            
            // Transform similarity scores to match frontend format
            Object.entries(results.similarity_scores).forEach(([key, value]: [string, any]) => {
                // Backend returns: { name, address, tax_id, total }
                // Frontend expects: { total, breakdown: { name, address, tax_id, ... } }
                const transformedScore = {
                    total: value.total,
                    breakdown: {
                        name: value.name || 0,
                        address: value.address || 0,
                        tax_id: value.tax_id || 0,
                        bank_account: value.bank_account || 0,
                        vendor_id: value.vendor_id || 0,
                        email: value.email || 0,
                        phone: value.phone || 0,
                        website: value.website || 0
                    }
                };
                similarityScores.set(key, transformedScore);
            });
            
            // Calculate total opportunities
            let totalOpportunity = 0;
            let totalDirectOpportunity = 0;
            let totalIndirectOpportunity = 0;
            
            groupTotalSpends.forEach((spend) => {
                totalOpportunity += spend;
            });
            groupDirectSpends.forEach((spend) => {
                totalDirectOpportunity += spend;
            });
            groupIndirectSpends.forEach((spend) => {
                totalIndirectOpportunity += spend;
            });
            
            setDuplicatePredictionResult({ 
                duplicateIndices,
                duplicateGroups,
                similarityScores,
                groupTotalSpends,
                groupDirectSpends,
                groupIndirectSpends,
                totalOpportunity,
                totalDirectOpportunity,
                totalIndirectOpportunity,
                combinedData: combinedPool 
            });
            setViewMode('duplicates');
        } catch (error) {
            console.error('Duplicate analysis error:', error);
            alert('Failed to analyze duplicates. Please try again.');
        }
    };

    const setTransformations = (updater: (current: Transformation[]) => Transformation[]) => {
        if (!activeDataSetId) return;
        setDataSets(prev => {
            const current = prev[activeDataSetId];
            if (!current) return prev;
            const newPresent = updater(current.history.present);
            if (JSON.stringify(newPresent) === JSON.stringify(current.history.present)) return prev;
            const pastWithCurrent = [...current.history.past, current.history.present];
            const newPast = pastWithCurrent.slice(-MAX_HISTORY_SIZE);
            return {
                ...prev,
                [activeDataSetId]: {
                    ...current,
                    history: { past: newPast, present: newPresent, future: [] }
                }
            };
        });
    };

    const handleUndo = () => {
        if (!activeDataSetId) return;
        setDataSets(prev => {
            const current = prev[activeDataSetId];
            if (!current || current.history.past.length === 0) return prev;
            const past = [...current.history.past];
            const newPresent = past.pop()!;
            const newFuture = [current.history.present, ...current.history.future];
            return {
                ...prev,
                [activeDataSetId]: {
                    ...current,
                    history: { past, present: newPresent, future: newFuture }
                }
            };
        });
    };

    const handleRedo = () => {
        if (!activeDataSetId) return;
        setDataSets(prev => {
            const current = prev[activeDataSetId];
            if (!current || current.history.future.length === 0) return prev;
            const future = [...current.history.future];
            const newPresent = future.shift()!;
            const newPast = [...current.history.past, current.history.present];
            return {
                ...prev,
                [activeDataSetId]: {
                    ...current,
                    history: { past: newPast, present: newPresent, future }
                }
            };
        });
    };

    const addRuleTransformation = (dsId: string, col: string, rule: ValidationRule) => {
        const ds = dataSets[dsId];
        if (!ds) return;
        let description = `Apply trust rules to "${col}"`;
        if (rule.referenceDataSetId) {
            const refDs = dataSets[rule.referenceDataSetId];
            description = `Verify "${col}" against reference table "${refDs?.name}" (${rule.referenceColumn})`;
        }
        const newTransformation: Transformation = { id: new Date().toISOString() + Math.random(), action: { type: 'SET_VALIDATION_RULE', payload: { column: col, rule } }, description };
        setDataSets(prev => {
            const current = prev[dsId];
            if (!current) return prev;
            const pastWithCurrent = [...current.history.past, current.history.present];
            const newPast = pastWithCurrent.slice(-MAX_HISTORY_SIZE);
            return { ...prev, [dsId]: { ...current, history: { past: newPast, present: [...current.history.present, newTransformation], future: [] } } };
        });
    };

    const addRuleTransformations = (rulesToApply: { dsId: string, col: string, rule: ValidationRule }[]) => {
        setDataSets(prev => {
            const next = { ...prev };
            let hasChanges = false;
            
            // Group by dataset
            const byDsId: Record<string, { col: string, rule: ValidationRule }[]> = {};
            rulesToApply.forEach(r => {
                if (!byDsId[r.dsId]) byDsId[r.dsId] = [];
                byDsId[r.dsId].push({ col: r.col, rule: r.rule });
            });

            Object.entries(byDsId).forEach(([dsId, rules]) => {
                const current = next[dsId];
                if (!current) return;
                
                const newTransformations: Transformation[] = rules.map(({ col, rule }, index) => {
                    let description = `Apply trust rules to "${col}"`;
                    if (rule.referenceDataSetId) {
                        const refDs = prev[rule.referenceDataSetId];
                        description = `Verify "${col}" against reference table "${refDs?.name}" (${rule.referenceColumn})`;
                    }
                    return { 
                        id: new Date().toISOString() + '-' + index + '-' + Math.random(), 
                        action: { type: 'SET_VALIDATION_RULE', payload: { column: col, rule } }, 
                        description 
                    };
                });

                const pastWithCurrent = [...current.history.past, current.history.present];
                const newPast = pastWithCurrent.slice(-MAX_HISTORY_SIZE);
                next[dsId] = { 
                    ...current, 
                    history: { 
                        past: newPast, 
                        present: [...current.history.present, ...newTransformations], 
                        future: [] 
                    } 
                };
                hasChanges = true;
            });

            return hasChanges ? next : prev;
        });
    };

    const addTransformation = (action: TransformationAction, description: string) => {
        const newTransformation: Transformation = { 
            id: new Date().toISOString() + Math.random(), 
            action, 
            description,
            timestamp: new Date().toISOString(),
            userId: 'pradhap.ajay.iitkgp@gmail.com'
        };
        setTransformations(prev => [...prev, newTransformation]);
    };

    const removeTransformation = (id: string) => setTransformations(prev => prev.filter(t => t.id !== id));

    const handleJoin = (leftId: string, rightId: string, leftKey: string, rightKey: string, joinType: JoinType) => {
        const left = dataSets[leftId];
        const right = dataSets[rightId];
        if (!left || !right) return;
        setIsJoining(true);
        setIsJoinModalOpen(false);
        setTimeout(() => {
            try {
                const leftTrans = left.originalData;
                const rightTrans = right.originalData;
                const result = performJoin(leftTrans, rightTrans, leftKey, rightKey, joinType);
                handleDataLoaded(result, result.length > 0 ? Object.keys(result[0]) : [], `Join Result: ${left.name} + ${right.name}`);
            } catch (error) {
                console.error("Error during join:", error);
                alert("An error occurred while joining.");
            } finally {
                setIsJoining(false);
            }
        }, 50);
    };

    const handleCloseDataSet = (
        id: string
    ) => {

        removeDataset(id);
    };

    const handleClearWorkspace =
        () => {

        clearWorkspace();
    };

    const handleDownload = async () => {
        if (!activeDataSet) return;

        if (selectedSolution === 'migration' && activeDataSet.sapMetadata && activeDataSet.sapMetadata.originalFileName && activeDataSet.sapMetadata.originalFileBuffer) {
            try {
                const ExcelJS = (await import('exceljs')).default;
                const { saveAs } = (await import('file-saver')).default;
                
                const originalFileName = activeDataSet.sapMetadata.originalFileName;
                const originalBuffer = activeDataSet.sapMetadata.originalFileBuffer;
                
                const workbook = new ExcelJS.Workbook();
                await workbook.xlsx.load(originalBuffer);
                
                // Find all datasets from the same original file
                const relatedDataSets = Object.values(dataSets).filter(ds => 
                    ds.sapMetadata && ds.sapMetadata.originalFileName === originalFileName
                );
                
                relatedDataSets.forEach(ds => {
                    const sheetName = ds.sapMetadata!.sheetName;
                    if (!sheetName) return;
                    
                    const worksheet = workbook.getWorksheet(sheetName);
                    if (!worksheet) return;
                    
                    const dsTransformedData = ds.originalData;
                    const exportData = dsTransformedData.map(row => {
                        const newRow = { ...row };
                        Object.keys(newRow).forEach(key => {
                            if (key.startsWith('_')) {
                                delete newRow[key];
                            }
                        });
                        return newRow;
                    });
                    
                    const headers = ds.headers.filter(h => !h.startsWith('_'));
                    
                    // Overwrite data rows starting from row 9 to preserve formatting and validation rules
                    exportData.forEach((row, index) => {
                        const rowData = headers.map(h => row[h]);
                        const excelRow = worksheet.getRow(9 + index);
                        rowData.forEach((val, colIndex) => {
                            // exceljs uses 1-based indexing for columns
                            excelRow.getCell(colIndex + 1).value = val as any;
                        });
                        excelRow.commit();
                    });
                    
                    // Clear any remaining rows if the new data has fewer rows than the original
                    const newRowCount = 8 + exportData.length;
                    const oldRowCount = worksheet.rowCount;
                    for (let i = newRowCount + 1; i <= oldRowCount; i++) {
                        const excelRow = worksheet.getRow(i);
                        excelRow.eachCell((cell) => {
                            cell.value = null;
                        });
                        excelRow.commit();
                    }
                });
                
                const buffer = await workbook.xlsx.writeBuffer();
                const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
                saveAs(blob, `cleaned_${originalFileName}`);
            } catch (error) {
                console.error("Error exporting with exceljs:", error);
                alert("An error occurred while exporting the file.");
            }
        } else {
            const exportData = transformedData.map(row => {
                const newRow = { ...row };
                Object.keys(newRow).forEach(key => {
                    if (key.startsWith('_')) {
                        delete newRow[key];
                    }
                });
                return newRow;
            });

            if (selectedSolution === 'migration' && activeDataSet.sapMetadata) {
                // Fallback for single sheet SAP template
                const { preHeaders = [], postHeaders = [], sheetName } = activeDataSet.sapMetadata;
                const headers = currentHeaders.filter(h => !h.startsWith('_'));
                
                const dataRows = exportData.map(row => headers.map(h => row[h]));
                
                const fullSheetData = [
                    ...preHeaders,
                    headers,
                    ...postHeaders,
                    ...dataRows
                ];
                
                const worksheet = XLSX.utils.aoa_to_sheet(fullSheetData);
                const workbook = XLSX.utils.book_new();
                XLSX.utils.book_append_sheet(workbook, worksheet, sheetName || "Sheet1");
                
                XLSX.writeFile(workbook, `cleaned_${activeDataSet.name.split('.')[0]}.xlsx`);
            } else {
                const csv = Papa.unparse(exportData);
                const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
                const url = URL.createObjectURL(blob);
                const link = document.createElement('a');
                link.setAttribute('href', url);
                link.setAttribute('download', `cleaned_${activeDataSet.name.split('.')[0]}.csv`);
                link.style.visibility = 'hidden';
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
            }
        }
    };

    const handleResetViewMode = () => {
        resetViewState();
    };

    const handleClearFilters = () => {
        setColumnFilters({});
        setViolationFilterRule(null);
    };

    const [showLandingPage, setShowLandingPage] = useState(true);

    const handleQuickFind = (column: string, value: string) => {
        setFindReplaceInitialState({ column, value });
        setIsFindReplaceModalOpen(true);
    };

    if (showLandingPage) return <LandingPage onGetStarted={() => setShowLandingPage(false)} />;
    if (!isAuthenticated) return <Login onLoginSuccess={() => setIsAuthenticated(true)} />;
    if (!selectedSolution) return <SolutionSelector onSelect={setSelectedSolution} />;

    return (
        <div className="min-h-screen flex flex-col bg-slate-100 dark:bg-slate-950">
            <header className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 p-3 flex items-center justify-between shadow-sm sticky top-0 z-20">
                <div className="flex items-center gap-6">
                    <div className="flex items-center gap-3 text-steel-700 dark:text-steel-400">
                        <LogoIcon />
                        <h1 className="text-xl font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                            Cleansify AI's DataPrep
                            <button 
                                onClick={() => setSelectedSolution(null)}
                                className="text-xs font-normal text-slate-500 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-full border border-slate-200 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors flex items-center gap-1"
                                title="Switch Solution"
                            >
                                {selectedSolution === 'migration' ? 'Migration Data Clean' : 'Spend Analytics'}
                                <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6"/></svg>
                            </button>
                        </h1>
                    </div>
                    {activeDataSetId && (
                        <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-lg">
                            <button 
                                onClick={handleUndo} 
                                disabled={!activeDataSet || activeDataSet.history.past.length === 0}
                                className="p-1.5 rounded hover:bg-white dark:hover:bg-slate-700 text-slate-500 disabled:opacity-30 transition-all"
                                title="Undo (Ctrl+Z)"
                            >
                                <UndoIcon />
                            </button>
                            <button 
                                onClick={handleRedo} 
                                disabled={!activeDataSet || activeDataSet.history.future.length === 0}
                                className="p-1.5 rounded hover:bg-white dark:hover:bg-slate-700 text-slate-500 disabled:opacity-30 transition-all"
                                title="Redo (Ctrl+Y)"
                            >
                                <RedoIcon />
                            </button>
                        </div>
                    )}
                </div>
                {Object.keys(dataSets).length > 0 && (
                    <div className="flex items-center gap-4">
                        <div className="flex items-center gap-1.5">
                            <button onClick={() => setIsValidationModalOpen(true)} className="px-3 py-1.5 text-xs font-medium text-white bg-steel-600 rounded-md hover:bg-steel-700 transition-all shadow-sm">Field Rules</button>
                            <button onClick={() => setIsAutoCleanModalOpen(true)} className="px-3 py-1.5 text-xs font-medium text-white bg-indigo-600 rounded-md hover:bg-indigo-700 transition-all shadow-sm flex items-center gap-1">
                                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m21.64 3.64-1.28-1.28a1.21 1.21 0 0 0-1.72 0L2.36 18.64a1.21 1.21 0 0 0 0 1.72l1.28 1.28a1.2 1.2 0 0 0 1.72 0L21.64 5.36a1.2 1.2 0 0 0 0-1.72Z"/><path d="m14 7 3 3"/><path d="M5 6v4"/><path d="M19 14v4"/><path d="M10 2v2"/><path d="M7 8H3"/><path d="M21 16h-4"/><path d="M11 3H9"/></svg>
                                Auto-Clean
                            </button>
                            <button onClick={() => setIsDashboardModalOpen(true)} className="px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-amber-50 dark:bg-amber-900/30 border border-amber-200 dark:border-amber-700 rounded-md hover:bg-amber-100 dark:hover:bg-amber-900/50 shadow-sm transition-all flex items-center gap-2">
                                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-amber-600 dark:text-amber-400"><path d="M3 3v18h18"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/></svg>
                                Dashboard
                            </button>
                            {selectedSolution === 'spend' && (
                                <>
                                    <button onClick={() => setIsDuplicateModalOpen(true)} className="px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-md hover:bg-slate-50 shadow-sm transition-all flex items-center gap-2"><DuplicateIcon /> Find Duplicates</button>
                                </>
                            )}
                            
                            <div className="relative">
                                <button 
                                    onClick={() => setIsActionsDropdownOpen(!isActionsDropdownOpen)} 
                                    className="px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-md hover:bg-slate-50 shadow-sm transition-all flex items-center gap-2"
                                >
                                    More Actions
                                    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6"/></svg>
                                </button>
                                
                                {isActionsDropdownOpen && (
                                    <>
                                        <div className="fixed inset-0 z-10" onClick={() => setIsActionsDropdownOpen(false)}></div>
                                        <div className="absolute right-0 mt-1 w-48 bg-white dark:bg-slate-800 rounded-md shadow-lg border border-slate-200 dark:border-slate-700 z-20 py-1">
                                            <button 
                                                onClick={() => { setIsJoinModalOpen(true); setIsActionsDropdownOpen(false); }} 
                                                disabled={Object.keys(dataSets).length < 2} 
                                                className="w-full text-left px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-50 transition-colors"
                                            >
                                                Join Tables
                                            </button>
                                            <button 
                                                onClick={() => { setIsPivotModalOpen(true); setIsActionsDropdownOpen(false); }} 
                                                className="w-full text-left px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                                            >
                                                Pivot
                                            </button>
                                            <button 
                                                onClick={() => { setIsCleaningReportModalOpen(true); setIsActionsDropdownOpen(false); }} 
                                                className="w-full text-left px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors flex items-center gap-2"
                                            >
                                                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line><polyline points="10 9 9 9 8 9"></polyline></svg>
                                                Cleaning Report
                                            </button>
                                            <div className="h-px bg-slate-200 dark:bg-slate-700 my-1"></div>
                                            <button 
                                                onClick={() => { handleDownload(); setIsActionsDropdownOpen(false); }} 
                                                className="w-full text-left px-4 py-2 text-xs font-bold text-green-600 dark:text-green-500 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors flex items-center gap-2"
                                            >
                                                <DownloadIcon /> Export Data
                                            </button>
                                        </div>
                                    </>
                                )}
                            </div>
                        </div>
                        <div className="h-5 w-px bg-slate-200 dark:bg-slate-700"></div>
                        <div className="flex items-center gap-2">
                            <label className="text-sm font-medium text-slate-700 dark:text-slate-300">AI Assistance</label>
                            <button type="button" className={`${isAiEnabled ? 'bg-steel-600' : 'bg-slate-300 dark:bg-slate-600'} relative inline-flex h-5 w-9 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none`} role="switch" aria-checked={isAiEnabled} onClick={() => setIsAiEnabled(!isAiEnabled)}>
                                <span className={`${isAiEnabled ? 'translate-x-4' : 'translate-x-0'} pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out`} />
                            </button>
                        </div>
                    </div>
                )}
            </header>
            <main className="flex-grow flex flex-row overflow-hidden">
                {!activeDataSet ? (
                    <div className="flex-grow flex flex-col items-center justify-center p-8 text-center">
                        <div className="max-w-md">
                            <h2 className="text-2xl font-semibold mb-2 text-slate-700 dark:text-slate-200">Field Validation Suite</h2>
                            <p className="text-slate-500 mb-6">Upload multiple tables to clean data and set strict trust rules for your business fields.</p>
                            <FileUploader onDataLoaded={(results) => results.forEach(r => handleDataLoaded(r.data, r.headers, r.fileName, true, r.sapMetadata, r.sourceFile, r.sheetName))} isSapTemplate={selectedSolution === 'migration'} />                            
                        </div>
                    </div>
                ) : (
                    <>
                        <section className="flex-grow p-6 overflow-auto flex flex-col bg-slate-50 dark:bg-slate-950">
                            <div className="flex items-center justify-between mb-4">
                                <div className="flex-grow max-w-2xl">
                                    {isAiEnabled && <AICommandBar 
                                        isRateLimited={isRateLimited}
                                        onCommandSubmit={async (cmd) => {
                                        if (cmd.toLowerCase().includes('sap') || cmd.toLowerCase().includes('material master') || cmd.toLowerCase().includes('migrate')) {
                                            setSapWizardState({ isOpen: true, command: cmd });
                                            return;
                                        }
                                        setIsAICommandLoading(true);
                                        setIsRateLimited(false);
                                        try {
                                            const sample = transformedData.slice(0, 10);
                                            const actions = await getNLTransformationsApi({
                                                command: cmd,
                                                headers: currentHeaders,
                                                sampleData: sample
                                            });
                                            
                                            // Check if the AI wants to predict duplicates
                                            const predictAction = actions.find(a => a.action.type === 'PREDICT_DUPLICATES');
                                            if (predictAction && selectedSolution === 'spend') {
                                                setIsDuplicateModalOpen(true);
                                                if (predictAction.action.payload && 'threshold' in predictAction.action.payload) {
                                                    const threshold = (predictAction.action.payload as any).threshold;
                                                    if (['all', '100', '90', '75'].includes(threshold)) {
                                                        setDuplicateThreshold(threshold);
                                                    }
                                                }
                                                // Filter out the predict action from the rest of the transformations
                                                const otherActions = actions.filter(a => a.action.type !== 'PREDICT_DUPLICATES');
                                                if (otherActions.length > 0) {
                                                    setTransformations(prev => [...prev, ...otherActions.map((a, i) => ({ 
                                                        id: `${Date.now()}-${i}`, 
                                                        ...a,
                                                        timestamp: new Date().toISOString(),
                                                        userId: 'pradhap.ajay.iitkgp@gmail.com'
                                                    }))]);
                                                }
                                                return;
                                            } else if (predictAction && selectedSolution === 'migration') {
                                                alert("Duplicate prediction is not available in Migration Data Clean mode.");
                                                return;
                                            }

                                            if (actions.length > 0) {
                                                setTransformations(prev => [...prev, ...actions.map((a, i) => ({ 
                                                    id: `${Date.now()}-${i}`, 
                                                    ...a,
                                                    timestamp: new Date().toISOString(),
                                                    userId: 'pradhap.ajay.iitkgp@gmail.com'
                                                }))]);
                                            } else {
                                                alert("No clear actions found for that command.");
                                            }
                                        } catch (e: any) {
                                            if (e.message === "RATE_LIMIT") {
                                                setIsRateLimited(true);
                                            } else {
                                                alert("An error occurred with the AI assistant. Please try again later.");
                                            }
                                        } finally {
                                            setIsAICommandLoading(false);
                                        }
                                    }} isLoading={isAICommandLoading} />}
                                </div>
                                {duplicatePredictionResult && (
                                    <div className="flex items-center gap-3 bg-white dark:bg-slate-800 p-2 rounded-lg border dark:border-slate-700 shadow-sm animate-scale-in">
                                        <div className="flex flex-col gap-0.5">
                                            <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Duplicate View</span>
                                            <select 
                                                value={viewMode} 
                                                onChange={e => setViewMode(e.target.value as any)}
                                                className="text-xs font-bold border-none bg-transparent p-0 focus:ring-0 text-steel-600 cursor-pointer"
                                            >
                                                <option value="full">Full Data</option>
                                                <option value="duplicates">Duplicates Only</option>
                                            </select>
                                        </div>
                                        {viewMode === 'duplicates' && (
                                            <div className="flex flex-col gap-0.5 border-l dark:border-slate-700 pl-3">
                                                <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Confidence</span>
                                                <select 
                                                    value={duplicateThreshold} 
                                                    onChange={e => setDuplicateThreshold(e.target.value as any)}
                                                    className="text-xs font-bold border-none bg-transparent p-0 focus:ring-0 text-steel-600 cursor-pointer"
                                                >
                                                    <option value="all">All Groups</option>
                                                    <option value="100">100% Matches</option>
                                                    <option value="90">90% - 100%</option>
                                                    <option value="75">75% - 90%</option>
                                                </select>
                                            </div>
                                        )}
                                        <button 
                                            onClick={() => setDuplicatePredictionResult(null)}
                                            className="ml-2 p-1 text-slate-400 hover:text-red-500 transition-colors"
                                            title="Clear Duplicate Analysis"
                                        >
                                            <CloseFileIcon />
                                        </button>
                                    </div>
                                )}
                            </div>
                            <div className="flex-grow relative">
                                <DataTable 
                                    data={dataForTable} 
                                    headers={currentHeaders} 
                                    sortConfig={sortConfig}
                                    onSort={(key) => {
                                        let dir: 'ascending' | 'descending' = 'ascending';
                                        if (sortConfig?.key === key && sortConfig.direction === 'ascending') dir = 'descending';
                                        setSortConfig({ key, direction: dir });
                                    }}
                                    onColumnSelect={setSelectedColumnForAnalysis} 
                                    onAddTransformation={addTransformation}
                                    analyzedColumn={selectedColumnForAnalysis}
                                    previewColumn={previewTransformation ? (previewTransformation.payload as any).column || (previewTransformation.payload as any).oldName : null}
                                    columnFilters={columnFilters}
                                    onFilterChange={(col, val) => setColumnFilters(prev => ({ ...prev, [col]: val }))}
                                    onClearFilters={handleClearFilters}
                                    onResetViewMode={handleResetViewMode}
                                    viewMode={viewMode}
                                    violationFilterRule={violationFilterRule}
                                    onSetViolationFilterRule={setViolationFilterRule}
                                    onQuickFind={handleQuickFind}
                                />
                            </div>
                        </section>
                        <aside className="w-[30%] min-w-[320px] max-w-lg bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 flex flex-col transition-all overflow-hidden shadow-2xl">
                            {/* TOP: PERSISTENT PROJECT EXPLORER */}
                            <div className="p-4 border-b dark:border-slate-700 bg-slate-50/50 dark:bg-slate-950/20">
                                <div className="flex justify-between items-center mb-4">
                                    <h2 className="text-sm font-black text-slate-500 uppercase tracking-widest">Project Explorer</h2>
                                    <button onClick={handleClearWorkspace} className="text-[10px] text-red-500 hover:text-red-700 font-black uppercase tracking-tighter">Clear Workspace</button>
                                </div>
                                <div className="space-y-2 max-h-[220px] overflow-y-auto pr-2 scrollbar-thin scrollbar-thumb-slate-300 dark:scrollbar-thumb-slate-700">
                                    {Object.values(dataSets).map((ds: DataSet) => {
                                        const displayName = ds.sourceFile && ds.sheetName ? `${ds.sourceFile}_${ds.sheetName}` : ds.name;
                                        return (
                                            <div 
                                                key={ds.id} 
                                                onClick={() => switchDataset(ds.id)}
                                                className={`flex items-center justify-between p-3 rounded-xl cursor-pointer border transition-all ${activeDataSetId === ds.id ? 'bg-white dark:bg-slate-800 border-steel-400 dark:border-steel-600 shadow-lg scale-[1.02]' : 'bg-transparent border-transparent hover:bg-white/50 dark:hover:bg-slate-800/50 hover:border-slate-200 dark:hover:border-slate-700'}`}
                                            >
                                                <div className="flex items-center gap-3 overflow-hidden">
                                                    <div className={`p-1.5 rounded-lg ${activeDataSetId === ds.id ? 'bg-steel-50 dark:bg-steel-900/40 text-steel-600' : 'bg-slate-100 dark:bg-slate-800 text-slate-400'}`}>
                                                        <FileIcon />
                                                    </div>
                                                    <div className="truncate">
                                                        <p className={`text-xs font-bold truncate ${activeDataSetId === ds.id ? 'text-steel-600 dark:text-steel-400' : 'text-slate-600 dark:text-slate-400'}`} title={displayName}>{displayName}</p>
                                                        <p className="text-[9px] text-slate-400 uppercase font-bold tracking-tight">{ds.originalData.length} records</p>
                                                    </div>
                                                </div>
                                                <button onClick={(e) => { e.stopPropagation(); handleCloseDataSet(ds.id); }} className="p-1.5 text-slate-300 hover:text-red-500 transition-colors rounded-full hover:bg-red-50 dark:hover:bg-red-900/20">
                                                    <CloseFileIcon />
                                                </button>
                                            </div>
                                        );
                                    })}
                                    <div className="pt-2">
                                        <FileUploader onDataLoaded={(results) => results.forEach(r => handleDataLoaded(r.data, r.headers, r.fileName, true, r.sapMetadata, r.sourceFile, r.sheetName))} isSapTemplate={selectedSolution === 'migration'} />
                                    </div>
                                </div>
                            </div>

                            {/* BOTTOM: CONTEXTUAL WORKSPACE (ANALYSIS OR HISTORY) */}
                            <div className="flex-grow overflow-y-auto flex flex-col bg-white dark:bg-slate-900">
                                {selectedColumnForAnalysis ? (
                                    <ColumnAnalysisPanel 
                                        column={selectedColumnForAnalysis} 
                                        data={transformedData}
                                        onAddTransformation={addTransformation}
                                        onClose={() => setSelectedColumnForAnalysis(null)}
                                        onPreviewStart={setPreviewTransformation}
                                        onPreviewEnd={() => setPreviewTransformation(null)}
                                        isAiEnabled={isAiEnabled}
                                        existingRule={activeRules[selectedColumnForAnalysis] || {}}
                                    />
                                ) : (
                                    <div className="p-6">
                                        {activeDataSet && (
                                            <TransformationHistory 
                                                transformations={activeDataSet.history.present} 
                                                onRemoveTransformation={removeTransformation} 
                                            />
                                        )}
                                    </div>
                                )}
                            </div>
                        </aside>
                    </>
                )}
            </main>
            {isJoinModalOpen && <JoinModal isOpen={isJoinModalOpen} onClose={() => setIsJoinModalOpen(false)} dataSets={Object.values(dataSets).map((ds: DataSet) => ({ id: ds.id, name: ds.name, headers: ds.headers }))} onJoin={handleJoin} />}
            {isPivotModalOpen && activeDataSet && <PivotModal isOpen={isPivotModalOpen} onClose={() => setIsPivotModalOpen(false)} headers={currentHeaders} onPivot={(rows, cols, vals) => addTransformation({ type: 'PIVOT', payload: { rows, columns: cols, values: vals } }, `Pivot Table`)} data={transformedData} />}
            {isValidationModalOpen && <ValidationModal 
                isOpen={isValidationModalOpen} 
                onClose={() => setIsValidationModalOpen(false)} 
                dataSets={Object.values(dataSets)} 
                onApplyRule={addRuleTransformation} 
                onApplyRules={addRuleTransformations}
                onReferenceUploaded={(data, headers, fileName) => handleDataLoaded(data, headers, fileName, false)}
            />}
            {isDuplicateModalOpen && (
                <SupplierDuplicateModal 
                    isOpen={isDuplicateModalOpen} 
                    onClose={() => setIsDuplicateModalOpen(false)} 
                    dataSets={Object.values(dataSets).map((ds: DataSet) => ({
                      id: ds.id,
                      name: ds.name,
                      headers: ds.headers
                    }))}
                    onAnalyze={handleAnalyzeDuplicates} 
                />
            )}
            <CleaningReportModal 
                isOpen={isCleaningReportModalOpen} 
                onClose={() => setIsCleaningReportModalOpen(false)} 
                dataSets={dataSets} 
            />
            <AnalyticsDashboard
                isOpen={isDashboardModalOpen}
                onClose={() => setIsDashboardModalOpen(false)}
                dataSets={dataSets}
            />
            {isAutoCleanModalOpen && activeDataSet && (
                <AutoCleanModal
                    isOpen={isAutoCleanModalOpen}
                    onClose={() => setIsAutoCleanModalOpen(false)}
                    dataSet={activeDataSet}
                    transformedData={transformedData}
                    activeRules={activeRules}
                    allowedValueSets={allowedValueSets}
                    onApplyFixes={(fixes) => {
                        // Apply fixes as a batch transformation
                        if (fixes.length === 0) return;
                        
                        const payload = fixes.map(f => ({
                            column: f.column,
                            find: f.originalValue,
                            replace: f.newValue,
                            rowIndex: f.rowIndex,
                            recordId: f.recordId
                        }));
                        
                        addTransformation({
                            type: 'AUTO_CLEAN',
                            payload: payload
                        }, `Auto-Cleaned ${fixes.length} violations`);
                    }}
                />
            )}
            {isFindReplaceModalOpen && activeDataSet && (
                <FindReplaceModal 
                    isOpen={isFindReplaceModalOpen} 
                    onClose={() => {
                        setIsFindReplaceModalOpen(false);
                        setFindReplaceInitialState(null);
                    }} 
                    data={transformedData} 
                    headers={currentHeaders} 
                    onApply={addTransformation} 
                    initialColumn={findReplaceInitialState?.column}
                    initialValue={findReplaceInitialState?.value}
                />
            )}
            <SapAutoCleanModal 
                isOpen={sapWizardState.isOpen}
                onClose={() => setSapWizardState({ isOpen: false, command: '' })}
                data={transformedData}
                onApplyFixes={(fixes) => {
                    const payload = fixes.map(f => ({
                        column: f.column,
                        find: f.originalValue,
                        replace: f.newValue,
                        rowIndex: f.rowIndex,
                        recordId: f.recordId
                    }));
                    setTransformations(prev => [...prev, {
                        id: crypto.randomUUID(),
                        action: { type: 'AUTO_CLEAN', payload },
                        description: `Applied ${fixes.length} SAP auto-clean fixes`,
                        timestamp: new Date().toISOString(),
                        userId: 'pradhap.ajay.iitkgp@gmail.com'
                    }]);
                }}
            />
            {isJoining && <LoadingOverlay message="Joining datasets..." />}
        </div>
    );
};

export default App;
