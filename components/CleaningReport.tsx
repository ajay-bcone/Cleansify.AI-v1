
import React, { useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { CleaningReportData } from '../types';

interface CleaningReportProps {
    reportData: CleaningReportData[];
    onDrillDown: (tableId: string, field: string) => void;
    onDownload: () => void;
    onClose: () => void;
}

const CleaningReport: React.FC<CleaningReportProps> = ({ reportData, onDrillDown, onDownload, onClose }) => {
    const totalCleanedAcrossAll = useMemo(() => reportData.reduce((acc, d) => acc + d.totalCleaned, 0), [reportData]);

    const chartData = useMemo(() => {
        return reportData.map(d => ({
            name: d.tableName,
            cleaned: d.totalCleaned,
            tableId: d.tableId
        }));
    }, [reportData]);

    const fieldChartData = useMemo(() => {
        const fields: { name: string; count: number; tableId: string; tableName: string }[] = [];
        reportData.forEach(d => {
            Object.entries(d.fieldCounts).forEach(([field, count]) => {
                fields.push({ name: `${d.tableName}: ${field}`, count, tableId: d.tableId, tableName: d.tableName, fieldName: field } as any);
            });
        });
        return fields.sort((a, b) => b.count - a.count).slice(0, 10);
    }, [reportData]);

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 animate-fade-in">
            <div className="bg-white dark:bg-slate-900 w-full max-w-6xl max-h-[90vh] rounded-2xl shadow-2xl flex flex-col overflow-hidden border dark:border-slate-800">
                {/* Header */}
                <div className="p-6 border-b dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-800/50">
                    <div>
                        <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100">Data Cleaning Impact Report</h2>
                        <p className="text-slate-500 dark:text-slate-400">Analysis of transformations and manual corrections across all datasets.</p>
                    </div>
                    <div className="flex items-center gap-3">
                        <button 
                            onClick={onDownload}
                            className="px-4 py-2 bg-steel-600 hover:bg-steel-700 text-white rounded-xl text-sm font-bold shadow-lg shadow-steel-600/20 flex items-center gap-2 transition-all active:scale-95"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
                            Export Cleaned Records
                        </button>
                        <button 
                            onClick={onClose}
                            className="p-2 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-full transition-colors"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                        </button>
                    </div>
                </div>

                {/* Content */}
                <div className="flex-grow overflow-y-auto p-8 space-y-8">
                    {/* Summary Cards */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <div className="bg-blue-50 dark:bg-blue-900/20 p-6 rounded-2xl border border-blue-100 dark:border-blue-800/50">
                            <span className="text-xs font-bold text-blue-600 dark:text-blue-400 uppercase tracking-widest">Total Cleaned Records</span>
                            <div className="text-4xl font-black text-blue-900 dark:text-blue-100 mt-2">{totalCleanedAcrossAll}</div>
                            <p className="text-xs text-blue-600/70 dark:text-blue-400/70 mt-1">Across {reportData.length} tables</p>
                        </div>
                        <div className="bg-indigo-50 dark:bg-indigo-900/20 p-6 rounded-2xl border border-indigo-100 dark:border-indigo-800/50">
                            <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-widest">Most Active Table</span>
                            <div className="text-2xl font-black text-indigo-900 dark:text-indigo-100 mt-2 truncate">
                                {chartData.sort((a,b) => b.cleaned - a.cleaned)[0]?.name || 'N/A'}
                            </div>
                            <p className="text-xs text-indigo-600/70 dark:text-indigo-400/70 mt-1">
                                {chartData.sort((a,b) => b.cleaned - a.cleaned)[0]?.cleaned || 0} records cleaned
                            </p>
                        </div>
                        <div className="bg-emerald-50 dark:bg-emerald-900/20 p-6 rounded-2xl border border-emerald-100 dark:border-emerald-800/50">
                            <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-widest">Top Cleaned Field</span>
                            <div className="text-2xl font-black text-emerald-900 dark:text-emerald-100 mt-2 truncate">
                                {fieldChartData[0]?.name.split(': ')[1] || 'N/A'}
                            </div>
                            <p className="text-xs text-emerald-600/70 dark:text-emerald-400/70 mt-1">
                                {fieldChartData[0]?.count || 0} corrections applied
                            </p>
                        </div>
                    </div>

                    {/* Charts */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                        {/* Table Distribution */}
                        <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl border dark:border-slate-700 shadow-sm">
                            <h3 className="text-sm font-bold text-slate-700 dark:text-slate-300 uppercase tracking-widest mb-6">Cleaning by Table</h3>
                            <div className="h-64">
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={chartData}>
                                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                                        <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 10 }} />
                                        <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10 }} />
                                        <Tooltip 
                                            contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                                            cursor={{ fill: '#f1f5f9' }}
                                        />
                                        <Bar dataKey="cleaned" fill="#0ea5e9" radius={[4, 4, 0, 0]} />
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                        </div>

                        {/* Top Fields */}
                        <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl border dark:border-slate-700 shadow-sm">
                            <h3 className="text-sm font-bold text-slate-700 dark:text-slate-300 uppercase tracking-widest mb-6">Top 10 Cleaned Fields</h3>
                            <div className="h-64">
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={fieldChartData} layout="vertical">
                                        <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e2e8f0" />
                                        <XAxis type="number" hide />
                                        <YAxis dataKey="name" type="category" axisLine={false} tickLine={false} tick={{ fontSize: 9 }} width={120} />
                                        <Tooltip 
                                            contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                                        />
                                        <Bar dataKey="count" fill="#8b5cf6" radius={[0, 4, 4, 0]} />
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                        </div>
                    </div>

                    {/* Detailed Table with Drill Down */}
                    <div className="bg-white dark:bg-slate-800 rounded-2xl border dark:border-slate-700 shadow-sm overflow-hidden">
                        <div className="p-6 border-b dark:border-slate-700">
                            <h3 className="text-sm font-bold text-slate-700 dark:text-slate-300 uppercase tracking-widest">Detailed Breakdown</h3>
                        </div>
                        <div className="overflow-x-auto">
                            <table className="w-full text-left">
                                <thead className="bg-slate-50 dark:bg-slate-900/50 text-xs font-bold text-slate-500 uppercase tracking-widest">
                                    <tr>
                                        <th className="px-6 py-4">Table Name</th>
                                        <th className="px-6 py-4">Field</th>
                                        <th className="px-6 py-4 text-right">Cleaned Count</th>
                                        <th className="px-6 py-4 text-right">Action</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y dark:divide-slate-700 text-sm">
                                    {reportData.flatMap(d => 
                                        Object.entries(d.fieldCounts).map(([field, count]) => (
                                            <tr key={`${d.tableId}-${field}`} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                                                <td className="px-6 py-4 font-medium text-slate-700 dark:text-slate-300">{d.tableName}</td>
                                                <td className="px-6 py-4 text-slate-500 dark:text-slate-400">{field}</td>
                                                <td className="px-6 py-4 text-right font-mono font-bold text-steel-600 dark:text-steel-400">{String(count)}</td>
                                                <td className="px-6 py-4 text-right">
                                                    <button 
                                                        onClick={() => onDrillDown(d.tableId, field)}
                                                        className="text-xs font-bold text-steel-600 hover:text-steel-700 dark:text-steel-400 dark:hover:text-steel-300 underline underline-offset-4"
                                                    >
                                                        Review Records
                                                    </button>
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default CleaningReport;
