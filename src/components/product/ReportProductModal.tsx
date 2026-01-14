"use client";

import React, { useState } from 'react';
import { X, AlertTriangle } from 'lucide-react';
import { api } from '@/lib/api';
import { toast } from 'react-hot-toast';

interface ReportProductModalProps {
    isOpen: boolean;
    onClose: () => void;
    productId: string;
    sellerId: string;
    productTitle: string;
}

const REPORT_REASONS = [
    'Counterfeit/Fake Product',
    'Misleading Description',
    'Inappropriate Content',
    'Scam/Fraud',
    'Wrong Category',
    'Other'
];

export default function ReportProductModal({ isOpen, onClose, productId, sellerId, productTitle }: ReportProductModalProps) {
    const [reason, setReason] = useState('');
    const [description, setDescription] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!reason || !description.trim()) {
            toast.error('Please select a reason and provide details');
            return;
        }

        setSubmitting(true);
        try {
            await api.post('/public/report-product', {
                product_id: productId,
                seller_id: sellerId,
                reason,
                description
            });
            toast.success('Report submitted successfully. Our team will review it.');
            setReason('');
            setDescription('');
            onClose();
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Failed to submit report');
        } finally {
            setSubmitting(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 animate-in fade-in duration-200">
            <div className="bg-white rounded-xl w-full max-w-md p-6 relative shadow-2xl animate-in zoom-in duration-300">
                <button
                    onClick={onClose}
                    className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"
                >
                    <X size={24} />
                </button>

                <div className="text-center mb-6">
                    <div className="bg-red-100 p-4 rounded-full inline-block mb-4">
                        <AlertTriangle size={40} className="text-red-600" />
                    </div>
                    <h3 className="text-xl font-bold text-gray-900 mb-2">Report Product</h3>
                    <p className="text-sm text-gray-600">Help us keep CampusMart safe by reporting suspicious products</p>
                    <p className="text-xs text-gray-500 mt-1 font-medium">Product: {productTitle}</p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">
                            Reason for Report *
                        </label>
                        <select
                            required
                            value={reason}
                            onChange={(e) => setReason(e.target.value)}
                            className="w-full px-4 py-3 border border-gray-200 rounded-lg outline-none focus:ring-2 focus:ring-red-500 text-sm"
                        >
                            <option value="">Select a reason</option>
                            {REPORT_REASONS.map((r) => (
                                <option key={r} value={r}>{r}</option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">
                            Additional Details *
                        </label>
                        <textarea
                            required
                            rows={4}
                            placeholder="Please provide specific details about why you're reporting this product..."
                            className="w-full px-4 py-3 border border-gray-200 rounded-lg outline-none focus:ring-2 focus:ring-red-500 resize-none text-sm"
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                        />
                    </div>

                    <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                        <p className="text-xs text-yellow-800">
                            <strong>Note:</strong> False reports may result in account suspension. Please only report genuine concerns.
                        </p>
                    </div>

                    <div className="flex gap-3 pt-2">
                        <button
                            type="button"
                            onClick={onClose}
                            className="flex-1 py-3 px-4 border border-gray-200 rounded-lg text-gray-600 font-medium hover:bg-gray-50 transition-colors"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={submitting}
                            className="flex-1 py-3 px-4 bg-red-600 text-white rounded-lg font-bold hover:bg-red-700 shadow-lg shadow-red-600/20 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {submitting ? 'Submitting...' : 'Submit Report'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
