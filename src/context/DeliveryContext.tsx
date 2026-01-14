"use client";
import React, { createContext, useContext, useState, useEffect } from 'react';
import { io, Socket } from 'socket.io-client';
import { useAuth } from './AuthContext';
import { toast } from 'react-hot-toast';
import api from '@/lib/api';

export type DeliveryStatus = 'SEARCHING_FOR_RIDER' | 'RIDER_VIEWING_OFFER' | 'PRICE_NEGOTIATION_PENDING' | 'DELIVERY_ACCEPTED' | 'DELIVERY_IN_PROGRESS' | 'DELIVERED' | 'CANCELLED';

export interface DeliveryOrder {
    id: string;
    productName?: string;
    productImage?: string;
    status: DeliveryStatus;

    // Sender
    sender_name?: string;
    sender_phone?: string;
    pickup_address: string;
    pickup_landmark?: string;
    pickup_lat?: number;
    pickup_lng?: number;

    // Receiver
    receiver_name?: string;
    receiver_phone?: string;
    dropoff_address: string;
    dropoff_landmark?: string;
    dropoff_lat?: number;
    dropoff_lng?: number;

    // Package
    package_size?: string;
    handling_notes?: string;
    requested_pickup_time?: string;
    delivery_note?: string;
    pickup_notes?: string;
    dropoff_notes?: string;
    google_maps_link?: string;
    is_custom_location?: boolean;
    classification?: 'ON_CAMPUS' | 'OFF_CAMPUS';

    offered_price: number;
    negotiated_price?: number;
    rider_id?: string;
    code?: string;

    created_at: string;
    picked_up_at?: string;
    on_way_at?: string;
    at_gate_at?: string;
    delivered_at?: string;
    status_text?: string;

    buyerName?: string;
    buyerPhone?: string;
    sellerName?: string;
    sellerPhone?: string;

    riderName?: string;
    riderPhone?: string;
    riderLocation?: { lat: number; lng: number };
    eta?: string;
    messages?: Array<{
        id: string;
        text: string;
        senderId: string;
        senderName: string;
        timestamp: string;
    }>;
}

interface DeliveryContextType {
    orders: DeliveryOrder[];
    activeDelivery: DeliveryOrder | null;
    createDeliveryRequest: (data: any) => Promise<void>;
    acceptDelivery: (id: string) => Promise<void>;
    viewOffer: (id: string) => Promise<void>;
    negotiatePrice: (id: string, price: number) => Promise<void>;
    respondToNegotiation: (id: string, accept: boolean) => Promise<void>;
    updateStatus: (id: string, statusText: string) => Promise<void>;
    verifyCode: (id: string, code: string) => Promise<void>;
    riderCancelRequest: (id: string) => Promise<void>;
    sendMessage: (id: string, text: string) => Promise<void>;
    socket: Socket | null;
}

const DeliveryContext = createContext<DeliveryContextType | undefined>(undefined);

