const API_BASE = '/api';

export const apiCall = async (endpoint: string, method: string = 'GET', data: unknown = null) => {
    const token = sessionStorage.getItem('access_token');
    
    const headers: Record<string, string> = {};
    
    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }

    const config: RequestInit = {
        method,
        headers,
    };

    if (data instanceof FormData) {
        config.body = data;
        // Browser will set Content-Type with boundary for FormData
    } else if (data) {
        headers['Content-Type'] = 'application/json';
        config.body = JSON.stringify(data);
    }

    const response = await fetch(`${API_BASE}${endpoint}`, config);
    const result = await response.json().catch(() => ({}));

    if (!response.ok) {
        let errorMsg = 'API Request Failed';
        if (result.detail) {
            errorMsg = result.detail;
        } else if (result.error) {
            errorMsg = result.error;
        } else if (typeof result === 'object') {
            const firstKey = Object.keys(result)[0];
            if (firstKey && Array.isArray(result[firstKey])) {
                errorMsg = result[firstKey][0];
            } else if (firstKey && typeof result[firstKey] === 'string') {
                errorMsg = result[firstKey];
            }
        }
        throw new Error(errorMsg);
    }

    return result;
};
