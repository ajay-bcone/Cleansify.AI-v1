import apiClient from './apiClient';

export interface JoinPayload {

    left_data: any[];

    right_data: any[];

    left_key: string;

    right_key: string;

    join_type:
        | 'inner'
        | 'left'
        | 'right'
        | 'outer';
}

export const executeJoinApi = async (
    payload: JoinPayload
) => {

    const response = await apiClient.post(
        '/joins/execute',
        payload
    );

    return response.data;
};
