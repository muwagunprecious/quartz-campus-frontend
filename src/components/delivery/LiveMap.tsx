"use client";

import React, { useEffect, useRef, useState } from 'react';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import { MapPin, Navigation, Zap } from 'lucide-react';

interface LiveMapProps {
    pickup?: { lat: number; lng: number };
    dropoff?: { lat: number; lng: number };
    riderLocation?: { lat: number; lng: number };
    className?: string;
}

export default function LiveMap({
    pickup,
    dropoff,
    riderLocation,
    className = "w-full h-64 rounded-xl overflow-hidden border border-gray-100"
}: LiveMapProps) {
    const mapContainer = useRef<HTMLDivElement>(null);
    const map = useRef<mapboxgl.Map | null>(null);
    const pickupMarker = useRef<mapboxgl.Marker | null>(null);
    const dropoffMarker = useRef<mapboxgl.Marker | null>(null);
    const riderMarker = useRef<mapboxgl.Marker | null>(null);
    const token = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;

    useEffect(() => {
        if (!mapContainer.current || !token) return;

        mapboxgl.accessToken = token;

        map.current = new mapboxgl.Map({
            container: mapContainer.current,
            style: 'mapbox://styles/mapbox/light-v11',
            center: [3.3792, 6.5244], // Default to Lagos/Nigeria
            zoom: 12
        });

        map.current.addControl(new mapboxgl.NavigationControl(), 'top-right');

        return () => {
            map.current?.remove();
        };
    }, [token]);

    // Update Pickup Marker
    useEffect(() => {
        if (!map.current || !pickup) return;

        if (!pickupMarker.current) {
            const el = document.createElement('div');
            el.className = 'marker pickup-marker';
            el.innerHTML = '<div class="bg-primary p-1.5 rounded-full shadow-lg border-2 border-white"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path><circle cx="12" cy="10" r="3"></circle></svg></div>';

            pickupMarker.current = new mapboxgl.Marker(el)
                .setLngLat([pickup.lng, pickup.lat])
                .addTo(map.current);
        } else {
            pickupMarker.current.setLngLat([pickup.lng, pickup.lat]);
        }

        fitMap();
    }, [pickup]);

    // Update Dropoff Marker
    useEffect(() => {
        if (!map.current || !dropoff) return;

        if (!dropoffMarker.current) {
            const el = document.createElement('div');
            el.className = 'marker dropoff-marker';
            el.innerHTML = '<div class="bg-secondary p-1.5 rounded-full shadow-lg border-2 border-white"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path><circle cx="12" cy="10" r="3"></circle></svg></div>';

            dropoffMarker.current = new mapboxgl.Marker(el)
                .setLngLat([dropoff.lng, dropoff.lat])
                .addTo(map.current);
        } else {
            dropoffMarker.current.setLngLat([dropoff.lng, dropoff.lat]);
        }

        fitMap();
    }, [dropoff]);

    // Update Rider Marker
    useEffect(() => {
        if (!map.current || !riderLocation) return;

        if (!riderMarker.current) {
            const el = document.createElement('div');
            el.className = 'marker rider-marker';
            el.innerHTML = '<div class="bg-blue-600 p-2 rounded-full shadow-lg border-2 border-white animate-pulse"><svg width="16" height="16" viewBox="0 0 24 24" fill="white"><path d="M13 2L3 14h9v8l10-12h-9l9-10z"></path></svg></div>';

            riderMarker.current = new mapboxgl.Marker(el)
                .setLngLat([riderLocation.lng, riderLocation.lat])
                .addTo(map.current);
        } else {
            riderMarker.current.setLngLat([riderLocation.lng, riderLocation.lat]);
        }
    }, [riderLocation]);

    const fitMap = () => {
        if (!map.current) return;
        const bounds = new mapboxgl.LngLatBounds();

        let hasPoints = false;
        if (pickup) { bounds.extend([pickup.lng, pickup.lat]); hasPoints = true; }
        if (dropoff) { bounds.extend([dropoff.lng, dropoff.lat]); hasPoints = true; }
        if (riderLocation) { bounds.extend([riderLocation.lng, riderLocation.lat]); hasPoints = true; }

        if (hasPoints) {
            map.current.fitBounds(bounds, {
                padding: 50,
                maxZoom: 15,
                duration: 1000
            });
        }
    };

    return (
        <div className={`relative ${className}`}>
            <div ref={mapContainer} className="absolute inset-0" />

            {/* Legend/Overlay */}
            <div className="absolute bottom-3 left-3 flex gap-2 pointer-events-none">
                {pickup && (
                    <div className="bg-white/90 backdrop-blur-sm px-2 py-1 rounded-md text-[10px] font-bold shadow-sm border border-gray-100 flex items-center gap-1.5">
                        <div className="w-2 h-2 rounded-full bg-primary" /> Pickup
                    </div>
                )}
                {dropoff && (
                    <div className="bg-white/90 backdrop-blur-sm px-2 py-1 rounded-md text-[10px] font-bold shadow-sm border border-gray-100 flex items-center gap-1.5">
                        <div className="w-2 h-2 rounded-full bg-secondary" /> Dropoff
                    </div>
                )}
            </div>
        </div>
    );
}
