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
            <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/80 backdrop-blur-sm">
                <div className="bg-white dark:bg-slate-900 p-8 rounded-2xl shadow-xl border dark:border-slate-800">
                    <div className="flex flex-col items-center gap-4">
                        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
                        <p className="text-lg font-semibold text-slate-700 dark:text-slate-300">
                            Loading analytics...
                        </p>
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                            Calculating data quality metrics
                        </p>
                    </div>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/80 backdrop-blur-sm">
                <div className="bg-white dark:bg-slate-900 p-8 rounded-2xl shadow-xl border dark:border-slate-800 max-w-md">
                    <div className="flex flex-col items-center gap-4 text-center">
                        <div className="text-5xl">⚠️</div>
                        <p className="text-red-500 font-semibold text-lg">
                            {error}
                        </p>
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                            Unable to load analytics data. Please try again.
                        </p>
                        <div className="flex gap-3 mt-4">
                            <button
                                onClick={() => window.location.reload()}
                                className="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg font-medium transition-colors"
                            >
                                Retry
                            </button>
                            <button
                                onClick={onClose}
                                className="px-4 py-2 bg-slate-200 hover:bg-slate-300 dark:bg-slate-700 dark:hover:bg-slate-600 rounded-lg font-medium transition-colors"
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    if (!analytics) return null;

    // Safe accessors with defaults
    const qualityAfter = analytics.dataQualityAfter || 0;
    const qualityBefore = analytics.dataQualityBefore || 0;
    const qualityImprovement = analytics.dataQualityImprovement || 0;
    const hasData = analytics.totalRecords > 0;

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
                        className="p-2 hover:bg-slate-200 dark:hover:bg-slate-800 rounded-full transition-colors text-slate-600 dark:text-slate-400"
                    >
                        ✕
                    </button>

                </div>

                {/* Content */}
                <div className="flex-grow overflow-y-auto p-6 lg:p-8">

                    {/* No Data State */}
                    {!hasData && (
                        <div className="flex flex-col items-center justify-center min-h-[400px] text-center">
                            <div className="text-6xl mb-4">📊</div>
                            <h3 className="text-2xl font-bold text-slate-700 dark:text-slate-300 mb-2">
                                No Data Available
                            </h3>
                            <p className="text-slate-500 dark:text-slate-400 mb-6">
                                Upload datasets and apply transformations to see analytics
                            </p>
                            <button
                                onClick={onClose}
                                className="px-6 py-3 bg-blue-500 hover:bg-blue-600 text-white rounded-lg font-medium transition-colors"
                            >
                                Get Started
                            </button>
                        </div>
                    )}

                    {hasData && (
                        <>
                    {/* Smart Summary Banner */}
                    {analytics.smartSummary && (
                        <div className="mb-8 bg-gradient-to-r from-blue-500 to-indigo-600 p-6 rounded-2xl shadow-lg text-white animate-fade-in">
                            <div className="flex items-start gap-4">
                                <div className="text-3xl flex-shrink-0">💡</div>
                                <div className="flex-1">
                                    <h3 className="text-xl font-bold mb-2">Executive Summary</h3>
                                    <p className="text-white/90 text-base sm:text-lg leading-relaxed">
                                        {analytics.smartSummary}
                                    </p>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* KPI Cards - Enhanced with Before/After */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-8">

                        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border dark:border-slate-800 shadow-sm hover:shadow-md transition-shadow">

                            <span className="text-sm font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                                Data Quality Score
                            </span>

                            <div className="mt-4 flex items-end gap-3">

                                <span className={`text-4xl sm:text-5xl font-black ${
                                    qualityAfter >= 90 ? 'text-green-500' :
                                    qualityAfter >= 70 ? 'text-yellow-500' :
                                    'text-red-500'
                                }`}>
                                    {qualityAfter.toFixed(1)}%
                                </span>

                                {qualityImprovement > 0 && (
                                    <span className="text-lg font-semibold text-green-600 mb-2">
                                        ↑ +{qualityImprovement.toFixed(1)}%
                                    </span>
                                )}

                            </div>

                            {qualityBefore > 0 && (
                                <div className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                                    From {qualityBefore.toFixed(1)}% → {qualityAfter.toFixed(1)}%
                                </div>
                            )}

                        </div>

                        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border dark:border-slate-800 shadow-sm hover:shadow-md transition-shadow">

                            <span className="text-sm font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                                Total Records
                            </span>

                            <div className="mt-4">

                                <span className="text-4xl font-black text-slate-700 dark:text-slate-200">
                                    {(analytics.totalRecords || 0).toLocaleString()}
                                </span>

                            </div>

                            <div className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                                {(analytics.totalCleanedRecords || 0).toLocaleString()} records cleaned
                            </div>

                        </div>

                        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border dark:border-slate-800 shadow-sm hover:shadow-md transition-shadow">

                            <span className="text-sm font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                                Missing Values
                            </span>

                            <div className="mt-4 flex items-end gap-3">

                                <span className="text-4xl font-black text-amber-600 dark:text-amber-500">
                                    {(analytics.missingValueMetrics?.missingPercentageAfter || 0).toFixed(1)}%
                                </span>

                                {(analytics.missingValueMetrics?.improvement || 0) > 0 && (
                                    <span className="text-lg font-semibold text-green-600 mb-2">
                                        ↓ -{(analytics.missingValueMetrics.improvement).toFixed(1)}%
                                    </span>
                                )}

                            </div>

                            <div className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                                {(analytics.missingValueMetrics?.missingValuesFilled || 0).toLocaleString()} values filled
                            </div>

                        </div>

                        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border dark:border-slate-800 shadow-sm hover:shadow-md transition-shadow">

                            <span className="text-sm font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                                Duplicates Removed
                            </span>

                            <div className="mt-4">

                                <span className="text-4xl font-black text-red-600 dark:text-red-500">
                                    {(analytics.duplicateMetrics?.duplicatesRemovedCount || 0).toLocaleString()}
                                </span>

                            </div>

                            <div className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                                {(analytics.duplicateMetrics?.duplicatePercentageAfter || 0).toFixed(1)}% remaining
                            </div>

                        </div>

                    </div>

                    {/* Quality Breakdown - Before vs After */}
                    {analytics.qualityBreakdownBefore && Object.keys(analytics.qualityBreakdownBefore).length > 0 && (
                        <div className="mb-8 bg-white dark:bg-slate-900 p-6 rounded-2xl border dark:border-slate-800 shadow-sm">
                            <h3 className="text-lg font-bold mb-6 text-slate-800 dark:text-slate-100">
                                Data Quality Breakdown (Before → After)
                            </h3>

                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                                {Object.entries(analytics.qualityBreakdownBefore).map(([key, beforeValue]: [string, any]) => {
                                    const afterValue = analytics.qualityBreakdownAfter?.[key] || 0;
                                    const improvement = afterValue - beforeValue;
                                    
                                    return (
                                        <div key={key} className="text-center p-4 bg-slate-50 dark:bg-slate-800 rounded-xl">
                                            <div className="text-sm font-semibold text-slate-500 dark:text-slate-400 uppercase mb-3">
                                                {key}
                                            </div>
                                            
                                            <div className="flex items-center justify-center gap-2 sm:gap-3">
                                                <div className="text-right">
                                                    <div className="text-slate-400 dark:text-slate-500 text-xs">Before</div>
                                                    <div className="text-xl sm:text-2xl font-bold text-slate-600 dark:text-slate-300">
                                                        {(beforeValue || 0).toFixed(1)}%
                                                    </div>
                                                </div>
                                                
                                                <div className="text-xl sm:text-2xl text-slate-400 dark:text-slate-500">→</div>
                                                
                                                <div className="text-left">
                                                    <div className="text-slate-400 dark:text-slate-500 text-xs">After</div>
                                                    <div className="text-xl sm:text-2xl font-bold text-green-600 dark:text-green-500">
                                                        {(afterValue || 0).toFixed(1)}%
                                                    </div>
                                                </div>
                                            </div>
                                            
                                            {improvement !== 0 && (
                                                <div className={`mt-2 text-sm font-semibold ${improvement > 0 ? 'text-green-600 dark:text-green-500' : 'text-red-600 dark:text-red-500'}`}>
                                                    {improvement > 0 ? '↑' : '↓'} {Math.abs(improvement).toFixed(1)}%
                                                </div>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    )}

                    {/* Charts */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">

                        {/* Standardization Impact */}
                        {analytics.standardizationMetrics && analytics.standardizationMetrics.totalStandardized > 0 && (
                            <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border dark:border-slate-800 shadow-sm">

                                <h3 className="text-lg font-bold mb-6 text-slate-800 dark:text-slate-100">
                                    Standardization Impact
                                </h3>

                                <div className="space-y-4">
                                    <div className="flex justify-between items-center p-4 bg-slate-50 dark:bg-slate-800 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors">
                                        <span className="font-medium text-slate-700 dark:text-slate-300">Unique Values Reduced</span>
                                        <span className="text-2xl font-bold text-indigo-600 dark:text-indigo-500">
                                            {(analytics.standardizationMetrics.totalStandardized || 0).toLocaleString()}
                                        </span>
                                    </div>

                                    <div className="flex justify-between items-center p-4 bg-slate-50 dark:bg-slate-800 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors">
                                        <span className="font-medium text-slate-700 dark:text-slate-300">Reduction Percentage</span>
                                        <span className="text-2xl font-bold text-green-600 dark:text-green-500">
                                            {(analytics.standardizationMetrics.uniqueValuesReduction || 0).toFixed(1)}%
                                        </span>
                                    </div>

                                    <div className="mt-4 pt-4 border-t dark:border-slate-700">
                                        <div className="flex justify-between text-sm text-slate-600 dark:text-slate-400 mb-1">
                                            <span>Before:</span>
                                            <span className="font-medium">{(analytics.standardizationMetrics.uniqueValuesBeforeCount || 0).toLocaleString()} unique values</span>
                                        </div>
                                        <div className="flex justify-between text-sm text-slate-600 dark:text-slate-400">
                                            <span>After:</span>
                                            <span className="font-medium">{(analytics.standardizationMetrics.uniqueValuesAfterCount || 0).toLocaleString()} unique values</span>
                                        </div>
                                    </div>
                                </div>

                            </div>
                        )}

                        {/* Transformation Impact */}
                        {analytics.transformationImpact && analytics.transformationImpact.mostImpactfulTransformations && analytics.transformationImpact.mostImpactfulTransformations.length > 0 && (
                            <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border dark:border-slate-800 shadow-sm">

                                <h3 className="text-lg font-bold mb-6 text-slate-800 dark:text-slate-100">
                                    Most Impactful Transformations
                                </h3>

                                <div className="h-72">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <BarChart
                                            data={analytics.transformationImpact.mostImpactfulTransformations}
                                            layout="vertical"
                                            margin={{ left: 10, right: 10 }}
                                        >
                                            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                                            <XAxis type="number" />
                                            <YAxis
                                                type="category"
                                                dataKey="type"
                                                width={120}
                                                tick={{ fontSize: 12 }}
                                            />
                                            <Tooltip 
                                                contentStyle={{
                                                    backgroundColor: 'rgba(15, 23, 42, 0.9)',
                                                    border: 'none',
                                                    borderRadius: '8px',
                                                    color: '#fff'
                                                }}
                                            />
                                            <Bar
                                                dataKey="recordsAffected"
                                                fill="#0ea5e9"
                                                name="Records Affected"
                                                radius={[0, 4, 4, 0]}
                                            />
                                        </BarChart>
                                    </ResponsiveContainer>
                                </div>

                            </div>
                        )}

                        {/* Pie Chart */}
                        {analytics.transformationsByType && analytics.transformationsByType.length > 0 ? (
                            <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border dark:border-slate-800 shadow-sm">

                                <h3 className="text-lg font-bold mb-6 text-slate-800 dark:text-slate-100">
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
                                                }) => {
                                                    const displayName = name && name.length > 15 ? name.substring(0, 12) + '...' : name;
                                                    return `${displayName || ''} (${((percent || 0) * 100).toFixed(0)}%)`;
                                                }}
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
                                                formatter={(value: any) => [value, 'Count']}
                                                contentStyle={{
                                                    backgroundColor: 'rgba(15, 23, 42, 0.9)',
                                                    border: 'none',
                                                    borderRadius: '8px',
                                                    color: '#fff'
                                                }}
                                            />

                                        </PieChart>

                                    </ResponsiveContainer>

                                </div>

                            </div>
                        ) : (
                            <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border dark:border-slate-800 shadow-sm">
                                <h3 className="text-lg font-bold mb-6 text-slate-800 dark:text-slate-100">
                                    Transformations Breakdown
                                </h3>
                                <div className="h-72 flex items-center justify-center text-slate-500 dark:text-slate-400">
                                    <div className="text-center">
                                        <div className="text-4xl mb-2">📊</div>
                                        <p>No transformations yet</p>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Top Columns */}
                        {analytics.topCleanedColumns && analytics.topCleanedColumns.length > 0 ? (
                            <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border dark:border-slate-800 shadow-sm">

                                <h3 className="text-lg font-bold mb-6 text-slate-800 dark:text-slate-100">
                                    Most Cleaned Fields
                                </h3>

                                <div className="h-72">

                                    <ResponsiveContainer width="100%" height="100%">

                                        <BarChart
                                            data={analytics.topCleanedColumns}
                                            layout="vertical"
                                            margin={{ left: 10, right: 10 }}
                                        >

                                            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />

                                            <XAxis type="number" />

                                            <YAxis
                                                type="category"
                                                dataKey="name"
                                                width={150}
                                                tick={{ fontSize: 12 }}
                                            />

                                            <Tooltip 
                                                contentStyle={{
                                                    backgroundColor: 'rgba(15, 23, 42, 0.9)',
                                                    border: 'none',
                                                    borderRadius: '8px',
                                                    color: '#fff'
                                                }}
                                            />

                                            <Bar
                                                dataKey="count"
                                                fill="#8b5cf6"
                                                radius={[0, 4, 4, 0]}
                                            />

                                        </BarChart>

                                    </ResponsiveContainer>

                                </div>

                            </div>
                        ) : (
                            <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border dark:border-slate-800 shadow-sm">
                                <h3 className="text-lg font-bold mb-6 text-slate-800 dark:text-slate-100">
                                    Most Cleaned Fields
                                </h3>
                                <div className="h-72 flex items-center justify-center text-slate-500 dark:text-slate-400">
                                    <div className="text-center">
                                        <div className="text-4xl mb-2">📋</div>
                                        <p>No fields cleaned yet</p>
                                    </div>
                                </div>
                            </div>
                        )}

                    </div>

                    {/* Column-Level Insights Table */}
                    {analytics.columnLevelInsights && analytics.columnLevelInsights.mostImprovedColumns && analytics.columnLevelInsights.mostImprovedColumns.length > 0 && (
                        <div className="mb-8 bg-white dark:bg-slate-900 p-6 rounded-2xl border dark:border-slate-800 shadow-sm">
                            <h3 className="text-lg font-bold mb-6 text-slate-800 dark:text-slate-100">
                                Column Health Insights (Top Improved)
                            </h3>

                            <div className="overflow-x-auto -mx-6 px-6">
                                <table className="w-full text-left min-w-[600px]">
                                    <thead>
                                        <tr className="border-b-2 dark:border-slate-700">
                                            <th className="pb-3 pr-4 font-semibold text-slate-600 dark:text-slate-400 text-sm">Column</th>
                                            <th className="pb-3 px-2 font-semibold text-slate-600 dark:text-slate-400 text-sm text-center">Missing (Before)</th>
                                            <th className="pb-3 px-2 font-semibold text-slate-600 dark:text-slate-400 text-sm text-center">Missing (After)</th>
                                            <th className="pb-3 px-2 font-semibold text-slate-600 dark:text-slate-400 text-sm text-center">Unique Values</th>
                                            <th className="pb-3 pl-2 font-semibold text-slate-600 dark:text-slate-400 text-sm text-center">Improvement</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {analytics.columnLevelInsights.mostImprovedColumns.map((col: any, index: number) => (
                                            <tr key={index} className="border-b dark:border-slate-700/50 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                                                <td className="py-3 pr-4 font-medium text-slate-700 dark:text-slate-300">{col.column}</td>
                                                <td className="py-3 px-2 text-center">
                                                    <span className="text-red-600 dark:text-red-500 font-medium">
                                                        {(col.before?.missing_percentage || 0).toFixed(1)}%
                                                    </span>
                                                </td>
                                                <td className="py-3 px-2 text-center">
                                                    <span className="text-green-600 dark:text-green-500 font-medium">
                                                        {(col.after?.missing_percentage || 0).toFixed(1)}%
                                                    </span>
                                                </td>
                                                <td className="py-3 px-2 text-center text-slate-700 dark:text-slate-300">
                                                    {(col.after?.unique_values_count || 0).toLocaleString()}
                                                </td>
                                                <td className="py-3 pl-2 text-center">
                                                    <span className="inline-flex items-center gap-1 px-3 py-1 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 rounded-full text-sm font-semibold">
                                                        ↑ {(col.improvement || 0).toFixed(1)}%
                                                    </span>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}

                    {/* Dataset + Recent */}
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

                        {/* Dataset Chart */}
                        <div className="lg:col-span-2 bg-white dark:bg-slate-900 p-6 rounded-2xl border dark:border-slate-800 shadow-sm">

                            <h3 className="text-lg font-bold mb-6 text-slate-800 dark:text-slate-100">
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

                                        <Tooltip 
                                            contentStyle={{
                                                backgroundColor: 'rgba(15, 23, 42, 0.9)',
                                                border: 'none',
                                                borderRadius: '8px',
                                                color: '#fff'
                                            }}
                                        />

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

                            <h3 className="text-lg font-bold mb-6 text-slate-800 dark:text-slate-100">
                                Recent Transformations
                            </h3>

                            {analytics.recentTransformations && analytics.recentTransformations.length > 0 ? (
                                <div className="space-y-4 max-h-96 overflow-y-auto">

                                    {analytics.recentTransformations.map(
                                        (action: any, index: number) => (

                                            <div
                                                key={index}
                                                className="border-b border-slate-200 dark:border-slate-700 last:border-0 pb-3 last:pb-0"
                                            >

                                                <p className="font-medium text-slate-700 dark:text-slate-300 text-sm">
                                                    {action.desc}
                                                </p>

                                                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                                                    {action.action} • {action.dataset}
                                                </p>

                                            </div>
                                        )
                                    )}

                                </div>
                            ) : (
                                <div className="flex items-center justify-center h-40 text-slate-500 dark:text-slate-400">
                                    <div className="text-center">
                                        <div className="text-3xl mb-2">🕒</div>
                                        <p className="text-sm">No recent transformations</p>
                                    </div>
                                </div>
                            )}

                        </div>

                    </div>

                    </>
                    )}

                </div>

            </div>

        </div>
    );
};

export default AnalyticsDashboard;