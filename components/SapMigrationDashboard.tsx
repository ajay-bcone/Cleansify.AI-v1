
import React, { useState } from 'react';
import { DataRow, SapFieldMapping, SapMigrationReport, SapModule, TransformationAction } from '../types';
import { SAP_MM_FIELDS, SAP_VENDOR_FIELDS, validateMaterialMaster, validateVendorMaster } from '../utils/sapMigrationUtils';

interface SapMigrationDashboardProps {
    data: DataRow[];
    headers: string[];
    onAddTransformation: (action: TransformationAction, description: string) => void;
    onViewIssues: (indices: Set<number>) => void;
    onPredictDuplicates: () => void;
}

const SapIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-8 h-8 text-blue-700">
        <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/>
    </svg>
);

const CheckCircle = () => <svg className="w-5 h-5 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path></svg>;
const AlertTriangle = () => <svg className="w-5 h-5 text-yellow-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path></svg>;
const XCircle = () => <svg className="w-5 h-5 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>;

const SapMigrationDashboard: React.FC<SapMigrationDashboardProps> = ({ data, headers, onAddTransformation, onViewIssues, onPredictDuplicates }) => {
    const [activeModule, setActiveModule] = useState<SapModule>('MM_MATERIAL');
    const [mapping, setMapping] = useState<SapFieldMapping>({});
    const [report, setReport] = useState<SapMigrationReport | null>(null);

    const currentFields = activeModule === 'MM_MATERIAL' ? SAP_MM_FIELDS : SAP_VENDOR_FIELDS;

    // Auto-map based on similar names
    const handleAutoMap = () => {
        const newMapping: SapFieldMapping = {};
        currentFields.forEach(field => {
            const match = headers.find(h => 
                h.toLowerCase().includes(field.label.toLowerCase()) || 
                h.toLowerCase() === field.key.toLowerCase()
            );
            if (match) newMapping[field.key] = match;
        });
        setMapping(newMapping);
    };

    const runValidation = () => {
        if (activeModule === 'MM_MATERIAL') {
            setReport(validateMaterialMaster(data, mapping));
        } else if (activeModule === 'MM_VENDOR') {
            setReport(validateVendorMaster(data, mapping));
        }
    };

    const handleApplyFix = (issueType: string, field: string) => {
        if (issueType.includes('exceeds 40 characters')) {
            if(confirm(`This will truncate "${field}" to 40 characters for ALL rows. Proceed?`)) {
                onAddTransformation({
                    type: 'REPLACE_VALUE',
                    payload: { column: field, find: '^(.{40}).*$', replace: '$1', useRegex: true }
                }, `Truncate ${field} to 40 chars for SAP compatibility`);
                setReport(null); // Clear report to force re-run
            }
        }
        else if (issueType.includes('whitespace')) {
             onAddTransformation({
                type: 'REMOVE_WHITESPACE',
                payload: { column: field }
            }, `Trim whitespace in ${field}`);
             setReport(null);
        }
    };

    return (
        <div className="flex flex-col h-full bg-slate-50 dark:bg-slate-900 overflow-y-auto">
            {/* Header Banner */}
            <div className="bg-white dark:bg-slate-800 border-b dark:border-slate-700 p-6 shadow-sm">
                <div className="flex items-center gap-4 mb-4">
                    <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                        <SapIcon />
                    </div>
                    <div>
                        <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100">SAP S/4HANA Migration Assistant</h2>
                        <p className="text-slate-500 dark:text-slate-400">Prepare your Material Management (MM) data for ECC to S/4HANA migration.</p>
                    </div>
                </div>

                <div className="flex space-x-1 bg-slate-100 dark:bg-slate-700 p-1 rounded-lg w-fit">
                    <button 
                        onClick={() => { setActiveModule('MM_MATERIAL'); setReport(null); setMapping({}); }}
                        className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${activeModule === 'MM_MATERIAL' ? 'bg-white dark:bg-slate-600 shadow text-blue-700 dark:text-blue-300' : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'}`}
                    >
                        Material Master
                    </button>
                    <button 
                         onClick={() => { setActiveModule('MM_VENDOR'); setReport(null); setMapping({}); }}
                        className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${activeModule === 'MM_VENDOR' ? 'bg-white dark:bg-slate-600 shadow text-blue-700 dark:text-blue-300' : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'}`}
                    >
                        Vendor & BP
                    </button>
                </div>
            </div>

            <div className="p-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* 1. Field Mapping Card */}
                <div className="lg:col-span-1 bg-white dark:bg-slate-800 rounded-lg shadow border border-slate-200 dark:border-slate-700 flex flex-col">
                    <div className="p-4 border-b border-slate-200 dark:border-slate-700 flex justify-between items-center bg-slate-50 dark:bg-slate-800/50 rounded-t-lg">
                        <h3 className="font-semibold text-slate-700 dark:text-slate-200">1. Map SAP Fields</h3>
                        <button onClick={handleAutoMap} className="text-xs text-blue-600 dark:text-blue-400 hover:underline">Auto-Map</button>
                    </div>
                    <div className="p-4 space-y-4 flex-grow overflow-y-auto max-h-[500px]">
                        {currentFields.map(field => (
                            <div key={field.key}>
                                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1">
                                    {field.key} - {field.label} {field.required && <span className="text-red-500">*</span>}
                                </label>
                                <select 
                                    value={mapping[field.key] || ''}
                                    onChange={(e) => setMapping({...mapping, [field.key]: e.target.value})}
                                    className="w-full text-sm border-slate-300 dark:border-slate-600 rounded-md bg-slate-50 dark:bg-slate-900 focus:ring-blue-500 focus:border-blue-500"
                                >
                                    <option value="">Select Column...</option>
                                    {headers.map(h => <option key={h} value={h}>{h}</option>)}
                                </select>
                                {field.description && <p className="text-xs text-slate-400 mt-0.5">{field.description}</p>}
                            </div>
                        ))}
                    </div>
                    <div className="p-4 border-t border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 rounded-b-lg">
                        <button 
                            onClick={runValidation}
                            className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-md shadow-sm transition-colors"
                        >
                            Run Readiness Check
                        </button>
                    </div>
                </div>

                {/* 2. Readiness Report */}
                <div className="lg:col-span-2 space-y-6">
                    {/* KPI Cards */}
                    {report ? (
                        <div className="grid grid-cols-3 gap-4">
                            <div className="bg-white dark:bg-slate-800 p-4 rounded-lg shadow border border-slate-200 dark:border-slate-700">
                                <span className="text-xs text-slate-500 dark:text-slate-400 uppercase font-semibold">Readiness Score</span>
                                <div className="flex items-end gap-2 mt-1">
                                    <span className={`text-3xl font-bold ${report.score >= 90 ? 'text-green-600' : report.score >= 70 ? 'text-yellow-600' : 'text-red-600'}`}>
                                        {report.score.toFixed(1)}%
                                    </span>
                                </div>
                            </div>
                            <div className="bg-white dark:bg-slate-800 p-4 rounded-lg shadow border border-slate-200 dark:border-slate-700">
                                <span className="text-xs text-slate-500 dark:text-slate-400 uppercase font-semibold">Ready for Migration</span>
                                <div className="flex items-end gap-2 mt-1">
                                    <span className="text-3xl font-bold text-slate-800 dark:text-slate-100">{report.readyCount}</span>
                                    <span className="text-sm text-slate-500 mb-1">/ {report.totalCount} rows</span>
                                </div>
                            </div>
                            <div className="bg-white dark:bg-slate-800 p-4 rounded-lg shadow border border-slate-200 dark:border-slate-700">
                                <span className="text-xs text-slate-500 dark:text-slate-400 uppercase font-semibold">Issues Found</span>
                                <div className="flex items-end gap-2 mt-1">
                                    <span className="text-3xl font-bold text-orange-600">{report.issues.reduce((acc, i) => acc + i.rowIndices.length, 0)}</span>
                                    <span className="text-sm text-slate-500 mb-1">validations failed</span>
                                </div>
                            </div>
                        </div>
                    ) : (
                         <div className="bg-white dark:bg-slate-800 p-8 rounded-lg shadow border border-dashed border-slate-300 dark:border-slate-700 flex flex-col items-center justify-center text-center h-32">
                             <p className="text-slate-500 dark:text-slate-400">Map fields and click "Run Readiness Check" to see results.</p>
                         </div>
                    )}

                    {/* Detailed Issues List */}
                    {report && report.issues.length > 0 && (
                        <div className="bg-white dark:bg-slate-800 rounded-lg shadow border border-slate-200 dark:border-slate-700 overflow-hidden">
                            <div className="p-4 border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50">
                                <h3 className="font-semibold text-slate-700 dark:text-slate-200">Validation Issues</h3>
                            </div>
                            <div className="divide-y divide-slate-200 dark:divide-slate-700">
                                {report.issues.map((issue, idx) => (
                                    <div key={idx} className="p-4 flex items-start justify-between hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                                        <div className="flex gap-3">
                                            <div className="mt-0.5">{issue.severity === 'error' ? <XCircle /> : <AlertTriangle />}</div>
                                            <div>
                                                <p className="text-sm font-medium text-slate-800 dark:text-slate-200">{issue.message}</p>
                                                <p className="text-xs text-slate-500 mt-1">Affected Column: <span className="font-mono bg-slate-100 dark:bg-slate-700 px-1 rounded">{issue.field}</span> • {issue.rowIndices.length} rows</p>
                                            </div>
                                        </div>
                                        <div className="flex flex-col gap-2">
                                            <button 
                                                onClick={() => onViewIssues(new Set(issue.rowIndices))}
                                                className="px-3 py-1 text-xs border border-slate-300 dark:border-slate-600 rounded hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300"
                                            >
                                                View Rows
                                            </button>
                                            {issue.message.includes('exceeds 40 characters') && (
                                                 <button 
                                                    onClick={() => handleApplyFix(issue.message, issue.field)}
                                                    className="px-3 py-1 text-xs bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300 rounded border border-blue-200 dark:border-blue-800 hover:bg-blue-100 dark:hover:bg-blue-900/40"
                                                >
                                                    Auto-Truncate
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Vendor Specific Actions */}
                    {activeModule === 'MM_VENDOR' && (
                        <div className="bg-purple-50 dark:bg-purple-900/10 border border-purple-200 dark:border-purple-800 rounded-lg p-4">
                            <h4 className="font-semibold text-purple-900 dark:text-purple-200 mb-2">Business Partner Deduplication</h4>
                            <p className="text-sm text-purple-800 dark:text-purple-300 mb-3">
                                In S/4HANA, Vendors are Business Partners. It is critical to identify and merge duplicate vendor records before migration to avoid creating redundant BPs.
                            </p>
                            <button 
                                onClick={onPredictDuplicates}
                                className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white text-sm font-medium rounded-md shadow-sm transition-colors"
                            >
                                Launch Vendor Consolidation Tool
                            </button>
                        </div>
                    )}
                     {report && report.issues.length === 0 && (
                        <div className="p-6 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg flex items-center justify-center gap-2 text-green-700 dark:text-green-300">
                            <CheckCircle />
                            <span className="font-medium">All checks passed! Data looks ready for this module.</span>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default SapMigrationDashboard;
