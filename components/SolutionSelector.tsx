import React from 'react';
import { Database, TrendingUp } from 'lucide-react';

interface SolutionSelectorProps {
    onSelect: (solution: 'migration' | 'spend') => void;
}

const SolutionSelector: React.FC<SolutionSelectorProps> = ({ onSelect }) => {
    return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-6">
            <div className="max-w-4xl w-full">
                <div className="text-center mb-12">
                    <h1 className="text-4xl font-bold text-slate-900 dark:text-white mb-4">Select Your Solution</h1>
                    <p className="text-lg text-slate-600 dark:text-slate-400">Choose the workspace that fits your current task.</p>
                </div>
                
                <div className="grid md:grid-cols-2 gap-8">
                    {/* Migration Data Clean */}
                    <button 
                        onClick={() => onSelect('migration')}
                        className="group relative bg-white dark:bg-slate-900 rounded-2xl p-8 border-2 border-slate-200 dark:border-slate-800 hover:border-steel-500 dark:hover:border-steel-500 transition-all duration-300 hover:shadow-xl hover:-translate-y-1 text-left flex flex-col items-start"
                    >
                        <div className="w-16 h-16 bg-steel-100 dark:bg-steel-900/50 rounded-2xl flex items-center justify-center mb-6 text-steel-600 dark:text-steel-400 group-hover:scale-110 transition-transform duration-300">
                            <Database size={32} />
                        </div>
                        <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-3">Migration Data Clean</h2>
                        <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                            Clean, standardize, and validate your data for system migrations. Includes AI-powered auto-cleaning, field rules, and SAP standard validations.
                        </p>
                    </button>

                    {/* Spend Analytics */}
                    <button 
                        onClick={() => onSelect('spend')}
                        className="group relative bg-white dark:bg-slate-900 rounded-2xl p-8 border-2 border-slate-200 dark:border-slate-800 hover:border-indigo-500 dark:hover:border-indigo-500 transition-all duration-300 hover:shadow-xl hover:-translate-y-1 text-left flex flex-col items-start"
                    >
                        <div className="w-16 h-16 bg-indigo-100 dark:bg-indigo-900/50 rounded-2xl flex items-center justify-center mb-6 text-indigo-600 dark:text-indigo-400 group-hover:scale-110 transition-transform duration-300">
                            <TrendingUp size={32} />
                        </div>
                        <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-3">Spend Analytics</h2>
                        <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                            Analyze procurement data, detect duplicate suppliers, and gain insights into your spend data.
                        </p>
                    </button>
                </div>
            </div>
        </div>
    );
};

export default SolutionSelector;
