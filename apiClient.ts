import { ColumnStats, GeminiSuggestion } from './types';
import { getCleaningSuggestions as getClientSideSuggestions } from './services/geminiService';

/**
 * TOGGLE THIS FLAG WHEN RUNNING LOCALLY
 * Set to `true` to route all heavy processing and AI calls to your local Python FastAPI server.
 * Set to `false` to run everything in the browser (default for AI Studio preview).
 */
export const USE_PYTHON_BACKEND = false;

const PYTHON_API_URL = 'http://localhost:8000/api';

export const apiClient = {
    /**
     * Analyze a column for AI cleaning suggestions.
     * Routes to Python backend if USE_PYTHON_BACKEND is true.
     */
    async analyzeColumn(column: string, stats: ColumnStats, sampleData: any[]): Promise<GeminiSuggestion[]> {
        if (USE_PYTHON_BACKEND) {
            try {
                const response = await fetch(`${PYTHON_API_URL}/analyze-column`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        column,
                        stats,
                        sample_data: sampleData
                    })
                });
                
                if (!response.ok) {
                    throw new Error(`Python API Error: ${response.statusText}`);
                }
                
                const data = await response.json();
                return data.suggestions;
            } catch (error) {
                console.error("Failed to fetch from Python backend, falling back to client-side:", error);
                // Fallback to client-side if the python server isn't running
                return getClientSideSuggestions(column, stats, sampleData);
            }
        } else {
            // Run entirely in the browser (default for this environment)
            return getClientSideSuggestions(column, stats, sampleData);
        }
    },

    /**
     * Upload and parse a file.
     * Routes to Python backend (Pandas) if USE_PYTHON_BACKEND is true.
     */
    async uploadFile(file: File): Promise<{ filename: string, headers: string[], data: any[] }> {
        if (USE_PYTHON_BACKEND) {
            const formData = new FormData();
            formData.append('file', file);

            const response = await fetch(`${PYTHON_API_URL}/upload`, {
                method: 'POST',
                body: formData
            });

            if (!response.ok) {
                throw new Error(`Python API Error: ${response.statusText}`);
            }

            return response.json();
        } else {
            throw new Error("Client-side file parsing should be handled by PapaParse/XLSX directly in the component.");
        }
    }
};
