import React, { useEffect, useState } from 'react';

import { DataSet } from '../types';

import { fetchDashboardAnalytics } from '../services/analyticsApi';

import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    PieChart,
    Pie,
    Cell,
    ComposedChart,
    Line,
    Legend
} from 'recharts';

interface AnalyticsDashboardProps {
    isOpen: boolean;
    onClose: () => void;
    dataSets: Record<string, DataSet>;
}

const COLORS = [
    '#0ea5e9',
    '#8b5cf6',
    '#10b981',
    '#f59e0b',
    '#ef4444',
    '#ec4899',
    '#3b82f6'
];

const AnalyticsDashboard: React.FC<AnalyticsDashboardProps> = ({
    isOpen,
    onClose,
    dataSets
}) => {

    const [analytics, setAnalytics] = useState<any>(null);

    const [loading, setLoading] = useState(false);

    const [error, setError] = useState<string | null>(null);

    useEffect(() => {

        const loadAnalytics = async () => {

            try {

                setLoading(true);

                setError(null);

                const response = await fetchDashboardAnalytics(dataSets);

                setAnalytics(response.data);

            } catch (err) {

                console.error(err);

                setError('Failed to load analytics');

            } finally {

                setLoading(false);
            }
        };

        if (isOpen) {
            loadAnalytics();
        }

    }, [isOpen, dataSets]);

    if (!isOpen) return null;

    if (loading) {
        return (
            <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/80">
                <div className="bg-white dark:bg-slate-900 p-8 rounded-2xl shadow-xl">
                    <p className="text-lg font-semibold">
                        Loading analytics...
                    </p>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/80">
                <div className="bg-white dark:bg-slate-900 p-8 rounded-2xl shadow-xl">
                    <p className="text-red-500 font-semibold">
                        {error}
                    </p>
                </div>
            </div>
        );
    }

    if (!analytics) return null;

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/80 backdrop-blur-sm p-4 sm:p-8 animate-fade-in">

            <div className="bg-slate-50 dark:bg-slate-950 w-full h-full max-w-7xl rounded-2xl shadow-2xl flex flex-col overflow-hidden border dark:border-slate-800">

                {/* Header */}
                <div className="p-6 border-b dark:border-slate-800 flex items-center justify-between bg-white dark:bg-slate-900">

                    <div>
                        <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100">
                            Analytics Dashboard
                        </h2>

                        <p className="text-slate-500 dark:text-slate-400 mt-1">
                            Comprehensive overview of data transformations and quality metrics.
                        </p>
                    </div>

                    <button
                        onClick={onClose}
                        className="p-2 hover:bg-slate-200 dark:hover:bg-slate-800 rounded-full transition-colors"
                    >
                        ✕
                    </button>

                </div>

                {/* Content */}
                <div className="flex-grow overflow-y-auto p-6 lg:p-8">

                    {/* KPI Cards */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">

                        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border dark:border-slate-800 shadow-sm">

                            <span className="text-sm font-semibold text-slate-500 uppercase tracking-wider">
                                Overall Data Quality
                            </span>

                            <div className="mt-4">

                                <span className="text-5xl font-black text-green-500">
                                    {analytics.dataQualityScore}%
                                </span>

                            </div>

                        </div>

                        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border dark:border-slate-800 shadow-sm">

                            <span className="text-sm font-semibold text-slate-500 uppercase tracking-wider">
                                Total Records
                            </span>

                            <div className="mt-4">

                                <span className="text-4xl font-black">
                                    {analytics.totalRecords.toLocaleString()}
                                </span>

                            </div>

                        </div>

                        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border dark:border-slate-800 shadow-sm">

                            <span className="text-sm font-semibold text-slate-500 uppercase tracking-wider">
                                Cleaned Records
                            </span>

                            <div className="mt-4">

                                <span className="text-4xl font-black text-steel-600">
                                    {analytics.totalCleanedRecords.toLocaleString()}
                                </span>

                            </div>

                        </div>

                        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border dark:border-slate-800 shadow-sm">

                            <span className="text-sm font-semibold text-slate-500 uppercase tracking-wider">
                                Total Transformations
                            </span>

                            <div className="mt-4">

                                <span className="text-4xl font-black text-indigo-600">
                                    {analytics.transformationsByType.reduce(
                                        (acc: number, item: any) => acc + item.value,
                                        0
                                    )}
                                </span>

                            </div>

                        </div>

                    </div>

                    {/* Charts */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">

                        {/* Pie Chart */}
                        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border dark:border-slate-800 shadow-sm">

                            <h3 className="text-lg font-bold mb-6">
                                Transformations Breakdown
                            </h3>

                            <div className="h-72">

                                <ResponsiveContainer width="100%" height="100%">

                                    <PieChart>

                                        <Pie
                                            data={analytics.transformationsByType}
                                            cx="50%"
                                            cy="50%"
                                            innerRadius={60}
                                            outerRadius={100}
                                            dataKey="value"
                                            label={({
                                                name,
                                                value,
                                                percent
                                            }) =>
                                               `${name}: ${value} (${(
                                                    (percent || 0) * 100
                                                ).toFixed(0)}%)`
                                            }
                                            labelLine={true}
                                        >

                                            {analytics.transformationsByType.map(
                                                (_: any, index: number) => (
                                                    <Cell
                                                        key={index}
                                                        fill={COLORS[index % COLORS.length]}
                                                    />
                                                )
                                            )}

                                        </Pie>

                                        <Tooltip 
                                            formatter={(value: any) => [`${value}`, 'Transformations']}
                                        />

                                    </PieChart>

                                </ResponsiveContainer>

                            </div>

                        </div>

                        {/* Top Columns */}
                        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border dark:border-slate-800 shadow-sm">

                            <h3 className="text-lg font-bold mb-6">
                                Most Cleaned Fields
                            </h3>

                            <div className="h-72">

                                <ResponsiveContainer width="100%" height="100%">

                                    <BarChart
                                        data={analytics.topCleanedColumns}
                                        layout="vertical"
                                    >

                                        <CartesianGrid strokeDasharray="3 3" />

                                        <XAxis type="number" />

                                        <YAxis
                                            type="category"
                                            dataKey="name"
                                        />

                                        <Tooltip />

                                        <Bar
                                            dataKey="count"
                                            fill="#8b5cf6"
                                        />

                                    </BarChart>

                                </ResponsiveContainer>

                            </div>

                        </div>

                    </div>

                    {/* Dataset + Recent */}
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

                        {/* Dataset Chart */}
                        <div className="lg:col-span-2 bg-white dark:bg-slate-900 p-6 rounded-2xl border dark:border-slate-800 shadow-sm">

                            <h3 className="text-lg font-bold mb-6">
                                Cleaning Impact by Dataset
                            </h3>

                            <div className="h-72">

                                <ResponsiveContainer width="100%" height="100%">

                                    <ComposedChart
                                        data={analytics.cleaningByDataset}
                                    >

                                        <CartesianGrid strokeDasharray="3 3" />

                                        <XAxis dataKey="name" />

                                        <YAxis />

                                        <Tooltip />

                                        <Legend />

                                        <Bar
                                            dataKey="total"
                                            fill="#94a3b8"
                                        />

                                        <Bar
                                            dataKey="cleaned"
                                            fill="#0ea5e9"
                                        />

                                        <Line
                                            type="monotone"
                                            dataKey="prc"
                                            stroke="#f59e0b"
                                        />

                                    </ComposedChart>

                                </ResponsiveContainer>

                            </div>

                        </div>

                        {/* Recent Transformations */}
                        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border dark:border-slate-800 shadow-sm">

                            <h3 className="text-lg font-bold mb-6">
                                Recent Transformations
                            </h3>

                            <div className="space-y-4">

                                {analytics.recentTransformations.map(
                                    (action: any, index: number) => (

                                        <div
                                            key={index}
                                            className="border-b border-slate-200 dark:border-slate-800 pb-3"
                                        >

                                            <p className="font-medium">
                                                {action.desc}
                                            </p>

                                            <p className="text-xs text-slate-500 mt-1">
                                                {action.action} • {action.dataset}
                                            </p>

                                        </div>
                                    )
                                )}

                            </div>

                        </div>

                    </div>

                </div>

            </div>

        </div>
    );
};

export default AnalyticsDashboard;