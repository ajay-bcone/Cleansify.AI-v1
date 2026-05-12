import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { DataSet } from '../types';
import { applyTransformations, computeCleaningMetadata, validateCell } from './dataProcessor';

export interface ReportData {
    datasetName: string;
    dateProcessed: string;
    totalRecordsBefore: number;
    totalRecordsAfter: number;
    recordsCleaned: number;
    duplicatesRemoved: number;
    nullsFixed: number;
    valuesReplaced: number;
    qualityScoreBefore: number;
    qualityScoreAfter: number;
    transformations: any[];
    validationSummary: {
        totalBefore: number;
        totalAfter: number;
        fixed: number;
        breakdown: Record<string, number>;
    };
    columnImpact: Record<string, {
        changes: number;
        nullsFixed: number;
        replacements: number;
        errorsRemaining: number;
    }>;
    changeLog: any[];
    insights: {
        mostAffectedColumn: string;
        mostFrequentIssue: string;
        improvementPercentage: number;
    };
}

export function generateReportData(dataset: DataSet): ReportData {
    const originalData = dataset.originalData;
    const transformedData = applyTransformations(originalData, dataset.history.present);
    const metadata = computeCleaningMetadata(originalData, dataset.history.present);
    
    const rules = dataset.rules || {};
    
    let nullsFixed = 0;
    let valuesReplaced = 0;
    const columnImpact: Record<string, any> = {};
    const changeLog: any[] = [];
    
    metadata.forEach(m => {
        const isNullFixed = (m.oldValue === null || m.oldValue === undefined || String(m.oldValue).trim() === '') && 
                            (m.newValue !== null && m.newValue !== undefined && String(m.newValue).trim() !== '');
        if (isNullFixed) nullsFixed++;
        else valuesReplaced++;
        
        if (!columnImpact[m.column]) {
            columnImpact[m.column] = { changes: 0, nullsFixed: 0, replacements: 0, errorsRemaining: 0 };
        }
        columnImpact[m.column].changes++;
        if (isNullFixed) columnImpact[m.column].nullsFixed++;
        else columnImpact[m.column].replacements++;
        
        changeLog.push({
            recordId: m.recordId,
            column: m.column,
            oldValue: String(m.oldValue ?? 'null'),
            newValue: String(m.newValue ?? 'null'),
            action: isNullFixed ? 'Fill Null' : 'Replace Value'
        });
    });
    
    let totalViolationsBefore = 0;
    let totalViolationsAfter = 0;
    const breakdown: Record<string, number> = {};
    
    originalData.forEach(row => {
        Object.entries(rules).forEach(([col, rule]) => {
            const violations = validateCell(row[col], rule);
            if (violations && violations.length > 0) {
                totalViolationsBefore += violations.length;
            }
        });
    });
    
    transformedData.forEach(row => {
        Object.entries(rules).forEach(([col, rule]) => {
            const violations = validateCell(row[col], rule);
            if (violations && violations.length > 0) {
                totalViolationsAfter += violations.length;
                if (!columnImpact[col]) columnImpact[col] = { changes: 0, nullsFixed: 0, replacements: 0, errorsRemaining: 0 };
                columnImpact[col].errorsRemaining += violations.length;
                violations.forEach(v => {
                    breakdown[v.rule] = (breakdown[v.rule] || 0) + 1;
                });
            }
        });
    });
    
    const totalCellsBefore = originalData.length * (originalData.length > 0 ? Object.keys(originalData[0]).filter(k => !k.startsWith('_')).length : 1);
    const totalCellsAfter = transformedData.length * (transformedData.length > 0 ? Object.keys(transformedData[0]).filter(k => !k.startsWith('_')).length : 1);
    
    const qualityScoreBefore = totalCellsBefore > 0 ? Math.max(0, ((totalCellsBefore - totalViolationsBefore) / totalCellsBefore) * 100) : 100;
    const qualityScoreAfter = totalCellsAfter > 0 ? Math.max(0, ((totalCellsAfter - totalViolationsAfter) / totalCellsAfter) * 100) : 100;
    
    const duplicatesRemoved = originalData.length - transformedData.length;
    
    const uniqueRecordsCleaned = new Set(metadata.map(m => m.recordId)).size;
    
    let mostAffectedColumn = 'N/A';
    let maxChanges = -1;
    Object.entries(columnImpact).forEach(([col, impact]) => {
        if (impact.changes > maxChanges) {
            maxChanges = impact.changes;
            mostAffectedColumn = col;
        }
    });
    
    let mostFrequentIssue = 'N/A';
    let maxIssueCount = -1;
    Object.entries(breakdown).forEach(([issue, count]) => {
        if (count > maxIssueCount) {
            maxIssueCount = count;
            mostFrequentIssue = issue;
        }
    });
    
    return {
        datasetName: dataset.name,
        dateProcessed: new Date().toLocaleString(),
        totalRecordsBefore: originalData.length,
        totalRecordsAfter: transformedData.length,
        recordsCleaned: uniqueRecordsCleaned,
        duplicatesRemoved: duplicatesRemoved > 0 ? duplicatesRemoved : 0,
        nullsFixed,
        valuesReplaced,
        qualityScoreBefore,
        qualityScoreAfter,
        transformations: dataset.history.present.map(t => ({
            action: t.action.type,
            description: t.description,
            columns: (t.action.payload as any).column || (t.action.payload as any).columns || 'N/A'
        })),
        validationSummary: {
            totalBefore: totalViolationsBefore,
            totalAfter: totalViolationsAfter,
            fixed: totalViolationsBefore - totalViolationsAfter,
            breakdown
        },
        columnImpact,
        changeLog,
        insights: {
            mostAffectedColumn,
            mostFrequentIssue,
            improvementPercentage: qualityScoreAfter - qualityScoreBefore
        }
    };
}

