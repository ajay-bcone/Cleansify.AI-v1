import {
    useState
} from 'react';

export const useWorkspaceState = () => {

    const [
        selectedColumn,
        setSelectedColumn
    ] = useState<
        string | null
    >(null);

    const [
        columnFilters,
        setColumnFilters
    ] = useState<
        Record<string, string>
    >({});

    const [
        sortConfig,
        setSortConfig
    ] = useState<any>(null);

    const [
        previewTransformation,
        setPreviewTransformation
    ] = useState<any>(null);

    const [
        viewMode,
        setViewMode
    ] = useState<
        'full' | 'duplicates'
    >('full');

    const resetWorkspaceState =
        () => {

            setSelectedColumn(
                null
            );

            setColumnFilters({});

            setSortConfig(
                null
            );

            setPreviewTransformation(
                null
            );

            setViewMode(
                'full'
            );
        };

    return {

        selectedColumn,

        setSelectedColumn,

        columnFilters,

        setColumnFilters,

        sortConfig,

        setSortConfig,

        previewTransformation,

        setPreviewTransformation,

        viewMode,

        setViewMode,

        resetWorkspaceState
    };
};