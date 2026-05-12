import axios from 'axios';

const API_BASE =
    'http://127.0.0.1:8000/api';


export const analyzeSapAutoClean = async (
    data: any[],
    rulesFile: File,
    referenceFile: File
) => {

    const formData = new FormData();

    formData.append(
        'rules_file',
        rulesFile
    );

    formData.append(
        'reference_file',
        referenceFile
    );

    formData.append(
        'data',
        JSON.stringify(data)
    );

    return axios.post(
        `${API_BASE}/sap-autoclean/analyze`,
        formData,
        {
            headers: {
                'Content-Type':
                    'multipart/form-data'
            }
        }
    );
};