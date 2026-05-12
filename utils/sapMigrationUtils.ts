
import { DataRow, SapFieldMapping, SapMigrationReport, SapValidationIssue } from '../types';

export const SAP_MM_FIELDS = [
    { key: 'MATNR', label: 'Material Number', required: true },
    { key: 'MAKTX', label: 'Material Description', required: true, description: 'Max 40 chars' },
    { key: 'MEINS', label: 'Base Unit of Measure', required: true, description: 'ISO Code' },
    { key: 'MATKL', label: 'Material Group', required: false },
    { key: 'BRGEW', label: 'Gross Weight', required: false },
    { key: 'NTGEW', label: 'Net Weight', required: false },
];

export const SAP_VENDOR_FIELDS = [
    { key: 'LIFNR', label: 'Vendor Account No', required: false },
    { key: 'NAME1', label: 'Name', required: true },
    { key: 'ORT01', label: 'City', required: true },
    { key: 'PSTLZ', label: 'Postal Code', required: true },
    { key: 'LAND1', label: 'Country Key', required: true, description: '2-char ISO' },
    { key: 'STCD1', label: 'Tax Number 1', required: false },
];

function checkLength(val: string, max: number): boolean {
    return val.length <= max;
}

function checkIsoCountry(val: string): boolean {
    return /^[A-Z]{2}$/.test(val.toUpperCase());
}

export function validateMaterialMaster(data: DataRow[], mapping: SapFieldMapping): SapMigrationReport {
    const issues: SapValidationIssue[] = [];
    let readyCount = 0;

    const descCol = mapping['MAKTX'];
    const uomCol = mapping['MEINS'];
    const weightGross = mapping['BRGEW'];
    const weightNet = mapping['NTGEW'];

    data.forEach((row, index) => {
        let isRowValid = true;

        // 1. Description Length Check (ECC Standard is 40, S/4HANA allows more but migration often requires standardizing)
        if (descCol && row[descCol]) {
            const val = String(row[descCol]);
            if (!checkLength(val, 40)) {
                issues.push({
                    rowIndices: [index],
                    severity: 'warning',
                    message: `Description exceeds 40 characters (${val.length}). May truncate in legacy interfaces.`,
                    field: descCol
                });
                isRowValid = false;
            }
        }

        // 2. Unit of Measure Check
        if (uomCol && row[uomCol]) {
            const val = String(row[uomCol]).trim();
            if (val.length > 3) {
                 issues.push({
                    rowIndices: [index],
                    severity: 'error',
                    message: `UoM '${val}' is not a standard ISO code (expecting <= 3 chars).`,
                    field: uomCol
                });
                isRowValid = false;
            }
        } else if (uomCol && !row[uomCol]) {
             issues.push({
                    rowIndices: [index],
                    severity: 'error',
                    message: `Base Unit of Measure is missing.`,
                    field: uomCol
                });
            isRowValid = false;
        }

        // 3. Weight Consistency
        if (weightGross && weightNet && row[weightGross] && row[weightNet]) {
            const gross = parseFloat(String(row[weightGross]));
            const net = parseFloat(String(row[weightNet]));
            if (!isNaN(gross) && !isNaN(net) && net > gross) {
                 issues.push({
                    rowIndices: [index],
                    severity: 'error',
                    message: `Net Weight (${net}) cannot be greater than Gross Weight (${gross}).`,
                    field: weightNet
                });
                isRowValid = false;
            }
        }

        if (isRowValid) readyCount++;
    });

    // Group issues by message to reduce noise
    const issuesMap = new Map<string, SapValidationIssue>();

    issues.forEach(iss => {
        const key = `${iss.field}-${iss.message}`;
        if (issuesMap.has(key)) {
            issuesMap.get(key)!.rowIndices.push(...iss.rowIndices);
        } else {
            issuesMap.set(key, { ...iss });
        }
    });

    return {
        score: (readyCount / data.length) * 100,
        issues: Array.from(issuesMap.values()),
        readyCount,
        totalCount: data.length
    };
}

export function validateVendorMaster(data: DataRow[], mapping: SapFieldMapping): SapMigrationReport {
    const issues: SapValidationIssue[] = [];
    let readyCount = 0;

    const countryCol = mapping['LAND1'];
    const postalCol = mapping['PSTLZ'];
    const nameCol = mapping['NAME1'];

    data.forEach((row, index) => {
        let isRowValid = true;

        // 1. Country Code ISO Check
        if (countryCol && row[countryCol]) {
            const val = String(row[countryCol]).trim();
            if (!checkIsoCountry(val)) {
                issues.push({
                    rowIndices: [index],
                    severity: 'error',
                    message: `Country '${val}' must be a 2-character ISO code for S/4HANA BP.`,
                    field: countryCol
                });
                isRowValid = false;
            }
        } else if (countryCol) {
             issues.push({
                    rowIndices: [index],
                    severity: 'error',
                    message: `Country is mandatory for Business Partner creation.`,
                    field: countryCol
                });
            isRowValid = false;
        }

        // 2. Postal Code Check
        if (postalCol && !row[postalCol]) {
             issues.push({
                    rowIndices: [index],
                    severity: 'warning',
                    message: `Missing Postal Code.`,
                    field: postalCol
                });
             isRowValid = false;
        }

        // 3. Name Check
        if (nameCol && !row[nameCol]) {
             issues.push({
                rowIndices: [index],
                severity: 'error',
                message: `Vendor Name is mandatory.`,
                field: nameCol
            });
            isRowValid = false;
        }

        if (isRowValid) readyCount++;
    });

    // Group issues
    const issuesMap = new Map<string, SapValidationIssue>();
    issues.forEach(iss => {
        const key = `${iss.field}-${iss.message}`;
        if (issuesMap.has(key)) {
            issuesMap.get(key)!.rowIndices.push(...iss.rowIndices);
        } else {
            issuesMap.set(key, { ...iss });
        }
    });

    return {
        score: (readyCount / data.length) * 100,
        issues: Array.from(issuesMap.values()),
        readyCount,
        totalCount: data.length
    };
}
