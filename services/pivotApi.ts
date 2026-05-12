import axios from 'axios';

const apiClient = axios.create({
    baseURL: 'http://localhost:8000',
    headers: {
        'Content-Type': 'application/json'
    }
});

export interface PivotValue {
    column: string;
    aggregation: string;
}

export interface PivotRequest {
    data: any[];
    rows: string[];
    columns: string[];
    values: PivotValue[];
    filters?: Record<string, string[]>;
    sort_config?: {
        key: string;
        direction: 'asc' | 'desc';
    } | null;
}

export interface PivotPreviewResponse {
    success: boolean;
    preview_data: any[];
    total_rows?: number;
}

export const fetchPivotPreview = async (
    payload: PivotRequest
): Promise<any[]> => {

    try {

        const response = await apiClient.post<PivotPreviewResponse>(
            '/pivot/preview',
            payload
        );

        return response.data.preview_data || [];

    } catch (error) {

        console.error(
            'Pivot preview API error:',
            error
        );

        return [];
    }
};