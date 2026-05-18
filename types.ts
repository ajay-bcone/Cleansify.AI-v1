
export type DataRow = { 
  [key: string]: string | number | null | boolean | undefined;
  _sourceTable?: string;
  _sourceId?: string;
  _recordId?: string;
};

export type AggregationType = 'sum' | 'count' | 'avg' | 'min' | 'max';

export type PivotValue = {
    column: string;
    aggregation: AggregationType;
};

// Refined validation rule structure for the governance engine
export interface ValidationRule {
    maxLength?: number;
    minValue?: number;
    maxValue?: number;
    minDecimals?: number;
    maxDecimals?: number;
    required?: boolean;
    noSpecialChars?: boolean;
    uppercase?: boolean;
    padZeros?: number;
    pattern?: string; // Support for regex rules
    trimWhitespace?: boolean; // New rule: Trim leading/trailing and extra spaces
    titleCase?: boolean; // New rule: Convert to Title Case
    booleanFormat?: 'Yes/No' | 'True/False' | '1/0'; // New rule: Normalize boolean values
    // Reference Validation
    referenceDataSetId?: string;
    referenceColumn?: string;
    // Legacy support
    type?: 'regex' | 'min_length' | 'max_length' | 'not_empty' | 'date' | 'number' | 'time' | 'text';
    value?: string | number;
    message?: string;
}

export interface CellViolation {
    column: string;
    rule: keyof ValidationRule | 'type' | 'reference' | 'uppercase' | 'padZeros' | 'pattern' | 'trimWhitespace' | 'titleCase' | 'booleanFormat';
    message: string;
    severity?: 'error' | 'warning';
}

export type TransformationAction =
  | { type: 'REMOVE_COLUMN'; payload: { column: string } }
  | { type: 'RENAME_COLUMN'; payload: { oldName: string; newName: string } }
  | { type: 'CHANGE_TYPE'; payload: { column: string; newType: 'string' | 'number' | 'boolean' } }
  | { type: 'FILL_MISSING'; payload: { column: string; value: string | number } }
  | { type: 'REMOVE_ROWS_WITH_MISSING'; payload: { column:string } }
  | { type: 'FILTER_ROWS'; payload: { column: string; value: string; condition: 'equals' | 'not_equals' | 'contains' | 'greater_than' | 'less_than' } }
  | { type: 'UPPERCASE'; payload: { column: string } }
  | { type: 'LOWERCASE'; payload: { column: string } }
  | { type: 'USPS_ABBREVIATION'; payload: { column: string } }
  | { type: 'REMOVE_WHITESPACE'; payload: { column: string } }
  | { type: 'REMOVE_SPECIAL_CHARS'; payload: { column: string } }
  | { type: 'REPLACE_VALUE'; payload: { column: string | string[]; find: string; replace: string; useRegex?: boolean; caseSensitive?: boolean; wholeWord?: boolean; matchEntireCell?: boolean } }
  | { type: 'CONVERT_DATE_FORMAT'; payload: { column: string; inputFormat: 'DMY' | 'MDY' | 'YMD'; outputFormat: 'DMY' | 'MDY' | 'YMD'; separator: '/' | '-' | '.' } }
  | { type: 'MATH_OPERATION'; payload: { column1: string; operator: '+' | '-' | '*' | '/'; column2?: string; constant?: number; newColumn: string } }
  | { type: 'EXTRACT_PATTERN'; payload: { column: string; pattern: string; newColumn: string } }
  | { type: 'DEDUPLICATE_ROWS'; payload: { columns: string[] } }
  | { type: 'DEDUPLICATE_ENTIRE_ROWS'; payload: {} }
  | { type: 'ADD_COLUMN', payload: { columnName: string; defaultValue: string | number | null } }
  | { type: 'SET_VALIDATION_RULE', payload: { column: string; rule: ValidationRule } }
  | { type: 'PIVOT', payload: { rows: string[]; columns: string[]; values: PivotValue[] } }
  | { type: 'AUTO_CLEAN', payload: { column: string; find: any; replace: any; rowIndex: number; recordId: string }[] }
  | { type: 'PREDICT_DUPLICATES', payload: { threshold?: 'all' | '100' | '90' | '75' } };

