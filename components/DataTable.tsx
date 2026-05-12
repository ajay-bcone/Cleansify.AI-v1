
import React, { useState, useRef, useEffect, useMemo } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import { DataRow, SimilarityScore, SortConfig, TransformationAction, CellViolation } from '../types';
import SimilarityTooltip from './SimilarityTooltip';
import ColumnMenu from './ColumnMenu';

interface DataTableProps {
    data: {
        row: DataRow,
        originalIndex: number,
        duplicateGroupId?: number;
        similarityScore?: SimilarityScore;
        isRepresentative?: boolean;
        violations: Record<string, CellViolation[]>;
        groupColorClass?: string;
    }[];
    headers: string[];
    sortConfig: SortConfig | null;
    onSort: (key: string) => void;
    onColumnSelect: (column: string) => void;
    onAddTransformation: (action: TransformationAction, description: string) => void;
    analyzedColumn: string | null;
    previewColumn: string | null;
    columnFilters: { [key: string]: string };
    onFilterChange: (column: string, value: string) => void;
    onClearFilters: () => void;
    onResetViewMode: () => void;
    viewMode?: 'full' | 'duplicates';
    violationFilterRule?: string | null;
    onSetViolationFilterRule?: (rule: string | null) => void;
    onQuickFind?: (column: string, value: string) => void;
}

const AlertIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-red-500 inline-block mr-1 flex-shrink-0">
        <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path>
        <line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line>
    </svg>
);

const QuickFindIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="text-steel-600">
        <circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line>
    </svg>
);

const WarningSmallIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="text-red-400">
        <circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line>
    </svg>
);

const BackIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mr-1.5"><path d="m15 18-6-6 6-6"/></svg>
);

const ClearIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mr-1.5"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
);

const ColumnOptionsIcon = ({ active }: { active: boolean }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
        className={`transition-colors ${active ? 'text-steel-500' : 'text-slate-400 group-hover:text-slate-600 dark:group-hover:text-slate-200'}`}>
        <circle cx="12" cy="5" r="1"></circle><circle cx="12" cy="12" r="1"></circle><circle cx="12" cy="19" r="1"></circle>
    </svg>
);

const SortIndicator = ({ direction }: { direction: 'ascending' | 'descending' }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="ml-1">
        {direction === 'ascending' ? <path d="M18 15l-6-6-6 6"/> : <path d="M6 9l6 6 6-6"/>}
    </svg>
);

