import { apiClient } from '../apiClient';

export interface UploadResponse {
    success: boolean;
    results: any[];
}

export const uploadFile = async (
    file: File,
    isSapTemplate: boolean = false
): Promise<UploadResponse> => {

    const formData = new FormData();

    formData.append(
        'file',
        file
    );

    formData.append(
        'is_sap_template',
        String(isSapTemplate)
    );

    const response =
        await apiClient.post<UploadResponse>(
            '/ingestion/upload',
            formData,
            {
                headers: {
                    'Content-Type':
                        'multipart/form-data'
                }
            }
        );

    return response.data;
};