export interface Transformation {
  id: string;
  action: TransformationAction;
  description: string;
  timestamp?: string;
  userId?: string;
}

export interface History {
  past: Transformation[][];
  present: Transformation[];
  future: Transformation[][];
}

export interface DataSet {

    id: string;

    name: string;

    sourceFile?: string;

    sheetName?: string;

    headers: string[];

    originalData: DataRow[];

    transformedData: DataRow[];

    history: {

        past: Transformation[][];

        present: Transformation[];

        future: Transformation[][];
    };

    rules: Record<
        string,
        ValidationRule
    >;

    sapMetadata?: {

        preHeaders?: any[][];

        postHeaders?: any[][];

        sheetName?: string;

        originalFileName?: string;

        originalFileBuffer?: ArrayBuffer;
    };

    processingState?: {

        isProcessing: boolean;

        error?: string;

        lastUpdated?: string;
    };
}

export interface ColumnStats {
  total: number;
  valid: number;
  missing: number;
  unique: number;
  dataType: 'string' | 'number' | 'boolean' | 'mixed';
  valueDistribution: { value: string; count: number }[];
}

export interface GeminiSuggestion {
    title: string;
    description: string;
    action: {
        type: string;
        params: { [key: string]: any };
    };
}

export type JoinType = 'inner' | 'left' | 'right' | 'full';

export interface ScoreBreakdown {
    name: number;
    address: number;
    tax_id: number;
    bank_account?: number;
    vendor_id?: number;
    email?: number;
    phone?: number;
    website?: number;
}

export interface SimilarityScore {
    total: number;
    breakdown: ScoreBreakdown;
}

export type SimilarityThresholdFilter = 'all' | '100' | '90' | '75';

export interface DuplicatePredictionResult {
    duplicateIndices: Set<number>;
    duplicateGroups: Map<number, number[]>; // Map of Group Root Index -> Member Indices
    similarityScores: Map<string, SimilarityScore>; // Key: "idx1-idx2"
    groupTotalSpends: Map<number, number>;
    groupDirectSpends: Map<number, number>;
    groupIndirectSpends: Map<number, number>;
    totalOpportunity: number;
    totalDirectOpportunity: number;
    totalIndirectOpportunity: number;
    combinedData: DataRow[]; // Store the merged pool of data for display
}

export interface SortConfig {
  key: string;
  direction: 'ascending' | 'descending';
}

export type SapModule = 'MM_MATERIAL' | 'MM_VENDOR';

export type SapFieldMapping = { [sapFieldKey: string]: string };

export interface SapValidationIssue {
    rowIndices: number[];
    severity: 'error' | 'warning';
    message: string;
    field: string;
}

export interface SapMigrationReport {
    score: number;
    issues: SapValidationIssue[];
    readyCount: number;
    totalCount: number;
}

export interface SapMapping {
    sourceColumn: string;
    targetColumn: string;
    confidence: number;
    reasoning: string;
    approved?: boolean;
}

export interface SapStandardization {
    column: string;
    find: string;
    replace: string;
    confidence: number;
    reasoning: string;
    approved?: boolean;
}

export interface SapValidation {
    column: string;
    rule: ValidationRule;
    confidence: number;
    reasoning: string;
    approved?: boolean;
}

export interface SapMigrationPlan {
    mappings: SapMapping[];
    standardizations: SapStandardization[];
    validations: SapValidation[];
}

export interface CleaningReportData {
    tableId: string;
    tableName: string;
    totalCleaned: number;
    fieldCounts: Record<string, number>;
}

export interface UserCleanedRecord {
    userId: string;
    userName: string;
    cleanedCount: number;
}
