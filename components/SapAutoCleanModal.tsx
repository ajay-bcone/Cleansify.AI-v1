import React, {
    useState
} from 'react';

import {
    DataRow
} from '../types';

import {
    analyzeSapAutoClean
} from '../services/sapAutoCleanApi';

import {
    X,
    Upload,
    Loader2,
    CheckCircle,
    CheckSquare,
    Square
} from 'lucide-react';

interface ProposedFix {
    rowIndex: number;
    recordId: string;
    column: string;
    originalValue: any;
    newValue: any;
    confidence: number;
    ruleApplied: string;
}

interface SapAutoCleanModalProps {
    isOpen: boolean;
    onClose: () => void;
    data: DataRow[];
    onApplyFixes: (
        fixes: ProposedFix[]
    ) => void;
}

const SapAutoCleanModal:
React.FC<SapAutoCleanModalProps> = ({
    isOpen,
    onClose,
    data,
    onApplyFixes
}) => {

    const [loading, setLoading] =
        useState(false);

    const [step, setStep] =
        useState(1);

    const [rulesFile, setRulesFile] =
        useState<File | null>(null);

    const [referenceFile,
        setReferenceFile] =
        useState<File | null>(null);

    const [proposedFixes,
        setProposedFixes] =
        useState<ProposedFix[]>([]);

    const [selectedFixes,
        setSelectedFixes] =
        useState<Set<string>>(
            new Set()
        );

    if (!isOpen) return null;

    const handleAnalyze = async () => {

        if (!rulesFile ||
            !referenceFile) {
            return;
        }

        try {

            setLoading(true);

            setStep(2);

            const response =
                await analyzeSapAutoClean(
                    data,
                    rulesFile,
                    referenceFile
                );

            const fixes =
                response.data.fixes;

            setProposedFixes(fixes);

            const initial =
                new Set<string>();

            fixes.forEach(
                (f: ProposedFix) => {

                initial.add(
                    `${f.rowIndex}-${f.column}-${f.ruleApplied}`
                );

            });

            setSelectedFixes(initial);

            setStep(3);

        } catch (err) {

            console.error(err);

            alert(
                'Error analyzing SAP data'
            );

            setStep(1);

        } finally {

            setLoading(false);
        }
    };

    const toggleFixSelection =
    (key: string) => {

        const updated =
            new Set(selectedFixes);

        if (updated.has(key)) {
            updated.delete(key);
        } else {
            updated.add(key);
        }

        setSelectedFixes(updated);
    };

    const handleApply = () => {

        const fixes =
            proposedFixes.filter(
                fix =>
                    selectedFixes.has(
                        `${fix.rowIndex}-${fix.column}-${fix.ruleApplied}`
                    )
            );

        onApplyFixes(fixes);

        onClose();
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm">

            <div className="bg-white dark:bg-slate-900 rounded-xl shadow-2xl w-full max-w-6xl max-h-[90vh] overflow-hidden flex flex-col">

                {/* Header */}

                <div className="flex items-center justify-between px-6 py-4 border-b">

                    <div>

                        <h2 className="text-xl font-bold">
                            SAP Auto Clean
                        </h2>

                        <p className="text-sm text-slate-500">
                            Upload rules and reference data
                        </p>

                    </div>

                    <button
                        onClick={onClose}
                    >
                        <X />
                    </button>

                </div>

                {/* Content */}

                <div className="flex-1 overflow-y-auto p-6">

                    {step === 1 && (

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

                            {/* Rules */}

                            <label className="border-2 border-dashed rounded-xl p-8 cursor-pointer flex flex-col items-center">

                                <Upload className="mb-3" />

                                <span>
                                    {
                                        rulesFile
                                        ? rulesFile.name
                                        : 'Upload Rules File'
                                    }
                                </span>

                                <input
                                    type="file"
                                    accept=".xlsx,.xls,.csv"
                                    className="hidden"
                                    onChange={(e) => {

                                        const file =
                                            e.target.files?.[0];

                                        if (file) {
                                            setRulesFile(file);
                                        }
                                    }}
                                />

                            </label>

                            {/* Reference */}

                            <label className="border-2 border-dashed rounded-xl p-8 cursor-pointer flex flex-col items-center">

                                <Upload className="mb-3" />

                                <span>
                                    {
                                        referenceFile
                                        ? referenceFile.name
                                        : 'Upload Reference File'
                                    }
                                </span>

                                <input
                                    type="file"
                                    accept=".xlsx,.xls,.csv"
                                    className="hidden"
                                    onChange={(e) => {

                                        const file =
                                            e.target.files?.[0];

                                        if (file) {
                                            setReferenceFile(file);
                                        }
                                    }}
                                />

                            </label>

                        </div>
                    )}

                    {step === 2 && (

                        <div className="flex flex-col items-center justify-center py-24">

                            <Loader2
                                className="animate-spin mb-4"
                                size={48}
                            />

                            <h3 className="text-xl font-bold">
                                Analyzing SAP Data
                            </h3>

                        </div>
                    )}

                    {step === 3 && (

                        <div>

                            <div className="mb-6">

                                <h3 className="text-lg font-bold">
                                    Proposed Fixes
                                </h3>

                                <p className="text-sm text-slate-500">
                                    {proposedFixes.length} fixes found
                                </p>

                            </div>

                            <div className="overflow-auto border rounded-xl">

                                <table className="min-w-full text-sm">

                                    <thead className="bg-slate-100">

                                        <tr>

                                            <th className="px-4 py-3"></th>

                                            <th className="px-4 py-3 text-left">
                                                Column
                                            </th>

                                            <th className="px-4 py-3 text-left">
                                                Original
                                            </th>

                                            <th className="px-4 py-3 text-left">
                                                New
                                            </th>

                                            <th className="px-4 py-3 text-left">
                                                Rule
                                            </th>

                                            <th className="px-4 py-3 text-left">
                                                Confidence
                                            </th>

                                        </tr>

                                    </thead>

                                    <tbody>

                                        {proposedFixes.map(
                                            (fix) => {

                                            const key =
                                                `${fix.rowIndex}-${fix.column}-${fix.ruleApplied}`;

                                            const selected =
                                                selectedFixes.has(key);

                                            return (

                                                <tr
                                                    key={key}
                                                    onClick={() =>
                                                        toggleFixSelection(key)
                                                    }
                                                    className="border-t hover:bg-slate-50 cursor-pointer"
                                                >

                                                    <td className="px-4 py-3">

                                                        {selected
                                                            ? <CheckSquare className="text-blue-600" size={18} />
                                                            : <Square className="text-slate-400" size={18} />
                                                        }

                                                    </td>

                                                    <td className="px-4 py-3">
                                                        {fix.column}
                                                    </td>

                                                    <td className="px-4 py-3 text-red-500">
                                                        {String(fix.originalValue)}
                                                    </td>

                                                    <td className="px-4 py-3 text-green-600">
                                                        {String(fix.newValue)}
                                                    </td>

                                                    <td className="px-4 py-3">
                                                        {fix.ruleApplied}
                                                    </td>

                                                    <td className="px-4 py-3">
                                                        {fix.confidence}%
                                                    </td>

                                                </tr>
                                            );
                                        })}

                                    </tbody>

                                </table>

                            </div>

                        </div>
                    )}

                </div>

                {/* Footer */}

                <div className="px-6 py-4 border-t flex justify-end gap-3">

                    <button
                        onClick={onClose}
                        className="px-4 py-2 rounded-lg border"
                    >
                        Cancel
                    </button>

                    {step === 1 && (

                        <button
                            onClick={handleAnalyze}
                            disabled={
                                !rulesFile ||
                                !referenceFile ||
                                loading
                            }
                            className="px-6 py-2 bg-blue-600 text-white rounded-lg"
                        >
                            Analyze
                        </button>
                    )}

                    {step === 3 && (

                        <button
                            onClick={handleApply}
                            className="px-6 py-2 bg-green-600 text-white rounded-lg flex items-center gap-2"
                        >
                            <CheckCircle size={18} />
                            Apply Fixes
                        </button>
                    )}

                </div>

            </div>

        </div>
    );
};

export default SapAutoCleanModal;