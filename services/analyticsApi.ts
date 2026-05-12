const API_URL = 'http://localhost:8000/api';

export const fetchDashboardAnalytics = async (
    dataSets: any
) => {

    const response = await fetch(
        `${API_URL}/analytics/dashboard`,
        {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                dataSets
            })
        }
    );

    if (!response.ok) {
        throw new Error('Failed to fetch analytics');
    }

    return response.json();
};