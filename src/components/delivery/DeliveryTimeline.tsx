"use client";
import React from 'react';
import { CheckCircle, Clock, Package, Truck, MapPin, Flag, User } from 'lucide-react';
import { DeliveryOrder, DeliveryStatus } from '@/context/DeliveryContext';

interface DeliveryTimelineProps {
    order: DeliveryOrder;
}

export default function DeliveryTimeline({ order }: DeliveryTimelineProps) {
    const steps = [
        { status: 'SEARCHING_FOR_RIDER', label: 'Searching for Rider', icon: Clock },
        { status: 'RIDER_VIEWING_OFFER', label: 'Rider Reviewing', icon: User },
        { status: 'DELIVERY_ACCEPTED', label: 'Rider Accepted', icon: CheckCircle },
        { status: 'DELIVERY_IN_PROGRESS', label: 'In Transit', icon: Truck },
        { status: 'DELIVERED', label: 'Delivered', icon: Flag },
    ];

    const currentStepIndex = steps.findIndex(s => s.status === order.status);
    const completedSteps = steps.slice(0, currentStepIndex + 1);

    return (
        <div className="py-6">
            <div className="relative">
                {/* Vertical Line */}
                <div className="absolute left-6 top-0 bottom-0 w-0.5 bg-gray-100"></div>
                <div
                    className="absolute left-6 top-0 w-0.5 bg-primary transition-all duration-500"
                    style={{ height: `${(currentStepIndex / (steps.length - 1)) * 100}%` }}
                ></div>

                <div className="space-y-8">
                    {steps.map((step, index) => {
                        const Icon = step.icon;
                        const isCompleted = index <= currentStepIndex;
                        const isCurrent = index === currentStepIndex;

                        return (
                            <div key={step.status} className="relative flex items-center gap-6 pl-2">
                                {/* Step Circle */}
                                <div className={`z-10 w-10 h-10 rounded-full flex items-center justify-center border-4 transition-all duration-300 ${isCompleted
                                    ? 'bg-primary border-primary text-white shadow-lg shadow-primary/20 scale-110'
                                    : 'bg-white border-gray-100 text-gray-300'
                                    } ${isCurrent ? 'animate-pulse' : ''}`}>
                                    <Icon size={18} />
                                </div>

                                {/* Content */}
                                <div>
                                    <p className={`font-bold text-sm ${isCompleted ? 'text-deepblue' : 'text-gray-400'}`}>
                                        {step.label}
                                    </p>
                                    {isCurrent && (
                                        <p className="text-[11px] text-primary font-medium animate-in fade-in slide-in-from-left-2 transition-all">
                                            {getStatusDescription(order.status, order.status_text)}
                                        </p>
                                    )}
                                    {isCompleted && !isCurrent && index < currentStepIndex && (
                                        <p className="text-[10px] text-gray-400">
                                            {formatTimestamp(index, order)}
                                        </p>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
}

function getStatusDescription(status: string, statusText?: string) {
    if (statusText) return statusText;
    switch (status) {
        case 'SEARCHING_FOR_RIDER': return 'Broadcasting to nearby riders...';
        case 'RIDER_VIEWING_OFFER': return 'A rider is currently reviewing your offer details.';
        case 'PRICE_NEGOTIATION_PENDING': return 'Rider has proposed a new price. Please respond to proceed.';
        case 'DELIVERY_ACCEPTED': return 'Rider has accepted and is preparing for pickup.';
        case 'DELIVERY_IN_PROGRESS': return 'Rider is on the move with your package.';
        case 'DELIVERED': return 'Safe and sound!';
        default: return '';
    }
}

function formatTimestamp(index: number, order: DeliveryOrder) {
    const times = [
        order.created_at,
        order.created_at,
        order.created_at, // Mapping for accepted
        order.picked_up_at || order.on_way_at,
        order.delivered_at
    ];

    const time = times[index];
    if (!time) return 'Completed';

    return new Date(time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}