export function DeliveryProvider({ children }: { children: React.ReactNode }) {
    const { user, token } = useAuth();
    const [orders, setOrders] = useState<DeliveryOrder[]>([]);
    const [socket, setSocket] = useState<Socket | null>(null);
    const [activeDelivery, setActiveDelivery] = useState<DeliveryOrder | null>(null);

    useEffect(() => {
        if (token && user) {
            const newSocket = io(process.env.NEXT_PUBLIC_SOCKET_URL || '', {
                auth: { token },
                transports: ['websocket'],
                withCredentials: true,
            });

            newSocket.on('connect', () => console.log("Connected to Delivery Socket"));

            newSocket.on('delivery_request', (delivery: any) => {
                console.log("New Delivery Request!", delivery);
                updateOrderInState(delivery);
            });

            newSocket.on('delivery_accepted', (delivery: any) => updateOrderInState(delivery));

            newSocket.on('delivery_negotiation', (delivery: any) => {
                toast.loading(`Rider proposed a new price: ₦${delivery.negotiated_price.toLocaleString()}`, { id: 'negotiation' });
                updateOrderInState(delivery);
            });

            newSocket.on('delivery_cancelled_rider', (delivery: any) => {
                toast.error("The rider has cancelled the delivery acceptance. Searching for a new rider...");
                updateOrderInState(delivery);
            });

            newSocket.on('delivery_viewing', (delivery: any) => updateOrderInState(delivery));
            newSocket.on('delivery_status_update', (delivery: any) => updateOrderInState(delivery));
            newSocket.on('new_message', (payload: any) => {
                console.log("New Chat Message", payload);
                if (activeDelivery && activeDelivery.id === payload.deliveryId) {
                    setActiveDelivery(prev => prev ? {
                        ...prev,
                        messages: [...(prev.messages || []), payload]
                    } : null);
                }
            });

            setSocket(newSocket);
            return () => { newSocket.disconnect(); };
        }
    }, [token, user]);

    useEffect(() => {
        if (user) fetchActiveDeliveries();
    }, [user]);

    const fetchActiveDeliveries = async () => {
        try {
            const [activeRes, pendingRes] = await Promise.allSettled([
                api.get('/deliveries/active'),
                api.get('/deliveries/pending')
            ]);

            let combinedOrders: any[] = [];

            if (activeRes.status === 'fulfilled' && Array.isArray(activeRes.value.data)) {
                combinedOrders = [...activeRes.value.data];
            }

            if (pendingRes.status === 'fulfilled' && Array.isArray(pendingRes.value.data)) {
                // Add pending orders that aren't already in active (though they shouldn't be anyway)
                const pending = pendingRes.value.data.filter(p => !combinedOrders.find(a => a.id === p.id));
                combinedOrders = [...combinedOrders, ...pending];
            }

            const mapped = combinedOrders.map(mapBackendToFrontend);
            setOrders(mapped);

            // Set activeDelivery to the first one that is "Ongoing" for the user
            const ongoing = mapped.find(o =>
                o.status !== 'SEARCHING_FOR_RIDER' &&
                o.status !== 'RIDER_VIEWING_OFFER' &&
                o.status !== 'DELIVERED' &&
                o.status !== 'CANCELLED'
            );
            if (ongoing) setActiveDelivery(ongoing);
            else if (mapped.length > 0) setActiveDelivery(mapped[0]);

        } catch (e) {
            console.error("Failed to fetch deliveries", e);
        }
    };

    const updateOrderInState = (backendDelivery: any) => {
        const mapped = mapBackendToFrontend(backendDelivery);
        console.log(`[DELIVERY_CONTEXT] Updating order ${mapped.id} in state. Status: ${mapped.status}`);

        setOrders(prev => {
            const exists = prev.find(o => o.id === mapped.id);
            if (exists) return prev.map(o => o.id === mapped.id ? mapped : o);
            return [mapped, ...prev];
        });

        // If this order involves the user and there's no active delivery, or if this IS the active delivery, update it
        if (!activeDelivery || activeDelivery.id === mapped.id) {
            const isParticipant =
                mapped.rider_id === user?.id ||
                mapped.buyerPhone === user?.whatsapp_number ||
                mapped.sender_phone?.includes(user?.whatsapp_number || '___');

            if (isParticipant || activeDelivery?.id === mapped.id) {
                console.log(`[DELIVERY_CONTEXT] Setting order ${mapped.id} as active delivery`);
                setActiveDelivery(mapped);
            }
        }
    };

    useEffect(() => {
        if (socket && activeDelivery) {
            socket.emit('join_room', `delivery:${activeDelivery.id}`);
            return () => { socket.emit('leave_room', `delivery:${activeDelivery.id}`); };
        }
    }, [socket, activeDelivery?.id]);

    const createDeliveryRequest = async (data: any) => {
        try {
            const endpoint = data.orderId ? '/deliveries' : '/deliveries'; // Both hit the same base for now if generic
            // But if it's via MartGo (/orders), it's different.
            // Let's keep it simple: hit the deliveries endpoint with whatever data is provided.
            const res = await api.post('/deliveries', data);

            // Immediately update local state with the new delivery
            updateOrderInState(res.data);
            return res.data;
        } catch (error) {
            console.error(error);
            throw error;
        }
    };

    const acceptDelivery = async (id: string) => { await api.post(`/deliveries/${id}/accept`); };
    const viewOffer = async (id: string) => { await api.post(`/deliveries/${id}/view`); };
    const negotiatePrice = async (id: string, price: number) => { await api.post(`/deliveries/${id}/negotiate`, { price }); };
    const respondToNegotiation = async (id: string, accept: boolean) => { await api.post(`/deliveries/${id}/negotiate/respond`, { accept }); };
    const updateStatus = async (id: string, statusText: string) => { await api.patch(`/deliveries/${id}/status`, { status: statusText }); };
    const verifyCode = async (id: string, code: string) => { await api.post(`/deliveries/${id}/verify-code`, { code }); };
    const riderCancelRequest = async (id: string) => { await api.post(`/deliveries/${id}/rider-cancel`); };
    const sendMessage = async (id: string, text: string) => { await api.post(`/deliveries/${id}/messages`, { text }); };

    return (
        <DeliveryContext.Provider value={{
            orders, activeDelivery, createDeliveryRequest, acceptDelivery, viewOffer,
            negotiatePrice, respondToNegotiation, updateStatus, verifyCode, riderCancelRequest, sendMessage, socket
        }}>
            {children}
        </DeliveryContext.Provider>
    );
}

