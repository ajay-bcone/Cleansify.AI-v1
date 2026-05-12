
import React, { useState, useEffect } from 'react';

interface AICommandBarProps {
    onCommandSubmit: (command: string) => void;
    isLoading: boolean;
    isRateLimited?: boolean;
}

const ZapIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-indigo-500 dark:text-indigo-400">
      <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polygon>
    </svg>
);

const Spinner = () => (
    <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
    </svg>
);

const DEFAULT_SUGGESTIONS = [
    "Uppercase all names",
    "Standardize USPS abbreviations in address",
    "Find duplicate suppliers (75% match)",
    "Remove special characters from address",
    "Multiply price by quantity to create Total",
    "Extract email domains into a new column",
    "Drop rows with missing values"
];

const AICommandBar: React.FC<AICommandBarProps> = ({ onCommandSubmit, isLoading, isRateLimited }) => {
    const [command, setCommand] = useState('');
    const [localCoolDown, setLocalCoolDown] = useState(0);
    const [suggestions, setSuggestions] = useState(DEFAULT_SUGGESTIONS);

    useEffect(() => {
        if (isRateLimited) {
            setLocalCoolDown(30);
        }
    }, [isRateLimited]);

    useEffect(() => {
        if (localCoolDown > 0) {
            const timer = setTimeout(() => setLocalCoolDown(localCoolDown - 1), 1000);
            return () => clearTimeout(timer);
        }
    }, [localCoolDown]);

    const handleSubmit = (e?: React.FormEvent, overrideCommand?: string) => {
        if (e) e.preventDefault();
        const cmdToSubmit = overrideCommand || command;
        if (cmdToSubmit.trim() && !isLoading && localCoolDown === 0) {
            onCommandSubmit(cmdToSubmit);
            setCommand('');
        }
    };

    return (
        <div className="w-full mb-6">
            <form onSubmit={handleSubmit} className="relative group">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <ZapIcon />
                </div>
                <input
                    type="text"
                    value={command}
                    onChange={(e) => setCommand(e.target.value)}
                    disabled={isLoading || localCoolDown > 0}
                    placeholder={localCoolDown > 0 ? `AI is cooling down (${localCoolDown}s)...` : "Ask AI to transform your data... (e.g., 'Extract zip codes from Address')"}
                    className={`w-full pl-12 pr-32 py-4 text-base border-2 rounded-xl shadow-sm focus:ring-4 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all bg-white dark:bg-slate-800 ${
                        localCoolDown > 0 ? 'border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-900/10' : 'border-slate-200 dark:border-slate-700 hover:border-indigo-300 dark:hover:border-indigo-700'
                    }`}
                />
                <button
                    type="submit"
                    disabled={isLoading || !command.trim() || localCoolDown > 0}
                    className={`absolute inset-y-0 right-0 m-2 px-6 py-2 text-white rounded-lg text-sm font-bold flex items-center justify-center transition-all shadow-sm ${
                        localCoolDown > 0 ? 'bg-amber-500 cursor-not-allowed' : 'bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 dark:disabled:bg-slate-700 disabled:text-slate-500 disabled:cursor-not-allowed disabled:shadow-none hover:shadow-md'
                    }`}
                >
                    {isLoading ? <Spinner /> : localCoolDown > 0 ? `${localCoolDown}s` : 'Generate'}
                </button>
            </form>
            
            <div className="mt-3 flex flex-wrap gap-2 items-center px-1">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider mr-1">Suggestions:</span>
                {suggestions.map((suggestion, idx) => (
                    <div key={idx} className="flex items-center bg-slate-100 hover:bg-indigo-50 text-slate-600 hover:text-indigo-700 dark:bg-slate-800 dark:hover:bg-indigo-900/30 dark:text-slate-300 dark:hover:text-indigo-300 rounded-full transition-colors border border-slate-200 dark:border-slate-700 hover:border-indigo-200 dark:hover:border-indigo-800">
                        <button
                            onClick={() => handleSubmit(undefined, suggestion)}
                            disabled={isLoading || localCoolDown > 0}
                            className="text-xs px-3 py-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {suggestion}
                        </button>
                        <button 
                            onClick={(e) => { e.stopPropagation(); setSuggestions(s => s.filter((_, i) => i !== idx)); }}
                            className="pr-2 pl-1 py-1.5 text-slate-400 hover:text-red-500 disabled:opacity-50"
                            disabled={isLoading || localCoolDown > 0}
                            title="Remove suggestion"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
                        </button>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default AICommandBar;
