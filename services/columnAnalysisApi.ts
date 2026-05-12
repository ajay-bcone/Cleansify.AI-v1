import { DataRow, ColumnStats, ValidationRule } from "../types";

const API_BASE_URL = "http://localhost:8000/api/column-analysis";

export interface AnalyzeColumnResponse {
    stats: ColumnStats;
    violationsCount: number;
    qualityPercentage: number;
    suggestions: any[];
}

export interface ExtractEntityResponse {
    extractedValue: string | null;
    rowIndex: number;
    recordId?: string | number;
}

export interface FormatValueResponse {
    formattedValue: string | null;
    rowIndex: number;
    recordId?: string | number;
}

export const analyzeColumnApi = async (
    column: string,
    data: DataRow[],
    existingRule?: ValidationRule | null,
    isAiEnabled: boolean = true
): Promise<AnalyzeColumnResponse> => {
    const response = await fetch(`${API_BASE_URL}/analyze`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify({
            column,
            data,
            existingRule,
            isAiEnabled,
        }),
    });

    if (!response.ok) {
        throw new Error("Failed to analyze column");
    }

    return response.json();
};

export const extractEntitiesApi = async (
    column: string,
    data: DataRow[],
    description: string
): Promise<ExtractEntityResponse[]> => {
    const response = await fetch(`${API_BASE_URL}/extract`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify({
            column,
            data,
            description,
        }),
    });

    if (!response.ok) {
        throw new Error("Failed to extract entities");
    }

    return response.json();
};

export const standardizeFormatApi = async (
    column: string,
    data: DataRow[],
    description: string
): Promise<FormatValueResponse[]> => {
    const response = await fetch(`${API_BASE_URL}/format`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify({
            column,
            data,
            description,
        }),
    });

    if (!response.ok) {
        throw new Error("Failed to standardize format");
    }

    return response.json();
};