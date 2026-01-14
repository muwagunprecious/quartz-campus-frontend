"use client";

import React, { useState, useEffect } from 'react';
import Badge from '@/components/common/Badge';
import Loader from '@/components/common/Loader';
import { api } from '@/lib/api';
import { toast } from 'react-hot-toast';
import { AlertTriangle, CheckCircle, XCircle, Clock, Send, User, Package, MessageCircle, X } from 'lucide-react';

interface ProductReport {
    id: string;
    product_id: string;
    reporter_id: string;
    seller_id: string;
    reason: string;
    description: string;
    status: 'PENDING' | 'REVIEWED' | 'DISMISSED';
    admin_response?: string;
    created_at: string;
    updated_at: string;
}

export default function AdminProductReports() {
    const [reports, setReports] = useState<ProductReport[]>([]);
    const [loading, setLoading] = useState(true);
    const [statusFilter, setStatusFilter] = useState('');
    const [selectedReport, setSelectedReport] = useState<ProductReport | null>(null);
    const [showMessagePopup, setShowMessagePopup] = useState(false);
    const [messageText, setMessageText] = useState('');
    const [sendingMessage, setSendingMessage] = useState(false);

    const fetchReports = async () => {
        setLoading(true);
        try {
            const response = await api.get('/admin/product-reports', {
                params: { status: statusFilter || undefined }
            });
            setReports(response.data);
        } catch (error) {
            toast.error('Failed to load product reports');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchReports();
    }, [statusFilter]);

    const handleSendMessage = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedReport || !messageText.trim()) return;

        setSendingMessage(true);
        try {
            await api.post(`/admin/product-reports/${selectedReport.id}/message-seller`, {
                seller_id: selectedReport.seller_id,
                message: messageText
            });
            toast.success('Message sent to seller successfully!');
            setShowMessagePopup(false);
            setMessageText('');
        } catch (error) {
            toast.error('Failed to send message');
        } finally {
            setSendingMessage(false);
        }
    };

    const handleUpdateStatus = async (status: 'REVIEWED' | 'DISMISSED') => {
        if (!selectedReport) return;

        try {
            await api.post(`/admin/product-reports/${selectedReport.id}/status`, {
                status,
                admin_response: `Report marked as ${status.toLowerCase()}`
            });
            toast.success(`Report ${status.toLowerCase()} successfully`);
            setSelectedReport(null);
            fetchReports();
        } catch (error) {
            toast.error('Failed to update report status');
        }
    };

    return (
        <div className="space-y-6 animate-in fade-in duration-500">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold font-poppins text-gray-900">Product Reports</h1>
                    <p className="text-gray-500 text-sm">Review and manage reported products</p>
                </div>

                <select
                    className="px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-deepblue outline-none bg-white"
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                >
                    <option value="">All Reports</option>
                    <option value="PENDING">Pending</option>
                    <option value="REVIEWED">Reviewed</option>
                    <option value="DISMISSED">Dismissed</option>
                </select>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Reports List */}
                <div className="space-y-4 max-h-[calc(100vh-250px)] overflow-y-auto pr-2 custom-scrollbar">
                    {loading ? (
                        <div className="flex justify-center p-12">
                            <Loader />
                        </div>
                    ) : reports.length === 0 ? (
                        <div className="p-12 text-center text-gray-400 bg-white rounded-xl border border-dashed border-gray-200">
                            No product reports found in this category.
                        </div>
                    ) : (
                        reports.map((report) => (
                            <div
                                key={report.id}
                                onClick={() => setSelectedReport(report)}
                                className={`p-5 rounded-xl border transition-all cursor-pointer ${selectedReport?.id === report.id
                                    ? 'bg-blue-50/50 border-deepblue ring-1 ring-deepblue'
                                    : 'bg-white border-gray-200 hover:border-gray-300'
                                    }`}
                            >
                                <div className="flex justify-between items-start mb-2">
                                    <div className="flex items-center gap-2">
                                        <AlertTriangle size={18} className="text-orange-500" />
                                        <h3 className="font-semibold text-gray-900">{report.reason}</h3>
                                    </div>
                                    <Badge variant={
                                        report.status === 'PENDING' ? 'warning' :
                                            report.status === 'REVIEWED' ? 'success' : 'neutral'
                                    }>
                                        {report.status}
                                    </Badge>
                                </div>
                                <p className="text-sm text-gray-600 line-clamp-2 mb-3 leading-relaxed">{report.description}</p>
                                <div className="flex items-center justify-between text-[11px] text-gray-400 font-medium">
                                    <div className="flex items-center gap-1.5">
                                        <Package size={12} />
                                        <span>Product ID: {report.product_id.substring(0, 8)}...</span>
                                    </div>
                                    <div className="flex items-center gap-1.5">
                                        <Clock size={12} />
                                        <span>{new Date(report.created_at).toLocaleDateString()}</span>
                                    </div>
                                </div>
                            </div>
                        ))
                    )}
                </div>

                {/* Details & Actions Section */}
                <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-8 h-fit lg:sticky lg:top-8">
                    {selectedReport ? (
                        <div className="space-y-6 animate-in zoom-in-95 duration-300">
                            <div className="flex items-center gap-3 text-deepblue">
                                <AlertTriangle size={24} />
                                <h2 className="text-xl font-bold">Report Details</h2>
                            </div>

                            <div className="space-y-4">
                                <div>
                                    <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Reason</label>
                                    <p className="text-lg font-semibold text-gray-900">{selectedReport.reason}</p>
                                </div>
                                <div>
                                    <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Product ID</label>
                                    <p className="text-sm text-gray-700 font-mono">{selectedReport.product_id}</p>
                                </div>
                                <div>
                                    <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Seller ID</label>
                                    <p className="text-sm text-gray-700 font-mono">{selectedReport.seller_id}</p>
                                </div>
                                <div>
                                    <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Description</label>
                                    <div className="mt-2 p-4 bg-gray-50 rounded-lg text-sm text-gray-700 leading-relaxed italic border-l-4 border-gray-200">
                                        "{selectedReport.description}"
                                    </div>
                                </div>
                            </div>

                            <hr className="border-gray-100" />

                            {selectedReport.status === 'PENDING' ? (
                                <div className="space-y-4">
                                    <button
                                        onClick={() => setShowMessagePopup(true)}
                                        className="w-full py-3 px-4 bg-deepblue text-white rounded-lg font-bold hover:bg-deepblue/90 shadow-lg shadow-deepblue/20 flex items-center justify-center gap-2 transition-all"
                                    >
                                        <MessageCircle size={18} />
                                        Send Message to Seller
                                    </button>
                                    <div className="flex gap-3">
                                        <button
                                            onClick={() => handleUpdateStatus('DISMISSED')}
                                            className="flex-1 py-3 px-4 border border-gray-200 rounded-lg text-gray-600 font-medium hover:bg-gray-50 flex items-center justify-center gap-2 transition-colors"
                                        >
                                            <XCircle size={18} />
                                            Dismiss
                                        </button>
                                        <button
                                            onClick={() => handleUpdateStatus('REVIEWED')}
                                            className="flex-1 py-3 px-4 bg-green-600 text-white rounded-lg font-bold hover:bg-green-700 shadow-lg shadow-green-600/20 flex items-center justify-center gap-2 transition-all"
                                        >
                                            <CheckCircle size={18} />
                                            Mark Reviewed
                                        </button>
                                    </div>
                                </div>
                            ) : (
                                <div className="space-y-4">
                                    <label className="text-sm font-semibold text-green-700 flex items-center gap-2">
                                        <CheckCircle size={16} />
                                        Admin Response
                                    </label>
                                    <div className="p-4 bg-green-50 rounded-lg text-sm text-green-800 leading-relaxed border border-green-100">
                                        {selectedReport.admin_response || 'No response recorded.'}
                                    </div>
                                    <div className="text-xs text-gray-500 italic">This report was marked as {selectedReport.status.toLowerCase()} on {new Date(selectedReport.updated_at).toLocaleDateString()}.</div>
                                </div>
                            )}
                        </div>
                    ) : (
                        <div className="h-full flex flex-col items-center justify-center py-20 text-center space-y-4">
                            <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center text-gray-300">
                                <AlertTriangle size={32} />
                            </div>
                            <div>
                                <h3 className="text-lg font-semibold text-gray-900">Select a Report</h3>
                                <p className="text-sm text-gray-500 max-w-[250px]">Choose a product report from the list to view details and take action.</p>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* Message Popup */}
            {showMessagePopup && selectedReport && (
                <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 animate-in fade-in duration-200">
                    <div className="bg-white rounded-xl w-full max-w-md p-6 relative shadow-2xl animate-in zoom-in duration-300">
                        <button
                            onClick={() => setShowMessagePopup(false)}
                            className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"
                        >
                            <X size={24} />
                        </button>

                        <div className="text-center mb-6">
                            <div className="bg-deepblue/10 p-4 rounded-full inline-block mb-4">
                                <MessageCircle size={40} className="text-deepblue" />
                            </div>
                            <h3 className="text-xl font-bold text-gray-900 mb-2">Send Message to Seller</h3>
                            <p className="text-sm text-gray-600">This message will appear as a popup notification to the seller</p>
                        </div>

                        <form onSubmit={handleSendMessage} className="space-y-4">
                            <textarea
                                required
                                rows={4}
                                placeholder="Type your message to the seller..."
                                className="w-full px-4 py-3 border border-gray-200 rounded-lg outline-none focus:ring-2 focus:ring-deepblue resize-none text-sm"
                                value={messageText}
                                onChange={e => setMessageText(e.target.value)}
                            />
                            <div className="flex gap-3">
                                <button
                                    type="button"
                                    onClick={() => setShowMessagePopup(false)}
                                    className="flex-1 py-3 px-4 border border-gray-200 rounded-lg text-gray-600 font-medium hover:bg-gray-50 transition-colors"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={sendingMessage}
                                    className="flex-1 py-3 px-4 bg-deepblue text-white rounded-lg font-bold hover:bg-deepblue/90 shadow-lg shadow-deepblue/20 flex items-center justify-center gap-2 transition-all disabled:opacity-50"
                                >
                                    {sendingMessage ? (
                                        <>
                                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white" />
                                            Sending...
                                        </>
                                    ) : (
                                        <>
                                            <Send size={18} />
                                            Send Message
                                        </>
                                    )}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
