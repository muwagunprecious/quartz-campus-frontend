"use client";
import React, { useState, useEffect } from 'react';
import { useDelivery, DeliveryOrder } from '@/context/DeliveryContext';
import Button from '@/components/common/Button';
import Badge from '@/components/common/Badge';
import { MapPin, Navigation, Package, CheckCircle, Truck, Clock, MessageCircle, XCircle, ShieldCheck } from 'lucide-react';
import Link from 'next/link';
import { riderService, RiderProfile } from '@/services/riderService';
import { getImageUrl } from '@/lib/api';
import { toast } from 'react-hot-toast';

export default function DeliveryDashboard() {
    const { orders, acceptDelivery, viewOffer, activeDelivery, updateStatus, negotiatePrice, riderCancelRequest, verifyCode } = useDelivery();
    const [activeTab, setActiveTab] = useState<'available' | 'ongoing'>('available');

    const availableOrders = orders.filter(o => o.status === 'SEARCHING_FOR_RIDER' || o.status === 'RIDER_VIEWING_OFFER');
    const myOrders = orders.filter(o => o.status !== 'SEARCHING_FOR_RIDER' && o.status !== 'RIDER_VIEWING_OFFER' && o.status !== 'CANCELLED' && o.status !== 'DELIVERED');

    const handleAccept = async (id: string) => {
        try {
            await acceptDelivery(id);
            toast.success("Delivery accepted successfully!");
            setActiveTab('ongoing');
        } catch (err: any) {
            toast.error(err.response?.data?.message || "Failed to accept delivery");
        }
    };

    const handleView = async (id: string) => {
        try {
            await viewOffer(id);
        } catch (err) {
            console.error("Failed to mark as viewing", err);
        }
    };

    const handleNegotiate = async (id: string, price: number) => {
        try {
            await negotiatePrice(id, price);
            toast.success("Negotiation sent to buyer!");
        } catch (err: any) {
            toast.error(err.response?.data?.message || "Failed to negotiate");
        }
    };

    const [profile, setProfile] = useState<RiderProfile | null>(null);
    useEffect(() => {
        riderService.getProfile().then(setProfile).catch(() => { });
    }, []);

    return (
        <main className="min-h-screen bg-gray-50 pb-12 pt-6">
            <div className="container max-w-[1000px] mx-auto px-4">
                {profile?.verification_status === 'PENDING' && (
                    <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6 flex items-center justify-between">
                        <div>
                            <h3 className="font-semibold text-yellow-800 text-sm">Verification Pending</h3>
                            <p className="text-xs text-yellow-700">Under review. You cannot accept orders yet.</p>
                        </div>
                        <Link href="/delivery/dashboard/verification">
                            <Button variant="outline" size="sm" className="bg-white text-xs h-8">View Status</Button>
                        </Link>
                    </div>
                )}

                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
                    <div>
                        <h1 className="text-2xl font-black text-deepblue">Rider Dashboard</h1>
                        <p className="text-gray-500 text-sm font-medium">Earn money by delivering on campus.</p>
                    </div>

                    <div className="flex gap-1.5 bg-white p-1.5 rounded-2xl border border-gray-200 shadow-sm overflow-x-auto">
                        <button
                            onClick={() => setActiveTab('available')}
                            className={`px-4 py-2.5 rounded-xl text-xs font-black transition-all whitespace-nowrap ${activeTab === 'available' ? 'bg-primary text-white shadow-lg shadow-primary/20' : 'text-gray-500 hover:bg-gray-50'}`}
                        >
                            AVAILABLE ({availableOrders.length})
                        </button>
                        <button
                            onClick={() => setActiveTab('ongoing')}
                            className={`px-4 py-2.5 rounded-xl text-xs font-black transition-all whitespace-nowrap ${activeTab === 'ongoing' ? 'bg-primary text-white shadow-lg shadow-primary/20' : 'text-gray-500 hover:bg-gray-50'}`}
                        >
                            MY DELIVERIES ({myOrders.length})
                        </button>
                    </div>
                </div>

                {activeTab === 'available' ? (
                    <div className="space-y-4">
                        {availableOrders.length === 0 ? (
                            <EmptyState icon={<Truck size={40} />} title="No Requests" description="New requests will appear here." />
                        ) : (
                            availableOrders.map(order => (
                                <DeliveryCard
                                    key={order.id}
                                    order={order}
                                    onAccept={() => handleAccept(order.id)}
                                    onView={() => handleView(order.id)}
                                    onNegotiate={(price) => handleNegotiate(order.id, price)}
                                />
                            ))
                        )}
                    </div>
                ) : (
                    <div className="space-y-4">
                        {myOrders.length === 0 ? (
                            <EmptyState icon={<Package size={40} />} title="No Active Deliveries" description="Accept a request to start." />
                        ) : (
                            myOrders.map(order => (
                                <DeliveryCard
                                    key={order.id}
                                    order={order}
                                    isOngoing
                                    onUpdateStatus={(s) => updateStatus(order.id, s)}
                                    onCancel={() => riderCancelRequest(order.id)}
                                    onComplete={(code) => verifyCode(order.id, code)}
                                />
                            ))
                        )}
                    </div>
                )}
            </div>
        </main>
    );
}

