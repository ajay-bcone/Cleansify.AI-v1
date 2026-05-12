
import React, { useState, useMemo } from 'react';
import { JoinType } from '../types';

interface JoinModalProps {
    isOpen: boolean;
    onClose: () => void;
    dataSets: { id: string, name: string, headers: string[] }[];
    onJoin: (leftId: string, rightId: string, leftKey: string, rightKey: string, joinType: JoinType) => void;
}

const CloseIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line>
    </svg>
);

const joinTypes: { type: JoinType, label: string, description: string }[] = [
    { type: 'inner', label: 'Inner Join', description: 'Matching values in both.' },
    { type: 'left', label: 'Left Join', description: 'All from Left, matched from Right.' },
    { type: 'right', label: 'Right Join', description: 'All from Right, matched from Left.' },
    { type: 'full', label: 'Full Outer', description: 'All rows from both tables.' },
];

const JoinModal: React.FC<JoinModalProps> = ({ isOpen, onClose, dataSets, onJoin }) => {
    const [leftId, setLeftId] = useState(dataSets[0]?.id || '');
    const [rightId, setRightId] = useState(dataSets[1]?.id || '');
    const [leftKey, setLeftKey] = useState('');
    const [rightKey, setRightKey] = useState('');
    const [joinType, setJoinType] = useState<JoinType>('inner');

    const leftHeaders = useMemo(() => dataSets.find(d => d.id === leftId)?.headers || [], [dataSets, leftId]);
    const rightHeaders = useMemo(() => dataSets.find(d => d.id === rightId)?.headers || [], [dataSets, rightId]);

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 flex justify-center items-center z-50 p-4">
            <div className="bg-white dark:bg-slate-900 rounded-lg shadow-2xl w-full max-w-2xl flex flex-col animate-scale-in">
                <header className="p-4 border-b dark:border-slate-700 flex justify-between items-center">
                    <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-100">Join Tables</h2>
                    <button onClick={onClose} className="p-2 rounded-full text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-700"><CloseIcon /></button>
                </header>
                <main className="p-6 space-y-6">
                    <div className="grid grid-cols-2 gap-6">
                        <div className="space-y-4">
                            <div>
                                <label className="block text-xs font-bold text-slate-500 uppercase">Left Source</label>
                                <select value={leftId} onChange={e => setLeftId(e.target.value)} className="mt-1 block w-full pl-3 pr-10 py-2 border-slate-300 dark:border-slate-600 rounded-md bg-white dark:bg-slate-800">
                                    {dataSets.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                                </select>
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-slate-500 uppercase">Left Key</label>
                                <select value={leftKey} onChange={e => setLeftKey(e.target.value)} className="mt-1 block w-full pl-3 pr-10 py-2 border-slate-300 dark:border-slate-600 rounded-md bg-white dark:bg-slate-800">
                                    <option value="">-- Choose Key --</option>
                                    {leftHeaders.map(h => <option key={h} value={h}>{h}</option>)}
                                </select>
                            </div>
                        </div>
                        <div className="space-y-4">
                            <div>
                                <label className="block text-xs font-bold text-slate-500 uppercase">Right Source</label>
                                <select value={rightId} onChange={e => setRightId(e.target.value)} className="mt-1 block w-full pl-3 pr-10 py-2 border-slate-300 dark:border-slate-600 rounded-md bg-white dark:bg-slate-800">
                                    {dataSets.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                                </select>
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-slate-500 uppercase">Right Key</label>
                                <select value={rightKey} onChange={e => setRightKey(e.target.value)} className="mt-1 block w-full pl-3 pr-10 py-2 border-slate-300 dark:border-slate-600 rounded-md bg-white dark:bg-slate-800">
                                    <option value="">-- Choose Key --</option>
                                    {rightHeaders.map(h => <option key={h} value={h}>{h}</option>)}
                                </select>
                            </div>
                        </div>
                    </div>
                    <div>
                        <h3 className="text-lg font-medium mb-3 text-slate-700 dark:text-slate-200">Join Type</h3>
                        <div className="grid grid-cols-2 gap-2">
                           {joinTypes.map(({ type, label, description }) => (
                                <button key={type} onClick={() => setJoinType(type)} className={`p-3 border rounded-lg text-left transition-all ${joinType === type ? 'bg-steel-50 dark:bg-steel-900/50 border-steel-500 ring-1 ring-steel-500' : 'hover:bg-slate-50 dark:hover:bg-slate-800 border-slate-300 dark:border-slate-600'}`}>
                                    <p className="text-sm font-bold text-slate-800 dark:text-slate-200">{label}</p>
                                    <p className="text-xs text-slate-500">{description}</p>
                                </button>
                           ))}
                        </div>
                    </div>
                </main>
                 <footer className="p-4 bg-slate-50 dark:bg-slate-800/50 border-t dark:border-slate-700 flex justify-end gap-3">
                    <button onClick={onClose} className="px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-md hover:bg-slate-50">Cancel</button>
                    <button onClick={() => leftKey && rightKey && onJoin(leftId, rightId, leftKey, rightKey, joinType)} disabled={!leftKey || !rightKey} className="px-4 py-2 text-sm font-medium text-white bg-steel-600 rounded-md hover:bg-steel-700 disabled:opacity-50">Apply Join</button>
                </footer>
            </div>
        </div>
    );
};

export default JoinModal;
