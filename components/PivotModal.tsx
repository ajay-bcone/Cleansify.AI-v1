import React, {
    useEffect,
    useState,
    useMemo,
    useRef
} from 'react';

import {
    AggregationType,
    PivotValue,
    DataRow
} from '../types';

import { fetchPivotPreview } from '../services/pivotApi';

interface PivotModalProps {
    isOpen: boolean;
    onClose: () => void;
    headers: string[];
    onPivot: (
        rows: string[],
        columns: string[],
        values: PivotValue[]
    ) => void;
    data: DataRow[];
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

const DragIcon = () => (
    <svg
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="mr-2 text-slate-400 cursor-grab"
    >
        <circle cx="9" cy="12" r="1"></circle>
        <circle cx="9" cy="5" r="1"></circle>
        <circle cx="9" cy="19" r="1"></circle>
        <circle cx="15" cy="12" r="1"></circle>
        <circle cx="15" cy="5" r="1"></circle>
        <circle cx="15" cy="19" r="1"></circle>
    </svg>
);

const TrashIcon = () => (
    <svg
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="text-red-400 hover:text-red-600"
    >
        <polyline points="3 6 5 6 21 6"></polyline>
        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
    </svg>
);

const FilterIcon = () => (
    <svg
        width="12"
        height="12"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="text-slate-500"
    >
        <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"></polygon>
    </svg>
);

type ZoneType =
    | 'available'
    | 'rows'
    | 'columns'
    | 'values'
    | 'filters';

const PivotModal: React.FC<PivotModalProps> = ({
    isOpen,
    onClose,
    headers,
    onPivot,
    data
}) => {

    const [available, setAvailable] =
        useState<string[]>([]);

    const [rows, setRows] =
        useState<string[]>([]);

    const [columns, setColumns] =
        useState<string[]>([]);

    const [values, setValues] =
        useState<PivotValue[]>([]);

    const [filterFields, setFilterFields] =
        useState<string[]>([]);

    const [activeFilters, setActiveFilters] =
        useState<Record<string, string[]>>({});

    const [openFilterMenu, setOpenFilterMenu] =
        useState<string | null>(null);

    const [tempSelectedValues, setTempSelectedValues] =
        useState<string[]>([]);

    const [pivotRaw, setPivotRaw] =
        useState<any[]>([]);

    const [isLoadingPreview, setIsLoadingPreview] =
        useState(false);

    const [sortConfig, setSortConfig] =
        useState<{
            key: string;
            direction: 'asc' | 'desc';
        } | null>(null);

    const filterMenuRef =
        useRef<HTMLDivElement>(null);

    useEffect(() => {

        if (isOpen) {

            setAvailable([...headers]);

            setRows([]);

            setColumns([]);

            setValues([]);

            setFilterFields([]);

            setActiveFilters({});

            setSortConfig(null);

            setPivotRaw([]);
        }

    }, [isOpen, headers]);

    useEffect(() => {

        const handleClickOutside = (
            event: MouseEvent
        ) => {

            if (
                filterMenuRef.current &&
                !filterMenuRef.current.contains(
                    event.target as Node
                )
            ) {
                setOpenFilterMenu(null);
            }
        };

        document.addEventListener(
            'mousedown',
            handleClickOutside
        );

        return () => {

            document.removeEventListener(
                'mousedown',
                handleClickOutside
            );
        };

    }, []);

    const filteredSourceData = useMemo(() => {

        if (filterFields.length === 0) {
            return data;
        }

        return data.filter(row => {

            return filterFields.every(field => {

                const selected =
                    activeFilters[field];

                if (!selected) {
                    return true;
                }

                const val = String(
                    row[field] ?? '(Blank)'
                );

                return selected.includes(val);

            });

        });

    }, [
        data,
        filterFields,
        activeFilters
    ]);

    useEffect(() => {

        const loadPreview = async () => {

            if (!isOpen) return;

            if (
                rows.length === 0 &&
                columns.length === 0 &&
                values.length === 0
            ) {

                setPivotRaw([]);
                return;
            }

            try {

                setIsLoadingPreview(true);

                const result =
                    await fetchPivotPreview({

                        data: filteredSourceData,

                        rows,

                        columns,

                        values,

                        filters: activeFilters,

                        sort_config: sortConfig
                    });

                setPivotRaw(result);

            } catch (error) {

                console.error(
                    'Pivot preview failed',
                    error
                );

                setPivotRaw([]);

            } finally {

                setIsLoadingPreview(false);
            }
        };

        loadPreview();

    }, [
        filteredSourceData,
        rows,
        columns,
        values,
        activeFilters,
        sortConfig,
        isOpen
    ]);

    const previewHeaders = useMemo(() => {

        if (pivotRaw.length > 0) {
            return Object.keys(pivotRaw[0]);
        }

        return [];

    }, [pivotRaw]);

    const currentMenuValues = useMemo(() => {

        if (!openFilterMenu) {
            return [];
        }

        const unique =
            new Set<string>();

        data.forEach(row => {

            const val = String(
                row[openFilterMenu] ?? '(Blank)'
            );

            unique.add(val);

        });

        return Array.from(unique).sort();

    }, [data, openFilterMenu]);

    if (!isOpen) return null;

    const handleSort = (
        key: string
    ) => {

        setSortConfig(prev => {

            if (prev?.key === key) {

                return {
                    key,
                    direction:
                        prev.direction === 'asc'
                            ? 'desc'
                            : 'asc'
                };
            }

            return {
                key,
                direction: 'asc'
            };

        });
    };

    const handleDragStart = (
        e: React.DragEvent,
        item: string,
        fromZone: ZoneType,
        index?: number
    ) => {

        e.dataTransfer.setData(
            'item',
            item
        );

        e.dataTransfer.setData(
            'fromZone',
            fromZone
        );

        if (index !== undefined) {

            e.dataTransfer.setData(
                'index',
                index.toString()
            );
        }
    };

    const handleDrop = (
        e: React.DragEvent,
        toZone: ZoneType
    ) => {

        e.preventDefault();

        const item =
            e.dataTransfer.getData('item');

        const fromZone =
            e.dataTransfer.getData(
                'fromZone'
            ) as ZoneType;

        const indexStr =
            e.dataTransfer.getData(
                'index'
            );

        const index = indexStr
            ? parseInt(indexStr)
            : -1;

        if (fromZone === toZone) {
            return;
        }

        if (fromZone === 'rows') {

            setRows(prev =>
                prev.filter(
                    (_, i) => i !== index
                )
            );
        }

        else if (fromZone === 'columns') {

            setColumns(prev =>
                prev.filter(
                    (_, i) => i !== index
                )
            );
        }

        else if (fromZone === 'values') {

            setValues(prev =>
                prev.filter(
                    (_, i) => i !== index
                )
            );
        }

        else if (fromZone === 'filters') {

            setFilterFields(prev =>
                prev.filter(
                    (_, i) => i !== index
                )
            );
        }

        if (toZone === 'rows') {

            if (!rows.includes(item)) {

                setRows(prev => [
                    ...prev,
                    item
                ]);
            }
        }

        else if (toZone === 'columns') {

            if (!columns.includes(item)) {

                setColumns(prev => [
                    ...prev,
                    item
                ]);
            }
        }

        else if (toZone === 'values') {

            let agg: AggregationType =
                'count';

            const sample =
                data
                    .slice(0, 50)
                    .map(d => d[item]);

            const isNum =
                sample.every(v =>
                    v === null ||
                    v === undefined ||
                    v === '' ||
                    !isNaN(Number(v))
                );

            if (isNum) {
                agg = 'sum';
            }

            setValues(prev => [
                ...prev,
                {
                    column: item,
                    aggregation: agg
                }
            ]);
        }

        else if (toZone === 'filters') {

            if (
                !filterFields.includes(item)
            ) {

                setFilterFields(prev => [
                    ...prev,
                    item
                ]);
            }
        }
    };

    const handleDragOver = (
        e: React.DragEvent
    ) => {
        e.preventDefault();
    };

    const removeValue = (
        index: number
    ) => {

        setValues(prev =>
            prev.filter(
                (_, i) => i !== index
            )
        );
    };

    const removeRow = (
        index: number
    ) => {

        setRows(prev =>
            prev.filter(
                (_, i) => i !== index
            )
        );
    };

    const removeColumn = (
        index: number
    ) => {

        setColumns(prev =>
            prev.filter(
                (_, i) => i !== index
            )
        );
    };

    const updateAggregation = (
        index: number,
        type: AggregationType
    ) => {

        setValues(prev => {

            const next = [...prev];

            next[index] = {
                ...next[index],
                aggregation: type
            };

            return next;
        });
    };

    const openFilter = (
        field: string
    ) => {

        setOpenFilterMenu(field);

        if (activeFilters[field]) {

            setTempSelectedValues(
                activeFilters[field]
            );
        }

        else {

            const unique =
                new Set<string>();

            data.forEach(row => {

                const val = String(
                    row[field] ?? '(Blank)'
                );

                unique.add(val);

            });

            setTempSelectedValues(
                Array.from(unique)
            );
        }
    };

    const toggleValue = (
        val: string
    ) => {

        setTempSelectedValues(prev => {

            if (prev.includes(val)) {

                return prev.filter(
                    v => v !== val
                );
            }

            return [...prev, val];
        });
    };

    const applyFilter = () => {

        if (!openFilterMenu) {
            return;
        }

        setActiveFilters(prev => ({
            ...prev,
            [openFilterMenu]:
                tempSelectedValues
        }));

        setOpenFilterMenu(null);
    };

    const handleApply = () => {

        if (rows.length === 0) {

            alert(
                'Please select at least one Row field.'
            );

            return;
        }

        if (values.length === 0) {

            alert(
                'Please select at least one Value field.'
            );

            return;
        }

        onPivot(
            rows,
            columns,
            values
        );

        onClose();
    };

    return (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">

            <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl w-full max-w-7xl h-[85vh] flex flex-col overflow-hidden">

                <header className="p-4 border-b dark:border-slate-700 flex items-center justify-between">

                    <div>

                        <h2 className="text-xl font-bold">
                            Pivot Table
                        </h2>

                        <p className="text-sm text-slate-500">
                            Backend-powered pivot engine
                        </p>

                    </div>

                    <button
                        onClick={onClose}
                        className="p-2 rounded-full hover:bg-slate-200 dark:hover:bg-slate-700"
                    >
                        <CloseIcon />
                    </button>

                </header>

                <main className="flex flex-grow overflow-hidden">

                    {/* LEFT */}

                    <div className="w-2/3 border-r dark:border-slate-700 flex flex-col overflow-hidden">

                        <div className="p-3 border-b dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-semibold">
                            Live Preview
                        </div>

                        <div className="flex-grow overflow-auto p-4">

                            {isLoadingPreview ? (

                                <div className="h-full flex items-center justify-center text-slate-400">
                                    Loading pivot preview...
                                </div>

                            ) : pivotRaw.length > 0 ? (

                                <table className="min-w-full border border-slate-200 dark:border-slate-700">

                                    <thead className="sticky top-0 bg-slate-100 dark:bg-slate-800">

                                        <tr>

                                            {previewHeaders.map(header => (

                                                <th
                                                    key={header}
                                                    onClick={() => handleSort(header)}
                                                    className="px-3 py-2 text-left text-xs font-bold uppercase border-b border-r dark:border-slate-700 cursor-pointer hover:bg-slate-200 dark:hover:bg-slate-700"
                                                >
                                                    {header}
                                                </th>

                                            ))}

                                        </tr>

                                    </thead>

                                    <tbody>

                                        {pivotRaw.map((row, idx) => (

                                            <tr
                                                key={idx}
                                                className="hover:bg-slate-50 dark:hover:bg-slate-800/50"
                                            >

                                                {previewHeaders.map(header => (

                                                    <td
                                                        key={`${idx}-${header}`}
                                                        className="px-3 py-2 text-sm border-r border-b dark:border-slate-700 whitespace-nowrap"
                                                    >
                                                        {String(
                                                            row[header] ?? ''
                                                        )}
                                                    </td>

                                                ))}

                                            </tr>

                                        ))}

                                    </tbody>

                                </table>

                            ) : (

                                <div className="h-full flex items-center justify-center text-slate-400">
                                    Drag fields to Rows and Values
                                </div>

                            )}

                        </div>

                    </div>

                    {/* RIGHT */}

                    <div className="w-1/3 flex flex-col overflow-hidden">

                        <div className="p-4 border-b dark:border-slate-700">

                            <h3 className="font-semibold text-sm">
                                Fields
                            </h3>

                        </div>

                        <div className="flex-grow overflow-y-auto p-4 space-y-2">

                            {available.map(header => (

                                <div
                                    key={header}
                                    draggable
                                    onDragStart={(e) =>
                                        handleDragStart(
                                            e,
                                            header,
                                            'available'
                                        )
                                    }
                                    className="flex items-center p-2 rounded border bg-slate-50 dark:bg-slate-800 cursor-grab"
                                >

                                    <DragIcon />

                                    <span className="text-sm">
                                        {header}
                                    </span>

                                </div>

                            ))}

                        </div>

                        <div className="grid grid-cols-2 gap-3 p-4 border-t dark:border-slate-700 bg-slate-50 dark:bg-slate-950">

                            {/* ROWS */}

                            <div
                                className="bg-white dark:bg-slate-900 rounded border p-2 min-h-[120px]"
                                onDrop={(e) =>
                                    handleDrop(
                                        e,
                                        'rows'
                                    )
                                }
                                onDragOver={handleDragOver}
                            >

                                <h4 className="text-xs font-bold uppercase mb-2">
                                    Rows
                                </h4>

                                <div className="space-y-1">

                                    {rows.map((row, idx) => (

                                        <div
                                            key={idx}
                                            className="flex items-center justify-between text-xs p-2 rounded bg-slate-100 dark:bg-slate-800"
                                        >

                                            <span>
                                                {row}
                                            </span>

                                            <button
                                                onClick={() =>
                                                    removeRow(idx)
                                                }
                                            >
                                                <TrashIcon />
                                            </button>

                                        </div>

                                    ))}

                                </div>

                            </div>

                            {/* VALUES */}

                            <div
                                className="bg-white dark:bg-slate-900 rounded border p-2 min-h-[120px]"
                                onDrop={(e) =>
                                    handleDrop(
                                        e,
                                        'values'
                                    )
                                }
                                onDragOver={handleDragOver}
                            >

                                <h4 className="text-xs font-bold uppercase mb-2">
                                    Values
                                </h4>

                                <div className="space-y-2">

                                    {values.map((val, idx) => (

                                        <div
                                            key={idx}
                                            className="p-2 rounded bg-slate-100 dark:bg-slate-800"
                                        >

                                            <div className="flex items-center justify-between text-xs mb-1">

                                                <span>
                                                    {val.column}
                                                </span>

                                                <button
                                                    onClick={() =>
                                                        removeValue(idx)
                                                    }
                                                >
                                                    <TrashIcon />
                                                </button>

                                            </div>

                                            <select
                                                value={val.aggregation}
                                                onChange={(e) =>
                                                    updateAggregation(
                                                        idx,
                                                        e.target.value as AggregationType
                                                    )
                                                }
                                                className="w-full text-xs p-1 rounded border"
                                            >
                                                <option value="sum">
                                                    Sum
                                                </option>

                                                <option value="count">
                                                    Count
                                                </option>

                                                <option value="avg">
                                                    Average
                                                </option>

                                                <option value="min">
                                                    Min
                                                </option>

                                                <option value="max">
                                                    Max
                                                </option>

                                            </select>

                                        </div>

                                    ))}

                                </div>

                            </div>

                        </div>

                    </div>

                </main>

                <footer className="p-4 border-t dark:border-slate-700 flex justify-end gap-3 bg-slate-50 dark:bg-slate-800">

                    <button
                        onClick={onClose}
                        className="px-4 py-2 rounded border"
                    >
                        Cancel
                    </button>

                    <button
                        onClick={handleApply}
                        className="px-4 py-2 rounded bg-steel-600 text-white hover:bg-steel-700"
                    >
                        Apply Pivot
                    </button>

                </footer>

            </div>

        </div>
    );
};

export default PivotModal;