/**
 * Auto-clean API client - calls backend for rule-based fix generation.
 * 
 * Replaces frontend utils/autoCleaner.ts logic with backend service.
 */

import apiClient from './apiClient';

export interface AutoCleanPayload {
    data: any[];
    rules: Record<string, any>;
    allowedValueSets: Record<string, any[]>;
    missingValueStrategy?: 'mode' | 'mean' | 'median' | 'custom' | 'unknown';
    customMissingValue?: any;
}

export interface ProposedFix {
    rowIndex: number;
    recordId: string;
    column: string;
    originalValue: any;
    newValue: any;
    confidence: number;
    ruleApplied: string;
    autoApplied: boolean;
}

export const analyzeAutoClean = async (
    payload: AutoCleanPayload
): Promise<ProposedFix[]> => {
    const response = await apiClient.post(
        '/api/autoclean/analyze',
        payload
    );

    return response.data.fixes;
};
