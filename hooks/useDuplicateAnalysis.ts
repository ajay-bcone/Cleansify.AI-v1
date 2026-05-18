import {
    useState,
    useCallback
} from 'react';

import {
    analyzeDuplicatesApi
} from '../services/duplicateService';

export const useDuplicateAnalysis =
    () => {

    const [
        duplicateResults,
        setDuplicateResults
    ] = useState<any>(
        null
    );

    const [
        isAnalyzing,
        setIsAnalyzing
    ] = useState(false);

    const analyzeDuplicates =
        useCallback(async (

            data: any[],

            mapping: Record<
                string,
                string
            >,

            threshold = 0.75

        ) => {

            setIsAnalyzing(
                true
            );

            try {

                const result =
                    await analyzeDuplicatesApi({

                        data,

                        mapping,

                        threshold
                    });

                setDuplicateResults(
                    result
                );

            } catch (error) {

                console.error(
                    'Duplicate analysis failed',
                    error
                );

            } finally {

                setIsAnalyzing(
                    false
                );
            }

        }, []);

    const clearDuplicates =
        useCallback(() => {

            setDuplicateResults(
                null
            );

        }, []);

    return {

        duplicateResults,

        isAnalyzing,

        analyzeDuplicates,

        clearDuplicates
    };
};