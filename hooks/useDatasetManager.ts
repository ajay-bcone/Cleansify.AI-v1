import {
    useState,
    useMemo,
    useCallback
} from 'react';

import { DataSet, DataRow } from '../types';

export const useDatasetManager = () => {

    const [
        dataSets,
        setDataSets
    ] = useState<
        Record<string, DataSet>
    >({});

    const [
        activeDataSetId,
        setActiveDataSetId
    ] = useState<string | null>(null);

    const activeDataSet =
        useMemo(() => {

            if (!activeDataSetId) {
                return null;
            }

            return dataSets[
                activeDataSetId
            ];

        }, [
            activeDataSetId,
            dataSets
        ]);

    const addDataset = useCallback(({

        data,
        headers,
        fileName,
        sourceFile,
        sheetName,
        sapMetadata

    }: any) => {

        const id =
            `${Date.now()}-${Math.random()
                .toString(36)
                .substring(2, 9)}`;

        const safeData =
            Array.isArray(data)
                ? data
                : [];

        const dataWithIds =
            safeData.map((
                row: DataRow,
                index: number
            ) => ({
                ...row,
                _recordId:
                    `${id}-${index}`
            }));

        const newDataSet: DataSet = {

            id,

            name:
                fileName ||
                'Untitled Dataset',

            sourceFile,

            sheetName,

            originalData:
                dataWithIds,

            transformedData:
                dataWithIds,

            headers,

            rules: {},

            history: {
                past: [],
                present: [],
                future: []
            },

            sapMetadata
        };

        setDataSets(prev => ({
            ...prev,
            [id]: newDataSet
        }));

        setActiveDataSetId(id);

        return id;

    }, []);

    const removeDataset =
        useCallback((
            id: string
        ) => {

            setDataSets(prev => {

                const next = {
                    ...prev
                };

                delete next[id];

                return next;
            });

            if (
                activeDataSetId === id
            ) {

                setActiveDataSetId(
                    null
                );
            }

        }, [
            activeDataSetId
        ]);

    const switchDataset =
        useCallback((
            id: string
        ) => {

            setActiveDataSetId(id);

        }, []);

    const clearWorkspace =
        useCallback(() => {

            setDataSets({});

            setActiveDataSetId(null);

        }, []);

    const updateDataset =
        useCallback((
            id: string,
            updates: Partial<DataSet>
        ) => {

            setDataSets(prev => ({

                ...prev,

                [id]: {

                    ...prev[id],

                    ...updates
                }
            }));

        }, []);

    return {

        dataSets,

        activeDataSet,

        activeDataSetId,

        addDataset,

        removeDataset,

        switchDataset,

        clearWorkspace,

        updateDataset,

        setDataSets
    };
};