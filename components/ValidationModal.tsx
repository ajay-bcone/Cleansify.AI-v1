import React, { useState, useMemo, useRef } from 'react';
import {
    importValidationRules,
    uploadReferenceFile,
    previewValidationRules
} from '../services/validationApi';
import { DataSet, ValidationRule, DataRow } from '../types';
import { applyTransformations } from '../utils/dataProcessor';

interface RuleGroup {
    id: string;
    name: string;
    rule: ValidationRule;
    targets: { dsId: string; col: string; type: string }[];
}

interface ValidationModalProps {
    isOpen: boolean;
    onClose: () => void;
    dataSets: DataSet[];
    onApplyRule: (dsId: string, column: string, rule: ValidationRule) => void;
    onApplyRules?: (rules: { dsId: string, col: string, rule: ValidationRule }[]) => void;
    onReferenceUploaded: (data: DataRow[], headers: string[], fileName: string) => string;
}

// Icons
const CloseIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line>
    </svg>
);

const PlusIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line>
    </svg>
);

const TrashIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 6h18m-2 0v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
    </svg>
);

const FileIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"></path>
        <polyline points="14 2 14 8 20 8"></polyline>
    </svg>
);

const DragIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-slate-400">
        <circle cx="9" cy="12" r="1"></circle><circle cx="9" cy="5" r="1"></circle><circle cx="9" cy="19" r="1"></circle><circle cx="15" cy="12" r="1"></circle><circle cx="15" cy="5" r="1"></circle><circle cx="15" cy="19" r="1"></circle>
    </svg>
);

const AlertTriangleIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-amber-500">
        <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path>
        <line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line>
    </svg>
);

