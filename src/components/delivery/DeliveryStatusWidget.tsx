"use client";
import React from 'react';
import { useDelivery } from '@/context/DeliveryContext';
import DeliveryTimeline from './DeliveryTimeline';
import { ChevronRight, Truck, MessageCircle, ShieldCheck, User } from 'lucide-react';
import Link from 'next/link';

export default function DeliveryStatusWidget() {
    const { activeDelivery, respondToNegotiation } = useDelivery();

    if (!activeDelivery) return null;

    const isNegotiating = activeDelivery.status === 'PRICE_NEGOTIATION_PENDING';
    const isCompleted = activeDelivery.status === 'DELIVERED';

    const waRiderLink = `https://wa.me/${activeDelivery.riderPhone?.replace(/\+/g, '')}`;
    const waSellerLink = `https://wa.me/${activeDelivery.sellerPhone?.replace(/\+/g, '')}`;

    return (
        <div className="fixed bottom-6 right-6 z-50 w-full max-w-sm bg-white rounded-3xl shadow-2xl shadow-primary/20 border border-gray-100 overflow-hidden ring-1 ring-black/5 animate-in slide-in-from-bottom-5 duration-500">
            {/* Header */}
            <div className="p-4 bg-primary text-white flex justify-between items-center px-6">
                <div className="flex items-center gap-2">
                    <Truck size={18} />
                    <span className="font-bold text-sm tracking-tight">Active Delivery</span>
                </div>
                <div className="bg-white/20 px-3 py-1 rounded-full text-[10px] uppercase font-black tracking-widest flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 bg-green-400 rounded-full animate-pulse"></span>
                    {activeDelivery.status.replace(/_/g, ' ')}
                </div>
            </div>

            {activeDelivery.status_text && (
                <div className="bg-blue-50 px-6 py-2 border-b border-blue-100 flex items-center gap-2">
                    <div className="w-2 h-2 bg-blue-500 rounded-full animate-ping" />
                    <span className="text-[11px] font-bold text-blue-700 uppercase tracking-wider">{activeDelivery.status_text}</span>
                </div>
            )}

            <div className="max-h-[70vh] overflow-y-auto custom-scrollbar">
                {/* Rider Section (Visible after acceptance) */}
                {activeDelivery.status !== 'SEARCHING_FOR_RIDER' && !isNegotiating && (
                    <div className="p-5 border-b border-gray-100">
                        <div className="flex items-center gap-4">
                            <div className="w-12 h-12 bg-gray-100 rounded-2xl flex items-center justify-center text-gray-400">
                                <User size={24} />
                            </div>
                            <div className="flex-grow">
                                <p className="text-[10px] uppercase font-black text-gray-400 tracking-widest">Delivery Agent</p>
                                <h4 className="font-bold text-deepblue leading-tight">{activeDelivery.riderName || "University Rider"}</h4>
                                <p className="text-[11px] text-gray-500 font-medium">Standard Delivery Vehicle</p>
                            </div>
                            <div className="flex gap-2">
                                <a href={waRiderLink} target="_blank" className="p-2.5 bg-green-50 text-green-600 rounded-xl hover:bg-green-100 transition-colors">
                                    <MessageCircle size={18} />
                                </a>
                            </div>
                        </div>
                    </div>
                )}

                {/* Tracking Info */}
                <div className="p-6 px-8">
                    <DeliveryTimeline order={activeDelivery} />
                </div>

                {/* Verification Code Section */}
                {!isNegotiating && !isCompleted && activeDelivery.status !== 'SEARCHING_FOR_RIDER' && (
                    <div className="m-4 mt-0 p-5 bg-amber-50 rounded-2xl border-2 border-amber-100/50">
                        <div className="flex items-center gap-2 text-amber-700 font-black text-xs uppercase tracking-wider mb-3">
                            <ShieldCheck size={16} />
                            Delivery Code
                        </div>
                        <div className="flex items-center justify-between gap-4">
                            <div className="bg-white px-4 py-2.5 rounded-xl border-2 border-amber-200 text-2xl font-black text-amber-700 tracking-[0.2em] shadow-inner">
                                {activeDelivery.code || "****"}
                            </div>
                            <p className="text-[10px] text-amber-600 font-bold leading-relaxed max-w-[120px]">
                                Share this with the rider ONLY when you have received your order.
                            </p>
                        </div>
                    </div>
                )}
            </div>

            {/* Footer Actions */}
            <div className="p-4 bg-gray-50 border-t border-gray-100 flex flex-col gap-2">
                {isNegotiating ? (
                    <div className="flex flex-col gap-2 p-1">
                        <p className="text-[10px] font-black text-amber-600 uppercase tracking-widest mb-1 text-center">New Price Offer: ₦{activeDelivery.negotiated_price?.toLocaleString()}</p>
                        <div className="flex gap-2">
                            <button
                                onClick={() => respondToNegotiation(activeDelivery.id, true)}
                                className="flex-1 bg-green-600 text-white rounded-xl py-3 text-xs font-black shadow-lg shadow-green-600/20 hover:bg-green-700 transition-all"
                            >
                                ACCEPT
                            </button>
                            <button
                                onClick={() => respondToNegotiation(activeDelivery.id, false)}
                                className="flex-1 bg-white border-2 border-red-100 text-red-600 rounded-xl py-3 text-xs font-black hover:bg-red-50 transition-all"
                            >
                                REJECT
                            </button>
                        </div>
                    </div>
                ) : (
                    <div className="flex gap-2">
                        <a href={waSellerLink} target="_blank" className="flex-1 bg-white border border-gray-200 rounded-xl py-2 px-3 text-[11px] font-black text-gray-500 hover:bg-gray-50 transition-all flex items-center justify-center gap-2">
                            <MessageCircle size={14} /> CONTACT SELLER
                        </a>
                        <Link href={`/delivery/tracking/${activeDelivery.id}`} className="flex-1 bg-white border border-gray-200 rounded-xl py-2 px-3 text-[11px] font-black text-gray-500 hover:bg-gray-50 transition-all flex items-center justify-center gap-2">
                            DETAILS <ChevronRight size={14} />
                        </Link>
                    </div>
                )}
            </div>
        </div>
    );
}
