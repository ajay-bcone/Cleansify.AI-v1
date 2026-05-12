
import { useState, forwardRef } from 'react';
import { SortConfig, TransformationAction } from '../types';

interface ColumnMenuProps {
    column: string;
    position: { top: number; left: number };
    sortConfig: SortConfig | null;
    onSort: (key: string) => void;
    onFilterChange: (value: string) => void;
    currentFilterValue: string;
    onAddTransformation: (action: TransformationAction, description: string) => void;
    onAnalyze: (column: string) => void;
    onClose: () => void;
    onApplyGlobalWidth?: () => void;
    hasCustomWidth?: boolean;
    onAutoFitColumn?: () => void;
}

// Icons
const SortAscIcon = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 4h18M3 8h12M3 12h8m-1-8l-4 4-4-4"/></svg>;
const SortDescIcon = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 4h18M3 8h12M3 12h8m-1 8l-4-4-4 4"/></svg>;
const FilterIcon = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"></polygon></svg>;
const TextIcon = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14.7 6.3a1 1 0 000 1.4l1.6 1.6a1 1 0 001.4 0l3.77-3.77a6 6 0 01-7.94 7.94l-6.91 6.91a2.12 2.12 0 01-3-3l6.91-6.91a6 6 0 017.94-7.94l-3.76 3.76z"/></svg>;
const AnalyzeIcon = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 3v18h18"/><path d="M18.7 8a6 6 0 00-8.1-4.2l-2.6 5.2"/><path d="M12.5 14.7a6 6 0 008.1 4.2l2.6-5.2"/></svg>;
const TrashIcon = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18m-2 0v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/></svg>;
const SearchIcon = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="absolute left-2 top-1/2 -translate-y-1/2 text-slate-400"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>;
const WidthIcon = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/></svg>;


