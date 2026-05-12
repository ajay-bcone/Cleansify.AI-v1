import React from 'react';

interface LandingPageProps {
    onGetStarted: () => void;
}

const LandingPage: React.FC<LandingPageProps> = ({ onGetStarted }) => {
    return (
        <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans selection:bg-steel-200 dark:selection:bg-steel-800">
            {/* Navigation */}
            <nav className="border-b border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md sticky top-0 z-50">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex justify-between h-16 items-center">
                        <div className="flex items-center gap-3 text-steel-600 dark:text-steel-400">
                            <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M12 20V10"/>
                                <path d="M18 20V4"/>
                                <path d="M6 20V16"/>
                            </svg>
                            <span className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">Cleansify AI</span>
                        </div>
                        <div className="flex items-center gap-4">
                            <button className="text-sm font-medium text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white transition-colors">Documentation</button>
                            <button 
                                onClick={onGetStarted}
                                className="inline-flex items-center justify-center px-4 py-2 text-sm font-medium text-white bg-steel-600 border border-transparent rounded-lg shadow-sm hover:bg-steel-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-steel-500 transition-all"
                            >
                                Get Started
                            </button>
                        </div>
                    </div>
                </div>
            </nav>

            {/* Hero Section */}
            <main>
                <div className="relative pt-20 pb-32 overflow-hidden">
                    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 text-center">
                        <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight mb-8">
                            <span className="block text-slate-900 dark:text-white">Clean, Join, and Prep Data</span>
                            <span className="block text-transparent bg-clip-text bg-gradient-to-r from-steel-500 to-indigo-500">with AI Precision</span>
                        </h1>
                        <p className="mt-4 max-w-2xl mx-auto text-xl text-slate-600 dark:text-slate-400 mb-10">
                            Transform messy spreadsheets into reliable datasets. Use natural language to clean data, detect duplicates, and enforce SAP validation rules instantly.
                        </p>
                        <div className="flex justify-center gap-4">
                            <button 
                                onClick={onGetStarted}
                                className="inline-flex items-center justify-center px-8 py-4 text-base font-medium text-white bg-steel-600 border border-transparent rounded-xl shadow-lg hover:bg-steel-700 hover:scale-105 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-steel-500 transition-all"
                            >
                                Launch App
                            </button>
                        </div>
                    </div>
                    
                    {/* Decorative background elements */}
                    <div className="absolute top-0 left-1/2 transform -translate-x-1/2 w-full max-w-7xl h-full pointer-events-none opacity-30 dark:opacity-20">
                        <div className="absolute top-20 left-10 w-72 h-72 bg-steel-400 rounded-full mix-blend-multiply filter blur-3xl opacity-70 animate-blob"></div>
                        <div className="absolute top-20 right-10 w-72 h-72 bg-indigo-400 rounded-full mix-blend-multiply filter blur-3xl opacity-70 animate-blob animation-delay-2000"></div>
                        <div className="absolute -bottom-8 left-1/2 w-72 h-72 bg-purple-400 rounded-full mix-blend-multiply filter blur-3xl opacity-70 animate-blob animation-delay-4000"></div>
                    </div>
                </div>

                {/* Features Section */}
                <div className="py-24 bg-white dark:bg-slate-900">
                    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                        <div className="text-center mb-16">
                            <h2 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">Everything you need for data preparation</h2>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
                            {/* Feature 1 */}
                            <div className="flex flex-col items-center text-center">
                                <div className="flex items-center justify-center h-16 w-16 rounded-2xl bg-steel-100 dark:bg-steel-900/50 text-steel-600 dark:text-steel-400 mb-6">
                                    <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>
                                </div>
                                <h3 className="text-xl font-semibold text-slate-900 dark:text-white mb-3">AI-Powered Cleaning</h3>
                                <p className="text-slate-600 dark:text-slate-400">Just tell the AI what to do. "Extract the zip code", "Format as currency", or "Fix the capitalization" and watch it happen.</p>
                            </div>
                            {/* Feature 2 */}
                            <div className="flex flex-col items-center text-center">
                                <div className="flex items-center justify-center h-16 w-16 rounded-2xl bg-indigo-100 dark:bg-indigo-900/50 text-indigo-600 dark:text-indigo-400 mb-6">
                                    <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path></svg>
                                </div>
                                <h3 className="text-xl font-semibold text-slate-900 dark:text-white mb-3">SAP Validation</h3>
                                <p className="text-slate-600 dark:text-slate-400">Built-in rules for Material Master and Vendor Master data ensure your records are SAP-ready before migration.</p>
                            </div>
                            {/* Feature 3 */}
                            <div className="flex flex-col items-center text-center">
                                <div className="flex items-center justify-center h-16 w-16 rounded-2xl bg-purple-100 dark:bg-purple-900/50 text-purple-600 dark:text-purple-400 mb-6">
                                    <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg>
                                </div>
                                <h3 className="text-xl font-semibold text-slate-900 dark:text-white mb-3">Duplicate Detection</h3>
                                <p className="text-slate-600 dark:text-slate-400">Advanced fuzzy matching algorithms find hidden duplicates across your datasets to maintain a single source of truth.</p>
                            </div>
                        </div>
                    </div>
                </div>
            </main>

            {/* Footer */}
            <footer className="bg-slate-50 dark:bg-slate-950 py-12 border-t border-slate-200 dark:border-slate-800">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row justify-between items-center">
                    <div className="flex items-center gap-2 text-slate-500 mb-4 md:mb-0">
                        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M12 20V10"/>
                            <path d="M18 20V4"/>
                            <path d="M6 20V16"/>
                        </svg>
                        <span className="font-medium">Cleansify AI</span>
                    </div>
                    <p className="text-slate-500 text-sm">© {new Date().getFullYear()} Cleansify AI. All rights reserved.</p>
                </div>
            </footer>
        </div>
    );
};

export default LandingPage;
