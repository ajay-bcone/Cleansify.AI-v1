import axios from "axios";

import {
    DataRow,
    TransformationAction
} from "../types";

const API_BASE_URL =
    "/api";

export interface ApplyTransformationPayload {

    data: DataRow[];

    transformations:
        TransformationAction[];
}

export interface ApplyTransformationResponse {

    success: boolean;

    data: any[];

    headers: string[];
}

export const applyTransformationsApi =
    async (
        payload: ApplyTransformationPayload
    ): Promise<ApplyTransformationResponse> => {

        try {

            const response =
                await axios.post(
                    `${API_BASE_URL}/transformations/apply`,
                    payload,
                    {
                        headers: {
                            "Content-Type":
                                "application/json"
                        }
                    }
                );

            return response.data;

        } catch (error: any) {

            console.error(
                "Transformation API Error:",
                error
            );

            console.error(
                "Backend Response:",
                error?.response?.data
            );

            throw new Error(
                error?.response?.data?.detail ||
                "Failed to apply transformations"
            );
        }
    };