const DataTable: React.FC<DataTableProps> = ({ 
    data, 
    headers, 
    sortConfig, 
    onSort, 
    onColumnSelect, 
    onAddTransformation, 
    analyzedColumn, 
    previewColumn, 
    columnFilters, 
    onFilterChange, 
    onClearFilters,
    onResetViewMode,
    viewMode,
    violationFilterRule,
    onSetViolationFilterRule,
    onQuickFind
}) => {
    const [activeMenuColumn, setActiveMenuColumn] = useState<string | null>(null);
    const [menuPosition, setMenuPosition] = useState<{ top: number; left: number } | null>(null);
    const [rowsPerPage, setRowsPerPage] = useState<number>(100);
    const [activeTooltip, setActiveTooltip] = useState<{ score: SimilarityScore, x: number, y: number } | null>(null);
    
    // Column resizing state
    const [columnWidths, setColumnWidths] = useState<Record<string, number>>({});
    const [resizingColumn, setResizingColumn] = useState<string | null>(null);
    const [startX, setStartX] = useState<number>(0);
    const [startWidth, setStartWidth] = useState<number>(0);

    const tableContainerRef = useRef<HTMLDivElement>(null);
    const menuRef = useRef<HTMLDivElement>(null);

    const activeFilterCount = useMemo(() => Object.values(columnFilters).filter(v => !!v).length, [columnFilters]);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
                setActiveMenuColumn(null);
            }
        };
        if (activeMenuColumn) {
            document.addEventListener('mousedown', handleClickOutside);
        }
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [activeMenuColumn]);

    // Column resizing handlers
    const handleMouseDown = (e: React.MouseEvent, header: string) => {
        e.preventDefault();
        e.stopPropagation();
        setResizingColumn(header);
        setStartX(e.clientX);
        
        // Get actual current width if not set in state yet
        let currentWidth = columnWidths[header];
        if (!currentWidth) {
            const th = (e.target as HTMLElement).closest('th');
            currentWidth = th ? th.getBoundingClientRect().width : 200;
        }
        setStartWidth(currentWidth);
    };

    useEffect(() => {
        if (!resizingColumn) return;

        const handleMouseMove = (e: MouseEvent) => {
            const diff = e.clientX - startX;
            const newWidth = Math.max(50, startWidth + diff); // Minimum width 50px
            setColumnWidths(prev => ({ ...prev, [resizingColumn]: newWidth }));
        };

        const handleMouseUp = () => {
            setResizingColumn(null);
        };

        document.addEventListener('mousemove', handleMouseMove);
        document.addEventListener('mouseup', handleMouseUp);

        return () => {
            document.removeEventListener('mousemove', handleMouseMove);
            document.removeEventListener('mouseup', handleMouseUp);
        };
    }, [resizingColumn, startX, startWidth]);

    const handleApplyGlobalWidth = (header: string) => {
        const width = columnWidths[header];
        if (!width) return;
        
        const newWidths: Record<string, number> = {};
        headers.forEach(h => {
            newWidths[h] = width;
        });
        setColumnWidths(newWidths);
        setActiveMenuColumn(null);
    };

    const handleAutoFitColumn = (header: string) => {
        let maxWidth = header.length * 10 + 60; // Base width on header text + padding/icons
        
        // Sample up to 100 rows to find the max width
        const sampleSize = Math.min(data.length, 100);
        for (let i = 0; i < sampleSize; i++) {
            const cellValue = String(data[i].row[header] || '');
            const width = cellValue.length * 8 + 40; // Approximate width calculation
            if (width > maxWidth) {
                maxWidth = width;
            }
        }
        
        // Cap the max width to something reasonable, e.g., 600px
        maxWidth = Math.min(maxWidth, 600);
        
        setColumnWidths(prev => ({ ...prev, [header]: maxWidth }));
        setActiveMenuColumn(null);
    };

    const handleMenuIconClick = (e: React.MouseEvent, header: string) => {
        e.stopPropagation();
        if (activeMenuColumn === header) {
            setActiveMenuColumn(null);
            return;
        }
        const th = e.currentTarget.closest('th');
        if (th && tableContainerRef.current) {
            const thRect = th.getBoundingClientRect();
            const tableRect = tableContainerRef.current.getBoundingClientRect();
            setMenuPosition({
                top: thRect.bottom - tableRect.top,
                left: thRect.left - tableRect.left,
            });
            setActiveMenuColumn(header);
        }
    };

    const displayedData = rowsPerPage === -1 ? data : data.slice(0, rowsPerPage);

    const parentRef = useRef<HTMLDivElement>(null);

    const rowVirtualizer = useVirtualizer({
        count: displayedData.length,
        getScrollElement: () => parentRef.current,
        estimateSize: () => 53, // approximate row height
        overscan: 10,
    });

    const metrics = useMemo(() => {
        let totalViolations = 0;
        let rowsWithViolations = 0;
        data.forEach(item => {
            let rowViolationCount = 0;
            Object.values(item.violations).forEach(v => {
                rowViolationCount += v.length;
            });
            if (rowViolationCount > 0) {
                totalViolations += rowViolationCount;
                rowsWithViolations++;
            }
        });
        return { totalViolations, rowsWithViolations };
    }, [data]);

    if (data.length === 0) {
        return (
            <div className="w-full h-full flex flex-col bg-white dark:bg-slate-900 rounded-lg shadow-md items-center justify-center p-8 text-center border dark:border-slate-800">
                <div className="bg-slate-50 dark:bg-slate-800/50 p-6 rounded-full mb-4">
                    <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" className="text-slate-300 dark:text-slate-600"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><line x1="3" y1="9" x2="21" y2="9"></line><line x1="3" y1="15" x2="21" y2="15"></line><line x1="9" y1="3" x2="9" y2="21"></line><line x1="15" y1="3" x2="15" y2="21"></line></svg>
                </div>
                <h3 className="text-lg font-semibold text-slate-700 dark:text-slate-200">
                    {activeFilterCount > 0 ? "No records match search" : violationFilterRule ? "All records are now clean!" : "No records found"}
                </h3>
                <p className="text-slate-500 max-w-sm mt-2 text-sm">
                    {activeFilterCount > 0 ? "Try clearing your text filters to see more data." : violationFilterRule ? "None of the rows break your active field rules. Switch to 'Show All Rows' to see your data." : "The current sheet contains no data rows."}
                </p>
                <div className="flex gap-2 mt-6">
                    {(activeFilterCount > 0 || violationFilterRule || viewMode === 'duplicates') ? (
                        <button onClick={onResetViewMode} className="px-6 py-2.5 bg-steel-600 text-white text-xs font-bold rounded-xl hover:bg-steel-700 transition-all shadow-xl shadow-steel-600/20 flex items-center gap-2 animate-pulse">
                           Show All Records
                        </button>
                    ) : (
                        <span className="text-xs text-slate-400 italic">No data to display in this sheet.</span>
                    )}
                </div>
            </div>
        );
    }
    
    return (
        <div ref={tableContainerRef} className="w-full h-full flex flex-col bg-white dark:bg-slate-900 rounded-lg shadow-md relative overflow-hidden border dark:border-slate-800">
            <div className="p-2 border-b bg-white dark:bg-slate-800 dark:border-slate-700 flex items-center justify-between gap-2 overflow-x-auto no-scrollbar">
                <div className="flex items-center gap-2">
                    {viewMode === 'duplicates' && (
                        <button 
                            onClick={onResetViewMode}
                            className="px-3 py-1.5 text-[10px] font-black uppercase tracking-widest rounded-lg flex items-center transition-all bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-600 shadow-sm border dark:border-slate-600"
                        >
                            <BackIcon />
                            Back to Project
                        </button>
                    )}
                    {activeFilterCount > 0 && (
                        <button 
                            onClick={onClearFilters}
                            className="px-3 py-1.5 text-[10px] font-black uppercase tracking-widest rounded-lg flex items-center transition-all bg-amber-50 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400 hover:bg-amber-100 dark:hover:bg-amber-900/50 shadow-sm border border-amber-200 dark:border-amber-800"
                        >
                            <ClearIcon />
                            Clear Search ({activeFilterCount})
                        </button>
                    )}
                </div>
                
                <div className="flex items-center gap-2">
                    {metrics.totalViolations > 0 && onSetViolationFilterRule && (
                        <div className="flex items-center gap-1">
                            <select
                                value={violationFilterRule || ''}
                                onChange={(e) => onSetViolationFilterRule(e.target.value || null)}
                                className={`px-2 py-1.5 text-[10px] font-black uppercase tracking-widest rounded-lg transition-all outline-none ${
                                    violationFilterRule 
                                    ? 'bg-red-600 text-white hover:bg-red-700 shadow-md border-red-700' 
                                    : 'bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-900/40 border-red-100 dark:border-red-900/30 border'
                                }`}
                            >
                                <option value="">Show All Rows</option>
                                <option value="All">All Violations ({metrics.totalViolations})</option>
                                {Array.from(new Set(data.flatMap(row => Object.values(row.violations).flatMap(v => v.map(violation => violation.rule))))).map(rule => (
                                    <option key={rule} value={rule}>{rule} Violations</option>
                                ))}
                            </select>
                        </div>
                    )}
                </div>
            </div>

            {metrics.totalViolations > 0 && !violationFilterRule && (
                <div className="px-3 py-1 bg-red-500/10 dark:bg-red-950/20 text-[10px] font-bold text-red-600 dark:text-red-400 uppercase tracking-tighter border-b dark:border-slate-700 flex items-center gap-1">
                    <AlertIcon />
                    Data contains validation errors. Enable violation filter to isolate risks.
                </div>
            )}
            
            {activeMenuColumn && menuPosition && (
                <ColumnMenu
                    ref={menuRef}
                    column={activeMenuColumn}
                    position={menuPosition}
                    sortConfig={sortConfig}
                    onSort={onSort}
                    onFilterChange={(val) => onFilterChange(activeMenuColumn, val)}
                    currentFilterValue={columnFilters[activeMenuColumn] || ''}
                    onAddTransformation={onAddTransformation}
                    onAnalyze={onColumnSelect}
                    onClose={() => setActiveMenuColumn(null)}
                    onApplyGlobalWidth={() => handleApplyGlobalWidth(activeMenuColumn)}
                    hasCustomWidth={!!columnWidths[activeMenuColumn]}
                    onAutoFitColumn={() => handleAutoFitColumn(activeMenuColumn)}
                />
            )}

            {activeTooltip && (
                <SimilarityTooltip 
                    breakdown={activeTooltip.score.breakdown} 
                    x={activeTooltip.x} 
                    y={activeTooltip.y} 
                    onClose={() => setActiveTooltip(null)} 
                />
            )}

            <div ref={parentRef} className="flex-grow overflow-auto scrollbar-thin scrollbar-thumb-slate-300 dark:scrollbar-thumb-slate-700">
                <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-700 border-collapse">
                    <thead className="bg-slate-50 dark:bg-slate-800 sticky top-0 z-10 shadow-sm">
                        <tr>
                            <th className="px-6 py-3 text-left text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest w-16 align-bottom border-b dark:border-slate-700">
                                {viewMode === 'duplicates' ? 'Score' : '#'}
                            </th>
                            {headers.map((header) => (
                                <th key={header} 
                                    data-column={header}
                                    style={{ 
                                        width: columnWidths[header] || 'auto', 
                                        minWidth: columnWidths[header] || 'auto',
                                        maxWidth: columnWidths[header] || 'none'
                                    }}
                                    className={`px-6 py-3 text-left text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest transition-colors whitespace-nowrap align-bottom border-b dark:border-slate-700 relative ${
                                    header === '_sourceTable' ? 'text-steel-600 italic' : ''
                                } ${
                                    analyzedColumn === header || previewColumn === header ? 'bg-steel-100 dark:bg-steel-900/50' : ''
                                }`}>
                                <div className="flex items-center justify-between group">
                                        <span 
                                            onClick={() => onSort(header)}
                                            className="flex items-center cursor-pointer hover:text-steel-600 dark:hover:text-steel-400 select-none overflow-hidden text-ellipsis"
                                        >
                                            {header === '_sourceTable' ? 'Source Table' : header}
                                            {sortConfig && sortConfig.key === header && <SortIndicator direction={sortConfig.direction} />}
                                        </span>
                                        <button onClick={(e) => handleMenuIconClick(e, header)} className="ml-2 p-1.5 rounded-lg opacity-30 group-hover:opacity-100 focus:opacity-100 focus:ring-2 focus:ring-steel-400 outline-none transition-opacity shrink-0">
                                            <ColumnOptionsIcon active={!!columnFilters[header] || activeMenuColumn === header} />
                                        </button>
                                    </div>
                                    <div 
                                        className="absolute right-0 top-0 bottom-0 w-1.5 cursor-col-resize hover:bg-steel-400 active:bg-steel-500 z-10"
                                        onMouseDown={(e) => handleMouseDown(e, header)}
                                    />
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody className="bg-white dark:bg-slate-900 divide-y divide-slate-200 dark:divide-slate-800">
                        {rowVirtualizer.getVirtualItems().length > 0 && (
                            <tr style={{ height: `${rowVirtualizer.getVirtualItems()[0].start}px` }}>
                                <td colSpan={headers.length + 1} />
                            </tr>
                        )}
                        {rowVirtualizer.getVirtualItems().map((virtualRow) => {
                            const item = displayedData[virtualRow.index];
                            let rowStyle = item.groupColorClass || 'hover:bg-slate-50 dark:hover:bg-slate-800/50';
                            if (viewMode === 'duplicates' && item.isRepresentative) {
                                rowStyle += ' ring-2 ring-inset ring-steel-500 shadow-sm z-[5] relative';
                            }

                            return (
                                <tr key={item.originalIndex} className={rowStyle} ref={rowVirtualizer.measureElement} data-index={virtualRow.index}>
                                    <td className="px-4 py-4 whitespace-nowrap text-xs font-medium border-r border-slate-100 dark:border-slate-800 text-slate-400 text-center">
                                        {viewMode === 'duplicates' ? (
                                            <div className="flex flex-col items-center">
                                                {item.isRepresentative ? (
                                                    <span className="px-2 py-0.5 bg-steel-600 text-white rounded-full text-[9px] font-black uppercase tracking-widest shadow-sm">Master</span>
                                                ) : (
                                                    <button 
                                                        onClick={(e) => {
                                                            const rect = e.currentTarget.getBoundingClientRect();
                                                            setActiveTooltip({
                                                                score: item.similarityScore!,
                                                                x: rect.right + 10,
                                                                y: rect.top - 20
                                                            });
                                                        }}
                                                        className={`px-2 py-0.5 rounded-full text-[10px] font-black transition-all hover:scale-105 active:scale-95 ${
                                                            (item.similarityScore?.total || 0) >= 0.95 
                                                            ? 'bg-green-600 text-white' 
                                                            : (item.similarityScore?.total || 0) >= 0.85 
                                                            ? 'bg-amber-500 text-white' 
                                                            : 'bg-slate-400 text-white'
                                                        }`}
                                                    >
                                                        {((item.similarityScore?.total || 0) * 100).toFixed(0)}%
                                                    </button>
                                                )}
                                            </div>
                                        ) : (
                                            <span className="block text-center font-mono opacity-60">{item.originalIndex + 1}</span>
                                        )}
                                    </td>
                                    {headers.map((header) => {
                                        const violations = item.violations[header];
                                        const hasViolation = violations && violations.length > 0;
                                        const cellVal = String(item.row[header] === null || item.row[header] === undefined ? '' : item.row[header]);
                                        return (
                                            <td 
                                                key={`${header}-${item.originalIndex}`} 
                                                data-column={header}
                                                style={{ 
                                                    width: columnWidths[header] || 'auto', 
                                                    minWidth: columnWidths[header] || 'auto',
                                                    maxWidth: columnWidths[header] || 'none'
                                                }}
                                                className={`px-6 py-4 whitespace-nowrap text-sm transition-colors relative group/cell ${
                                                    header === '_sourceTable' ? 'font-medium text-steel-700 dark:text-steel-400 italic' : ''
                                                } ${
                                                    analyzedColumn === header || previewColumn === header ? 'bg-steel-50/50 dark:bg-steel-900/20' : ''
                                                } ${
                                                    hasViolation ? 'bg-red-50/30 dark:bg-red-900/20 border-l-2 border-red-500' : ''
                                                }`}
                                            >
                                                <div className="flex items-center justify-between gap-2">
                                                    <div className="flex items-center overflow-hidden">
                                                        {hasViolation && (
                                                            <div className="relative shrink-0">
                                                                <AlertIcon />
                                                                <div className="absolute bottom-full left-0 mb-3 hidden group-hover/cell:block z-[100] w-64 bg-slate-950 text-white p-3 rounded-lg shadow-[0_10px_40px_-10px_rgba(0,0,0,0.5)] border border-red-500/40 pointer-events-none ring-4 ring-black/5 animate-scale-in">
                                                                    <div className="flex items-center gap-2 mb-2 pb-2 border-b border-white/10">
                                                                        <WarningSmallIcon />
                                                                        <span className="font-bold text-[11px] uppercase tracking-wider text-red-400">Rule Violation{violations.length > 1 ? 's' : ''}</span>
                                                                    </div>
                                                                    <div className="flex flex-col gap-1">
                                                                        {violations.map((v, i) => (
                                                                            <p key={i} className="text-xs leading-relaxed text-slate-200">• {v.message}</p>
                                                                        ))}
                                                                    </div>
                                                                    <div className="absolute top-full left-3 w-0 h-0 border-l-[8px] border-l-transparent border-r-[8px] border-r-transparent border-t-[8px] border-t-slate-950"></div>
                                                                </div>
                                                            </div>
                                                        )}
                                                        <span 
                                                            className={`truncate block ${hasViolation ? 'text-red-700 dark:text-red-400 font-bold' : (header === '_sourceTable' ? '' : 'text-slate-800 dark:text-slate-200')}`}
                                                            style={{ maxWidth: columnWidths[header] ? `${columnWidths[header] - 40}px` : '200px' }}
                                                        >
                                                            {cellVal}
                                                        </span>
                                                    </div>
                                                    
                                                    {header !== '_sourceTable' && (
                                                        <button 
                                                            onClick={() => onQuickFind?.(header, cellVal)}
                                                            className="opacity-0 group-hover/cell:opacity-100 p-1.5 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-md transition-all shrink-0"
                                                            title={`Find and Replace this exact value: "${cellVal}"`}
                                                        >
                                                            <QuickFindIcon />
                                                        </button>
                                                    )}
                                                </div>
                                            </td>
                                        );
                                    })}
                                </tr>
                            );
                        })}
                        {rowVirtualizer.getVirtualItems().length > 0 && (
                            <tr style={{ height: `${rowVirtualizer.getTotalSize() - rowVirtualizer.getVirtualItems()[rowVirtualizer.getVirtualItems().length - 1].end}px` }}>
                                <td colSpan={headers.length + 1} />
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
            <div className="p-3 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-4 sticky bottom-0 z-20">
                <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest">
                    Records: {displayedData.length} of {data.length} Total
                </div>
                <div className="flex items-center gap-2">
                    <label htmlFor="rowsPerPage" className="text-xs font-black text-slate-500 uppercase tracking-widest">Page Size:</label>
                    <select
                        id="rowsPerPage"
                        value={rowsPerPage}
                        onChange={(e) => setRowsPerPage(Number(e.target.value))}
                        className="block w-24 pl-3 pr-8 py-1.5 text-xs font-bold border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 focus:ring-steel-500 focus:border-steel-500 shadow-sm outline-none transition-all"
                    >
                        <option value={50}>50 rows</option>
                        <option value={100}>100 rows</option>
                        <option value={500}>500 rows</option>
                        <option value={1000}>1000 rows</option>
                        <option value={-1}>All rows</option>
                    </select>
                </div>
            </div>
        </div>
    );
};

export default DataTable;
