import React, { useState, useEffect } from 'react';

import { DataRow, TransformationAction } from '../types';

import { previewFindReplace } from '../services/findReplaceApi';

interface FindReplaceModalProps {
    isOpen: boolean;
    onClose: () => void;
    data: DataRow[];
    headers: string[];
    onApply: (
        action: TransformationAction,
        description: string
    ) => void;
    initialColumn?: string | null;
    initialValue?: string | null;
}

const CloseIcon = () => (
    <svg
        xmlns="http://www.w3.org/2000/svg"
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
    >
        <line x1="18" y1="6" x2="6" y2="18"></line>
        <line x1="6" y1="6" x2="18" y2="18"></line>
    </svg>
);

const SearchIcon = () => (
    <svg
        xmlns="http://www.w3.org/2000/svg"
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="text-slate-400"
    >
        <circle cx="11" cy="11" r="8"></circle>
        <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
    </svg>
);

const FindReplaceModal: React.FC<FindReplaceModalProps> = ({
    isOpen,
    onClose,
    data,
    headers,
    onApply,
    initialColumn,
    initialValue
}) => {

    const [findText, setFindText] = useState('');

    const [replaceText, setReplaceText] = useState('');

    const [selectedColumn, setSelectedColumn] =
        useState<string>(initialColumn || 'ALL_COLUMNS');

    const [useRegex, setUseRegex] = useState(false);

    const [caseSensitive, setCaseSensitive] =
        useState(false);

    const [wholeWord, setWholeWord] =
        useState(false);

    const [matchEntireCell, setMatchEntireCell] =
        useState(true);

    const [matchCount, setMatchCount] =
        useState(0);

    const [warnings, setWarnings] =
        useState<string[]>([]);

    const [preview, setPreview] =
        useState<any[]>([]);

    const [loadingPreview, setLoadingPreview] =
        useState(false);

    useEffect(() => {

        if (isOpen) {

            if (initialColumn) {
                setSelectedColumn(initialColumn);
            }

            if (
                initialValue !== undefined &&
                initialValue !== null
            ) {
                setFindText(initialValue);
            }
        }

    }, [isOpen, initialColumn, initialValue]);

    useEffect(() => {

        const fetchPreview = async () => {

            if (!findText || data.length === 0) {

                setMatchCount(0);

                setWarnings([]);

                setPreview([]);

                return;
            }

            try {

                setLoadingPreview(true);

                const response =
                    await previewFindReplace({

                        data,
                        headers,

                        find_text: findText,

                        replace_text: replaceText,

                        selected_column: selectedColumn,

                        use_regex: useRegex,

                        case_sensitive: caseSensitive,

                        whole_word: wholeWord,

                        match_entire_cell:
                            matchEntireCell
                    });

                setMatchCount(
                    response.matchCount || 0
                );

                setWarnings(
                    response.warnings || []
                );

                setPreview(
                    response.preview || []
                );

            } catch (error) {

                console.error(
                    'Preview API Error:',
                    error
                );

            } finally {

                setLoadingPreview(false);
            }
        };

        fetchPreview();

    }, [
        findText,
        replaceText,
        selectedColumn,
        useRegex,
        caseSensitive,
        wholeWord,
        matchEntireCell,
        data,
        headers
    ]);

    if (!isOpen) return null;

    const handleExecute = () => {

        if (!findText) return;

        const column =
            selectedColumn === 'ALL_COLUMNS'
                ? headers
                : selectedColumn;

        const action: TransformationAction = {

            type: 'REPLACE_VALUE',

            payload: {

                column,

                find: findText,

                replace: replaceText,

                useRegex,

                caseSensitive,

                wholeWord,

                matchEntireCell
            }
        };

        const scopeDesc =
            selectedColumn === 'ALL_COLUMNS'
                ? 'across all columns'
                : `in "${selectedColumn}"`;

        const precisionDesc =
            matchEntireCell
                ? ' (Exact match only)'
                : ' (Substring search)';

        onApply(
            action,
            `Replace "${findText}" with "${replaceText}" ${scopeDesc}${precisionDesc}`
        );

        onClose();
    };

    return (

        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex justify-center items-center z-[70] p-4">

            <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl w-full max-w-2xl flex flex-col animate-scale-in border dark:border-slate-800">

                {/* HEADER */}
                <header className="p-5 border-b dark:border-slate-800 flex justify-between items-center">

                    <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">

                        <SearchIcon />

                        Find & Replace

                    </h2>

                    <button
                        onClick={onClose}
                        className="p-2 rounded-full text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                    >
                        <CloseIcon />
                    </button>

                </header>

                {/* BODY */}
                <main className="p-6 space-y-6 overflow-y-auto max-h-[80vh]">

                    {/* SEARCH SCOPE */}
                    <div>

                        <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">

                            Search Scope

                        </label>

                        <select
                            value={selectedColumn}
                            onChange={(e) =>
                                setSelectedColumn(
                                    e.target.value
                                )
                            }
                            className="w-full text-sm border-slate-300 dark:border-slate-700 rounded-xl p-3 bg-slate-50 dark:bg-slate-800"
                        >

                            <option value="ALL_COLUMNS">

                                Global (All Columns)

                            </option>

                            {headers.map((h) => (

                                <option
                                    key={h}
                                    value={h}
                                >
                                    {h}
                                </option>

                            ))}

                        </select>

                    </div>

                    {/* FIND */}
                    <div>

                        <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">

                            Find

                        </label>

                        <input
                            type="text"
                            value={findText}
                            onChange={(e) =>
                                setFindText(
                                    e.target.value
                                )
                            }
                            placeholder="Value to find..."
                            className="w-full text-sm border-slate-300 dark:border-slate-700 rounded-xl p-3 bg-slate-50 dark:bg-slate-800"
                        />

                    </div>

                    {/* REPLACE */}
                    <div>

                        <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">

                            Replace With

                        </label>

                        <input
                            type="text"
                            value={replaceText}
                            onChange={(e) =>
                                setReplaceText(
                                    e.target.value
                                )
                            }
                            placeholder="New value..."
                            className="w-full text-sm border-slate-300 dark:border-slate-700 rounded-xl p-3 bg-slate-50 dark:bg-slate-800"
                        />

                    </div>

                    {/* OPTIONS */}
                    <div className="grid grid-cols-2 gap-4">

                        <label className="flex items-center gap-2 text-sm">

                            <input
                                type="checkbox"
                                checked={matchEntireCell}
                                onChange={(e) =>
                                    setMatchEntireCell(
                                        e.target.checked
                                    )
                                }
                            />

                            Match Entire Cell

                        </label>

                        <label className="flex items-center gap-2 text-sm">

                            <input
                                type="checkbox"
                                checked={caseSensitive}
                                onChange={(e) =>
                                    setCaseSensitive(
                                        e.target.checked
                                    )
                                }
                            />

                            Match Case

                        </label>

                        <label className="flex items-center gap-2 text-sm">

                            <input
                                type="checkbox"
                                checked={wholeWord}
                                disabled={matchEntireCell}
                                onChange={(e) =>
                                    setWholeWord(
                                        e.target.checked
                                    )
                                }
                            />

                            Whole Words Only

                        </label>

                        <label className="flex items-center gap-2 text-sm">

                            <input
                                type="checkbox"
                                checked={useRegex}
                                onChange={(e) =>
                                    setUseRegex(
                                        e.target.checked
                                    )
                                }
                            />

                            Use Regex

                        </label>

                    </div>

                    {/* WARNINGS */}
                    {warnings.length > 0 && (

                        <div className="space-y-2">

                            {warnings.map(
                                (
                                    warning,
                                    index
                                ) => (

                                    <div
                                        key={index}
                                        className="
                                            p-3
                                            rounded-xl
                                            border
                                            border-amber-200
                                            bg-amber-50
                                            dark:bg-amber-900/20
                                            dark:border-amber-800
                                        "
                                    >

                                        <p className="text-xs text-amber-700 dark:text-amber-300">

                                            {warning}

                                        </p>

                                    </div>

                                )
                            )}

                        </div>

                    )}

                    {/* MATCH COUNT */}
                    <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-xl border dark:border-slate-800 flex items-center justify-between">

                        <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">

                            Potential Changes

                        </span>

                        <span className="text-lg font-black text-steel-600">

                            {loadingPreview
                                ? '...'
                                : matchCount}

                        </span>

                    </div>

                    {/* PREVIEW */}
                    {preview.length > 0 && (

                        <div>

                            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">

                                Preview

                            </h3>

                            <div className="max-h-56 overflow-auto space-y-3">

                                {preview.map(
                                    (
                                        item,
                                        index
                                    ) => (

                                        <div
                                            key={index}
                                            className="
                                                p-3
                                                rounded-xl
                                                border
                                                bg-slate-50
                                                dark:bg-slate-800
                                                dark:border-slate-700
                                            "
                                        >

                                            <p className="text-xs font-bold text-slate-500 mb-1">

                                                {item.column}

                                            </p>

                                            <p className="text-xs text-red-500 break-all">

                                                {item.old_value}

                                            </p>

                                            <p className="text-xs text-green-500 break-all mt-1">

                                                {item.new_value}

                                            </p>

                                        </div>

                                    )
                                )}

                            </div>

                        </div>

                    )}

                </main>

                {/* FOOTER */}
                <footer className="p-5 border-t dark:border-slate-800 flex justify-end gap-3 bg-slate-50 dark:bg-slate-900 rounded-b-2xl">

                    <button
                        onClick={onClose}
                        className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-lg"
                    >

                        Cancel

                    </button>

                    <button
                        onClick={handleExecute}
                        disabled={!findText || matchCount <= 0}
                        className="
                            px-6
                            py-2
                            bg-steel-600
                            text-white
                            font-bold
                            text-sm
                            rounded-xl
                            hover:bg-steel-700
                            disabled:opacity-30
                        "
                    >

                        Replace All

                    </button>

                </footer>

            </div>

        </div>
    );
};

export default FindReplaceModal;