function mapBackendToFrontend(d: any): DeliveryOrder {
    return {
        id: d.id,
        status: d.status,
        sender_name: d.sender_name,
        sender_phone: d.sender_phone,
        pickup_address: d.pickup_address,
        pickup_landmark: d.pickup_landmark,
        pickup_lat: d.pickup_lat,
        pickup_lng: d.pickup_lng,
        receiver_name: d.receiver_name,
        receiver_phone: d.receiver_phone,
        dropoff_address: d.dropoff_address,
        dropoff_landmark: d.dropoff_landmark,
        dropoff_lat: d.dropoff_lat,
        dropoff_lng: d.dropoff_lng,
        package_size: d.package_size,
        handling_notes: d.handling_notes,
        requested_pickup_time: d.requested_pickup_time,
        delivery_note: d.delivery_note,
        offered_price: d.offered_price,
        negotiated_price: d.negotiated_price,
        rider_id: d.rider_id,
        code: d.code,
        created_at: d.created_at || d.timestamps?.created,
        productName: d.order?.product?.title || d.item_name || "Delivery Package",
        productImage: d.order?.product?.images?.[0]?.url || "",
        buyerName: d.order?.buyer?.name || d.sender_name,
        buyerPhone: d.order?.buyer?.whatsapp_number || d.sender_phone,
        sellerName: d.order?.seller?.store_name || "Seller",
        sellerPhone: d.order?.seller?.user?.whatsapp_number,
        riderName: d.rider?.user?.name,
        riderPhone: d.rider?.user?.whatsapp_number,
        picked_up_at: d.picked_up_at,
        on_way_at: d.on_way_at,
        at_gate_at: d.at_gate_at,
        delivered_at: d.delivered_at,
        status_text: d.status_text,
        pickup_notes: d.pickup_notes,
        dropoff_notes: d.dropoff_notes,
        google_maps_link: d.google_maps_link,
        is_custom_location: d.is_custom_location,
        classification: d.classification,
        messages: d.messages?.map((m: any) => ({
            id: m.id,
            text: m.text,
            senderId: m.sender_id,
            senderName: m.sender?.name || "User",
            timestamp: m.created_at
        }))
    };
}

export function useDelivery() {
    const context = useContext(DeliveryContext);
    if (!context) throw new Error("useDelivery must be used within DeliveryProvider");
    return context;
}
