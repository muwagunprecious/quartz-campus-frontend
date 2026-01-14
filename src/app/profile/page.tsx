
'use client';

import React from 'react';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

export default function ProfilePage() {
    const { user, loading, isAuthenticated } = useAuth();
    const router = useRouter();

    useEffect(() => {
        if (!loading && !isAuthenticated) {
            router.push('/auth/login');
        }
    }, [loading, isAuthenticated, router]);

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
            </div>
        );
    }

    return (
        <div className="min-h-screen flex flex-col bg-gray-50">
            <main className="flex-grow container max-w-[1000px] mx-auto px-4 py-8 md:py-12">
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    {/* Sidebar / Info */}
                    <div className="lg:col-span-1">
                        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                            <div className="h-32 bg-primary/10 relative">
                                <div className="absolute -bottom-10 left-1/2 -translate-x-1/2 p-1 bg-white rounded-full">
                                    <div className="w-20 h-20 bg-deepblue rounded-full flex items-center justify-center text-white text-2xl font-bold">
                                        {user?.name?.[0].toUpperCase()}
                                    </div>
                                </div>
                            </div>
                            <div className="pt-12 pb-8 px-6 text-center border-b border-gray-50">
                                <h1 className="text-xl font-bold text-deepblue">{user?.name}</h1>
                                <p className="text-sm text-textmuted">{user?.email}</p>
                                <div className="mt-4 flex flex-center gap-2">
                                    <span className="px-3 py-1 bg-primary/10 text-primary text-xs font-bold rounded-full">
                                        {user?.role}
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Stats & Details */}
                    <div className="lg:col-span-2 space-y-6">
                        {/* Stats Grid */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center gap-4">
                                <div className="h-12 w-12 bg-primary/10 rounded-xl flex items-center justify-center text-primary">
                                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m5 11 4-7" /><path d="m19 11-4-7" /><path d="M2 11h20" /><path d="m3.5 11 1.6 7.4a2 2 0 0 0 2 1.6h9.8a2 2 0 0 0 2-1.6l1.7-7.4" /><path d="M9 11v1" /><path d="M15 11v1" /></svg>
                                </div>
                                <div>
                                    <p className="text-xs text-textmuted font-medium uppercase tracking-wider">Total Clicks</p>
                                    <p className="text-2xl font-bold text-deepblue">{user?.clicks_made || 0}</p>
                                </div>
                            </div>
                            <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center gap-4">
                                <div className="h-12 w-12 bg-green-50 rounded-xl flex items-center justify-center text-green-600">
                                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><path d="m9 12 2 2 4-4" /></svg>
                                </div>
                                <div>
                                    <p className="text-xs text-textmuted font-medium uppercase tracking-wider">Account Status</p>
                                    <p className="text-2xl font-bold text-green-600">Active</p>
                                </div>
                            </div>
                        </div>

                        {/* Profile Update Placeholder */}
                        <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100">
                            <h2 className="text-lg font-bold text-deepblue mb-6">Account Details</h2>
                            <div className="space-y-4">
                                <div className="flex flex-col gap-1">
                                    <label className="text-xs font-bold text-textmuted uppercase tracking-tight">Full Name</label>
                                    <p className="text-textprimary font-medium">{user?.name}</p>
                                </div>
                                <div className="flex flex-col gap-1">
                                    <label className="text-xs font-bold text-textmuted uppercase tracking-tight">Email Address</label>
                                    <p className="text-textprimary font-medium">{user?.email}</p>
                                </div>
                                {user?.whatsapp_number && (
                                    <div className="flex flex-col gap-1">
                                        <label className="text-xs font-bold text-textmuted uppercase tracking-tight">WhatsApp Number</label>
                                        <p className="text-textprimary font-medium">{user?.whatsapp_number}</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
}
