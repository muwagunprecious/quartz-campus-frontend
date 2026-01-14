"use client";

import { useState, useEffect } from 'react';
import { Truck, X, Search, Bell, MapPin, User, Package, Clock, MessageSquare, ChevronRight, ChevronLeft } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import { useDelivery } from '@/context/DeliveryContext';
import MapboxAutocomplete from './MapboxAutocomplete';
import LiveMap from './LiveMap';

interface DeliveryRequestModalProps {
    isOpen?: boolean;
    onClose?: () => void;
    productName?: string;
    productImage?: string;
    productId?: string;
}

type ModalStep = 'INFO_SENDER' | 'INFO_RECEIVER' | 'INFO_PACKAGE' | 'SEARCHING' | 'NOTIFIED';

export default function DeliveryRequestModal({
    isOpen: controlledIsOpen,
    onClose: controlledOnClose,
    productName
}: DeliveryRequestModalProps = {}) {
    const { isAuthenticated, user } = useAuth();
    const { activeDelivery, respondToNegotiation, createDeliveryRequest } = useDelivery();
    const [localIsOpen, setLocalIsOpen] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [step, setStep] = useState<ModalStep>('INFO_SENDER');
    const [countdown, setCountdown] = useState(30);

    const [formData, setFormData] = useState({
        item_name: productName || '',

        sender_name: user?.name || '',
        sender_phone: user?.whatsapp_number || '',
        pickup_address: '',
        pickup_landmark: '',
        pickup_lat: 0,
        pickup_lng: 0,
        pickup_notes: '',

        receiver_name: '',
        receiver_phone: '',
        dropoff_address: '',
        dropoff_landmark: '',
        dropoff_lat: 0,
        dropoff_lng: 0,
        dropoff_notes: '',

        package_size: 'Small',
        handling_notes: '',
        requested_pickup_time: 'As soon as possible',
        delivery_note: '',
        google_maps_link: '',
        is_custom_location: false,
        offered_price: 1000 // Default to minimum campus price
    });

    const [classification, setClassification] = useState<'ON_CAMPUS' | 'OFF_CAMPUS'>('ON_CAMPUS');
    const [recommendedPrice, setRecommendedPrice] = useState('₦1,000 - ₦1,300');

    const isControlled = controlledIsOpen !== undefined;
    const isOpen = isControlled ? controlledIsOpen : localIsOpen;

    const close = () => {
        if (isControlled && controlledOnClose) controlledOnClose();
        else setLocalIsOpen(false);
        // Reset state after closing
        setTimeout(() => {
            setStep('INFO_SENDER');
            setCountdown(30);
            setIsLoading(false);
        }, 300);
    };

    useEffect(() => {
        if (!user?.university) return;

        const uniLat = (user.university as any).latitude;
        const uniLng = (user.university as any).longitude;
        const uniRadius = (user.university as any).radius_km || 2.5;

        if (uniLat && uniLng && formData.pickup_lat && formData.dropoff_lat) {
            const getDist = (lat1: number, lon1: number, lat2: number, lon2: number) => {
                const R = 6371;
                const dLat = (lat2 - lat1) * (Math.PI / 180);
                const dLon = (lon2 - lon1) * (Math.PI / 180);
                const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
                return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
            };

            const d1 = getDist(formData.pickup_lat, formData.pickup_lng, uniLat, uniLng);
            const d2 = getDist(formData.dropoff_lat, formData.dropoff_lng, uniLat, uniLng);

            if (d1 > uniRadius || d2 > uniRadius) {
                setClassification('OFF_CAMPUS');
                setFormData(f => ({ ...f, offered_price: Math.max(f.offered_price, 2000) }));
                setRecommendedPrice('₦2,000 - ₦3,500');
            } else {
                setClassification('ON_CAMPUS');
                setFormData(f => ({ ...f, offered_price: Math.max(f.offered_price, 1000) }));
                setRecommendedPrice('₦1,000 - ₦1,500');
            }
        }
    }, [formData.pickup_lat, formData.pickup_lng, formData.dropoff_lat, formData.dropoff_lng, user?.university]);

    useEffect(() => {
        let timer: NodeJS.Timeout;
        if (isOpen && step === 'SEARCHING') {
            // STOP searching if someone is viewing
            if (activeDelivery?.status === 'RIDER_VIEWING_OFFER' || activeDelivery?.status === 'PRICE_NEGOTIATION_PENDING') {
                return;
            }

            timer = setInterval(() => {
                setCountdown((prev) => {
                    if (prev <= 1) {
                        clearInterval(timer);
                        setStep('NOTIFIED');
                        return 0;
                    }
                    return prev - 1;
                });
            }, 1000);
        }
        return () => clearInterval(timer);
    }, [isOpen, step, activeDelivery?.status]);

    const handleNext = () => {
        if (step === 'INFO_SENDER') setStep('INFO_RECEIVER');
        else if (step === 'INFO_RECEIVER') setStep('INFO_PACKAGE');
    };

    const handleBack = () => {
        if (step === 'INFO_RECEIVER') setStep('INFO_SENDER');
        else if (step === 'INFO_PACKAGE') setStep('INFO_RECEIVER');
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        // Basic validation
        if (!formData.sender_phone || !formData.receiver_phone || !formData.pickup_address || !formData.dropoff_address) {
            toast.error("Please fill in all required fields including phone numbers and addresses.");
            return;
        }

        setIsLoading(true);
        try {
            await createDeliveryRequest(formData);
            setStep('SEARCHING');
            setCountdown(30);
            toast.success('Request sent! Looking for riders...');
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Failed to send request');
            setIsLoading(false);
        }
    };

    if (!isAuthenticated) return null;

    return (
        <>
            {!isControlled && (
                <button
                    onClick={() => setLocalIsOpen(true)}
                    className="fixed bottom-6 right-6 z-50 bg-primary text-white p-4 rounded-full shadow-lg hover:bg-primary-dark transition-all flex items-center gap-2"
                >
                    <Truck size={24} />
                    <span className="font-semibold">Request Delivery</span>
                </button>
            )}

            {isOpen && (
                <div className="fixed inset-0 bg-black/50 z-[60] flex items-center justify-center p-4">
                    <div className="bg-white rounded-2xl w-full max-w-lg overflow-hidden relative animate-in fade-in zoom-in duration-200">
                        {/* Header */}
                        <div className="bg-primary p-6 text-white flex justify-between items-center">
                            <div>
                                <h2 className="text-xl font-bold">Request Delivery</h2>
                                <p className="text-primary-foreground/80 text-sm">Fill in details for a faster pickup</p>
                            </div>
                            <button onClick={close} className="p-2 hover:bg-white/10 rounded-full transition-colors">
                                <X size={24} />
                            </button>
                        </div>

                        {/* Progress Bar */}
                        <div className="flex w-full h-1 bg-gray-100">
                            <div className={`h-full transition-all duration-300 bg-primary ${step === 'INFO_SENDER' ? 'w-1/3' :
                                step === 'INFO_RECEIVER' ? 'w-2/3' :
                                    step === 'INFO_PACKAGE' ? 'w-full' : 'w-0'
                                }`} />
                        </div>

                        <div className="p-6 max-h-[70vh] overflow-y-auto">
                            {(step === 'INFO_SENDER' || step === 'INFO_RECEIVER' || step === 'INFO_PACKAGE') && (
                                <LiveMap
                                    pickup={formData.pickup_lat ? { lat: formData.pickup_lat, lng: formData.pickup_lng } : undefined}
                                    dropoff={formData.dropoff_lat ? { lat: formData.dropoff_lat, lng: formData.dropoff_lng } : undefined}
                                    className="w-full h-40 rounded-2xl mb-6 shadow-inner border border-gray-100"
                                />
                            )}

                            {step === 'INFO_SENDER' && (
                                <div className="space-y-4 animate-in slide-in-from-right duration-300">
                                    <h3 className="flex items-center gap-2 font-bold text-lg text-gray-800">
                                        <User className="text-primary" size={20} />
                                        Sender Details (Pickup)
                                    </h3>
                                    <div className="grid grid-cols-2 gap-4">
                                        <div>
                                            <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Full Name</label>
                                            <input
                                                type="text"
                                                className="w-full rounded-xl border-gray-200 focus:border-primary focus:ring-primary h-11"
                                                placeholder="Your Name"
                                                value={formData.sender_name}
                                                onChange={e => setFormData({ ...formData, sender_name: e.target.value })}
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-bold text-gray-500 uppercase mb-1">WhatsApp Number *</label>
                                            <input
                                                type="tel"
                                                required
                                                className="w-full rounded-xl border-gray-200 focus:border-primary focus:ring-primary h-11"
                                                placeholder="080..."
                                                value={formData.sender_phone}
                                                onChange={e => setFormData({ ...formData, sender_phone: e.target.value })}
                                            />
                                        </div>
                                    </div>
                                    <div className="flex justify-between items-center">
                                        <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Pickup Address *</label>
                                        <button
                                            type="button"
                                            onClick={() => setFormData(f => ({ ...f, is_custom_location: !f.is_custom_location }))}
                                            className="text-[10px] font-bold text-primary hover:underline uppercase tracking-tighter"
                                        >
                                            {formData.is_custom_location ? "Use Search" : "Location Not Found?"}
                                        </button>
                                    </div>

                                    {!formData.is_custom_location ? (
                                        <MapboxAutocomplete
                                            placeholder="Search for pickup location..."
                                            initialValue={formData.pickup_address}
                                            onSelect={(loc) => setFormData({
                                                ...formData,
                                                pickup_address: loc.address,
                                                pickup_lat: loc.lat,
                                                pickup_lng: loc.lng
                                            })}
                                        />
                                    ) : (
                                        <div className="space-y-3">
                                            <input
                                                type="text"
                                                className="w-full rounded-xl border-gray-200 focus:border-primary focus:ring-primary h-11"
                                                placeholder="Enter full pickup address manually..."
                                                value={formData.pickup_address}
                                                onChange={e => setFormData({ ...formData, pickup_address: e.target.value })}
                                            />
                                            <textarea
                                                className="w-full rounded-xl border-gray-200 focus:border-primary focus:ring-primary py-2 text-sm"
                                                rows={2}
                                                placeholder="Specific directions (e.g. Block A, Room 302, behind the library)"
                                                value={formData.pickup_notes}
                                                onChange={e => setFormData({ ...formData, pickup_notes: e.target.value })}
                                            />
                                        </div>
                                    )}

                                    <div>
                                        <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Pickup Landmark</label>
                                        <input
                                            type="text"
                                            className="w-full rounded-xl border-gray-200 focus:border-primary focus:ring-primary h-11"
                                            placeholder="Near Old Gate..."
                                            value={formData.pickup_landmark}
                                            onChange={e => setFormData({ ...formData, pickup_landmark: e.target.value })}
                                        />
                                    </div>
                                    <button
                                        onClick={handleNext}
                                        className="w-full bg-primary text-white py-4 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-primary-dark transition-all mt-4"
                                    >
                                        Next: Receiver Info <ChevronRight size={20} />
                                    </button>
                                </div>
                            )}

                            {step === 'INFO_RECEIVER' && (
                                <div className="space-y-4 animate-in slide-in-from-right duration-300">
                                    <h3 className="flex items-center gap-2 font-bold text-lg text-gray-800">
                                        <User className="text-secondary" size={20} />
                                        Receiver Details (Dropoff)
                                    </h3>
                                    <div className="grid grid-cols-2 gap-4">
                                        <div>
                                            <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Receiver Name</label>
                                            <input
                                                type="text"
                                                className="w-full rounded-xl border-gray-200 focus:border-primary focus:ring-primary h-11"
                                                placeholder="Recipient Name"
                                                value={formData.receiver_name}
                                                onChange={e => setFormData({ ...formData, receiver_name: e.target.value })}
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-bold text-gray-500 uppercase mb-1">WhatsApp Number *</label>
                                            <input
                                                type="tel"
                                                required
                                                className="w-full rounded-xl border-gray-200 focus:border-primary focus:ring-primary h-11"
                                                placeholder="080..."
                                                value={formData.receiver_phone}
                                                onChange={e => setFormData({ ...formData, receiver_phone: e.target.value })}
                                            />
                                        </div>
                                    </div>
                                    <div className="flex justify-between items-center">
                                        <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Dropoff Address *</label>
                                        <button
                                            type="button"
                                            onClick={() => setFormData(f => ({ ...f, is_custom_location: !f.is_custom_location }))}
                                            className="text-[10px] font-bold text-primary hover:underline uppercase tracking-tighter"
                                        >
                                            {formData.is_custom_location ? "Use Search" : "Location Not Found?"}
                                        </button>
                                    </div>

                                    {!formData.is_custom_location ? (
                                        <MapboxAutocomplete
                                            placeholder="Search for dropoff location..."
                                            initialValue={formData.dropoff_address}
                                            onSelect={(loc) => setFormData({
                                                ...formData,
                                                dropoff_address: loc.address,
                                                dropoff_lat: loc.lat,
                                                dropoff_lng: loc.lng
                                            })}
                                        />
                                    ) : (
                                        <div className="space-y-3">
                                            <input
                                                type="text"
                                                className="w-full rounded-xl border-gray-200 focus:border-primary focus:ring-primary h-11"
                                                placeholder="Enter full dropoff address manually..."
                                                value={formData.dropoff_address}
                                                onChange={e => setFormData({ ...formData, dropoff_address: e.target.value })}
                                            />
                                            <textarea
                                                className="w-full rounded-xl border-gray-200 focus:border-primary focus:ring-primary py-2 text-sm"
                                                rows={2}
                                                placeholder="Specific directions (e.g. Hostels, Room 101, Near Gate B)"
                                                value={formData.dropoff_notes}
                                                onChange={e => setFormData({ ...formData, dropoff_notes: e.target.value })}
                                            />
                                        </div>
                                    )}

                                    <div>
                                        <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Dropoff Landmark</label>
                                        <input
                                            type="text"
                                            className="w-full rounded-xl border-gray-200 focus:border-primary focus:ring-primary h-11"
                                            placeholder="Notable landmark..."
                                            value={formData.dropoff_landmark}
                                            onChange={e => setFormData({ ...formData, dropoff_landmark: e.target.value })}
                                        />
                                    </div>

                                    {formData.is_custom_location && (
                                        <div>
                                            <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Google Maps Link (Optional)</label>
                                            <input
                                                type="url"
                                                className="w-full rounded-xl border-gray-200 focus:border-primary focus:ring-primary h-11 text-sm text-blue-600"
                                                placeholder="https://maps.app.goo.gl/..."
                                                value={formData.google_maps_link}
                                                onChange={e => setFormData({ ...formData, google_maps_link: e.target.value })}
                                            />
                                        </div>
                                    )}
                                    <div className="flex gap-4 mt-4">
                                        <button
                                            onClick={handleBack}
                                            className="w-1/3 border border-gray-200 text-gray-600 py-4 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-gray-50 transition-all"
                                        >
                                            <ChevronLeft size={20} /> Back
                                        </button>
                                        <button
                                            onClick={handleNext}
                                            className="w-2/3 bg-primary text-white py-4 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-primary-dark transition-all"
                                        >
                                            Next: Package Details <ChevronRight size={20} />
                                        </button>
                                    </div>
                                </div>
                            )}

                            {step === 'INFO_PACKAGE' && (
                                <form onSubmit={handleSubmit} className="space-y-4 animate-in slide-in-from-right duration-300">
                                    <h3 className="flex items-center gap-2 font-bold text-lg text-gray-800">
                                        <Package className="text-orange-500" size={20} />
                                        Package & Schedule
                                    </h3>
                                    <div>
                                        <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Items to deliver</label>
                                        <input
                                            type="text"
                                            required
                                            className="w-full rounded-xl border-gray-200 focus:border-primary focus:ring-primary h-11"
                                            placeholder="What are we moving?"
                                            value={formData.item_name}
                                            onChange={e => setFormData({ ...formData, item_name: e.target.value })}
                                        />
                                    </div>
                                    <div className="grid grid-cols-2 gap-4">
                                        <div>
                                            <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Package Size</label>
                                            <select
                                                className="w-full rounded-xl border-gray-200 focus:border-primary focus:ring-primary h-11"
                                                value={formData.package_size}
                                                onChange={e => setFormData({ ...formData, package_size: e.target.value })}
                                            >
                                                <option>Small (Envelop, Phone)</option>
                                                <option>Medium (Backpack, Shoes)</option>
                                                <option>Large (Gas, Multiple Bags)</option>
                                                <option>Extra Large (Hostel Move)</option>
                                            </select>
                                        </div>
                                        <div className="relative">
                                            <div className="flex justify-between items-center mb-1">
                                                <label className="block text-xs font-bold text-gray-500 uppercase">Offered Price (₦)</label>
                                                <span className={`text-[10px] font-black px-1.5 py-0.5 rounded uppercase ${classification === 'ON_CAMPUS' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                                                    }`}>
                                                    {classification === 'ON_CAMPUS' ? 'On-Campus' : 'Off-Campus'}
                                                </span>
                                            </div>
                                            <input
                                                type="number"
                                                className="w-full rounded-xl border-gray-200 focus:border-primary focus:ring-primary h-11"
                                                value={formData.offered_price}
                                                onChange={e => setFormData({ ...formData, offered_price: Number(e.target.value) })}
                                            />
                                            <p className="text-[10px] text-gray-400 mt-1 font-medium">Recommended: <span className="text-primary">{recommendedPrice}</span></p>
                                        </div>
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Pickup Schedule</label>
                                        <div className="relative">
                                            <Clock className="absolute left-3 top-3.5 text-gray-400" size={18} />
                                            <input
                                                type="text"
                                                className="w-full pl-10 rounded-xl border-gray-200 focus:border-primary focus:ring-primary h-11"
                                                placeholder="e.g. 2:00 PM today"
                                                value={formData.requested_pickup_time}
                                                onChange={e => setFormData({ ...formData, requested_pickup_time: e.target.value })}
                                            />
                                        </div>
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Handling / Delivery Notes</label>
                                        <textarea
                                            className="w-full rounded-xl border-gray-200 focus:border-primary focus:ring-primary py-2"
                                            rows={2}
                                            placeholder="Fragile, don't shake, call upon arrival..."
                                            value={formData.delivery_note}
                                            onChange={e => setFormData({ ...formData, delivery_note: e.target.value })}
                                        />
                                    </div>

                                    <div className="flex gap-4 mt-4">
                                        <button
                                            type="button"
                                            onClick={handleBack}
                                            className="w-1/3 border border-gray-200 text-gray-600 py-4 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-gray-50 transition-all"
                                        >
                                            <ChevronLeft size={20} /> Back
                                        </button>
                                        <button
                                            type="submit"
                                            disabled={isLoading}
                                            className="w-2/3 bg-primary text-white py-4 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-primary-dark shadow-lg shadow-primary/20 disabled:opacity-50 transition-all"
                                        >
                                            {isLoading ? (
                                                <>
                                                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                                    Sending...
                                                </>
                                            ) : (
                                                <>Confirm Request <ChevronRight size={20} /></>
                                            )}
                                        </button>
                                    </div>
                                </form>
                            )}

                            {step === 'SEARCHING' && (
                                <div className="text-center py-12">
                                    {(activeDelivery?.status === 'RIDER_VIEWING_OFFER' || activeDelivery?.status === 'PRICE_NEGOTIATION_PENDING') ? (
                                        <div className="animate-in fade-in duration-500">
                                            <div className="relative inline-block mb-8">
                                                <div className="bg-primary/10 p-8 rounded-full relative">
                                                    <User size={64} className="text-primary animate-pulse" />
                                                </div>
                                            </div>
                                            <h3 className="text-2xl font-black text-deepblue mb-3">Rider Found!</h3>
                                            <p className="text-gray-500 mb-8 max-w-xs mx-auto font-medium">
                                                {activeDelivery.status === 'PRICE_NEGOTIATION_PENDING'
                                                    ? "A rider has proposed a new price. Please check your tracking panel."
                                                    : "A delivery agent is currently reviewing your offer details..."}
                                            </p>
                                            <button
                                                onClick={close}
                                                className="w-full bg-deepblue text-white py-4 rounded-xl font-black shadow-lg shadow-deepblue/20"
                                            >
                                                Track from Dashboard
                                            </button>
                                        </div>
                                    ) : (
                                        <>
                                            <div className="relative inline-block mb-8">
                                                <div className="absolute inset-0 animate-ping rounded-full bg-primary/20 scale-150"></div>
                                                <div className="bg-primary/10 p-8 rounded-full relative">
                                                    <Truck size={64} className="text-primary animate-bounce" />
                                                </div>
                                            </div>
                                            <h3 className="text-2xl font-bold mb-3">Broadcasting to riders...</h3>
                                            <p className="text-gray-500 mb-8 max-w-xs mx-auto">Please wait while we alert nearby delivery agents in your university.</p>
                                            <div className="text-5xl font-mono font-black text-primary mb-2">
                                                00:{countdown.toString().padStart(2, '0')}
                                            </div>
                                            <p className="text-xs text-gray-400 font-medium uppercase tracking-widest">Negotiating best prices</p>
                                        </>
                                    )}
                                </div>
                            )}

                            {step === 'NOTIFIED' && (
                                <div className="text-center py-12">
                                    <div className="bg-yellow-50 p-8 rounded-full inline-block mb-6">
                                        <Bell size={64} className="text-yellow-600 animate-ring" />
                                    </div>
                                    <h3 className="text-2xl font-bold mb-3">Request Posted!</h3>
                                    <p className="text-gray-600 mb-8 max-w-sm mx-auto">
                                        Your request is now live. We didn't find an immediate match, but you'll be notified as soon as a rider makes an offer.
                                    </p>
                                    <div className="bg-gray-50 p-6 rounded-2xl mb-8 text-sm text-left border border-gray-100">
                                        <p className="font-bold text-gray-900 mb-2">What happens next?</p>
                                        <ul className="space-y-3">
                                            <li className="flex items-start gap-3 text-gray-600">
                                                <div className="w-5 h-5 rounded-full bg-primary/10 text-primary flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5">1</div>
                                                <span>Riders will view and bid on your request.</span>
                                            </li>
                                            <li className="flex items-start gap-3 text-gray-600">
                                                <div className="w-5 h-5 rounded-full bg-primary/10 text-primary flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5">2</div>
                                                <span>You will receive real-time notifications for every offer.</span>
                                            </li>
                                            <li className="flex items-start gap-3 text-gray-600">
                                                <div className="w-5 h-5 rounded-full bg-primary/10 text-primary flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5">3</div>
                                                <span>Easily track progress from your dashboard.</span>
                                            </li>
                                        </ul>
                                    </div>
                                    <button
                                        onClick={close}
                                        className="w-full bg-gray-900 text-white py-4 rounded-xl font-bold hover:bg-black transition-all"
                                    >
                                        Got it, take me back
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}
