import {
    useEffect,
    useState,
    useCallback
} from 'react';

import {
    applyTransformationsApi
} from '../services/transformationService';

import {
    Transformation,
    TransformationAction,
    DataSet
} from '../types';

const MAX_HISTORY_SIZE = 20;

export const useTransformationRunner = (

    activeDataSet: DataSet | null,

    updateDataset: (
        id: string,
        updates: Partial<DataSet>
    ) => void

) => {

    const [
        isTransforming,
        setIsTransforming
    ] = useState(false);

    const refreshTransformations =
        useCallback(async () => {

            if (!activeDataSet) {

                return;
            }

            const currentDataSet =
                activeDataSet;

            setIsTransforming(true);
            
            try {

                console.log(
                    'TRANSFORMATIONS PAYLOAD',
                    JSON.stringify(
                        currentDataSet
                            .history
                            .present
                            .map(t => t.action),
                        null,
                        2
                    )
                );

                console.log(
                    'FULL PAYLOAD',
                    JSON.stringify({
                        data: currentDataSet.originalData,
                        transformations:
                            currentDataSet.history.present
                                .map(t => t.action)
                    }, null, 2)
                );

                const response =
                    await applyTransformationsApi({

                        data:
                            currentDataSet.originalData,

                        transformations:
                            currentDataSet
                                .history
                                .present
                                .map(t => t.action)
                    });

                updateDataset(
                    currentDataSet.id,
                    {
                        transformedData:
                            response.data || []
                    }
                );

            } catch (error) {

                console.error(
                    'Transformation refresh failed',
                    error
                );
            }
                

             finally {

                setIsTransforming(false);
            }

        }, [
            activeDataSet,
            updateDataset
        ]);

    useEffect(() => {

        refreshTransformations();

    }, [
        activeDataSet?.id,
        activeDataSet?.history.present
    ]);

    const addTransformation =
        useCallback((

            action: TransformationAction,

            description: string

        ) => {

            if (!activeDataSet) {

                return;
            }

            const newTransformation:
                Transformation = {

                id:
                    crypto.randomUUID(),

                action,

                description,

                timestamp:
                    new Date()
                        .toISOString(),

                userId:
                    'system'
            };

            const currentHistory =
                activeDataSet.history;

            const newPast = [

                ...currentHistory.past,

                currentHistory.present

            ].slice(
                -MAX_HISTORY_SIZE
            );

            updateDataset(
                activeDataSet.id,
                {
                    history: {

                        past:
                            newPast,

                        present: [

                            ...currentHistory.present,

                            newTransformation
                        ],

                        future: []
                    }
                }
            );

        }, [
            activeDataSet,
            updateDataset
        ]);

    const removeTransformation =
        useCallback((

            transformationId: string

        ) => {

            if (!activeDataSet) {

                return;
            }

            const currentHistory =
                activeDataSet.history;

            const updatedPresent =
                currentHistory.present.filter(
                    transformation =>
                        transformation.id !==
                        transformationId
                );

            const newPast = [

                ...currentHistory.past,

                currentHistory.present

            ].slice(
                -MAX_HISTORY_SIZE
            );

            updateDataset(
                activeDataSet.id,
                {
                    history: {

                        past:
                            newPast,

                        present:
                            updatedPresent,

                        future: []
                    }
                }
            );

        }, [
            activeDataSet,
            updateDataset
        ]);

    const undo =
        useCallback(() => {

            if (
                !activeDataSet ||
                activeDataSet
                    .history
                    .past
                    .length === 0
            ) {

                return;
            }

            const history =
                activeDataSet.history;

            const past = [
                ...history.past
            ];

            const previous =
                past.pop();

            if (!previous) {

                return;
            }

            updateDataset(
                activeDataSet.id,
                {
                    history: {

                        past,

                        present:
                            previous,

                        future: [

                            history.present,

                            ...history.future
                        ]
                    }
                }
            );

        }, [
            activeDataSet,
            updateDataset
        ]);

    const redo =
        useCallback(() => {

            if (
                !activeDataSet ||
                activeDataSet
                    .history
                    .future
                    .length === 0
            ) {

                return;
            }

            const history =
                activeDataSet.history;

            const future = [
                ...history.future
            ];

            const next =
                future.shift();

            if (!next) {

                return;
            }

            updateDataset(
                activeDataSet.id,
                {
                    history: {

                        past: [

                            ...history.past,

                            history.present
                        ],

                        present:
                            next,

                        future
                    }
                }
            );

        }, [
            activeDataSet,
            updateDataset
        ]);

    return {

        isTransforming,

        addTransformation,

        removeTransformation,

        undo,

        redo,

        refreshTransformations
    };
};