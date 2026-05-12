
import React, { useState, useMemo } from 'react';

interface SupplierDuplicateModalProps {
    isOpen: boolean;
    onClose: () => void;
    dataSets: { id: string, name: string, headers: string[] }[];
    onAnalyze: (mapping: { [key: string]: string }, selectedIds: string[]) => void;
}

const CloseIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line>
    </svg>
);

const MAPPING_FIELDS = [
    { key: 'name', label: 'Vendor Name', required: true, description: 'Fuzzy matching on company names' },
    { key: 'tax_id', label: 'GST / Tax Number', required: false, description: 'Exact matching (high confidence)' },
    { key: 'bank_account', label: 'Bank Account Number', required: false, description: 'Exact matching (high confidence)' },
    { key: 'vendor_id', label: 'Vendor ID', required: false, description: 'Internal identifier' },
    { key: 'email', label: 'Email Address', required: false, description: 'Exact matching (high confidence)' },
    { key: 'phone', label: 'Phone Number', required: false, description: 'Fuzzy matching on phone numbers' },
    { key: 'website', label: 'Website / Domain', required: false, description: 'Exact matching on domain' },
    { key: 'address', label: 'Street Address', required: false },
    { key: 'city', label: 'City', required: false },
    { key: 'country', label: 'Country', required: false },
    { key: 'postal_code', label: 'Postal Code', required: false },
    { key: 'directSpend', label: 'Direct Spend', required: false, description: 'Analyze potential consolidation impact' },
    { key: 'indirectSpend', label: 'Indirect Spend', required: false },
];