const ValidationModal: React.FC<ValidationModalProps> = ({ isOpen, onClose, dataSets, onApplyRule, onApplyRules, onReferenceUploaded }) => {
    const [groups, setGroups] = useState<RuleGroup[]>([
        { id: '1', name: 'Identity & ID Rules', rule: { required: true }, targets: [] }
    ]);
    const [activeGroupId, setActiveGroupId] = useState<string>('1');
    const [isUploading, setIsUploading] = useState(false);
    const [filterText, setFilterText] = useState('');
    const [referenceErrors, setReferenceErrors] = useState<string[]>([]);
    const [previewResults, setPreviewResults] = useState<{ dsName: string; col: string; failures: number; total: number }[] | null>(null);
    const [isPreviewing, setIsPreviewing] = useState(false);
    const [pendingImportRules, setPendingImportRules] = useState<RuleGroup[] | null>(null);
    
    const fileInputRef = useRef<HTMLInputElement>(null);
    const rulesFileInputRef = useRef<HTMLInputElement>(null);
    const draggedIndex = useRef<number | null>(null);

    const activeGroup = useMemo(
        () =>
            groups.find(
                g => g.id === activeGroupId
            ) || groups[0],
        [groups, activeGroupId]
    );    

    const columnInfo = useMemo(() => {
        const info: Record<string, Record<string, 'number' | 'string'>> = {};
        dataSets.forEach(ds => {
            info[ds.id] = {};
            ds.headers.forEach(h => {
                const sample = ds.originalData.slice(0, 10).map(row => row[h]);
                const isNumeric = sample.every(v => v === null || v === undefined || v === '' || !isNaN(Number(v)));
                info[ds.id][h] = isNumeric ? 'number' : 'string';
            });
        });
        return info;
    }, [dataSets]);

    const handleRulesFileUpload = async (
        event: React.ChangeEvent<HTMLInputElement>
    ) => {

        const file =
            event.target.files?.[0];

        if (!file) return;

        setIsUploading(true);

        try {

            const response =
                await importValidationRules(
                    file,
                    dataSets
                );

            const importedGroups =
                response.data.groups;

            if (
                importedGroups &&
                importedGroups.length > 0
            ) {

                setPendingImportRules(
                    importedGroups
                );

            } else {

                alert(
                    'No valid rules found.'
                );
            }

        } catch (error) {

            console.error(
                'Rule import failed:',
                error
            );

            alert(
                'Failed to import rules.'
            );

        } finally {

            setIsUploading(false);

            if (
                rulesFileInputRef.current
            ) {

                rulesFileInputRef.current.value =
                    '';
            }
        }
    };    

    const handleConfirmImport = () => {
        if (!pendingImportRules) return;
        if (onApplyRules) {
            const allRules: { dsId: string, col: string, rule: ValidationRule }[] = [];
            pendingImportRules.forEach(group => {
                group.targets.forEach(target => {
                    allRules.push({ dsId: target.dsId, col: target.col, rule: { ...group.rule } });
                });
            });
            onApplyRules(allRules);
        } else {
            pendingImportRules.forEach(group => {
                group.targets.forEach(target => {
                    onApplyRule(target.dsId, target.col, { ...group.rule });
                });
            });
        }
        setPendingImportRules(null);
        onClose();
    };

    const handleCancelImport = () => {
        setPendingImportRules(null);
    };

    const referenceFieldPreview = useMemo(() => {
        if (!activeGroup.rule.referenceDataSetId || !activeGroup.rule.referenceColumn) return null;
        const refDs = dataSets.find(d => d.id === activeGroup.rule.referenceDataSetId);
        if (!refDs) return null;
        
        const currentRefData = applyTransformations(refDs.originalData, refDs.history.present);
        const samples = currentRefData.slice(0, 8).map(r => r[activeGroup.rule.referenceColumn!]);
        return samples.filter(v => v !== null && v !== undefined && v !== '');
    }, [activeGroup.rule.referenceDataSetId, activeGroup.rule.referenceColumn, dataSets]);

    if (!isOpen) return null;

    if (pendingImportRules) {
        return (
            <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex justify-center items-center z-[100] p-4 lg:p-8">
                 <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl w-full max-w-2xl flex flex-col overflow-hidden animate-scale-in border dark:border-slate-800">
                     <header className="px-6 py-4 border-b dark:border-slate-700 flex justify-between items-center bg-white dark:bg-slate-900">
                         <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100">Review Imported Rules</h2>
                         <button onClick={handleCancelImport} className="p-2 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 transition-colors">
                             <CloseIcon />
                         </button>
                     </header>
                     <div className="p-6 max-h-[60vh] overflow-y-auto space-y-4">
                        <p className="text-sm text-slate-600 dark:text-slate-300">
                            We interpreted {pendingImportRules.length} rule{pendingImportRules.length === 1 ? '' : 's'} mapping to your files. Apply them now?
                        </p>
                        <div className="space-y-4">
                             {pendingImportRules.map((rule, idx) => (
                                 <div key={idx} className="p-4 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700">
                                     <h4 className="font-bold text-sm text-slate-800 dark:text-slate-200 mb-2">{rule.name}</h4>
                                     <div className="text-xs text-slate-600 dark:text-slate-400 space-y-1 mb-3">
                                         {rule.targets.map((t, tIdx) => {
                                             const ds = dataSets.find(d => d.id === t.dsId);
                                             return <div key={tIdx}><span className="text-slate-400 dark:text-slate-500 mr-2">&bull;</span> <span className="font-medium text-slate-700 dark:text-slate-300">{ds?.name}</span> &rarr; <span className="text-steel-600 dark:text-steel-400 bg-steel-50 dark:bg-steel-900/40 px-1.5 py-0.5 rounded">{t.col}</span></div>;
                                         })}
                                     </div>
                                     <div className="flex flex-wrap gap-2 text-[10px] font-medium text-slate-500">
                                         {rule.rule.required && <span className="bg-slate-200 dark:bg-slate-700 px-2 py-1 rounded">Required</span>}
                                         {rule.rule.noSpecialChars && <span className="bg-slate-200 dark:bg-slate-700 px-2 py-1 rounded">No Special Chars</span>}
                                         {rule.rule.type && <span className="bg-slate-200 dark:bg-slate-700 px-2 py-1 rounded uppercase">{rule.rule.type}</span>}
                                         {rule.rule.maxLength && <span className="bg-slate-200 dark:bg-slate-700 px-2 py-1 rounded">Max length: {rule.rule.maxLength}</span>}
                                         {rule.rule.maxDecimals !== undefined && <span className="bg-slate-200 dark:bg-slate-700 px-2 py-1 rounded">Max decimals: {rule.rule.maxDecimals}</span>}
                                     </div>
                                 </div>
                             ))}
                        </div>
                     </div>
                     <footer className="px-6 py-4 border-t dark:border-slate-700 flex justify-end gap-3 bg-slate-50 dark:bg-slate-900">
                         <button onClick={handleCancelImport} className="px-4 py-2 text-sm font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800 rounded-lg transition-colors">Cancel</button>
                         <button onClick={handleConfirmImport} className="px-6 py-2 bg-steel-600 text-white font-bold text-sm rounded-lg hover:bg-steel-700 transition-all flex items-center gap-2">Confirm & Apply Rules</button>
                     </footer>
                 </div>
            </div>
        );
    }

    const addNewGroup = () => {
        const id = Date.now().toString();
        setGroups([...groups, { id, name: `Rule Set ${groups.length + 1}`, rule: { required: true }, targets: [] }]);
        setActiveGroupId(id);
        setPreviewResults(null);
    };

    const deleteGroup = (id: string, e: React.MouseEvent) => {
        e.stopPropagation();
        if (groups.length === 1) return;
        const newGroups = groups.filter(g => g.id !== id);
        setGroups(newGroups);
        if (activeGroupId === id) setActiveGroupId(newGroups[0].id);
        setPreviewResults(null);
    };

    const updateActiveRule = (updates: Partial<ValidationRule>) => {
        setGroups(groups.map(g => g.id === activeGroupId ? { ...g, rule: { ...g.rule, ...updates } } : g));
        setPreviewResults(null);
    };

    const handleToggleTarget = (dsId: string, col: string) => {
        const type = columnInfo[dsId][col];
        const isAlreadyInCurrent = activeGroup.targets.some(t => t.dsId === dsId && t.col === col);
        
        let newTargets: { dsId: string, col: string, type: string }[];
        if (isAlreadyInCurrent) {
            newTargets = activeGroup.targets.filter(t => !(t.dsId === dsId && t.col === col));
        } else {
            // Remove this target from any other group first
            const cleanedGroups = groups.map(g => ({
                ...g,
                targets: g.targets.filter(t => !(t.dsId === dsId && t.col === col))
            }));
            newTargets = [...activeGroup.targets, { dsId, col, type }];
            setGroups(cleanedGroups.map(g => g.id === activeGroupId ? { ...g, targets: newTargets } : g));
            setPreviewResults(null);
            return;
        }
        setGroups(groups.map(g => g.id === activeGroupId ? { ...g, targets: newTargets } : g));
        setPreviewResults(null);
    };

    const handleExecuteAll = () => {
        if (onApplyRules) {
            const allRules: { dsId: string, col: string, rule: ValidationRule }[] = [];
            groups.forEach(group => {
                group.targets.forEach(target => {
                    allRules.push({ dsId: target.dsId, col: target.col, rule: { ...group.rule } });
                });
            });
            onApplyRules(allRules);
        } else {
            groups.forEach(group => {
                group.targets.forEach(target => {
                    onApplyRule(target.dsId, target.col, { ...group.rule });
                });
            });
        }
        onClose();
    };

    const handleReferenceFileUpload =
        async (
            event: React.ChangeEvent<HTMLInputElement>
        ) => {

        const file =
            event.target.files?.[0];

        if (!file) return;

        setIsUploading(true);

        setReferenceErrors([]);

        try {

            const response =
                await uploadReferenceFile(
                    file
                );

            const {
                data,
                headers,
                errors
            } = response.data;

            if (
                errors &&
                errors.length > 0
            ) {

                setReferenceErrors(
                    errors
                );

                return;
            }

            const newDsId =
                onReferenceUploaded(
                    data,
                    headers,
                    `Master: ${file.name}`
                );

            updateActiveRule({

                referenceDataSetId:
                    newDsId,

                referenceColumn:
                    headers[0]
            });

        } catch (error) {

            console.error(
                'Reference upload failed:',
                error
            );

            alert(
                'Reference upload failed.'
            );

        } finally {

            setIsUploading(false);

            if (
                fileInputRef.current
            ) {

                fileInputRef.current.value =
                    '';
            }
        }
    };

    const handleRunSimulation =
        async () => {

        if (
            activeGroup.targets.length === 0
        ) return;

        setIsPreviewing(true);

        try {
            
            const sanitizedDataSets =
                dataSets.map(ds => ({
                    id: ds.id,
                    name: ds.name,
                    headers: ds.headers,
                    originalData: Array.isArray(ds.originalData)
                        ? ds.originalData
                        : []
                }));

            const response =
                await previewValidationRules({

                    dataSets: sanitizedDataSets,

                    rule: activeGroup.rule,

                    targets: activeGroup.targets
            });
            setPreviewResults(
                response.data.results
            );

        } catch (error) {

            console.error(
                'Preview failed:',
                error
            );

            alert(
                'Preview failed.'
            );

        } finally {

            setIsPreviewing(false);
        }
    };

    const handleDragStart = (index: number) => { draggedIndex.current = index; };
    const handleDragOver = (e: React.DragEvent, index: number) => {
        e.preventDefault();
        if (draggedIndex.current === null || draggedIndex.current === index) return;
        const newGroups = [...groups];
        const draggedItem = newGroups[draggedIndex.current];
        newGroups.splice(draggedIndex.current, 1);
        newGroups.splice(index, 0, draggedItem);
        draggedIndex.current = index;
        setGroups(newGroups);
    };
    const handleDragEnd = () => { draggedIndex.current = null; };

    return (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex justify-center items-center z-[100] p-4 lg:p-8">
            <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl w-full max-w-[95vw] h-[90vh] flex flex-col overflow-hidden animate-scale-in border dark:border-slate-800">
                <header className="px-6 py-4 border-b dark:border-slate-700 flex justify-between items-center bg-white dark:bg-slate-900">
                    <div className="flex items-center gap-3 text-steel-700 dark:text-steel-400">
                        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path></svg>
                        <div>
                            <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100">Project Field Rules</h2>
                            <p className="text-xs text-slate-500 font-medium">Reorder rule sets to define evaluation priority.</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-4 pr-10">
                        <button 
                            onClick={() => rulesFileInputRef.current?.click()} 
                            className="px-4 py-2 bg-steel-100 dark:bg-steel-900/40 text-steel-700 dark:text-steel-400 text-xs font-bold rounded-lg border border-steel-200 dark:border-steel-800 hover:bg-steel-200 dark:hover:bg-steel-800 transition-colors flex items-center gap-2"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="17 8 12 3 7 8"></polyline><line x1="12" y1="3" x2="12" y2="15"></line></svg>
                            Upload Rules
                        </button>
                        <input type="file" ref={rulesFileInputRef} className="hidden" accept=".csv,.xlsx,.xls" onChange={handleRulesFileUpload} />
                        <button onClick={onClose} className="p-2 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 transition-colors">
                            <CloseIcon />
                        </button>
                    </div>
                </header>
                
                <div className="flex-grow flex overflow-hidden">
                    <aside className="w-64 border-r dark:border-slate-800 flex flex-col bg-slate-50 dark:bg-slate-950/30">
                        <div className="p-4 border-b dark:border-slate-800 flex justify-between items-center bg-white/50 dark:bg-slate-900/50">
                            <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Rule Registry</h3>
                            <button onClick={addNewGroup} className="text-steel-600 hover:text-steel-700">
                                <PlusIcon />
                            </button>
                        </div>
                        <div className="flex-grow overflow-y-auto p-3 space-y-3">
                            {groups.map((g, idx) => (
                                <div 
                                    key={g.id} 
                                    draggable
                                    onDragStart={() => handleDragStart(idx)}
                                    onDragOver={(e) => handleDragOver(e, idx)}
                                    onDragEnd={handleDragEnd}
                                    onClick={() => setActiveGroupId(g.id)}
                                    className={`p-3 rounded-xl cursor-grab active:cursor-grabbing border transition-all relative group ${
                                        activeGroupId === g.id 
                                        ? 'bg-white dark:bg-slate-800 border-steel-400 dark:border-steel-600 shadow-lg scale-[1.02] z-10' 
                                        : 'bg-white/60 dark:bg-slate-800/40 border-slate-200 dark:border-slate-700 hover:border-slate-300'
                                    }`}
                                >
                                    <div className="absolute left-1 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity">
                                        <DragIcon />
                                    </div>
                                    <div className="flex flex-col gap-1 ml-4">
                                        <input 
                                            value={g.name}
                                            onChange={e => setGroups(groups.map(rg => rg.id === g.id ? {...rg, name: e.target.value} : rg))}
                                            className="bg-transparent font-bold text-sm text-slate-800 dark:text-slate-100 outline-none w-full"
                                            onClick={e => e.stopPropagation()}
                                        />
                                        <div className="flex items-center justify-between text-[10px] font-medium text-slate-500 uppercase tracking-tighter">
                                            <span>{g.targets.length} targets</span>
                                            {groups.length > 1 && (
                                                <button onClick={(e) => deleteGroup(g.id, e)} className="hover:text-red-500 transition-colors">
                                                    <TrashIcon />
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                    {activeGroupId === g.id && (
                                        <div className="absolute right-0 top-0 bottom-0 w-1 bg-steel-600 rounded-r-xl"></div>
                                    )}
                                </div>
                            ))}
                        </div>
                    </aside>

                    <aside className="w-80 border-r dark:border-slate-800 flex flex-col bg-white dark:bg-slate-900 shadow-inner">
                        <div className="p-4 border-b dark:border-slate-800">
                            <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">Map Columns</h3>
                            <input 
                                type="text" 
                                placeholder="Search field names..." 
                                value={filterText}
                                onChange={e => setFilterText(e.target.value)}
                                className="w-full text-sm py-2 px-3 border dark:border-slate-700 rounded-md bg-slate-50 dark:bg-slate-800 outline-none focus:ring-2 focus:ring-steel-500/20 shadow-sm"
                            />
                        </div>
                        <div className="flex-grow overflow-y-auto p-4 space-y-6">
                            {dataSets.map(ds => {
                                const headers = ds.headers.filter(h => h.toLowerCase().includes(filterText.toLowerCase()));
                                if (headers.length === 0) return null;
                                return (
                                    <div key={ds.id} className="space-y-2">
                                        <h4 className="text-[10px] font-bold text-slate-400 uppercase flex items-center gap-2">
                                            <FileIcon /> {ds.name}
                                        </h4>
                                        <div className="space-y-1">
                                            {headers.map(h => {
                                                const isCurrent = activeGroup.targets.some(t => t.dsId === ds.id && t.col === h);
                                                const otherGroup = groups.find(g => g.id !== activeGroupId && g.targets.some(t => t.dsId === ds.id && t.col === h));
                                                return (
                                                    <button
                                                        key={h}
                                                        onClick={() => !otherGroup && handleToggleTarget(ds.id, h)}
                                                        className={`w-full text-left px-3 py-2 rounded-lg text-xs transition-all flex items-center justify-between border ${
                                                            isCurrent ? 'bg-steel-600 border-steel-500 text-white font-semibold shadow-sm' : 
                                                            otherGroup ? 'opacity-40 italic cursor-not-allowed bg-slate-50 dark:bg-slate-800 border-transparent' : 
                                                            'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400 border-transparent'
                                                        }`}
                                                        disabled={!!otherGroup}
                                                    >
                                                        <span className="truncate flex items-center gap-1.5">{h}</span>
                                                        {otherGroup && <span className="text-[8px] opacity-60 uppercase">In: {otherGroup.name}</span>}
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </aside>

                    <main className="flex-grow flex flex-col bg-slate-50 dark:bg-slate-950/20">
                        <div className="flex-grow overflow-y-auto p-8 space-y-10">
                            <div className="flex justify-between items-start">
                                <div className="space-y-1">
                                    <h3 className="text-2xl font-bold text-slate-800 dark:text-slate-100">{activeGroup.name}</h3>
                                    <p className="text-sm text-slate-500">Configure logic and run simulations for the selected targets.</p>
                                </div>
                                <button 
                                    onClick={handleRunSimulation}
                                    disabled={activeGroup.targets.length === 0 || isPreviewing}
                                    className="px-6 py-2.5 bg-white dark:bg-slate-800 border dark:border-slate-700 text-steel-600 dark:text-steel-400 font-bold text-xs rounded-xl shadow-sm hover:shadow-md transition-all flex items-center gap-2 disabled:opacity-50"
                                >
                                    {isPreviewing ? <div className="w-3 h-3 border-2 border-steel-600 border-t-transparent rounded-full animate-spin"></div> : <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polygon points="5 3 19 12 5 21 5 3"></polygon></svg>}
                                    Run Rule Preview
                                </button>
                            </div>

                            {previewResults && (
                                <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-xl border border-steel-100 dark:border-steel-800 animate-scale-in">
                                    <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-2"><div className="w-2 h-2 bg-steel-500 rounded-full animate-pulse"></div>Simulation Results (Sample: 500 rows)</h4>
                                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                        {previewResults.map((res, i) => (
                                            <div key={i} className="p-3 bg-slate-50 dark:bg-slate-900 rounded-xl border dark:border-slate-700 flex flex-col gap-2">
                                                <div className="flex justify-between items-center"><span className="text-xs font-bold truncate text-slate-700 dark:text-slate-200">{res.col}</span><span className={`text-[10px] font-black px-1.5 py-0.5 rounded ${res.failures > 0 ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>{res.failures > 0 ? 'RISK' : 'PASSED'}</span></div>
                                                <div className="w-full bg-slate-200 dark:bg-slate-800 rounded-full h-1.5 overflow-hidden"><div className={`h-full transition-all duration-500 ${res.failures > 0 ? 'bg-red-500' : 'bg-green-500'}`} style={{ width: `${Math.max(5, (1 - res.failures/res.total) * 100)}%` }}></div></div>
                                                <span className="text-[10px] text-slate-500 font-medium">{res.failures} violations detected across {res.total} rows.</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            <section className="bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-sm border dark:border-slate-700 space-y-6">
                                <div className="flex items-center justify-between">
                                    <div className="flex flex-col gap-1">
                                        <h4 className="text-sm font-bold text-slate-700 dark:text-slate-200 flex items-center gap-2"><svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"></path><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"></path><ellipse cx="12" cy="5" rx="9" ry="3"></ellipse></svg>Master Data Registry</h4>
                                        <p className="text-[10px] text-slate-400 font-medium">Verify columns against an external master truth.</p>
                                    </div>
                                    <button onClick={() => fileInputRef.current?.click()} className="text-[10px] font-bold text-steel-600 hover:bg-steel-50 dark:hover:bg-steel-900/40 px-3 py-1.5 rounded-lg border border-steel-100 dark:border-steel-800 uppercase tracking-wider transition-all">{isUploading ? 'Validating...' : 'Import Master File'}</button>
                                    <input type="file" ref={fileInputRef} className="hidden" accept=".csv,.xlsx,.xls" onChange={handleReferenceFileUpload} />
                                </div>

                                {referenceErrors.length > 0 && (
                                    <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-100 dark:border-red-900/50 rounded-xl flex items-start gap-3"><div className="p-1 bg-red-100 dark:bg-red-900/40 rounded-full text-red-600"><AlertTriangleIcon /></div><div><p className="text-xs font-bold text-red-700 dark:text-red-400">Reference Structural Audit Failed</p><ul className="text-[10px] text-red-600 dark:text-red-500 list-disc ml-4 mt-1">{referenceErrors.map((err, i) => <li key={i}>{err}</li>)}</ul></div></div>
                                )}

                                <div className="grid grid-cols-2 gap-6 pt-2">
                                    <div className="space-y-1">
                                        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Master Table Selection</label>
                                        <select 
                                            value={activeGroup.rule.referenceDataSetId || ''} 
                                            onChange={e => updateActiveRule({ referenceDataSetId: e.target.value || undefined, referenceColumn: undefined })}
                                            className="w-full text-sm border-slate-300 dark:border-slate-700 rounded-xl p-3 bg-slate-50 dark:bg-slate-900 outline-none focus:ring-4 focus:ring-steel-500/10 transition-all appearance-none"
                                        >
                                            <option value="">No Active Reference</option>
                                            {dataSets.map(ds => <option key={ds.id} value={ds.id}>{ds.name}</option>)}
                                        </select>
                                    </div>
                                    <div className="space-y-1">
                                        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Master Reference Field</label>
                                        <select 
                                            value={activeGroup.rule.referenceColumn || ''} 
                                            disabled={!activeGroup.rule.referenceDataSetId}
                                            onChange={e => updateActiveRule({ referenceColumn: e.target.value || undefined })}
                                            className="w-full text-sm border-slate-300 dark:border-slate-700 rounded-xl p-3 bg-slate-50 dark:bg-slate-900 outline-none focus:ring-4 focus:ring-steel-500/10 transition-all disabled:opacity-30 appearance-none shadow-sm"
                                        >
                                            <option value="">Select Primary Field in Reference</option>
                                            {(dataSets.find(d => d.id === activeGroup.rule.referenceDataSetId)?.headers || []).map(h => <option key={h} value={h}>{h}</option>)}
                                        </select>
                                    </div>
                                </div>

                                {referenceFieldPreview && referenceFieldPreview.length > 0 && (
                                    <div className="p-4 bg-slate-50 dark:bg-slate-900/50 rounded-xl border dark:border-slate-800 animate-fade-in-down">
                                        <h5 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 flex items-center gap-2">
                                            <div className="w-1.5 h-1.5 bg-steel-500 rounded-full"></div>
                                            Reference Data Sample
                                        </h5>
                                        <div className="flex flex-wrap gap-2">
                                            {referenceFieldPreview.map((val, idx) => (
                                                <span key={idx} className="px-2 py-1 bg-white dark:bg-slate-800 border dark:border-slate-700 text-[10px] font-mono rounded-md shadow-sm text-slate-600 dark:text-slate-400">
                                                    {String(val)}
                                                </span>
                                            ))}
                                            {referenceFieldPreview.length >= 8 && <span className="text-[10px] text-slate-400 pt-1">...and more</span>}
                                        </div>
                                    </div>
                                )}
                            </section>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                <div className="space-y-4">
                                    <h4 className="text-xs font-bold text-slate-400 uppercase tracking-[0.2em] ml-1">Validation & Auto-Clean</h4>
                                    <div className="space-y-2">
                                        <label className="flex items-center justify-between p-4 bg-white dark:bg-slate-800 rounded-2xl border dark:border-slate-700 cursor-pointer hover:border-steel-400 transition-colors shadow-sm"><div className="flex flex-col"><span className="text-sm font-bold text-slate-700 dark:text-slate-200">Mandatory Presence</span><span className="text-[10px] text-slate-400">Rejects null or missing values.</span></div><input type="checkbox" checked={!!activeGroup.rule.required} onChange={e => updateActiveRule({ required: e.target.checked })} className="w-5 h-5 text-steel-600 rounded-lg border-2 dark:border-slate-700 focus:ring-0" /></label>
                                        <label className="flex items-center justify-between p-4 bg-white dark:bg-slate-800 rounded-2xl border dark:border-slate-700 cursor-pointer hover:border-steel-400 transition-colors shadow-sm"><div className="flex flex-col"><span className="text-sm font-bold text-slate-700 dark:text-slate-200">Special Character Filter</span><span className="text-[10px] text-slate-400">Allows letters, numbers, spaces, %, and decimals.</span></div><input type="checkbox" checked={!!activeGroup.rule.noSpecialChars} onChange={e => updateActiveRule({ noSpecialChars: e.target.checked })} className="w-5 h-5 text-steel-600 rounded-lg border-2 dark:border-slate-700 focus:ring-0" /></label>
                                        <label className="flex items-center justify-between p-4 bg-white dark:bg-slate-800 rounded-2xl border dark:border-slate-700 cursor-pointer hover:border-steel-400 transition-colors shadow-sm"><div className="flex flex-col"><span className="text-sm font-bold text-slate-700 dark:text-slate-200">Trim Whitespace</span><span className="text-[10px] text-slate-400">Auto-clean extra spaces.</span></div><input type="checkbox" checked={!!activeGroup.rule.trimWhitespace} onChange={e => updateActiveRule({ trimWhitespace: e.target.checked })} className="w-5 h-5 text-steel-600 rounded-lg border-2 dark:border-slate-700 focus:ring-0" /></label>
                                        <label className="flex items-center justify-between p-4 bg-white dark:bg-slate-800 rounded-2xl border dark:border-slate-700 cursor-pointer hover:border-steel-400 transition-colors shadow-sm"><div className="flex flex-col"><span className="text-sm font-bold text-slate-700 dark:text-slate-200">Title Case</span><span className="text-[10px] text-slate-400">Auto-clean to Title Case.</span></div><input type="checkbox" checked={!!activeGroup.rule.titleCase} onChange={e => updateActiveRule({ titleCase: e.target.checked })} className="w-5 h-5 text-steel-600 rounded-lg border-2 dark:border-slate-700 focus:ring-0" /></label>
                                        <div className="p-4 bg-white dark:bg-slate-800 rounded-2xl border dark:border-slate-700 space-y-2 shadow-sm">
                                            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Boolean Format Normalization</label>
                                            <select 
                                                value={activeGroup.rule.booleanFormat || ''} 
                                                onChange={e => updateActiveRule({ booleanFormat: e.target.value ? e.target.value as any : undefined })}
                                                className="w-full text-sm border-slate-100 dark:border-slate-900 rounded-xl p-3 bg-slate-50 dark:bg-slate-950 outline-none focus:ring-2 focus:ring-steel-600"
                                            >
                                                <option value="">None</option>
                                                <option value="Yes/No">Yes/No</option>
                                                <option value="True/False">True/False</option>
                                                <option value="1/0">1/0</option>
                                            </select>
                                        </div>
                                    </div>
                                </div>
                                <div className="space-y-4">
                                    <h4 className="text-xs font-bold text-slate-400 uppercase tracking-[0.2em] ml-1">Numerical & Size Limits</h4>
                                    <div className="grid grid-cols-1 gap-3">
                                        <div className="p-4 bg-white dark:bg-slate-800 rounded-2xl border dark:border-slate-700 space-y-2 shadow-sm"><label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Maximum Length (Chars)</label><input type="number" value={activeGroup.rule.maxLength || ''} onChange={e => updateActiveRule({ maxLength: e.target.value ? parseInt(e.target.value) : undefined })} className="w-full text-sm border-slate-100 dark:border-slate-900 rounded-xl p-3 bg-slate-50 dark:bg-slate-950 outline-none focus:ring-2 focus:ring-steel-600" placeholder="e.g. 40" /></div>
                                        <div className="grid grid-cols-2 gap-3">
                                            <div className="p-4 bg-white dark:bg-slate-800 rounded-2xl border dark:border-slate-700 space-y-2 shadow-sm"><label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Minimum Value</label><input type="number" value={activeGroup.rule.minValue === undefined ? '' : activeGroup.rule.minValue} onChange={e => updateActiveRule({ minValue: e.target.value ? parseFloat(e.target.value) : undefined })} className="w-full text-sm border-slate-100 dark:border-slate-900 rounded-xl p-3 bg-slate-50 dark:bg-slate-950 outline-none focus:ring-2 focus:ring-steel-600" placeholder="Min" /></div>
                                            <div className="p-4 bg-white dark:bg-slate-800 rounded-2xl border dark:border-slate-700 space-y-2 shadow-sm"><label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Maximum Value</label><input type="number" value={activeGroup.rule.maxValue === undefined ? '' : activeGroup.rule.maxValue} onChange={e => updateActiveRule({ maxValue: e.target.value ? parseFloat(e.target.value) : undefined })} className="w-full text-sm border-slate-100 dark:border-slate-900 rounded-xl p-3 bg-slate-50 dark:bg-slate-950 outline-none focus:ring-2 focus:ring-steel-600" placeholder="Max" /></div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                        <footer className="px-8 py-6 border-t dark:border-slate-800 flex justify-between items-center bg-white dark:bg-slate-900">
                            <div className="text-sm"><span className="font-bold text-steel-600">{groups.reduce((acc, g) => acc + g.targets.length, 0)} columns</span> across <span className="font-bold">{groups.length} priority groups</span>.</div>
                            <div className="flex gap-3"><button onClick={onClose} className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-md">Cancel Session</button><button onClick={handleExecuteAll} className="px-8 py-2.5 bg-steel-600 text-white font-bold text-sm rounded-xl hover:bg-steel-700 shadow-xl shadow-steel-600/20 transition-all active:scale-95">Commit Package to Project</button></div>
                        </footer>
                    </main>
                </div>
            </div>
        </div>
    );
};

export default ValidationModal;