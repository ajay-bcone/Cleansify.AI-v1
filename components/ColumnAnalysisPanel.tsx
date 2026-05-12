import React, { useEffect, useState } from 'react';

import {
    DataRow,
    ColumnStats,
    TransformationAction,
    ValidationRule
} from '../types';

import type { GeminiSuggestion } from '../types';

import {
    analyzeColumnApi,
    extractEntitiesApi,
    standardizeFormatApi
} from '../services/columnAnalysisApi';


// =========================================================
// ICONS
// =========================================================

const CloseIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24"
        viewBox="0 0 24 24" fill="none"
        stroke="currentColor" strokeWidth="2"
        strokeLinecap="round" strokeLinejoin="round">
        <line x1="18" y1="6" x2="6" y2="18"></line>
        <line x1="6" y1="6" x2="18" y2="18"></line>
    </svg>
);

const ZapIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20"
        viewBox="0 0 24 24" fill="none"
        stroke="currentColor" strokeWidth="2"
        strokeLinecap="round" strokeLinejoin="round"
        className="text-steel-600 dark:text-steel-400 mr-2">
        <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polygon>
    </svg>
);

const AlertIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16"
        viewBox="0 0 24 24" fill="none"
        stroke="currentColor" strokeWidth="2"
        strokeLinecap="round" strokeLinejoin="round"
        className="text-red-500 mr-2">
        <circle cx="12" cy="12" r="10"></circle>
        <line x1="12" y1="8" x2="12" y2="12"></line>
        <line x1="12" y1="16" x2="12.01" y2="16"></line>
    </svg>
);

const Spinner = () => (
    <svg
        className="animate-spin -ml-1 mr-3 h-5 w-5 text-slate-500"
        xmlns="http://www.w3.org/2000/svg"
        fill="none"
        viewBox="0 0 24 24"
    >
        <circle
            className="opacity-25"
            cx="12"
            cy="12"
            r="10"
            stroke="currentColor"
            strokeWidth="4"
        ></circle>

        <path
            className="opacity-75"
            fill="currentColor"
            d="M4 12a8 8 0 018-8V0
            C5.373 0 0 5.373 0 12h4zm2 5.291
            A7.962 7.962 0 014 12H0c0
            3.042 1.135 5.824 3 7.938l3-2.647z"
        ></path>
    </svg>
);


// =========================================================
// TYPES
// =========================================================

interface ColumnAnalysisPanelProps {
    onClose: () => void;
    column: string;
    data: DataRow[];

    onAddTransformation: (
        action: TransformationAction,
        description: string
    ) => void;

    onPreviewStart: (
        action: TransformationAction
    ) => void;

    onPreviewEnd: () => void;

    isAiEnabled: boolean;

    existingRule: ValidationRule;
}


// =========================================================
// COMPONENT
// =========================================================

