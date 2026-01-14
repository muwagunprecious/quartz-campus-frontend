"use client";
import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useDelivery } from '@/context/DeliveryContext';
import DeliveryTimeline from '@/components/delivery/DeliveryTimeline';
import { Truck, MapPin, User, Package, MessageSquare, Send, ChevronLeft, Phone, ShieldCheck } from 'lucide-react';
import { getImageUrl } from '@/lib/api';
import toast from 'react-hot-toast';
import { useAuth } from '@/context/AuthContext';

export default function DeliveryTrackingPage() {
    const { id } = useParams();
    const router = useRouter();
    const { user } = useAuth();
    const { orders, sendMessage, verifyCode, respondToNegotiation } = useDelivery();
    const [order, setOrder] = useState<any>(null);
    const [message, setMessage] = useState('');
    const [vCode, setVCode] = useState('');

    useEffect(() => {
        const found = orders.find(o => o.id === id);
        if (found) setOrder(found);
    }, [id, orders]);

    const handleNegotiation = async (accept: boolean) => {
        try {
            await respondToNegotiation(order.id, accept);
            toast.success(accept ? "Price accepted!" : "Offer rejected. Searching for another rider.");
        } catch (error) {
            toast.error("Failed to respond to negotiation");
        }
    };

    if (!order) return (
        <div className="flex flex-col items-center justify-center min-h-screen p-4">
            <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mb-4" />
            <p className="text-gray-500 font-medium">Loading delivery details...</p>
        </div>
    );

    const handleSendMessage = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!message.trim()) return;
        try {
            await sendMessage(order.id, message);
            setMessage('');
        } catch (error) {
            toast.error("Failed to send message");
        }
    };

    const handleVerify = async () => {
        try {
            await verifyCode(order.id, vCode);
            toast.success("Delivery verified successfully!");
        } catch (error) {
            toast.error("Invalid verification code");
        }
    };

    const isRider = order.rider_id === order.user_id; // Simple check for demo purposes, usually comes from auth context

    return (
        <div className="min-h-screen bg-gray-50 pb-20">
            {/* Header */}
            <div className="bg-white border-b border-gray-100 sticky top-0 z-30">
                <div className="container mx-auto px-4 py-4 flex items-center justify-between">
                    <button onClick={() => router.back()} className="p-2 hover:bg-gray-50 rounded-full transition-colors">
                        <ChevronLeft size={24} />
                    </button>
                    <div className="text-center">
                        <h1 className="font-bold text-deepblue">Track Delivery</h1>
                        <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">Order #{order.id.slice(0, 8)}</p>
                    </div>
                    <div className="w-10" /> {/* Spacer */}
                </div>
            </div>

            <div className="container mx-auto px-4 py-6 max-w-4xl grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Left Column: Tracking & Status */}
                <div className="lg:col-span-2 space-y-6">
                    {/* Status Card */}
                    <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
                        <div className="flex items-center gap-4 mb-8">
                            <div className="w-16 h-16 bg-primary/10 rounded-2xl flex items-center justify-center text-primary">
                                <Truck size={32} />
                            </div>
                            <div>
                                <h2 className="text-xl font-bold text-deepblue leading-none mb-1">{order.status}</h2>
                                <p className="text-sm text-gray-500">Your package is {order.status.toLowerCase().replace('_', ' ')}</p>
                            </div>
                        </div>
                        <DeliveryTimeline order={order} />
                    </div>

                    {/* Negotiation Alert */}
                    {order.status === 'PRICE_NEGOTIATION_PENDING' && (
                        <div className="bg-orange-50 border-2 border-orange-200 rounded-2xl p-6 animate-in zoom-in duration-300">
                            <div className="flex items-center gap-4 mb-4">
                                <div className="bg-orange-400 p-3 rounded-xl text-white">
                                    <Send size={24} />
                                </div>
                                <div>
                                    <h3 className="font-black text-orange-900 leading-none mb-1">Price Proposal</h3>
                                    <p className="text-sm text-orange-700 font-medium">The rider has proposed ₦{order.negotiated_price?.toLocaleString()}</p>
                                </div>
                            </div>
                            <div className="flex gap-4">
                                <button
                                    onClick={() => handleNegotiation(true)}
                                    className="flex-grow bg-orange-500 text-white py-3 rounded-xl font-bold shadow-lg shadow-orange-200 hover:bg-orange-600 transition-all"
                                >
                                    Accept New Price
                                </button>
                                <button
                                    onClick={() => handleNegotiation(false)}
                                    className="px-6 border-2 border-orange-200 text-orange-700 font-bold rounded-xl hover:bg-orange-100 transition-all"
                                >
                                    Reject
                                </button>
                            </div>
                        </div>
                    )}

                    {/* Delivery Info */}
                    <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 grid grid-cols-1 md:grid-cols-2 gap-8">
                        <div>
                            <h3 className="text-xs font-black text-gray-400 uppercase tracking-widest mb-4">Location Details</h3>
                            <div className="space-y-6">
                                <div className="flex gap-4">
                                    <div className="w-8 h-8 rounded-full bg-gray-50 flex items-center justify-center shrink-0">
                                        <MapPin size={16} className="text-gray-400" />
                                    </div>
                                    <div>
                                        <p className="text-[10px] text-gray-400 font-bold uppercase">Pickup From</p>
                                        <p className="text-sm font-bold text-deepblue">{order.pickup_address}</p>
                                        <p className="text-xs text-gray-500">{order.pickup_landmark}</p>
                                    </div>
                                </div>
                                <div className="flex gap-4">
                                    <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                                        <MapPin size={16} className="text-primary" />
                                    </div>
                                    <div className="flex-grow">
                                        <div className="flex justify-between items-center">
                                            <p className="text-[10px] text-gray-400 font-bold uppercase">Deliver To</p>
                                            {order.classification && (
                                                <span className={`text-[8px] font-black px-1.5 py-0.5 rounded uppercase ${order.classification === 'ON_CAMPUS' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                                                    }`}>
                                                    {order.classification === 'ON_CAMPUS' ? 'On-Campus' : 'Off-Campus'}
                                                </span>
                                            )}
                                        </div>
                                        <p className="text-sm font-bold text-deepblue leading-snug">{order.dropoff_address}</p>
                                        {(order.dropoff_landmark || order.dropoff_notes) && (
                                            <div className="mt-2 space-y-1">
                                                {order.dropoff_landmark && <p className="text-xs text-gray-500 italic">Across {order.dropoff_landmark}</p>}
                                                {order.dropoff_notes && <p className="text-xs text-gray-400 bg-gray-50 p-2 rounded-lg border border-gray-100">{order.dropoff_notes}</p>}
                                            </div>
                                        )}
                                        {order.google_maps_link && (
                                            <a
                                                href={order.google_maps_link}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="inline-flex items-center gap-1.5 text-[10px] font-bold text-blue-600 mt-2 bg-blue-50 px-2 py-1 rounded-md hover:bg-blue-100"
                                            >
                                                <MapPin size={10} /> View on Google Maps
                                            </a>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                        <div>
                            <h3 className="text-xs font-black text-gray-400 uppercase tracking-widest mb-4">Package Details</h3>
                            <div className="bg-gray-50 p-4 rounded-xl flex gap-4">
                                <div className="w-12 h-12 bg-white rounded-lg border border-gray-200 p-1">
                                    <img src={getImageUrl(order.productImage) || '/placeholder.png'} className="w-full h-full object-cover rounded" />
                                </div>
                                <div>
                                    <p className="font-bold text-sm text-deepblue">{order.productName}</p>
                                    <p className="text-xs text-gray-500">{order.package_size || 'Standard Size'}</p>
                                </div>
                            </div>
                            <div className="mt-4 p-4 border border-gray-100 rounded-xl">
                                <p className="text-[10px] text-gray-400 font-bold uppercase mb-1">Handling Notes</p>
                                <p className="text-xs text-gray-600 leading-relaxed">{order.delivery_note || "No special handling instructions provided."}</p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Right Column: Chat & Verification */}
                <div className="space-y-6">
                    {/* Security/Verification Card */}
                    {order.status !== 'DELIVERED' && (
                        <div className="bg-gray-900 text-white rounded-2xl p-6 shadow-xl relative overflow-hidden">
                            <ShieldCheck className="absolute -right-4 -bottom-4 text-white/5" size={100} />
                            <h3 className="text-lg font-bold mb-2 flex items-center gap-2">
                                <ShieldCheck className="text-primary" size={20} />
                                Security Check
                            </h3>
                            <p className="text-xs text-white/60 mb-6 leading-relaxed">
                                Please share the verification code with the rider only after you have received your package.
                            </p>
                            <div className="text-center p-4 bg-white/10 rounded-2xl border border-white/10 backdrop-blur-md">
                                <p className="text-[10px] text-white/40 font-bold uppercase mb-1">Your Unique Code</p>
                                <div className="text-4xl font-black tracking-[0.5em] text-primary">{order.code || '----'}</div>
                            </div>
                        </div>
                    )}

                    {/* Chat Card */}
                    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 flex flex-col h-[500px]">
                        <div className="p-4 border-b border-gray-50 flex items-center justify-between">
                            <h3 className="font-bold text-deepblue flex items-center gap-2">
                                <MessageSquare size={18} className="text-primary" />
                                Delivery Chat
                            </h3>
                        </div>

                        <div className="flex-grow overflow-y-auto p-4 space-y-4 bg-gray-50/50">
                            {(!order.messages || order.messages.length === 0) && (
                                <div className="text-center py-10 opacity-30 grayscale">
                                    <MessageSquare size={48} className="mx-auto mb-2" />
                                    <p className="text-xs font-bold uppercase tracking-widest">Start Messaging</p>
                                </div>
                            )}

                            {order.messages?.map((msg: any) => (
                                <div key={msg.id} className={`flex flex-col ${msg.senderId === user?.id ? 'items-end' : 'items-start'} max-w-[80%] ${msg.senderId === user?.id ? 'ml-auto' : ''}`}>
                                    <div className={`${msg.senderId === user?.id ? 'bg-primary text-white rounded-tr-none' : 'bg-white text-gray-700 rounded-tl-none'} p-3 rounded-2xl border border-gray-100 shadow-sm text-sm`}>
                                        {msg.text}
                                    </div>
                                    <span className="text-[10px] text-gray-400 mt-1 mx-1">
                                        {msg.senderName} • {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                    </span>
                                </div>
                            ))}
                        </div>

                        <form onSubmit={handleSendMessage} className="p-4 bg-white border-t border-gray-50">
                            <div className="flex gap-2">
                                <input
                                    type="text"
                                    className="flex-grow rounded-xl border-gray-100 bg-gray-50 text-sm focus:border-primary focus:ring-0"
                                    placeholder="Type a message..."
                                    value={message}
                                    onChange={e => setMessage(e.target.value)}
                                />
                                <button type="submit" className="bg-primary text-white p-2.5 rounded-xl hover:bg-primary-dark transition-colors">
                                    <Send size={18} />
                                </button>
                            </div>
                        </form>
                    </div>

                    {/* Quick Support */}
                    <div className="bg-yellow-50 rounded-2xl p-6 border border-yellow-100">
                        <div className="flex items-center gap-3 mb-4">
                            <div className="w-10 h-10 bg-yellow-400 rounded-full flex items-center justify-center text-white">
                                <Phone size={20} />
                            </div>
                            <div>
                                <p className="text-sm font-bold text-yellow-800">Need Support?</p>
                                <p className="text-[11px] text-yellow-600 font-medium">Contact CampusMart care</p>
                            </div>
                        </div>
                        <button className="w-full bg-yellow-400 text-white py-3 rounded-xl font-bold text-sm hover:bg-yellow-500 transition-all shadow-lg shadow-yellow-200/50">
                            Call Support
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
