/**
 * AI API client - proxies Gemini calls through backend.
 * 
 * Replaces direct Gemini API calls from frontend with backend proxy.
 * Benefits:
 * - API key security (not exposed in frontend)
 * - Rate limiting control
 * - Caching capability
 * - Cost monitoring
 */

import apiClient from './apiClient';

export interface CleaningSuggestionsPayload {
    columnName: string;
    stats: {
        dataType: string;
        total: number;
        valid: number;
        missing: number;
        unique: number;
    };
    sampleData: any[];
}

export interface GeminiSuggestion {
    title: string;
    description: string;
    action: {
        type: string;
        params: Record<string, any>;
    };
}

export interface NLTransformPayload {
    command: string;
    headers: string[];
    sampleData: any[];
}

/**
 * Get AI-powered cleaning suggestions for a column.
 */
export const getCleaningSuggestionsApi = async (
    payload: CleaningSuggestionsPayload
): Promise<GeminiSuggestion[]> => {
    try {
        const response = await apiClient.post('/api/ai/suggestions', payload);
        return response.data.suggestions || [];
    } catch (error: any) {
        if (error.response?.status === 429) {
            throw new Error('RATE_LIMIT');
        }
        throw new Error(error.response?.data?.detail || 'AI service error');
    }
};

/**
 * Convert natural language command to transformation actions.
 */
export const getNLTransformationsApi = async (
    payload: NLTransformPayload
): Promise<any[]> => {
    try {
        const response = await apiClient.post('/api/ai/nl-transform', payload);
        return response.data.transformations || [];
    } catch (error: any) {
        if (error.response?.status === 429) {
            throw new Error('RATE_LIMIT');
        }
        throw new Error(error.response?.data?.detail || 'AI service error');
    }
};
