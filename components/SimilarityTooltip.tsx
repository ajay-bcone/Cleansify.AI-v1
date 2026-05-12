
import React from 'react';
import { ScoreBreakdown } from '../types';

interface SimilarityTooltipProps {
    breakdown: ScoreBreakdown;
    x: number;
    y: number;
    onClose: () => void;
}

const ProgressBar = ({ label, score }: { label: string, score: number }) => (
    <div>
        <div className="flex justify-between text-[10px] mb-1">
            <span className="font-bold text-slate-500 uppercase tracking-tighter">{label}</span>
            <span className="font-mono text-steel-600">{(score * 100).toFixed(0)}%</span>
        </div>
        <div className="w-full bg-slate-100 dark:bg-slate-700 rounded-full h-1.5 border dark:border-slate-800">
            <div 
                className={`h-full rounded-full transition-all duration-500 ${score >= 0.9 ? 'bg-green-500' : score >= 0.7 ? 'bg-amber-400' : 'bg-slate-400'}`} 
                style={{ width: `${score * 100}%` }}
            ></div>
        </div>
    </div>
);


const SimilarityTooltip: React.FC<SimilarityTooltipProps> = ({ breakdown, x, y, onClose }) => {
    return (
        <div 
            className="fixed inset-0 z-[100]"
            onClick={onClose}
        >
            <div 
                className="absolute bg-white dark:bg-slate-900 rounded-2xl shadow-[0_20px_50px_rgba(0,0,0,0.3)] p-5 w-72 border border-slate-200 dark:border-slate-800 z-[110] animate-scale-in"
                style={{ left: x, top: y }}
                onClick={e => e.stopPropagation()}
            >
                <div className="flex items-center gap-2 mb-4">
                    <div className="p-1.5 bg-steel-50 dark:bg-steel-900/40 rounded text-steel-600">
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
                    </div>
                    <h4 className="font-bold text-slate-800 dark:text-slate-100">Match Evidence</h4>
                </div>
                
                <div className="space-y-4">
                    <ProgressBar label="Vendor Name" score={breakdown.name} />
                    <ProgressBar label="Address Components" score={breakdown.address} />
                    {breakdown.tax_id > 0 && <ProgressBar label="Tax ID / GST" score={breakdown.tax_id} />}
                    {(breakdown.bank_account !== undefined && breakdown.bank_account > 0) && <ProgressBar label="Bank Account" score={breakdown.bank_account} />}
                    {(breakdown.vendor_id !== undefined && breakdown.vendor_id > 0) && <ProgressBar label="Vendor ID" score={breakdown.vendor_id} />}
                </div>

                <div className="mt-5 pt-3 border-t dark:border-slate-800">
                    <p className="text-[10px] text-slate-400 font-medium italic">Confidence is based on weighted comparison of mapped fields.</p>
                </div>
            </div>
        </div>
    );
};

export default SimilarityTooltip;
