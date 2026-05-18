import apiClient from './apiClient';

export interface ExportPayload {

    data: any[];

    format: 'csv' | 'xlsx';

    file_name?: string;

    sheet_name?: string;
}

export const exportFileApi = async (
    payload: ExportPayload
) => {

    const response = await apiClient.post(
        '/exports/download',
        payload,
        {
            responseType: 'blob'
        }
    );

    return response.data;
};