const SupplierDuplicateModal: React.FC<SupplierDuplicateModalProps> = ({ isOpen, onClose, dataSets, onAnalyze }) => {
    const [selectedDatasetIds, setSelectedDatasetIds] = useState<string[]>([]);
    const [mapping, setMapping] = useState<{ [key: string]: string }>(() => {
        const initialState: { [key: string]: string } = {};
        MAPPING_FIELDS.forEach(field => {
            initialState[field.key] = '';
        });
        return initialState;
    });

    // Compute union of headers from selected datasets
    const combinedHeaders = useMemo(() => {
        const headers = new Set<string>();
        selectedDatasetIds.forEach(id => {
            const ds = dataSets.find(d => d.id === id);
            if (ds) ds.headers.forEach(h => headers.add(h));
        });
        return Array.from(headers).sort();
    }, [selectedDatasetIds, dataSets]);

    if (!isOpen) return null;

    const handleAnalyze = () => {
        if (selectedDatasetIds.length === 0) {
            alert('Please select at least one table to analyze.');
            return;
        }
        if (!mapping.name) {
            alert('Please select a column for Vendor Name.');
            return;
        }
        onAnalyze(mapping, selectedDatasetIds);
    };

    const handleToggleDataset = (id: string) => {
        setSelectedDatasetIds(prev => 
            prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
        );
    };

    const handleSelectChange = (fieldKey: string, value: string) => {
        setMapping(prev => ({ ...prev, [fieldKey]: value }));
    };

    return (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex justify-center items-center z-[60] p-4 transition-all">
            <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl w-full max-w-4xl flex flex-col animate-scale-in border dark:border-slate-800 h-[85vh]">
                <header className="p-5 border-b dark:border-slate-800 flex justify-between items-center bg-white dark:bg-slate-900">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-steel-50 dark:bg-steel-900/40 rounded-lg text-steel-600">
                            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M7 12H17"/><path d="M7 16H17"/><path d="M7 8H17"/><path d="M3 20V4a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/></svg>
                        </div>
                        <div>
                            <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100">Predict Supplier Duplicates</h2>
                            <p className="text-xs text-slate-500 font-medium">Map your fields to find identical entities across multiple tables.</p>
                        </div>
                    </div>
                    <button onClick={onClose} className="p-2 rounded-full text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
                        <CloseIcon />
                    </button>
                </header>
                
                <main className="flex-grow flex overflow-hidden">
                    {/* Sidebar: Table Selection */}
                    <aside className="w-1/3 border-r dark:border-slate-800 p-6 space-y-4 bg-slate-50/50 dark:bg-slate-950/20 overflow-y-auto">
                        <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest">Step 1: Select Tables</h3>
                        <div className="space-y-2">
                            {dataSets.map(ds => (
                                <label 
                                    key={ds.id} 
                                    className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-all ${
                                        selectedDatasetIds.includes(ds.id) 
                                        ? 'bg-steel-600 border-steel-500 text-white shadow-md' 
                                        : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-slate-300'
                                    }`}
                                >
                                    <input 
                                        type="checkbox" 
                                        className="hidden" 
                                        checked={selectedDatasetIds.includes(ds.id)} 
                                        onChange={() => handleToggleDataset(ds.id)}
                                    />
                                    <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${selectedDatasetIds.includes(ds.id) ? 'bg-white border-white' : 'border-slate-300'}`}>
                                        {selectedDatasetIds.includes(ds.id) && <div className="w-2 h-2 bg-steel-600 rounded-full"></div>}
                                    </div>
                                    <div className="flex-grow truncate">
                                        <p className="text-sm font-bold truncate">{ds.name}</p>
                                    </div>
                                </label>
                            ))}
                        </div>
                        {selectedDatasetIds.length === 0 && (
                            <p className="text-xs text-red-500 font-medium">Please select at least one table to begin mapping.</p>
                        )}
                    </aside>

                    {/* Content: Field Mapping */}
                    <section className="flex-grow p-6 space-y-6 overflow-y-auto">
                        <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-100 dark:border-amber-900/40 p-3 rounded-xl flex items-start gap-3">
                             <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-amber-600 mt-0.5"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>
                             <p className="text-xs text-amber-800 dark:text-amber-400 leading-relaxed font-medium">
                                Step 2: Map Fields. Headers shown below are gathered from all selected tables.
                             </p>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-5">
                            {MAPPING_FIELDS.map(field => (
                                <div key={field.key} className="space-y-1">
                                    <label htmlFor={field.key} className="block text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">
                                        {field.label} {field.required && <span className="text-red-500">*</span>}
                                    </label>
                                    <select 
                                        id={field.key} 
                                        value={mapping[field.key]} 
                                        disabled={selectedDatasetIds.length === 0}
                                        onChange={e => handleSelectChange(field.key, e.target.value)} 
                                        className="block w-full text-sm border-slate-300 dark:border-slate-700 rounded-xl p-3 bg-slate-50 dark:bg-slate-800 focus:ring-4 focus:ring-steel-500/10 transition-all outline-none disabled:opacity-50"
                                    >
                                        <option value="">(Not Mapped)</option>
                                        {combinedHeaders.map(h => <option key={h} value={h}>{h}</option>)}
                                    </select>
                                    {field.description && (
                                        <p className="text-[10px] text-slate-400 ml-1 font-medium">{field.description}</p>
                                    )}
                                </div>
                            ))}
                        </div>
                    </section>
                </main>

                <footer className="p-6 bg-slate-50 dark:bg-slate-900 border-t dark:border-slate-800 flex justify-end gap-3 rounded-b-2xl">
                    <button onClick={onClose} className="px-5 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors">Cancel</button>
                    <button 
                        onClick={handleAnalyze} 
                        disabled={!mapping.name || selectedDatasetIds.length === 0} 
                        className="px-8 py-2.5 bg-steel-600 text-white font-bold text-sm rounded-xl hover:bg-steel-700 shadow-xl shadow-steel-600/20 transition-all active:scale-95 disabled:opacity-30 disabled:cursor-not-allowed"
                    >
                        Execute Analysis
                    </button>
                </footer>
            </div>
        </div>
    );
};

export default SupplierDuplicateModal;
