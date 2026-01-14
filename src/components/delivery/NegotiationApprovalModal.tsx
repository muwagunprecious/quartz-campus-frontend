"use client";
import React from 'react';
import { useDelivery } from '@/context/DeliveryContext';
import { User, Phone, Truck, Check, X, AlertCircle } from 'lucide-react';
import Button from '@/components/common/Button';

export default function NegotiationApprovalModal() {
    const { activeDelivery, respondToNegotiation } = useDelivery();

    if (!activeDelivery || activeDelivery.status !== 'PRICE_NEGOTIATION_PENDING') return null;

    const riderName = activeDelivery.rider_id ? "Delivery Agent" : "Rider"; // In real app, fetch name

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-300">
            <div className="bg-white rounded-3xl w-full max-w-md overflow-hidden shadow-2xl animate-in zoom-in-95 duration-300">
                <div className="p-6 bg-primary/10 border-b border-primary/10 flex items-center gap-3">
                    <div className="bg-primary/20 p-2 rounded-xl text-primary">
                        <Truck size={24} />
                    </div>
                    <div>
                        <h3 className="text-lg font-black text-deepblue leading-tight">Price Negotiation</h3>
                        <p className="text-xs text-primary font-bold uppercase tracking-wider">New Offer Received</p>
                    </div>
                </div>

                <div className="p-6 space-y-6">
                    {/* Rider Info */}
                    <div className="flex items-center gap-4 p-4 bg-gray-50 rounded-2xl border border-gray-100">
                        <div className="w-14 h-14 bg-gray-200 rounded-full flex items-center justify-center text-gray-400">
                            <User size={28} />
                        </div>
                        <div>
                            <p className="text-sm font-black text-deepblue">{activeDelivery.rider_id ? "Assigned Rider" : "Nearby Rider"}</p>
                            <div className="flex items-center gap-2 text-xs text-gray-500 font-medium">
                                <Truck size={12} />
                                <span>Standard Vehicle</span>
                            </div>
                        </div>
                    </div>

                    {/* Price Change */}
                    <div className="flex items-center justify-between gap-4 p-5 bg-primary/5 rounded-2xl border-2 border-primary/20">
                        <div>
                            <p className="text-[10px] uppercase font-black text-gray-400 tracking-widest mb-1">Original Price</p>
                            <p className="text-lg font-bold text-gray-400 line-through">₦{activeDelivery.offered_price?.toLocaleString()}</p>
                        </div>
                        <div className="h-10 w-px bg-primary/20"></div>
                        <div className="text-right">
                            <p className="text-[10px] uppercase font-black text-primary tracking-widest mb-1">New Proposal</p>
                            <p className="text-2xl font-black text-primary">₦{activeDelivery.negotiated_price?.toLocaleString()}</p>
                        </div>
                    </div>

                    <div className="flex items-start gap-3 p-4 bg-amber-50 text-amber-700 rounded-2xl border border-amber-100">
                        <AlertCircle size={18} className="shrink-0 mt-0.5" />
                        <p className="text-xs font-semibold leading-relaxed">
                            The rider has proposed this price based on distance or package size. Accepting will start the delivery immediately.
                        </p>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        <Button
                            variant="outline"
                            className="rounded-2xl border-2 border-gray-100 py-6 text-gray-500 font-bold"
                            leftIcon={<X size={18} />}
                            onClick={() => respondToNegotiation(activeDelivery.id, false)}
                        >
                            Decline
                        </Button>
                        <Button
                            variant="primary"
                            className="rounded-2xl py-6 font-bold shadow-lg shadow-primary/25"
                            leftIcon={<Check size={18} />}
                            onClick={() => respondToNegotiation(activeDelivery.id, true)}
                        >
                            Accept Price
                        </Button>
                    </div>
                </div>
            </div>
        </div>
    );
}