const ColumnMenu = forwardRef<HTMLDivElement, ColumnMenuProps>(({ column, position, sortConfig, onSort, onFilterChange, currentFilterValue, onAddTransformation, onAnalyze, onClose, onApplyGlobalWidth, hasCustomWidth, onAutoFitColumn }, ref) => {
    const [isFilterVisible, setIsFilterVisible] = useState(false);
    const [isDateConvertVisible, setIsDateConvertVisible] = useState(false);
    const [dateInputFormat, setDateInputFormat] = useState<'DMY' | 'MDY' | 'YMD'>('MDY');
    const [dateOutputFormat, setDateOutputFormat] = useState<'DMY' | 'MDY' | 'YMD'>('YMD');
    const [dateSeparator, setDateSeparator] = useState<'/' | '-' | '.'>('-');

    const handleAction = (action: () => void) => {
        action();
        onClose();
    };
    
    const handleTransformation = (action: TransformationAction, description: string) => {
        onAddTransformation(action, description);
        onClose();
    }
    
    const handleDateConvert = () => {
        handleTransformation({
            type: 'CONVERT_DATE_FORMAT',
            payload: {
                column,
                inputFormat: dateInputFormat,
                outputFormat: dateOutputFormat,
                separator: dateSeparator
            }
        }, `Convert date format in "${column}" from ${dateInputFormat} to ${dateOutputFormat} with separator '${dateSeparator}'`);
    };
    
    const handleRename = () => {
        const newName = prompt("Enter new column name:", column);
        if(newName && newName !== column) {
            handleTransformation({ type: 'RENAME_COLUMN', payload: { oldName: column, newName } }, `Rename "${column}" to "${newName}"`);
        } else {
            onClose();
        }
    };
    
    const handleDelete = () => {
        if(confirm(`Are you sure you want to remove the column "${column}"?`)) {
            handleTransformation({ type: 'REMOVE_COLUMN', payload: { column } }, `Remove column "${column}"`);
        } else {
            onClose();
        }
    };

    return (
        <div
            ref={ref}
            className="absolute z-30 w-60 bg-white dark:bg-slate-800 shadow-2xl border dark:border-slate-700 rounded-lg animate-fade-in-down text-sm"
            style={{ top: position.top, left: position.left }}
        >
            <div className="p-1">
                {/* Sorting */}
                <button onClick={() => handleAction(() => onSort(column))} className="w-full text-left flex items-center gap-2 px-2 py-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-700">
                    <SortAscIcon /> Sort Ascending {sortConfig?.key === column && sortConfig.direction === 'ascending' && <span className="text-steel-500">✓</span>}
                </button>
                <button onClick={() => handleAction(() => onSort(column))} className="w-full text-left flex items-center gap-2 px-2 py-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-700">
                    <SortDescIcon /> Sort Descending {sortConfig?.key === column && sortConfig.direction === 'descending' && <span className="text-steel-500">✓</span>}
                </button>
                
                {/* Filtering */}
                <div className="my-1 border-t border-slate-200 dark:border-slate-700"></div>
                <button onClick={() => setIsFilterVisible(v => !v)} className="w-full text-left flex items-center gap-2 px-2 py-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-700">
                    <FilterIcon /> Filter by value...
                </button>
                {isFilterVisible && (
                    <div className="p-2">
                        <div className="relative">
                           <SearchIcon/>
                           <input
                                type="text"
                                autoFocus
                                placeholder="Search..."
                                value={currentFilterValue}
                                onChange={(e) => onFilterChange(e.target.value)}
                                className="w-full pl-7 pr-2 py-1 text-sm border border-slate-300 dark:border-slate-600 rounded-md bg-white dark:bg-slate-700 focus:ring-1 focus:ring-steel-500 focus:border-steel-500"
                            />
                        </div>
                    </div>
                )}
                
                {/* Column Width */}
                {(onApplyGlobalWidth || onAutoFitColumn) && (
                    <>
                        <div className="my-1 border-t border-slate-200 dark:border-slate-700"></div>
                        {onAutoFitColumn && (
                            <button onClick={() => handleAction(onAutoFitColumn)} className="w-full text-left flex items-center gap-2 px-2 py-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-700">
                                <WidthIcon /> Auto Adjust Column
                            </button>
                        )}
                        {onApplyGlobalWidth && hasCustomWidth && (
                            <button onClick={() => handleAction(onApplyGlobalWidth)} className="w-full text-left flex items-center gap-2 px-2 py-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-700 text-steel-600 dark:text-steel-400">
                                <WidthIcon /> Apply Width to All Columns
                            </button>
                        )}
                    </>
                )}

                {/* Quick Transformations */}
                <div className="my-1 border-t border-slate-200 dark:border-slate-700"></div>
                <button onClick={() => handleTransformation({ type: 'UPPERCASE', payload: { column } }, `Uppercase column "${column}"`)} className="w-full text-left flex items-center gap-2 px-2 py-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-700">To Uppercase</button>
                <button onClick={() => handleTransformation({ type: 'LOWERCASE', payload: { column } }, `Lowercase column "${column}"`)} className="w-full text-left flex items-center gap-2 px-2 py-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-700">To Lowercase</button>
                <button onClick={() => handleTransformation({ type: 'USPS_ABBREVIATION', payload: { column } }, `Standardize USPS abbreviations in "${column}"`)} className="w-full text-left flex items-center gap-2 px-2 py-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-700">USPS Abbreviations</button>
                <button onClick={() => handleTransformation({ type: 'REMOVE_WHITESPACE', payload: { column } }, `Trim whitespace from "${column}"`)} className="w-full text-left flex items-center gap-2 px-2 py-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-700">Trim Whitespace</button>

                {/* Date Conversion */}
                <div className="my-1 border-t border-slate-200 dark:border-slate-700"></div>
                <button onClick={() => setIsDateConvertVisible(v => !v)} className="w-full text-left flex items-center gap-2 px-2 py-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-700">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>
                    Convert Date Format...
                </button>
                {isDateConvertVisible && (
                    <div className="p-2 space-y-2 bg-slate-50 dark:bg-slate-900 rounded border border-slate-200 dark:border-slate-700 mt-1 mx-1">
                        <div>
                            <label className="text-xs text-slate-500 block mb-1">Input Format</label>
                            <select value={dateInputFormat} onChange={e => setDateInputFormat(e.target.value as any)} className="w-full text-xs p-1 border rounded dark:bg-slate-800 dark:border-slate-600 dark:text-slate-200">
                                <option value="MDY">MM/DD/YYYY</option>
                                <option value="DMY">DD/MM/YYYY</option>
                                <option value="YMD">YYYY/MM/DD</option>
                            </select>
                        </div>
                        <div>
                            <label className="text-xs text-slate-500 block mb-1">Output Format</label>
                            <select value={dateOutputFormat} onChange={e => setDateOutputFormat(e.target.value as any)} className="w-full text-xs p-1 border rounded dark:bg-slate-800 dark:border-slate-600 dark:text-slate-200">
                                <option value="MDY">MM/DD/YYYY</option>
                                <option value="DMY">DD/MM/YYYY</option>
                                <option value="YMD">YYYY/MM/DD</option>
                            </select>
                        </div>
                        <div>
                            <label className="text-xs text-slate-500 block mb-1">Separator</label>
                            <select value={dateSeparator} onChange={e => setDateSeparator(e.target.value as any)} className="w-full text-xs p-1 border rounded dark:bg-slate-800 dark:border-slate-600 dark:text-slate-200">
                                <option value="/">/ (Slash)</option>
                                <option value="-">- (Dash)</option>
                                <option value=".">. (Dot)</option>
                            </select>
                        </div>
                        <button onClick={handleDateConvert} className="w-full py-1 bg-amber-600 text-white rounded text-xs hover:bg-amber-700">Apply</button>
                    </div>
                )}

                {/* Column Management */}
                <div className="my-1 border-t border-slate-200 dark:border-slate-700"></div>
                 <button onClick={() => handleAction(handleRename)} className="w-full text-left flex items-center gap-2 px-2 py-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-700">
                    <TextIcon /> Rename Column
                </button>
                 <button onClick={() => handleAction(() => onAnalyze(column))} className="w-full text-left flex items-center gap-2 px-2 py-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-700">
                    <AnalyzeIcon /> Analyze Column
                </button>
                 <button onClick={() => handleAction(handleDelete)} className="w-full text-left flex items-center gap-2 px-2 py-1.5 rounded text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/40">
                    <TrashIcon /> Delete Column
                </button>
            </div>
        </div>
    );
});

export default ColumnMenu;
