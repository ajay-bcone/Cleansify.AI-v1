import axios from 'axios';

const API_BASE =
    'http://127.0.0.1:8000/api';


export const importValidationRules =
    async (
        file: File,
        dataSets: any[]
    ) => {

    const formData =
        new FormData();

    formData.append(
        'file',
        file
    );

    formData.append(
        'dataSets',
        JSON.stringify(dataSets)
    );

    return axios.post(
        `${API_BASE}/validation/import-rules`,
        formData,
        {}
    );
};


export const uploadReferenceFile =
    async (
        file: File
    ) => {

    const formData =
        new FormData();

    formData.append(
        'file',
        file
    );

    return axios.post(
        `${API_BASE}/validation/reference-upload`,
        formData,
        {
            headers: {
                'Content-Type':
                    'multipart/form-data'
            }
        }
    );
};


export const previewValidationRules =
    async (
        payload: any
    ) => {

    return axios.post(
        `${API_BASE}/validation/preview`,
        payload
    );
};
