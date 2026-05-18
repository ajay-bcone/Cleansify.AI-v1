import apiClient from './apiClient';

export interface DuplicateAnalysisPayload {
    data: any[];
    mapping: Record<string, string>;
    threshold?: number;
}

export const analyzeDuplicatesApi = async (
    payload: DuplicateAnalysisPayload
) => {

    const response = await apiClient.post(
        '/api/duplicates/analyze',
        payload
    );

    return response.data;
};