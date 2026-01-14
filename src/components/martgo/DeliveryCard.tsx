"use client";
import React, { useState } from 'react';
import { MapPin, CheckCircle, Package, Truck, MessageCircle, Phone, Clock, User, Info, DollarSign, ChevronDown, ChevronUp } from 'lucide-react';
import Button from '../common/Button';
import { DeliveryOrder, DeliveryStatus } from '@/context/DeliveryContext';
import { getImageUrl } from '@/lib/api';
import { useDelivery } from '@/context/DeliveryContext';
import toast from 'react-hot-toast';

interface DeliveryCardProps {
    order: DeliveryOrder;
    onAccept?: () => void;
}

export default function DeliveryCard({ order, onAccept }: DeliveryCardProps) {
    const { negotiatePrice, updateStatus } = useDelivery();
    const [isExpanded, setIsExpanded] = useState(false);
    const [isNegotiating, setIsNegotiating] = useState(false);
    const [counterPrice, setCounterPrice] = useState(order.offered_price + 200);

    const isPending = order.status === 'PENDING';
    const isNegotiatingState = order.status === 'NEGOTIATING';
    const isAccepted = order.status === 'ACCEPTED';
    const isInProgress = ['ACCEPTED', 'PICKED_UP', 'ON_MY_WAY', 'AT_THE_GATE'].includes(order.status);
    const isDelivered = order.status === 'DELIVERED';

    const handleWhatsApp = (target: 'SENDER' | 'RECEIVER') => {
        const phone = target === 'SENDER' ? order.sender_phone : order.receiver_phone;
        const name = target === 'SENDER' ? order.sender_name : order.receiver_name;

        if (!phone) {
            toast.error("Phone number not available");
            return;
        }

        const message = `Hello ${name || 'there'}, I'm the rider for your delivery: ${order.productName || 'Package'}. I'm contacting you from CampusMart.`;
        const waUrl = `https://wa.me/${phone.replace(/\+/g, '')}?text=${encodeURIComponent(message)}`;
        window.open(waUrl, '_blank');
    };

    const handleNegotiate = async () => {
        try {
            await negotiatePrice(order.id, counterPrice);
            setIsNegotiating(false);
            toast.success("Counter offer sent!");
        } catch (error) {
            toast.error("Failed to send counter offer");
        }
    };

    return (
        <div className={`bg-white rounded-2xl border ${isExpanded ? 'border-primary/30 shadow-xl' : 'border-gray-100 shadow-sm'} overflow-hidden transition-all duration-300 flex flex-col`}>
            {/* Header / Summary */}
            <div className="flex gap-4 p-4 border-b border-gray-100 bg-gray-50/30">
                <div className="w-16 h-16 bg-white rounded-xl overflow-hidden flex-shrink-0 shadow-sm border border-gray-100 relative">
                    <img src={getImageUrl(order.productImage) || '/placeholder.png'} alt={order.productName || 'Product'} className="w-full h-full object-cover" />
                    {isDelivered && <div className="absolute inset-0 bg-green-900/20 flex items-center justify-center"><CheckCircle className="text-white" /></div>}
                </div>
                <div className="flex-grow">
                    <div className="flex justify-between items-start">
                        <div>
                            <h4 className="font-bold text-deepblue text-base line-clamp-1">{order.productName || 'Delivery Package'}</h4>
                            <div className="flex items-center gap-2 mt-1">
                                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${isPending ? 'bg-blue-100 text-blue-600' :
                                        isNegotiatingState ? 'bg-orange-100 text-orange-600' :
                                            isDelivered ? 'bg-green-100 text-green-600' : 'bg-gray-100 text-gray-600'
                                    }`}>
                                    {order.status}
                                </span>
                                <span className="text-[10px] text-gray-400 font-medium">#{order.id.slice(0, 8)}</span>
                            </div>
                        </div>
                        <div className="text-right">
                            <div className="font-black text-primary text-xl">₦{order.offered_price.toLocaleString()}</div>
                            {order.negotiated_price && (
                                <div className="text-[10px] text-orange-600 font-bold">Counter: ₦{order.negotiated_price.toLocaleString()}</div>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* Route & Details */}
            <div className="p-4 space-y-4">
                <div className="flex items-start gap-3">
                    <div className="flex flex-col items-center gap-1 mt-1">
                        <MapPin size={16} className="text-gray-400" />
                        <div className="w-0.5 h-8 bg-gray-100"></div>
                        <MapPin size={16} className="text-primary" />
                    </div>
                    <div className="flex flex-col gap-2 w-full">
                        <div className="text-sm">
                            <p className="text-[10px] text-gray-400 font-bold uppercase leading-none mb-1">Pickup</p>
                            <p className="font-semibold text-gray-800 leading-tight">{order.pickup_address}</p>
                            {order.pickup_landmark && <p className="text-[11px] text-gray-500 italic">near {order.pickup_landmark}</p>}
                        </div>
                        <div className="text-sm">
                            <p className="text-[10px] text-primary font-bold uppercase leading-none mb-1">Dropoff</p>
                            <p className="font-semibold text-deepblue leading-tight">{order.dropoff_address}</p>
                            {order.dropoff_landmark && <p className="text-[11px] text-gray-500 italic">near {order.dropoff_landmark}</p>}
                        </div>
                    </div>
                </div>

                {isExpanded && (
                    <div className="pt-4 border-t border-dashed border-gray-100 space-y-4 animate-in fade-in slide-in-from-top-2 duration-300">
                        {/* More Details Grid */}
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-3">
                                <div className="flex items-center gap-2 text-sm">
                                    <Package size={14} className="text-gray-400" />
                                    <span className="text-gray-600">{order.package_size || 'Standard Size'}</span>
                                </div>
                                <div className="flex items-center gap-2 text-sm">
                                    <Clock size={14} className="text-gray-400" />
                                    <span className="text-gray-600">{order.requested_pickup_time || 'ASAP'}</span>
                                </div>
                            </div>
                            <div className="space-y-3">
                                <div className="flex items-center gap-2 text-sm">
                                    <User size={14} className="text-gray-400" />
                                    <span className="text-gray-600">{order.sender_name || 'Anonymous'}</span>
                                </div>
                                <div className="flex items-center gap-2 text-sm">
                                    <Info size={14} className="text-gray-400" />
                                    <span className="text-gray-600 line-clamp-2 leading-tight">{order.delivery_note || 'No notes'}</span>
                                </div>
                            </div>
                        </div>

                        {/* WhatsApp Buttons for Rider */}
                        {(isPending || isInProgress) && (
                            <div className="grid grid-cols-2 gap-3">
                                <button
                                    onClick={() => handleWhatsApp('SENDER')}
                                    className="flex items-center justify-center gap-2 py-2.5 rounded-xl bg-green-50 text-green-700 font-bold text-xs ring-1 ring-green-200 hover:bg-green-100 transition-all"
                                >
                                    <MessageCircle size={16} /> WhatsApp Sender
                                </button>
                                <button
                                    onClick={() => handleWhatsApp('RECEIVER')}
                                    className="flex items-center justify-center gap-2 py-2.5 rounded-xl bg-green-600 text-white font-bold text-xs hover:bg-green-700 transition-all shadow-md shadow-green-100"
                                >
                                    <MessageCircle size={16} /> WhatsApp Receiver
                                </button>
                            </div>
                        )}
                    </div>
                )}

                <button
                    onClick={() => setIsExpanded(!isExpanded)}
                    className="w-full text-center text-[11px] font-bold text-gray-400 hover:text-primary transition-colors flex items-center justify-center gap-1"
                >
                    {isExpanded ? (
                        <><ChevronUp size={14} /> Show Less</>
                    ) : (
                        <><ChevronDown size={14} /> View Details & Contact</>
                    )}
                </button>
            </div>

            {/* Actions Footer */}
            <div className="p-4 pt-0 mt-auto">
                {isPending && (
                    <div className="space-y-3">
                        {isNegotiating ? (
                            <div className="space-y-3 p-3 bg-orange-50 rounded-xl border border-orange-100 animate-in zoom-in duration-200">
                                <div className="flex items-center justify-between">
                                    <span className="text-xs font-bold text-orange-700">Enter Your Price (₦)</span>
                                    <button onClick={() => setIsNegotiating(false)} className="text-gray-400 hover:text-gray-600"><X size={16} /></button>
                                </div>
                                <div className="relative">
                                    <DollarSign className="absolute left-3 top-2.5 text-gray-400" size={18} />
                                    <input
                                        type="number"
                                        className="w-full pl-10 rounded-xl border-orange-200 focus:border-primary focus:ring-primary h-11 text-lg font-bold"
                                        value={counterPrice}
                                        onChange={e => setCounterPrice(Number(e.target.value))}
                                    />
                                </div>
                                <button
                                    onClick={handleNegotiate}
                                    className="w-full bg-orange-600 text-white py-3 rounded-xl font-bold hover:bg-orange-700 transition-all"
                                >
                                    Send Counter Offer
                                </button>
                            </div>
                        ) : (
                            <div className="flex gap-2">
                                <button
                                    onClick={() => setIsNegotiating(true)}
                                    className="flex-1 bg-white border-2 border-primary/20 text-primary py-3 rounded-xl font-bold hover:bg-primary/5 transition-all text-sm"
                                >
                                    Negotiate
                                </button>
                                <Button
                                    onClick={onAccept}
                                    variant="primary"
                                    className="flex-[2] h-12 rounded-xl font-bold shadow-lg shadow-primary/20 hover:shadow-primary/30 transition-all text-sm"
                                >
                                    Accept Request
                                </Button>
                            </div>
                        )}
                    </div>
                )}

                {isInProgress && (
                    <div className="grid grid-cols-2 gap-2">
                        <Button
                            onClick={() => updateStatus(order.id, order.status === 'ACCEPTED' ? 'PICKED_UP' : order.status === 'PICKED_UP' ? 'ON_MY_WAY' : 'AT_THE_GATE' as any)}
                            variant="primary"
                            className="w-full h-12 rounded-xl font-bold shadow-lg shadow-primary/20 text-sm"
                        >
                            Update Progress
                        </Button>
                        <Button
                            onClick={() => window.location.href = `/delivery/${order.id}/verify`}
                            variant="secondary"
                            className="w-full h-12 rounded-xl font-bold text-sm"
                        >
                            Verify Delivery
                        </Button>
                    </div>
                )}

                {isDelivered && (
                    <div className="w-full py-3 bg-green-50 text-green-700 text-center text-sm font-bold rounded-xl flex items-center justify-center gap-2 ring-1 ring-green-100">
                        <CheckCircle size={18} />
                        Successfully Delivered
                    </div>
                )}
            </div>
        </div>
    );
}
