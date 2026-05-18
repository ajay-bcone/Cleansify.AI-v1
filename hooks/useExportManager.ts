import {
    useState,
    useCallback
} from 'react';

import {
    exportFileApi
} from '../services/exportService';

export const useExportManager =
    () => {

    const [
        isExporting,
        setIsExporting
    ] = useState(false);

    const exportData =
        useCallback(async (

            data: any[],

            format:
                'csv' |
                'xlsx',

            fileName: string

        ) => {

            setIsExporting(
                true
            );

            try {

                const blob =
                    await exportFileApi({

                        data,

                        format,

                        file_name:
                            fileName
                    });

                const url =
                    window.URL
                        .createObjectURL(
                            blob
                        );

                const link =
                    document
                        .createElement(
                            'a'
                        );

                link.href = url;

                link.download =
                    `${fileName}.${format}`;

                document.body
                    .appendChild(
                        link
                    );

                link.click();

                link.remove();

            } catch (error) {

                console.error(
                    'Export failed',
                    error
                );

            } finally {

                setIsExporting(
                    false
                );
            }

        }, []);

    return {

        isExporting,

        exportData
    };
};