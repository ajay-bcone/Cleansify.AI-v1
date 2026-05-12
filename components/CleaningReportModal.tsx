import React, { useMemo, useState } from 'react';
import { DataSet } from '../types';
import { computeCleaningMetadata, CleaningMetadata } from '../utils/dataProcessor';
import Papa from 'papaparse';
import { generateReportData, exportToPDF, exportToExcel } from '../utils/reportGenerator';
import { FileText, FileSpreadsheet } from 'lucide-react';

interface CleaningReportModalProps {
    isOpen: boolean;
    onClose: () => void;
    dataSets: Record<string, DataSet>;
}

const CleaningReportModal: React.FC<CleaningReportModalProps> = ({ isOpen, onClose, dataSets }) => {
    const [selectedTable, setSelectedTable] = useState<string | null>(null);
    const [selectedField, setSelectedField] = useState<string | null>(null);

    const reportData = useMemo(() => {
        const report: Record<string, {
            datasetName: string;
            fields: Record<string, CleaningMetadata[]>;
            totalCleaned: number;
        }> = {};

        Object.values(dataSets).forEach(ds => {
            const metadata = computeCleaningMetadata(ds.originalData, ds.history.present);
            
            // Group by field, keeping only the latest change per record per field
            const latestChanges = new Map<string, CleaningMetadata>();
            metadata.forEach(m => {
                latestChanges.set(`${m.recordId}-${m.column}`, m);
            });

            const fields: Record<string, CleaningMetadata[]> = {};
            const uniqueRecords = new Set<string>();

            Array.from(latestChanges.values()).forEach(m => {
                if (!fields[m.column]) fields[m.column] = [];
                fields[m.column].push(m);
                uniqueRecords.add(m.recordId);
            });

            report[ds.id] = {
                datasetName: ds.name,
                fields,
                totalCleaned: uniqueRecords.size
            };
        });

        return report;
    }, [dataSets]);

    const handleDownload = (metadataList: CleaningMetadata[], datasetId: string) => {
        const ds = dataSets[datasetId];
        if (!ds) return;

        const csvData = metadataList.map(m => ({
            'Table Name': ds.name,
            'Record ID': m.recordId,
            'Field': m.column,
            'Old Value': m.oldValue,
            'New Value': m.newValue,
            'Timestamp': m.timestamp || '',
            'User ID': m.userId || ''
        }));

        const csv = Papa.unparse(csvData);
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.setAttribute('href', url);
        link.setAttribute('download', `cleaned_records_${ds.name}.csv`);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    if (!isOpen) return null;

    const renderDrillDown = () => {
        if (!selectedTable || !selectedField) return null;
        const tableData = reportData[selectedTable];
        const fieldData = tableData.fields[selectedField] || [];

        return (
            <div className="mt-6 border-t pt-4">
                <div className="flex justify-between items-center mb-4">
                    <h3 className="text-lg font-semibold">
                        Cleaned Records: {tableData.datasetName} &gt; {selectedField}
                    </h3>
                    <div className="flex gap-2">
                        <button 
                            onClick={() => handleDownload(fieldData, selectedTable)}
                            className="px-3 py-1.5 text-xs font-medium text-white bg-green-600 rounded-md hover:bg-green-700 transition-all shadow-sm"
                        >
                            Download CSV
                        </button>
                        <button 
                            onClick={() => { setSelectedTable(null); setSelectedField(null); }}
                            className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-200 rounded-md hover:bg-slate-300 transition-all shadow-sm"
                        >
                            Back to Summary
                        </button>
                    </div>
                </div>
                <div className="overflow-x-auto max-h-96">
                    <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-700 text-sm">
                        <thead className="bg-slate-50 dark:bg-slate-800">
                            <tr>
                                <th className="px-4 py-2 text-left font-medium text-slate-500">Record ID</th>
                                <th className="px-4 py-2 text-left font-medium text-slate-500">Old Value</th>
                                <th className="px-4 py-2 text-left font-medium text-slate-500">New Value</th>
                                <th className="px-4 py-2 text-left font-medium text-slate-500">Timestamp</th>
                                <th className="px-4 py-2 text-left font-medium text-slate-500">User ID</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 dark:divide-slate-700 bg-white dark:bg-slate-900">
                            {fieldData.map((m, idx) => (
                                <tr key={idx}>
                                    <td className="px-4 py-2 whitespace-nowrap">{m.recordId}</td>
                                    <td className="px-4 py-2 whitespace-nowrap text-red-500">{String(m.oldValue ?? 'null')}</td>
                                    <td className="px-4 py-2 whitespace-nowrap text-green-500">{String(m.newValue ?? 'null')}</td>
                                    <td className="px-4 py-2 whitespace-nowrap">{m.timestamp}</td>
                                    <td className="px-4 py-2 whitespace-nowrap">{m.userId}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        );
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
            <div className="bg-white dark:bg-slate-900 rounded-xl shadow-2xl w-full max-w-5xl max-h-[90vh] flex flex-col overflow-hidden">
                <div className="p-4 border-b dark:border-slate-800 flex justify-between items-center bg-slate-50 dark:bg-slate-950">
                    <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100">Cleaning Report</h2>
                    <button onClick={onClose} className="text-slate-500 hover:text-slate-700 dark:hover:text-slate-300">
                        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                    </button>
                </div>
                
                <div className="p-6 overflow-y-auto flex-grow">
                    {!selectedTable ? (
                        <div className="space-y-6">
                            {Object.entries(reportData).map(([dsId, data]) => (
                                <div key={dsId} className="border dark:border-slate-700 rounded-lg p-4">
                                    <div className="flex justify-between items-center mb-4">
                                        <h3 className="text-lg font-semibold text-steel-700 dark:text-steel-400">{data.datasetName}</h3>
                                        <div className="flex items-center gap-3">
                                            <span className="text-sm bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded">
                                                Total Records Cleaned: {data.totalCleaned}
                                            </span>
                                            <button
                                                onClick={() => {
                                                    const reportData = generateReportData(dataSets[dsId]);
                                                    exportToPDF(reportData);
                                                }}
                                                className="flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-white bg-red-600 rounded-md hover:bg-red-700 transition-all shadow-sm"
                                                title="Download PDF Report"
                                            >
                                                <FileText size={14} /> PDF
                                            </button>
                                            <button
                                                onClick={() => {
                                                    const reportData = generateReportData(dataSets[dsId]);
                                                    exportToExcel(reportData);
                                                }}
                                                className="flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-white bg-green-600 rounded-md hover:bg-green-700 transition-all shadow-sm"
                                                title="Download Excel Report"
                                            >
                                                <FileSpreadsheet size={14} /> Excel
                                            </button>
                                        </div>
                                    </div>
                                    {Object.keys(data.fields).length === 0 ? (
                                        <p className="text-sm text-slate-500">No cleaning transformations applied yet.</p>
                                    ) : (
                                        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                                            {Object.entries(data.fields).map(([field, changes]) => (
                                                <div 
                                                    key={field} 
                                                    onClick={() => { setSelectedTable(dsId); setSelectedField(field); }}
                                                    className="p-3 border dark:border-slate-700 rounded-md cursor-pointer hover:border-steel-500 hover:shadow-md transition-all bg-slate-50 dark:bg-slate-800/50"
                                                >
                                                    <div className="font-medium text-slate-700 dark:text-slate-200">{field}</div>
                                                    <div className="text-2xl font-bold text-steel-600 mt-1">{changes.length}</div>
                                                    <div className="text-xs text-slate-500">records cleaned</div>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            ))}
                            {Object.keys(reportData).length === 0 && (
                                <p className="text-center text-slate-500">No datasets available.</p>
                            )}
                        </div>
                    ) : (
                        renderDrillDown()
                    )}
                </div>
            </div>
        </div>
    );
};

export default CleaningReportModal;