export function exportToPDF(reportData: ReportData) {
    const doc = new jsPDF();
    
    // Header
    doc.setFontSize(20);
    doc.text('Data Cleaning Report', 14, 22);
    doc.setFontSize(11);
    doc.setTextColor(100);
    doc.text(`Dataset: ${reportData.datasetName}`, 14, 30);
    doc.text(`Date Processed: ${reportData.dateProcessed}`, 14, 36);
    doc.text(`Total Records Processed: ${reportData.totalRecordsBefore}`, 14, 42);
    
    // Overall Summary
    doc.setFontSize(14);
    doc.setTextColor(0);
    doc.text('Overall Summary', 14, 55);
    
    autoTable(doc, {
        startY: 60,
        head: [['Metric', 'Value']],
        body: [
            ['Total Records (Before)', reportData.totalRecordsBefore.toString()],
            ['Total Records (After)', reportData.totalRecordsAfter.toString()],
            ['Records Cleaned', reportData.recordsCleaned.toString()],
            ['Duplicates Removed', reportData.duplicatesRemoved.toString()],
            ['Null Values Fixed', reportData.nullsFixed.toString()],
            ['Values Replaced', reportData.valuesReplaced.toString()],
            ['Data Quality Score (Before)', `${reportData.qualityScoreBefore.toFixed(2)}%`],
            ['Data Quality Score (After)', `${reportData.qualityScoreAfter.toFixed(2)}%`]
        ],
        theme: 'grid',
        headStyles: { fillColor: [15, 23, 42] }
    });
    
    // Smart Insights
    const finalY1 = (doc as any).lastAutoTable.finalY || 60;
    doc.setFontSize(14);
    doc.text('Smart Insights', 14, finalY1 + 15);
    autoTable(doc, {
        startY: finalY1 + 20,
        head: [['Insight', 'Detail']],
        body: [
            ['Most Affected Column', reportData.insights.mostAffectedColumn],
            ['Most Frequent Remaining Issue', reportData.insights.mostFrequentIssue],
            ['Quality Improvement', `${reportData.insights.improvementPercentage > 0 ? '+' : ''}${reportData.insights.improvementPercentage.toFixed(2)}%`]
        ],
        theme: 'grid',
        headStyles: { fillColor: [15, 23, 42] }
    });
    
    // Transformation Summary
    const finalY2 = (doc as any).lastAutoTable.finalY || finalY1 + 20;
    doc.setFontSize(14);
    doc.text('Transformation Summary', 14, finalY2 + 15);
    autoTable(doc, {
        startY: finalY2 + 20,
        head: [['Action', 'Description', 'Target']],
        body: reportData.transformations.map(t => [t.action, t.description, String(t.columns)]),
        theme: 'striped',
        headStyles: { fillColor: [15, 23, 42] }
    });
    
    // Rule Validation Summary
    const finalY3 = (doc as any).lastAutoTable.finalY || finalY2 + 20;
    doc.setFontSize(14);
    doc.text('Rule Validation Summary', 14, finalY3 + 15);
    autoTable(doc, {
        startY: finalY3 + 20,
        head: [['Metric', 'Count']],
        body: [
            ['Total Violations Detected (Before)', reportData.validationSummary.totalBefore.toString()],
            ['Violations Fixed', reportData.validationSummary.fixed.toString()],
            ['Remaining Issues', reportData.validationSummary.totalAfter.toString()]
        ],
        theme: 'grid',
        headStyles: { fillColor: [15, 23, 42] }
    });
    
    // Column-Level Impact
    doc.addPage();
    doc.setFontSize(14);
    doc.text('Column-Level Impact', 14, 20);
    autoTable(doc, {
        startY: 25,
        head: [['Column', 'Changes', 'Nulls Fixed', 'Replacements', 'Errors Remaining']],
        body: Object.entries(reportData.columnImpact).map(([col, impact]) => [
            col,
            impact.changes.toString(),
            impact.nullsFixed.toString(),
            impact.replacements.toString(),
            impact.errorsRemaining.toString()
        ]),
        theme: 'striped',
        headStyles: { fillColor: [15, 23, 42] }
    });
    
    // Record-Level Change Log (Limit to 500 for PDF performance)
    const finalY4 = (doc as any).lastAutoTable.finalY || 25;
    doc.setFontSize(14);
    doc.text('Record-Level Change Log (Sample)', 14, finalY4 + 15);
    const logSample = reportData.changeLog.slice(0, 500);
    autoTable(doc, {
        startY: finalY4 + 20,
        head: [['Record ID', 'Column', 'Old Value', 'New Value', 'Action']],
        body: logSample.map(l => [l.recordId, l.column, l.oldValue, l.newValue, l.action]),
        theme: 'striped',
        headStyles: { fillColor: [15, 23, 42] },
        styles: { fontSize: 8, cellPadding: 1, overflow: 'linebreak' }
    });
    
    const dateStr = new Date().toISOString().split('T')[0];
    doc.save(`Data_Cleaning_Report_${dateStr}.pdf`);
}

