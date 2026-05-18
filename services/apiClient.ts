import axios from 'axios';

const apiClient = axios.create({

    baseURL:
        '/api',

    headers: {
        'Content-Type':
            'application/json'
    },

    timeout: 300000
});

apiClient.interceptors.request.use(

    (config) => {

        console.log(
            'API Request:',
            config.method,
            config.url
        );

        return config;
    },

    (error) => {

        return Promise.reject(
            error
        );
    }
);

apiClient.interceptors.response.use(

    (response) => {

        return response;
    },

    (error) => {

        console.error(
            'API Error:',
            error
        );

        return Promise.reject(
            error
        );
    }
);

export default apiClient;