import Papa from 'papaparse';
import * as XLSX from 'xlsx';

self.onmessage = async (e: MessageEvent) => {
    const { file, isSapTemplate } = e.data;
    const fileName = file.name.toLowerCase();

    try {
        if (fileName.endsWith('.csv')) {
            Papa.parse(file, {
                header: !isSapTemplate,
                skipEmptyLines: !isSapTemplate,
                dynamicTyping: true,
                complete: (results) => {
                    if (isSapTemplate) {
                        const rows = results.data as any[][];
                        if (rows.length < 9) {
                            self.postMessage({ error: "Invalid SAP Template format" });
                            return;
                        }
                        const preHeaders = rows.slice(0, 6);
                        const headers = rows[6] as string[];
                        const postHeaders = [rows[7]];
                        const dataRows = rows.slice(8);
                        
                        const jsonData = dataRows.map(row => {
                            const obj: any = {};
                            headers.forEach((h, i) => {
                                if (h) obj[h] = row[i];
                            });
                            return obj;
                        }).filter(row => Object.keys(row).length > 0 && Object.values(row).some(v => v !== null && v !== undefined && v !== ''));
                        
                        self.postMessage({ success: true, results: [{ data: jsonData, headers: headers.filter(Boolean), fileName: file.name, sapMetadata: { preHeaders, postHeaders } }] });
                    } else {
                        self.postMessage({ success: true, results: [{ data: results.data, headers: results.meta.fields || [], fileName: file.name }] });
                    }
                },
                error: (error) => {
                    self.postMessage({ error: error.message });
                }
            });
        } else if (fileName.match(/\.(xlsx|xls)$/)) {
            const reader = new FileReader();
            reader.onload = (e) => {
                try {
                    const data = e.target?.result as ArrayBuffer;
                    const workbook = XLSX.read(data, { type: 'array' });
                    const results: any[] = [];

                    if (isSapTemplate) {
                        const sheetName = workbook.SheetNames[0];
                        if (sheetName) {
                            const sheet = workbook.Sheets[sheetName];
                            const rows = XLSX.utils.sheet_to_json(sheet, { header: 1 }) as any[][];
                            if (rows.length >= 9) {
                                const preHeaders = rows.slice(0, 7);
                                const headers = rows[7] as string[];
                                const postHeaders: any[][] = [];
                                const dataRows = rows.slice(8);
                                
                                const jsonData = dataRows.map(row => {
                                    const obj: any = {};
                                    headers.forEach((h, i) => {
                                        if (h) obj[h] = row[i];
                                    });
                                    return obj;
                                }).filter(row => Object.keys(row).length > 0 && Object.values(row).some(v => v !== null && v !== undefined && v !== ''));
                                
                                const firstWordFileName = file.name.split(/[\s_-]+/)[0].replace(/\.[^/.]+$/, "");
                                const firstWordSheetName = sheetName.split(/[\s_-]+/)[0];
                                const displayName = `${firstWordFileName}_${firstWordSheetName}`;
                                
                                results.push({
                                    data: jsonData,
                                    headers: headers.filter(Boolean),
                                    fileName: displayName,
                                    sapMetadata: { preHeaders, postHeaders, sheetName, originalFileName: file.name, originalFileBuffer: data },
                                    sourceFile: file.name,
                                    sheetName: sheetName
                                });
                            }
                        }
                    } else {
                        const sheetName = workbook.SheetNames[0];
                        if (sheetName) {
                            const sheet = workbook.Sheets[sheetName];
                            const jsonData = XLSX.utils.sheet_to_json(sheet) as any[];
                            if (jsonData.length > 0) {
                                results.push({
                                    data: jsonData,
                                    headers: Object.keys(jsonData[0]),
                                    fileName: file.name,
                                    sourceFile: file.name,
                                    sheetName: sheetName
                                });
                            }
                        }
                    }
                    self.postMessage({ success: true, results });
                } catch (err: any) {
                    self.postMessage({ error: err.message });
                }
            };
            reader.readAsArrayBuffer(file);
        } else {
            self.postMessage({ error: "Unsupported file type" });
        }
    } catch (err: any) {
        self.postMessage({ error: err.message });
    }
};
