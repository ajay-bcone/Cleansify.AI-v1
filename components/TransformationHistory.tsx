import React from 'react';
import { Transformation } from '../types';

interface TransformationHistoryProps {
    transformations: Transformation[];
    onRemoveTransformation: (id: string) => void;
}

const TrashIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 6h18" />
        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
    </svg>
);

const TransformationHistory: React.FC<TransformationHistoryProps> = ({ transformations, onRemoveTransformation }) => {
    return (
        <div>
            <h2 className="text-lg font-semibold mb-4 text-slate-700 dark:text-slate-200">Transformation Recipe</h2>
            {transformations.length === 0 ? (
                <div className="text-sm text-slate-500 dark:text-slate-400 p-4 border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-lg text-center">No transformations applied yet.</div>
            ) : (
                <ol className="space-y-2">
                    {transformations.map((t, index) => (
                        <li key={t.id} className="flex items-center justify-between p-3 bg-slate-100 dark:bg-slate-800 rounded-md text-sm shadow-sm">
                            <div className="flex items-center overflow-hidden">
                                <span className="text-slate-500 dark:text-slate-400 mr-3 font-mono text-xs">{index + 1}.</span>
                                <span className="text-slate-800 dark:text-slate-200 truncate" title={t.description}>{t.description}</span>
                            </div>
                            <button
                                onClick={() => onRemoveTransformation(t.id)}
                                className="text-slate-400 hover:text-red-500 dark:hover:text-red-400 transition-colors p-1 rounded-full hover:bg-red-100 dark:hover:bg-red-900/50 flex-shrink-0 ml-2"
                                title="Remove this step"
                            >
                                <TrashIcon />
                            </button>
                        </li>
                    ))}
                </ol>
            )}
        </div>
    );
};

export default TransformationHistory;