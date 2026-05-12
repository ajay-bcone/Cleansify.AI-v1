import React, { useState } from 'react';
import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import { Upload, CheckCircle, Loader2, X, ArrowRight } from 'lucide-react';
import { DataRow, SapMigrationPlan } from '../types';
import { generateSapMigrationPlan } from '../services/geminiService';

interface SapMigrationWizardProps {
    isOpen: boolean;
    onClose: () => void;
    data: DataRow[];
    command: string;
    onExecutePlan: (plan: SapMigrationPlan) => void;
}

export const SapMigrationWizard: React.FC<SapMigrationWizardProps> = ({ isOpen, onClose, data, command, onExecutePlan }) => {
    const [step, setStep] = useState<1 | 2 | 3>(1);
    const [rules, setRules] = useState<any[] | null>(null);
    const [rulesFileName, setRulesFileName] = useState<string | null>(null);
    const [plan, setPlan] = useState<SapMigrationPlan | null>(null);

    React.useEffect(() => {
        if (isOpen) {
            setStep(1);
            setRules(null);
            setRulesFileName(null);
            setPlan(null);
        }
    }, [isOpen]);

    if (!isOpen) return null;

    const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setRulesFileName(file.name);
        const fileName = file.name.toLowerCase();

        if (fileName.match(/\.(xlsx|xls)$/)) {
            const reader = new FileReader();
            reader.onload = (event) => {
                try {
                    const data = event.target?.result;
                    const workbook = XLSX.read(data, { type: 'binary' });
                    const sheetName = workbook.SheetNames[0];
                    const sheet = workbook.Sheets[sheetName];
                    const jsonData = XLSX.utils.sheet_to_json(sheet);
                    setRules(jsonData as any[]);
                } catch (err) {
                    alert("Error parsing Excel file");
                }
            };
            reader.readAsBinaryString(file);
        } else {
            const reader = new FileReader();
            reader.onload = (event) => {
                const content = event.target?.result as string;
                if (fileName.endsWith('.json')) {
                    try {
                        setRules(JSON.parse(content));
                    } catch (err) {
                        alert("Invalid JSON file");
                    }
                } else if (fileName.endsWith('.csv')) {
                    Papa.parse(content, {
                        header: true,
                        skipEmptyLines: true,
                        complete: (results) => {
                            setRules(results.data);
                        }
                    });
                } else {
                    alert("Please upload a JSON, CSV, or Excel file.");
                }
            };
            reader.readAsText(file);
        }
    };

    const handleAnalyze = async () => {
        if (!rules) return;
        setStep(2);
        try {
            const generatedPlan = await generateSapMigrationPlan(data, rules, command);
            if (generatedPlan) {
                // Initialize all actions as approved by default
                generatedPlan.mappings = generatedPlan.mappings.map(m => ({ ...m, approved: true }));
                generatedPlan.standardizations = generatedPlan.standardizations.map(s => ({ ...s, approved: true }));
                generatedPlan.validations = generatedPlan.validations.map(v => ({ ...v, approved: true }));
                setPlan(generatedPlan);
                setStep(3);
            } else {
                alert("Failed to generate plan.");
                setStep(1);
            }
        } catch (error) {
            alert("Error generating plan: " + error);
            setStep(1);
        }
    };

    const handleToggleMapping = (index: number) => {
        if (!plan) return;
        const newPlan = { ...plan };
        newPlan.mappings[index].approved = !newPlan.mappings[index].approved;
        setPlan(newPlan);
    };

    const handleToggleStandardization = (index: number) => {
        if (!plan) return;
        const newPlan = { ...plan };
        newPlan.standardizations[index].approved = !newPlan.standardizations[index].approved;
        setPlan(newPlan);
    };

    const handleToggleValidation = (index: number) => {
        if (!plan) return;
        const newPlan = { ...plan };
        newPlan.validations[index].approved = !newPlan.validations[index].approved;
        setPlan(newPlan);
    };

    const handleExecute = () => {
        if (plan) {
            onExecutePlan(plan);
            onClose();
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm">
            <div className="bg-white dark:bg-slate-900 rounded-xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden border border-slate-200 dark:border-slate-800">
                
                {/* Header */}
                <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50">
                    <div>
                        <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                            SAP Material Master Migration Consultant
                        </h2>
                        <p className="text-sm text-slate-500">AI-Automated Data Preparation</p>
                    </div>
                    <button onClick={onClose} className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
                        <X size={20} />
                    </button>
                </div>

                {/* Content */}
                <div className="flex-1 overflow-y-auto p-6">
                    {step === 1 && (
                        <div className="flex flex-col items-center justify-center py-12 text-center">
                            <div className="w-16 h-16 bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-full flex items-center justify-center mb-6">
                                <Upload size={32} />
                            </div>
                            <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">Upload SAP Rules Data</h3>
                            <p className="text-slate-500 max-w-md mb-8">
                                Please upload your specific SAP Rules file (JSON, CSV, or Excel). This file should contain your field mappings, mandatory fields, and standardization rules.
                            </p>
                            
                            <label className="cursor-pointer bg-white dark:bg-slate-800 border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-blue-500 dark:hover:border-blue-500 rounded-xl px-8 py-10 transition-colors w-full max-w-md flex flex-col items-center">
                                <Upload className="text-slate-400 mb-3" size={24} />
                                <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                                    {rulesFileName ? rulesFileName : "Click to browse or drag and drop"}
                                </span>
                                <span className="text-xs text-slate-500 mt-1">JSON, CSV, or Excel</span>
                                <input type="file" accept=".json,.csv,.xlsx,.xls" className="hidden" onChange={handleFileUpload} />
                            </label>

                            {rules && (
                                <button 
                                    onClick={handleAnalyze}
                                    className="mt-8 bg-blue-600 hover:bg-blue-700 text-white px-8 py-3 rounded-lg font-medium flex items-center gap-2 transition-colors"
                                >
                                    Analyze & Generate Plan <ArrowRight size={18} />
                                </button>
                            )}
                        </div>
                    )}

                    {step === 2 && (
                        <div className="flex flex-col items-center justify-center py-20 text-center">
                            <Loader2 size={48} className="text-blue-500 animate-spin mb-6" />
                            <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">Analyzing Data & Rules</h3>
                            <p className="text-slate-500 max-w-md">
                                The AI Consultant is comparing your dataset against the SAP rules to generate a comprehensive migration plan...
                            </p>
                        </div>
                    )}

                    {step === 3 && plan && (
                        <div className="space-y-8">
                            <div>
                                <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
                                    <CheckCircle className="text-green-500" size={20} />
                                    Proposed Migration Plan
                                </h3>
                                <p className="text-sm text-slate-500 mb-6">
                                    Review the automated actions below. Uncheck any actions you do not want to apply.
                                </p>
                            </div>

                            {/* Mappings */}
                            {plan.mappings.length > 0 && (
                                <div className="bg-white dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden">
                                    <div className="px-4 py-3 bg-slate-50 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 font-semibold text-slate-700 dark:text-slate-300">
                                        Field Mappings
                                    </div>
                                    <div className="divide-y divide-slate-100 dark:divide-slate-700/50">
                                        {plan.mappings.map((mapping, idx) => (
                                            <label key={idx} className="flex items-start gap-4 p-4 hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer transition-colors">
                                                <input 
                                                    type="checkbox" 
                                                    checked={mapping.approved} 
                                                    onChange={() => handleToggleMapping(idx)}
                                                    className="mt-1 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                                                />
                                                <div className="flex-1">
                                                    <div className="flex items-center gap-2 mb-1">
                                                        <span className="font-medium text-slate-900 dark:text-white">{mapping.sourceColumn}</span>
                                                        <ArrowRight size={14} className="text-slate-400" />
                                                        <span className="font-bold text-blue-600 dark:text-blue-400">{mapping.targetColumn}</span>
                                                        <span className={`text-xs px-2 py-0.5 rounded-full ${mapping.confidence > 80 ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'}`}>
                                                            {mapping.confidence}% Confidence
                                                        </span>
                                                    </div>
                                                    <p className="text-sm text-slate-500">{mapping.reasoning}</p>
                                                </div>
                                            </label>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Standardizations */}
                            {plan.standardizations.length > 0 && (
                                <div className="bg-white dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden">
                                    <div className="px-4 py-3 bg-slate-50 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 font-semibold text-slate-700 dark:text-slate-300">
                                        Standardizations & Cleanups
                                    </div>
                                    <div className="divide-y divide-slate-100 dark:divide-slate-700/50">
                                        {plan.standardizations.map((std, idx) => (
                                            <label key={idx} className="flex items-start gap-4 p-4 hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer transition-colors">
                                                <input 
                                                    type="checkbox" 
                                                    checked={std.approved} 
                                                    onChange={() => handleToggleStandardization(idx)}
                                                    className="mt-1 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                                                />
                                                <div className="flex-1">
                                                    <div className="flex items-center gap-2 mb-1">
                                                        <span className="font-medium text-slate-900 dark:text-white">[{std.column}]</span>
                                                        <span className="text-slate-600 dark:text-slate-400">Replace "{std.find}" with</span>
                                                        <span className="font-bold text-blue-600 dark:text-blue-400">"{std.replace}"</span>
                                                        <span className={`text-xs px-2 py-0.5 rounded-full ${std.confidence > 80 ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'}`}>
                                                            {std.confidence}% Confidence
                                                        </span>
                                                    </div>
                                                    <p className="text-sm text-slate-500">{std.reasoning}</p>
                                                </div>
                                            </label>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Validations */}
                            {plan.validations.length > 0 && (
                                <div className="bg-white dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden">
                                    <div className="px-4 py-3 bg-slate-50 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 font-semibold text-slate-700 dark:text-slate-300">
                                        Validation Rules
                                    </div>
                                    <div className="divide-y divide-slate-100 dark:divide-slate-700/50">
                                        {plan.validations.map((val, idx) => (
                                            <label key={idx} className="flex items-start gap-4 p-4 hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer transition-colors">
                                                <input 
                                                    type="checkbox" 
                                                    checked={val.approved} 
                                                    onChange={() => handleToggleValidation(idx)}
                                                    className="mt-1 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                                                />
                                                <div className="flex-1">
                                                    <div className="flex items-center gap-2 mb-1">
                                                        <span className="font-medium text-slate-900 dark:text-white">{val.column}</span>
                                                        <span className="text-slate-600 dark:text-slate-400">
                                                            {val.rule.required ? 'Required, ' : ''}
                                                            {val.rule.maxLength ? `Max Length: ${val.rule.maxLength}` : ''}
                                                        </span>
                                                        <span className={`text-xs px-2 py-0.5 rounded-full ${val.confidence > 80 ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'}`}>
                                                            {val.confidence}% Confidence
                                                        </span>
                                                    </div>
                                                    <p className="text-sm text-slate-500">{val.reasoning}</p>
                                                </div>
                                            </label>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    )}
                </div>

                {/* Footer */}
                {step === 3 && (
                    <div className="px-6 py-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 flex justify-end gap-3">
                        <button 
                            onClick={onClose}
                            className="px-4 py-2 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800 rounded-lg font-medium transition-colors"
                        >
                            Cancel
                        </button>
                        <button 
                            onClick={handleExecute}
                            className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium shadow-sm transition-colors"
                        >
                            Approve & Proceed
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
};