function DeliveryCard({ order, isOngoing, onAccept, onView, onNegotiate, onUpdateStatus, onCancel, onComplete }: {
    order: DeliveryOrder,
    isOngoing?: boolean,
    onAccept?: () => void,
    onView?: () => void,
    onNegotiate?: (price: number) => void,
    onUpdateStatus?: (s: string) => void,
    onCancel?: () => void,
    onComplete?: (code: string) => void
}) {
    const [negotiatePrice, setNegotiatePrice] = useState(order.offered_price + 200);
    const [showNegotiate, setShowNegotiate] = useState(false);
    const [verCode, setVerCode] = useState("");
    const [showStatusOptions, setShowStatusOptions] = useState(false);

    const statusOptions = [
        "On my way to pickup",
        "I have picked up the item",
        "En route to destination",
        "I am at the gate",
        "I am at the doorstep"
    ];

    const getStatusBadgeVariant = (status: string) => {
        switch (status) {
            case 'SEARCHING_FOR_RIDER': return 'warning';
            case 'RIDER_VIEWING_OFFER': return 'primary';
            case 'PRICE_NEGOTIATION_PENDING': return 'info';
            case 'DELIVERY_ACCEPTED': return 'success';
            case 'DELIVERY_IN_PROGRESS': return 'primary';
            default: return 'primary';
        }
    };

    return (
        <div className="bg-white rounded-3xl border border-gray-100 p-6 shadow-sm hover:shadow-md transition-all" onMouseEnter={() => !isOngoing && onView?.()}>
            <div className="flex flex-col lg:flex-row gap-6">
                {/* Product/Buyer */}
                <div className="flex gap-5 min-w-[280px]">
                    <div className="w-20 h-20 bg-gray-50 rounded-2xl overflow-hidden flex-shrink-0 border border-gray-100">
                        {order.productImage ? (
                            <img src={getImageUrl(order.productImage)} className="w-full h-full object-cover" />
                        ) : (
                            <div className="w-full h-full flex items-center justify-center text-gray-300"><Package size={24} /></div>
                        )}
                    </div>
                    <div>
                        <div className="flex flex-wrap items-center gap-2 mb-2">
                            <Badge variant={getStatusBadgeVariant(order.status) as any}>{order.status.replace(/_/g, ' ')}</Badge>
                            {order.classification && (
                                <span className={`text-[8px] font-black px-1.5 py-0.5 rounded uppercase ${order.classification === 'ON_CAMPUS' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                                    }`}>
                                    {order.classification === 'ON_CAMPUS' ? 'On-Campus' : 'Off-Campus'}
                                </span>
                            )}
                            <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">#{order.id.slice(-6)}</span>
                        </div>
                        <h3 className="font-black text-deepblue leading-tight mb-1">{order.productName}</h3>
                        <div className="text-xl font-black text-primary">₦{order.offered_price?.toLocaleString()}</div>
                    </div>
                </div>

                {/* Route */}
                <div className="flex-grow grid grid-cols-1 md:grid-cols-2 gap-6 border-t lg:border-t-0 lg:border-l border-gray-50 pt-6 lg:pt-0 lg:pl-8">
                    <div className="space-y-2">
                        <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest flex items-center gap-1.5">
                            <MapPin size={12} className="text-primary" /> Pickup Location
                        </label>
                        <p className="text-sm font-bold text-deepblue leading-snug">{order.pickup_address}</p>
                        {order.pickup_notes && <p className="text-[10px] text-gray-500 bg-gray-50 p-2 rounded-lg border border-gray-100 italic">{order.pickup_notes}</p>}
                        <p className="text-[11px] text-gray-400 font-medium">Seller: {order.sellerName || "Direct Request"}</p>
                    </div>
                    <div className="space-y-2">
                        <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest flex items-center gap-1.5">
                            <Navigation size={12} className="text-primary" /> Delivery Destination
                        </label>
                        <p className="text-sm font-bold text-deepblue leading-snug">{order.dropoff_address}</p>
                        {order.dropoff_notes && <p className="text-[10px] text-gray-500 bg-gray-50 p-2 rounded-lg border border-gray-100 italic">{order.dropoff_notes}</p>}
                        {order.google_maps_link && (
                            <a href={order.google_maps_link} target="_blank" className="text-[10px] font-bold text-blue-600 hover:underline flex items-center gap-1 capitalize">
                                <Navigation size={10} /> Open in Maps
                            </a>
                        )}
                        <p className="text-[11px] text-gray-400 font-medium">Recipient: {order.receiver_name} ({order.receiver_phone})</p>
                    </div>
                </div>

                {/* Actions */}
                <div className="flex flex-col justify-center min-w-[220px] lg:pl-6 lg:border-l border-gray-50">
                    {!isOngoing ? (
                        <div className="flex flex-col gap-3">
                            <Button onClick={() => onAccept?.()} className="w-full py-6 rounded-2xl font-black shadow-lg shadow-primary/20">Accept ₦{order.offered_price}</Button>

                            {!showNegotiate ? (
                                <button onClick={() => setShowNegotiate(true)} className="text-xs font-black text-gray-400 hover:text-primary py-2 transition-colors uppercase tracking-widest">
                                    Negotiate Price
                                </button>
                            ) : (
                                <div className="space-y-2 animate-in slide-in-from-top-2">
                                    <div className="relative">
                                        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 font-bold">₦</span>
                                        <input
                                            type="number"
                                            value={negotiatePrice}
                                            onChange={(e) => setNegotiatePrice(Number(e.target.value))}
                                            className="w-full pl-8 pr-4 py-3 bg-gray-50 border-2 border-gray-100 rounded-xl font-bold text-deepblue focus:border-primary outline-none text-sm"
                                        />
                                    </div>
                                    <div className="flex gap-2">
                                        <Button variant="outline" className="flex-1 py-3 text-xs rounded-xl" onClick={() => setShowNegotiate(false)}>Cancel</Button>
                                        <Button className="flex-1 py-3 text-xs rounded-xl" onClick={() => onNegotiate?.(negotiatePrice)}>Send</Button>
                                    </div>
                                </div>
                            )}
                        </div>
                    ) : (
                        <div className="space-y-4">
                            <div className="relative">
                                <Button
                                    onClick={() => setShowStatusOptions(!showStatusOptions)}
                                    className="w-full py-6 rounded-2xl font-black bg-deepblue"
                                    leftIcon={<Clock size={18} />}
                                >
                                    Update Progress
                                </Button>

                                {showStatusOptions && (
                                    <div className="absolute bottom-full left-0 w-full mb-2 bg-white rounded-2xl border border-gray-100 shadow-xl overflow-hidden z-10 animate-in slide-in-from-bottom-2">
                                        {statusOptions.map((opt, idx) => (
                                            <button
                                                key={idx}
                                                onClick={() => {
                                                    onUpdateStatus?.(opt);
                                                    setShowStatusOptions(false);
                                                }}
                                                className="w-full text-left px-4 py-3 text-xs font-bold text-deepblue hover:bg-gray-50 border-b border-gray-50 last:border-0 transition-colors"
                                            >
                                                {opt}
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>

                            <div className="space-y-3 p-4 bg-primary/5 rounded-2xl border border-primary/10">
                                <label className="text-[10px] font-black text-primary uppercase tracking-widest block text-center">Verification Code</label>
                                <input
                                    type="text"
                                    placeholder="0000"
                                    maxLength={4}
                                    value={verCode}
                                    onChange={(e) => setVerCode(e.target.value)}
                                    className="w-full text-center text-xl font-black tracking-[0.5em] py-3 bg-white border-2 border-primary/20 rounded-xl outline-none focus:border-primary"
                                />
                                <Button onClick={() => onComplete?.(verCode)} className="w-full py-4 rounded-xl font-black" disabled={verCode.length < 4}>Deliver Now</Button>
                            </div>

                            <div className="flex items-center gap-2 pt-2">
                                <a href={`https://wa.me/${order.receiver_phone?.replace(/\+/g, '')}`} target="_blank" className="flex-1 p-3 bg-green-50 text-green-600 rounded-xl flex items-center justify-center gap-2 text-xs font-black">
                                    <MessageCircle size={16} /> CHAT
                                </a>
                                <button onClick={() => onCancel?.()} className="p-3 bg-red-50 text-red-600 rounded-xl hover:bg-red-100 transition-all">
                                    <XCircle size={18} />
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

function EmptyState({ icon, title, description }: any) {
    return (
        <div className="text-center py-20 bg-white rounded-3xl border border-gray-100 shadow-sm">
            <div className="mx-auto w-16 h-16 bg-gray-50 rounded-2xl flex items-center justify-center text-gray-300 mb-4">
                {icon}
            </div>
            <h3 className="text-lg font-black text-deepblue">{title}</h3>
            <p className="mt-1 text-gray-400 text-sm font-medium">{description}</p>
        </div>
    );
}


