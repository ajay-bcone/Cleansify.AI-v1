import React, {
    useRef,
    useState,
    useEffect
} from 'react';



import { UploadCloud } from 'lucide-react';

import { uploadFile } from '../services/ingestionApi';

import { DataRow } from '../types';

interface ParsedResult {
    data: DataRow[];
    headers: string[];
    fileName: string;
    sourceFile?: string;
    sheetName?: string;
    sapMetadata?: any;
}

interface FileUploaderProps {

    onDataLoaded: (
        results: ParsedResult[]
    ) => void;

    isSapTemplate?: boolean;
}

const Spinner = () => (

    <svg
        className="animate-spin h-5 w-5 text-white"
        xmlns="http://www.w3.org/2000/svg"
        fill="none"
        viewBox="0 0 24 24"
    >

        <circle
            className="opacity-25"
            cx="12"
            cy="12"
            r="10"
            stroke="currentColor"
            strokeWidth="4"
        />

        <path
            className="opacity-75"
            fill="currentColor"
            d="M4 12a8 8 0 018-8V0C5.373 
            0 0 5.373 0 12h4zm2 5.291A7.962 
            7.962 0 014 12H0c0 3.042 1.135 
            5.824 3 7.938l3-2.647z"
        />

    </svg>
);

const FileUploader: React.FC<FileUploaderProps> = ({
    onDataLoaded,
    isSapTemplate = false
}) => {

    const fileInputRef =
        useRef<HTMLInputElement>(null);

    const [dragActive, setDragActive] =
        useState(false);

    const [isUploading, setIsUploading] =
        useState(false);

    const [uploadProgress, setUploadProgress] =
        useState(0);

    const [error, setError] =
        useState<string | null>(null);

    const [uploadedFiles, setUploadedFiles] =
        useState<string[]>([]);

    useEffect(() => {

        if (fileInputRef.current) {

            fileInputRef.current.value = '';
        }

    }, []);

    const resetState = () => {

        setError(null);

        setUploadProgress(0);
    };

    const simulateProgress = () => {

        let progress = 0;

        const interval = setInterval(() => {

            progress += 10;

            if (progress >= 90) {

                clearInterval(interval);

            } else {

                setUploadProgress(progress);
            }

        }, 150);

        return interval;
    };

    const processFiles = async (
        files: FileList | File[]
    ) => {

        try {

            resetState();

            setIsUploading(true);

            const uploadedResults: ParsedResult[] =
                [];

            const progressInterval =
                simulateProgress();

            for (const file of Array.from(files)) {

                const result =
                    await uploadFile(
                        file,
                        isSapTemplate
                    );

                if (
                    result &&
                    result.success &&
                    result.results
                ) {

                    uploadedResults.push(
                        ...result.results
                    );

                    setUploadedFiles(prev => [
                        ...prev,
                        file.name
                    ]);

                } else {

                    throw new Error(
                        `Failed to process ${file.name}`
                    );
                }
            }

            clearInterval(progressInterval);

            setUploadProgress(100);

            const safeResults = uploadedResults.filter(
                r =>
                    r &&
                    Array.isArray(r.data) &&
                    Array.isArray(r.headers)
            );

            onDataLoaded(safeResults);

            setTimeout(() => {

                setUploadProgress(0);

            }, 500);

        } catch (err: any) {

            console.error(err);

            setError(
                err?.response?.data?.detail ||
                err?.message ||
                'Failed to upload file'
            );

        } finally {

            setTimeout(() => {

                setIsUploading(false);

            }, 400);
        }
    };

    const handleFileChange = async (
        e: React.ChangeEvent<HTMLInputElement>
    ) => {

        const files = e.target.files;

        if (!files || files.length === 0) {

            return;
        }

        await processFiles(files);
    };

    const handleDrag = (
        e: React.DragEvent<HTMLDivElement>
    ) => {

        e.preventDefault();

        e.stopPropagation();

        if (
            e.type === 'dragenter' ||
            e.type === 'dragover'
        ) {

            setDragActive(true);

        } else if (
            e.type === 'dragleave'
        ) {

            setDragActive(false);
        }
    };

    const handleDrop = async (
        e: React.DragEvent<HTMLDivElement>
    ) => {

        e.preventDefault();

        e.stopPropagation();

        setDragActive(false);

        if (
            e.dataTransfer.files &&
            e.dataTransfer.files.length > 0
        ) {

            await processFiles(
                e.dataTransfer.files
            );
        }
    };

    const openFilePicker = () => {

        if (
            !isUploading &&
            fileInputRef.current
        ) {

            fileInputRef.current.click();
        }
    };

    return (

        <div className="w-full">

            <div
                onDragEnter={handleDrag}
                onDragLeave={handleDrag}
                onDragOver={handleDrag}
                onDrop={handleDrop}
                onClick={openFilePicker}
                className={`
                    relative
                    border-2
                    border-dashed
                    rounded-2xl
                    transition-all
                    duration-300
                    cursor-pointer
                    overflow-hidden
                    ${
                        dragActive
                        ? 'border-steel-500 bg-steel-50 dark:bg-steel-900/20 scale-[1.01]'
                        : 'border-slate-300 dark:border-slate-700 hover:border-steel-400 dark:hover:border-steel-600'
                    }
                    ${
                        isUploading
                        ? 'pointer-events-none opacity-80'
                        : ''
                    }
                `}
            >

                <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    accept=".csv,.xlsx,.xls"
                    onChange={handleFileChange}
                    className="hidden"
                />

                <div className="p-10 flex flex-col items-center justify-center text-center">

                    <div
                        className={`
                            w-20
                            h-20
                            rounded-2xl
                            flex
                            items-center
                            justify-center
                            mb-6
                            transition-all
                            ${
                                dragActive
                                ? 'bg-steel-600 text-white'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                            }
                        `}
                    >

                        {
                            isUploading
                            ? <Spinner />
                            : <UploadCloud size={36} />
                        }

                    </div>

                    <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100 mb-2">

                        {
                            isUploading
                            ? 'Processing Files...'
                            : isSapTemplate
                                ? 'Upload SAP Migration Templates'
                                : 'Upload Your Data Files'
                        }

                    </h2>

                    <p className="text-slate-500 dark:text-slate-400 max-w-xl leading-relaxed">

                        {
                            isSapTemplate
                            ? 'Supports SAP migration templates in CSV, XLSX, and XLS formats.'
                            : 'Drag and drop CSV or Excel files here, or click to browse.'
                        }

                    </p>

                    <div className="mt-6 flex flex-wrap gap-2 justify-center">

                        <span className="px-3 py-1 rounded-full text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                            CSV
                        </span>

                        <span className="px-3 py-1 rounded-full text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                            XLSX
                        </span>

                        <span className="px-3 py-1 rounded-full text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                            XLS
                        </span>

                    </div>

                </div>

                {
                    isUploading && (
                        <div className="absolute bottom-0 left-0 w-full h-2 bg-slate-200 dark:bg-slate-800">

                            <div
                                className="h-full bg-steel-600 transition-all duration-300"
                                style={{
                                    width: `${uploadProgress}%`
                                }}
                            />

                        </div>
                    )
                }

            </div>

            {
                uploadedFiles.length > 0 && (
                    <div className="mt-5 space-y-2">

                        <h3 className="text-xs font-black uppercase tracking-widest text-slate-400">

                            Uploaded Files

                        </h3>

                        {
                            uploadedFiles.map(
                                (file, index) => (

                                    <div
                                        key={`${file}-${index}`}
                                        className="
                                            flex
                                            items-center
                                            justify-between
                                            px-4
                                            py-3
                                            rounded-xl
                                            border
                                            border-slate-200
                                            dark:border-slate-700
                                            bg-white
                                            dark:bg-slate-900
                                        "
                                    >

                                        <div className="flex items-center gap-3">

                                            <div className="
                                                w-10
                                                h-10
                                                rounded-lg
                                                bg-green-100
                                                dark:bg-green-900/20
                                                flex
                                                items-center
                                                justify-center
                                                text-green-600
                                            ">

                                                ✓

                                            </div>

                                            <div>

                                                <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">

                                                    {file}

                                                </p>

                                                <p className="text-xs text-slate-400">

                                                    Successfully processed

                                                </p>

                                            </div>

                                        </div>

                                    </div>
                                )
                            )
                        }

                    </div>
                )
            }

            {
                error && (
                    <div className="
                        mt-5
                        p-4
                        rounded-xl
                        border
                        border-red-200
                        dark:border-red-900/40
                        bg-red-50
                        dark:bg-red-900/10
                    ">

                        <div className="flex items-start gap-3">

                            <div className="
                                w-8
                                h-8
                                rounded-lg
                                bg-red-100
                                dark:bg-red-900/20
                                flex
                                items-center
                                justify-center
                                text-red-600
                                shrink-0
                            ">

                                !

                            </div>

                            <div>

                                <h4 className="text-sm font-bold text-red-700 dark:text-red-400">

                                    Upload Failed

                                </h4>

                                <p className="text-sm text-red-600 dark:text-red-300 mt-1">

                                    {error}

                                </p>

                            </div>

                        </div>

                    </div>
                )
            }

        </div>
    );
};

export default FileUploader;