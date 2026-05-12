const API_URL = 'http://127.0.0.1:8000/api/find-replace';


export const previewFindReplace = async (payload: any) => {

    const response = await fetch(
        `${API_URL}/preview`,
        {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(payload)
        }
    );

    if (!response.ok) {
        throw new Error('Failed to preview find/replace');
    }

    return response.json();
};