export function exportToExcel(reportData: ReportData) {
    const wb = XLSX.utils.book_new();
    
    // 1. Summary Sheet
    const summaryData = [
        ['Data Cleaning Report'],
        [],
        ['Dataset Name', reportData.datasetName],
        ['Date Processed', reportData.dateProcessed],
        ['Total Records (Before)', reportData.totalRecordsBefore],
        ['Total Records (After)', reportData.totalRecordsAfter],
        ['Records Cleaned', reportData.recordsCleaned],
        ['Duplicates Removed', reportData.duplicatesRemoved],
        ['Null Values Fixed', reportData.nullsFixed],
        ['Values Replaced', reportData.valuesReplaced],
        ['Data Quality Score (Before)', `${reportData.qualityScoreBefore.toFixed(2)}%`],
        ['Data Quality Score (After)', `${reportData.qualityScoreAfter.toFixed(2)}%`],
        [],
        ['Smart Insights'],
        ['Most Affected Column', reportData.insights.mostAffectedColumn],
        ['Most Frequent Remaining Issue', reportData.insights.mostFrequentIssue],
        ['Quality Improvement', `${reportData.insights.improvementPercentage > 0 ? '+' : ''}${reportData.insights.improvementPercentage.toFixed(2)}%`]
    ];
    const wsSummary = XLSX.utils.aoa_to_sheet(summaryData);
    XLSX.utils.book_append_sheet(wb, wsSummary, 'Summary');
    
    // 2. Transformations Sheet
    const wsTransformations = XLSX.utils.json_to_sheet(reportData.transformations);
    XLSX.utils.book_append_sheet(wb, wsTransformations, 'Transformations');
    
    // 3. Validation Summary Sheet
    const validationData = [
        ['Metric', 'Count'],
        ['Total Violations Detected (Before)', reportData.validationSummary.totalBefore],
        ['Violations Fixed', reportData.validationSummary.fixed],
        ['Remaining Issues', reportData.validationSummary.totalAfter],
        [],
        ['Remaining Issues Breakdown', 'Count']
    ];
    Object.entries(reportData.validationSummary.breakdown).forEach(([issue, count]) => {
        validationData.push([issue, count]);
    });
    const wsValidation = XLSX.utils.aoa_to_sheet(validationData);
    XLSX.utils.book_append_sheet(wb, wsValidation, 'Validation Summary');
    
    // 4. Column Impact Sheet
    const columnImpactData = Object.entries(reportData.columnImpact).map(([col, impact]) => ({
        Column: col,
        Changes: impact.changes,
        'Nulls Fixed': impact.nullsFixed,
        Replacements: impact.replacements,
        'Errors Remaining': impact.errorsRemaining
    }));
    const wsColumnImpact = XLSX.utils.json_to_sheet(columnImpactData);
    XLSX.utils.book_append_sheet(wb, wsColumnImpact, 'Column Impact');
    
    // 5. Change Log Sheet
    const wsChangeLog = XLSX.utils.json_to_sheet(reportData.changeLog);
    XLSX.utils.book_append_sheet(wb, wsChangeLog, 'Change Log');
    
    const dateStr = new Date().toISOString().split('T')[0];
    XLSX.writeFile(wb, `Data_Cleaning_Report_${dateStr}.xlsx`);
}
