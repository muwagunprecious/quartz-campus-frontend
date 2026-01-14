"use client";

import React, { useState, useEffect, useRef } from 'react';
import { Search, MapPin, Loader2, X } from 'lucide-react';

interface MapboxAutocompleteProps {
    onSelect: (location: { address: string; lat: number; lng: number }) => void;
    placeholder?: string;
    initialValue?: string;
    className?: string;
}

export default function MapboxAutocomplete({
    onSelect,
    placeholder = "Search for a location...",
    initialValue = "",
    className = ""
}: MapboxAutocompleteProps) {
    const [query, setQuery] = useState(initialValue);
    const [suggestions, setSuggestions] = useState<any[]>([]);
    const [isOpen, setIsOpen] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const containerRef = useRef<HTMLDivElement>(null);
    const token = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;

    useEffect(() => {
        setQuery(initialValue);
    }, [initialValue]);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    useEffect(() => {
        const fetchSuggestions = async () => {
            if (query.length < 3) {
                setSuggestions([]);
                return;
            }

            if (!token) {
                console.error("Mapbox Autocomplete: NEXT_PUBLIC_MAPBOX_TOKEN is missing!");
                return;
            }

            setIsLoading(true);
            try {
                // Using Geocoding API with proximity and broader types for better landmark detection
                const proximity = "3.3792,6.5244"; // Nigeria/Lagos proximity
                const types = "poi,address,neighborhood,locality";
                const url = `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(query)}.json?access_token=${token}&autocomplete=true&country=NG&limit=8&proximity=${proximity}&types=${types}`;
                const response = await fetch(url);

                if (!response.ok) {
                    const errorText = await response.text();
                    console.error("Mapbox Autocomplete API error:", response.status, errorText);
                    return;
                }

                const data = await response.json();
                console.log("Mapbox suggestions for", query, ":", data.features?.length || 0);
                setSuggestions(data.features || []);
                setIsOpen(true);
            } catch (error) {
                console.error("Mapbox Autocomplete Error:", error);
            } finally {
                setIsLoading(false);
            }
        };

        const timeoutId = setTimeout(fetchSuggestions, 300); // 300ms debounce
        return () => clearTimeout(timeoutId);
    }, [query, token]);

    const handleSelect = (feature: any) => {
        const [lng, lat] = feature.center;
        const address = feature.place_name;
        setQuery(address);
        setSuggestions([]);
        setIsOpen(false);
        onSelect({ address, lat, lng });
    };

    const clearInput = () => {
        setQuery("");
        setSuggestions([]);
        setIsOpen(false);
    };

    return (
        <div className={`relative ${className}`} ref={containerRef}>
            <div className="relative">
                <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
                    {isLoading ? <Loader2 className="animate-spin" size={18} /> : <Search size={18} />}
                </div>
                <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onFocus={() => query.length >= 3 && setIsOpen(true)}
                    placeholder={placeholder}
                    className="w-full pl-10 pr-10 py-3 rounded-xl border border-gray-200 focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all placeholder:text-gray-400"
                />
                {query && (
                    <button
                        onClick={clearInput}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 p-1"
                    >
                        <X size={16} />
                    </button>
                )}
            </div>

            {isOpen && suggestions.length > 0 && (
                <div className="absolute z-[100] w-full mt-1 bg-white border border-gray-100 rounded-xl shadow-xl overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
                    {suggestions.map((suggestion) => (
                        <button
                            key={suggestion.id}
                            onClick={() => handleSelect(suggestion)}
                            className="w-full text-left px-4 py-3 hover:bg-gray-50 flex items-start gap-3 transition-colors border-b border-gray-50 last:border-0"
                        >
                            <MapPin className="text-primary mt-1 shrink-0" size={16} />
                            <div>
                                <p className="font-semibold text-gray-900 text-sm">{suggestion.text}</p>
                                <p className="text-xs text-gray-500 line-clamp-1">{suggestion.place_name}</p>
                            </div>
                        </button>
                    ))}
                </div>
            )}

            {isOpen && query.length >= 3 && suggestions.length === 0 && !isLoading && (
                <div className="absolute z-[100] w-full mt-1 bg-white border border-gray-100 rounded-xl shadow-xl p-4 text-center">
                    <p className="text-sm text-gray-500 italic">No matching locations found. Try a nearby landmark.</p>
                </div>
            )}
        </div>
    );
}