const ColumnAnalysisPanel: React.FC<ColumnAnalysisPanelProps> = ({
    onClose,
    column,
    data,
    onAddTransformation,
    onPreviewStart,
    onPreviewEnd,
    isAiEnabled,
    existingRule
}) => {

    // =====================================================
    // STATES
    // =====================================================

    const [stats, setStats] = useState<ColumnStats | null>(null);

    const [violationsCount, setViolationsCount] = useState(0);

    const [qualityPercentage, setQualityPercentage] = useState(0);

    const [suggestions, setSuggestions] = useState<GeminiSuggestion[]>([]);

    const [isLoadingSuggestions, setIsLoadingSuggestions] = useState(false);

    const [showReplaceForm, setShowReplaceForm] = useState(false);

    const [replaceFind, setReplaceFind] = useState('');

    const [replaceWith, setReplaceWith] = useState('');

    const [useRegex, setUseRegex] = useState(false);

    const [showExtractForm, setShowExtractForm] = useState(false);

    const [extractDescription, setExtractDescription] = useState('');

    const [isExtracting, setIsExtracting] = useState(false);

    const [showFormatForm, setShowFormatForm] = useState(false);

    const [formatDescription, setFormatDescription] = useState('');

    const [isFormatting, setIsFormatting] = useState(false);


    // =====================================================
    // LOAD ANALYSIS
    // =====================================================

    useEffect(() => {

        const fetchAnalysis = async () => {

            if (!column || data.length === 0) {
                return;
            }

            setIsLoadingSuggestions(true);

            try {

                const result = await analyzeColumnApi(
                    column,
                    data,
                    existingRule,
                    isAiEnabled
                );

                setStats(result.stats);

                setViolationsCount(result.violationsCount);

                setQualityPercentage(result.qualityPercentage);

                setSuggestions(result.suggestions || []);

            } catch (err) {

                console.error(err);

            } finally {

                setIsLoadingSuggestions(false);

            }
        };

        fetchAnalysis();

    }, [
        column,
        data,
        existingRule,
        isAiEnabled
    ]);


    // =====================================================
    // LOADING
    // =====================================================

    if (!stats) {
        return (
            <div className="flex items-center justify-center h-full text-slate-500">
                <Spinner />
                <span className="ml-2">
                    Analyzing column...
                </span>
            </div>
        );
    }


    // =====================================================
    // TRANSFORMATION
    // =====================================================

    const handleTransformation = (
        action: TransformationAction,
        description: string
    ) => {

        onAddTransformation(
            action,
            description
        );
    };


    // =====================================================
    // REPLACE
    // =====================================================

    const handleReplaceSubmit = () => {

        if (!replaceFind) {

            alert("'Find' value cannot be empty.");

            return;
        }

        const action: TransformationAction = {
            type: 'REPLACE_VALUE',
            payload: {
                column,
                find: replaceFind,
                replace: replaceWith,
                useRegex,
                matchEntireCell: true
            }
        };

        const description =
            `Replace "${replaceFind}" with "${replaceWith}" in "${column}"`;

        handleTransformation(
            action,
            description
        );

        setShowReplaceForm(false);

        setReplaceFind('');

        setReplaceWith('');

        setUseRegex(false);
    };


    // =====================================================
    // EXTRACT
    // =====================================================

    const handleExtractSubmit = async () => {

        if (!extractDescription) return;

        setIsExtracting(true);

        try {

            const results = await extractEntitiesApi(
                column,
                data,
                extractDescription
            );

            if (results.length > 0) {

                const newColName = `${column}_extracted`;

                onAddTransformation(
                    {
                        type: 'ADD_COLUMN',
                        payload: {
                            columnName: newColName,
                            defaultValue: null
                        }
                    },
                    `Add column ${newColName}`
                );

                const fixes = results.map((r) => ({
                    column: newColName,
                    find: null,
                    replace: r.extractedValue,
                    rowIndex: r.rowIndex,
                    recordId: r.recordId
                }));

                onAddTransformation(
                    {
                        type: 'AUTO_CLEAN',
                        payload: fixes
                    },
                    `AI Extract: ${extractDescription}`
                );

            } else {

                alert("Could not extract any entities.");
            }

        } catch (e) {

            console.error(e);

            alert("Failed to extract entities.");

        } finally {

            setIsExtracting(false);

            setShowExtractForm(false);

            setExtractDescription('');
        }
    };


    // =====================================================
    // FORMAT
    // =====================================================

    const handleFormatSubmit = async () => {

        if (!formatDescription) return;

        setIsFormatting(true);

        try {

            const results = await standardizeFormatApi(
                column,
                data,
                formatDescription
            );

            if (results.length > 0) {

                const fixes = results.map((r) => ({
                    column,
                    find: null,
                    replace: r.formattedValue,
                    rowIndex: r.rowIndex,
                    recordId: r.recordId
                }));

                onAddTransformation(
                    {
                        type: 'AUTO_CLEAN',
                        payload: fixes
                    },
                    `AI Format: ${formatDescription}`
                );

            } else {

                alert("Could not format values.");
            }

        } catch (e) {

            console.error(e);

            alert("Failed to format values.");

        } finally {

            setIsFormatting(false);

            setShowFormatForm(false);

            setFormatDescription('');
        }
    };


    // =====================================================
    // AI SUGGESTIONS
    // =====================================================

    const getActionFromSuggestion = (
        suggestion: GeminiSuggestion
    ) => {

        const { type, params } = suggestion.action;

        let action: TransformationAction | null = null;

        let description = suggestion.title;

        switch (type.toUpperCase()) {

            case 'UPPERCASE':

                action = {
                    type: 'UPPERCASE',
                    payload: { column }
                };

                break;

            case 'LOWERCASE':

                action = {
                    type: 'LOWERCASE',
                    payload: { column }
                };

                break;

            case 'REMOVE_WHITESPACE':

                action = {
                    type: 'REMOVE_WHITESPACE',
                    payload: { column }
                };

                break;

            case 'REMOVE_SPECIAL_CHARS':

                action = {
                    type: 'REMOVE_SPECIAL_CHARS',
                    payload: { column }
                };

                break;

            case 'REMOVE_ROWS_WITH_MISSING':

                action = {
                    type: 'REMOVE_ROWS_WITH_MISSING',
                    payload: { column }
                };

                break;

            case 'DEDUPLICATE_ROWS':

                action = {
                    type: 'DEDUPLICATE_ROWS',
                    payload: {
                        columns: params?.columns || [column]
                    }
                };

                break;

            case 'REPLACE_VALUE':

                action = {
                    type: 'REPLACE_VALUE',
                    payload: {
                        column,
                        find: params?.find,
                        replace: params?.replace,
                        useRegex: params?.useRegex,
                        matchEntireCell: true
                    }
                };

                break;
        }

        return {
            action,
            description
        };
    };


    // =====================================================
    // BUTTON
    // =====================================================

    const TransformationButton = ({
        action,
        description,
        title,
        children
    }: any) => (

        <button
            title={title}

            onMouseEnter={() =>
                onPreviewStart(action)
            }

            onMouseLeave={() =>
                onPreviewEnd()
            }

            onClick={() =>
                handleTransformation(
                    action,
                    description
                )
            }

            className="
                p-2
                bg-slate-100
                dark:bg-slate-800
                rounded
                hover:bg-steel-100
                dark:hover:bg-steel-900/50
                hover:text-steel-800
                dark:hover:text-steel-200
                transition-colors
                duration-150
            "
        >
            {children}
        </button>
    );


    // =====================================================
    // UI
    // =====================================================

    return (

        <div className="flex flex-col h-full bg-white dark:bg-slate-900">

            {/* HEADER */}

            <header className="p-4 border-b dark:border-slate-700 flex justify-between items-center flex-shrink-0">

                <h2 className="text-lg font-semibold truncate text-slate-700 dark:text-slate-200">

                    Analysis:

                    <span className="font-mono text-steel-600 dark:text-steel-400 ml-2">
                        {column}
                    </span>

                </h2>

                <button
                    onClick={onClose}
                    className="p-2 rounded-full text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-700"
                >
                    <CloseIcon />
                </button>

            </header>


            {/* BODY */}

            <div className="flex-grow p-4 overflow-y-auto space-y-6">


                {/* QUALITY */}

                <div>

                    <h3 className="font-semibold mb-2 text-slate-600 dark:text-slate-300 flex justify-between items-center">

                        <span>Data Quality</span>

                        <span className={`text-xs font-bold ${qualityPercentage > 80 ? 'text-green-600' : 'text-orange-600'}`}>
                            {qualityPercentage.toFixed(1)}%
                        </span>

                    </h3>

                    <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-2.5 overflow-hidden">

                        <div
                            className={`h-2.5 transition-all duration-500 ${qualityPercentage > 80 ? 'bg-green-500' : 'bg-orange-500'}`}
                            style={{ width: `${qualityPercentage}%` }}
                        />

                    </div>

                </div>


                {/* VIOLATIONS */}

                {violationsCount > 0 && (

                    <div className="p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg flex items-start">

                        <AlertIcon />

                        <div>

                            <p className="text-xs font-bold text-red-700 dark:text-red-400">
                                Trust Rule Failures
                            </p>

                            <p className="text-xs text-red-600 dark:text-red-500">
                                {violationsCount} rows break validation rules.
                            </p>

                        </div>

                    </div>
                )}


                {/* STATS */}

                <div className="grid grid-cols-2 gap-4 text-xs text-slate-500">

                    <div className="p-2 bg-slate-50 dark:bg-slate-800 rounded">

                        <p className="uppercase font-bold text-[9px] mb-1">
                            Type
                        </p>

                        <p className="text-slate-800 dark:text-slate-200 font-medium capitalize">
                            {stats.dataType}
                        </p>

                    </div>

                    <div className="p-2 bg-slate-50 dark:bg-slate-800 rounded">

                        <p className="uppercase font-bold text-[9px] mb-1">
                            Unique
                        </p>

                        <p className="text-slate-800 dark:text-slate-200 font-medium">
                            {stats.unique}
                        </p>

                    </div>

                </div>


                {/* TRANSFORMATIONS */}

                <div>

                    <h3 className="font-semibold mb-3 text-slate-600 dark:text-slate-300 text-sm">
                        Common Transformations
                    </h3>

                    <div className="grid grid-cols-2 gap-2">

                        <TransformationButton
                            action={{
                                type: 'UPPERCASE',
                                payload: { column }
                            }}
                            description={`Uppercase "${column}"`}
                            title="Uppercase"
                        >
                            Uppercase
                        </TransformationButton>

                        <TransformationButton
                            action={{
                                type: 'LOWERCASE',
                                payload: { column }
                            }}
                            description={`Lowercase "${column}"`}
                            title="Lowercase"
                        >
                            Lowercase
                        </TransformationButton>

                        <TransformationButton
                            action={{
                                type: 'REMOVE_WHITESPACE',
                                payload: { column }
                            }}
                            description={`Trim "${column}"`}
                            title="Trim"
                        >
                            Trim Space
                        </TransformationButton>

                        <TransformationButton
                            action={{
                                type: 'REMOVE_SPECIAL_CHARS',
                                payload: { column }
                            }}
                            description={`Clean "${column}"`}
                            title="Clean"
                        >
                            Clean Symbols
                        </TransformationButton>

                    </div>

                </div>


                {/* FIND & REPLACE */}

                <div>

                    <button
                        onClick={() =>
                            setShowReplaceForm(!showReplaceForm)
                        }
                        className="w-full mt-2 p-2 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded text-xs font-medium"
                    >
                        {showReplaceForm
                            ? 'Hide Replace Tool'
                            : 'Find and Replace...'}
                    </button>

                    {showReplaceForm && (

                        <div className="p-3 border dark:border-slate-700 rounded-lg mt-2 bg-slate-50 dark:bg-slate-800/50 space-y-2">

                            <input
                                type="text"
                                placeholder="Find value..."
                                value={replaceFind}
                                onChange={(e) =>
                                    setReplaceFind(e.target.value)
                                }
                                className="w-full text-xs p-1.5 border rounded dark:bg-slate-900"
                            />

                            <input
                                type="text"
                                placeholder="Replace with..."
                                value={replaceWith}
                                onChange={(e) =>
                                    setReplaceWith(e.target.value)
                                }
                                className="w-full text-xs p-1.5 border rounded dark:bg-slate-900"
                            />

                            <button
                                onClick={handleReplaceSubmit}
                                className="px-3 py-1 bg-steel-600 text-white text-[10px] font-bold rounded"
                            >
                                Execute
                            </button>

                        </div>
                    )}

                </div>


                {/* AI POWER TOOLS */}

                {isAiEnabled && (

                    <div className="pt-4 border-t dark:border-slate-700">

                        <h3 className="font-semibold mb-3 text-slate-600 dark:text-slate-300 text-sm flex items-center">

                            <ZapIcon />

                            AI Power Tools

                        </h3>


                        {/* EXTRACT */}

                        <button
                            onClick={() =>
                                setShowExtractForm(!showExtractForm)
                            }
                            className="w-full p-2 bg-indigo-50 dark:bg-indigo-900/20 border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-400 rounded text-xs font-medium mb-2"
                        >
                            Smart Extract
                        </button>

                        {showExtractForm && (

                            <div className="space-y-2 mb-4">

                                <input
                                    type="text"
                                    placeholder="Email addresses / phone numbers..."
                                    value={extractDescription}
                                    onChange={(e) =>
                                        setExtractDescription(e.target.value)
                                    }
                                    className="w-full text-xs p-1.5 border rounded dark:bg-slate-900"
                                />

                                <button
                                    onClick={handleExtractSubmit}
                                    disabled={isExtracting}
                                    className="px-3 py-1 bg-indigo-600 text-white text-[10px] font-bold rounded"
                                >
                                    {isExtracting
                                        ? 'Extracting...'
                                        : 'Extract'}
                                </button>

                            </div>
                        )}


                        {/* FORMAT */}

                        <button
                            onClick={() =>
                                setShowFormatForm(!showFormatForm)
                            }
                            className="w-full p-2 bg-indigo-50 dark:bg-indigo-900/20 border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-400 rounded text-xs font-medium"
                        >
                            Smart Format
                        </button>

                        {showFormatForm && (

                            <div className="space-y-2 mt-2">

                                <input
                                    type="text"
                                    placeholder="YYYY-MM-DD / Title Case..."
                                    value={formatDescription}
                                    onChange={(e) =>
                                        setFormatDescription(e.target.value)
                                    }
                                    className="w-full text-xs p-1.5 border rounded dark:bg-slate-900"
                                />

                                <button
                                    onClick={handleFormatSubmit}
                                    disabled={isFormatting}
                                    className="px-3 py-1 bg-indigo-600 text-white text-[10px] font-bold rounded"
                                >
                                    {isFormatting
                                        ? 'Formatting...'
                                        : 'Format'}
                                </button>

                            </div>
                        )}

                    </div>
                )}


                {/* AI SUGGESTIONS */}

                <div className="pt-4 border-t dark:border-slate-700">

                    <h3 className="font-semibold mb-3 text-slate-600 dark:text-slate-300 text-sm flex items-center">

                        <ZapIcon />

                        AI Suggestions

                    </h3>

                    {!isAiEnabled ? (

                        <p className="text-xs text-slate-400 italic">
                            Enable AI Assistance to see suggestions.
                        </p>

                    ) : isLoadingSuggestions ? (

                        <div className="flex items-center gap-2 text-xs text-slate-400 py-4">
                            <Spinner />
                            Generating smart fixes...
                        </div>

                    ) : suggestions.length > 0 ? (

                        <div className="space-y-2">

                            {suggestions.map((s, i) => {

                                const { action, description } =
                                    getActionFromSuggestion(s);

                                if (!action) return null;

                                return (

                                    <div
                                        key={i}
                                        className="p-3 bg-steel-50 dark:bg-steel-900/30 border-l-2 border-steel-500 rounded text-xs"
                                    >

                                        <p className="font-bold text-steel-700 dark:text-steel-300">
                                            {s.title}
                                        </p>

                                        <p className="text-slate-500 mb-2">
                                            {s.description}
                                        </p>

                                        <button
                                            onClick={() =>
                                                onAddTransformation(
                                                    action,
                                                    description
                                                )
                                            }
                                            className="text-steel-600 font-bold hover:underline"
                                        >
                                            Apply Fix
                                        </button>

                                    </div>
                                );
                            })}

                        </div>

                    ) : (

                        <p className="text-xs text-slate-400 italic">
                            No suggestions found.
                        </p>
                    )}

                </div>

            </div>

        </div>
    );
};

export default ColumnAnalysisPanel;