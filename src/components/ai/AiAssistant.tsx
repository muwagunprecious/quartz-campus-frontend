'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
    MessageSquare,
    X,
    Send,
    Sparkles,
    TrendingUp,
    LayoutDashboard,
    ShoppingBag,
    DollarSign,
    MapPin,
    Loader2,
    MessageCircle
} from 'lucide-react';
import aiService from '@/services/aiService';
import { getImageUrl } from '@/lib/api';
import Link from 'next/link';

interface Message {
    id: string;
    role: 'user' | 'assistant';
    content: string;
    products?: any[];
}

export default function AiAssistant() {
    const [isOpen, setIsOpen] = useState(false);
    const [messages, setMessages] = useState<Message[]>([
        {
            id: '1',
            role: 'assistant',
            content: "Hi! I'm your CampusMart AI assistant. I can help you find the best deals within your budget. What are you looking for today?",
        }
    ]);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [budget, setBudget] = useState<number | ''>('');
    const [universityId, setUniversityId] = useState('');
    const [universities, setUniversities] = useState<any[]>([]);

    const messagesEndRef = useRef<HTMLDivElement>(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    useEffect(() => {
        if (isOpen) {
            scrollToBottom();
        }
    }, [messages, isOpen]);

    useEffect(() => {
        // Fetch universities for the budget tool
        const fetchUnis = async () => {
            try {
                const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/public/universities`);
                const data = await response.json();
                setUniversities(data);
            } catch (e) {
                console.error('Failed to fetch universities');
            }
        };
        fetchUnis();
    }, []);

    const handleSend = async (e?: React.FormEvent, overrideInput?: string) => {
        e?.preventDefault();
        const finalInput = overrideInput || input;
        if (!finalInput.trim() || isLoading) return;

        const userMsg: Message = {
            id: Date.now().toString(),
            role: 'user',
            content: finalInput,
        };

        setMessages(prev => [...prev, userMsg]);
        setInput('');
        setIsLoading(true);

        try {
            const data = await aiService.chat(input, universityId || undefined, budget ? Number(budget) : undefined);

            const assistantMsg: Message = {
                id: (Date.now() + 1).toString(),
                role: 'assistant',
                content: data.reply,
                products: data.products,
            };

            setMessages(prev => [...prev, assistantMsg]);

            if (data.suggested_action === 'REQUEST_DELIVERY') {
                setMessages(prev => [...prev, {
                    id: (Date.now() + 2).toString(),
                    role: 'assistant',
                    content: "Would you like me to help you request a delivery for these items?",
                }]);
            }
        } catch (error) {
            setMessages(prev => [...prev, {
                id: (Date.now() + 1).toString(),
                role: 'assistant',
                content: "I'm sorry, I'm having trouble connecting to my brain right now. Please try again later!",
            }]);
        } finally {
            setIsLoading(false);
        }
    };

    const handleBudgetSubmit = async () => {
        if (!budget || !universityId) return;

        setIsLoading(true);
        setMessages(prev => [...prev, {
            id: Date.now().toString(),
            role: 'user',
            content: `Find me recommendations under ₦${budget}.`,
        }]);

        try {
            const data = await aiService.getRecommendations(universityId, Number(budget));

            setMessages(prev => [...prev, {
                id: (Date.now() + 1).toString(),
                role: 'assistant',
                content: data.message,
                products: data.products,
            }]);
        } catch (error) {
            console.error(error);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="fixed bottom-6 right-6 z-50">
            {/* Toggle Button */}
            <button
                onClick={() => setIsOpen(!isOpen)}
                className={`flex h-14 w-14 items-center justify-center rounded-full bg-indigo-600 text-white shadow-2xl transition-all duration-300 hover:scale-110 active:scale-95 ${isOpen ? 'rotate-90' : 'rotate-0'}`}
            >
                {isOpen ? <X size={28} /> : <MessageSquare size={28} />}
                {!isOpen && (
                    <span className="absolute -right-1 -top-1 flex h-4 w-4">
                        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-indigo-400 opacity-75"></span>
                        <span className="relative inline-flex h-4 w-4 rounded-full bg-indigo-500"></span>
                    </span>
                )}
            </button>

            {/* Chat Window */}
            {isOpen && (
                <div className="absolute bottom-16 right-0 flex h-[600px] w-[400px] flex-col overflow-hidden rounded-3xl border border-gray-200 bg-white shadow-2xl animate-in slide-in-from-bottom-5 fade-in duration-300">
                    {/* Header */}
                    <div className="bg-indigo-600 p-4 text-white">
                        <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-500/50">
                                <Sparkles size={24} className="text-yellow-300" />
                            </div>
                            <div>
                                <h3 className="font-bold">CampusMart AI</h3>
                                <div className="flex items-center gap-1.5 text-xs text-indigo-100">
                                    <span className="h-2 w-2 rounded-full bg-green-400"></span>
                                    Online & Ready to Help
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Messages */}
                    <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50/50">
                        {messages.map((msg) => (
                            <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                                <div className={`max-w-[85%] rounded-2xl p-3 shadow-sm ${msg.role === 'user'
                                    ? 'bg-indigo-600 text-white rounded-br-none'
                                    : 'bg-white border border-gray-100 text-gray-800 rounded-bl-none'
                                    }`}>
                                    <p className="text-sm leading-relaxed">{msg.content}</p>

                                    {msg.products && msg.products.length > 0 && (
                                        <div className="mt-4 grid grid-cols-1 gap-3">
                                            {msg.products.map((product) => (
                                                <div key={product.id} className="group relative bg-gray-50 rounded-2xl border border-gray-100 overflow-hidden transition-all hover:shadow-md">
                                                    <Link
                                                        href={`/product/${product.id}`}
                                                        className="flex items-center gap-3 p-2"
                                                    >
                                                        <img
                                                            src={getImageUrl(product.images?.[0]?.url) || '/placeholder.png'}
                                                            alt={product.title}
                                                            onError={(e) => {
                                                                (e.target as HTMLImageElement).src = 'https://placehold.co/100x100?text=No+Image';
                                                            }}
                                                            className="h-16 w-16 rounded-xl object-cover bg-gray-100"
                                                        />
                                                        <div className="flex-1 min-w-0">
                                                            <p className="text-xs font-bold text-gray-900 truncate">{product.title}</p>
                                                            <p className="text-[10px] text-gray-500 line-clamp-1">{product.seller?.store_name || 'Campus Seller'}</p>
                                                            <p className="text-sm font-black text-indigo-600">₦{product.price?.toLocaleString()}</p>
                                                        </div>
                                                    </Link>

                                                    {product.whatsapp_number && (
                                                        <a
                                                            href={`https://wa.me/${product.whatsapp_number.replace(/\D/g, '').startsWith('0') ? '234' + product.whatsapp_number.replace(/\D/g, '').substring(1) : product.whatsapp_number.replace(/\D/g, '')}`}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            className="absolute bottom-2 right-2 flex h-8 w-8 items-center justify-center rounded-full bg-green-500 text-white shadow-sm transition-transform hover:scale-110 active:scale-95"
                                                            title="Contact Seller"
                                                        >
                                                            <MessageCircle size={14} />
                                                        </a>
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </div>
                        ))}
                        {isLoading && (
                            <div className="flex justify-start">
                                <div className="bg-white border border-gray-100 p-3 rounded-2xl rounded-bl-none">
                                    <Loader2 size={20} className="animate-spin text-indigo-500" />
                                </div>
                            </div>
                        )}
                        <div ref={messagesEndRef} />
                    </div>

                    {/* Quick Tools */}
                    <div className="p-3 border-t border-gray-100 bg-white">
                        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2 px-1">Quick Discovery</p>
                        <div className="flex flex-col gap-2">
                            <div className="flex gap-2">
                                <div className="flex-1 flex items-center bg-gray-50 border border-gray-200 rounded-xl px-3 py-2">
                                    <MapPin size={14} className="text-gray-400 mr-2" />
                                    <select
                                        className="bg-transparent text-xs w-full focus:outline-none text-gray-700"
                                        value={universityId}
                                        onChange={(e) => setUniversityId(e.target.value)}
                                    >
                                        <option value="">Select University</option>
                                        {universities.map(uni => (
                                            <option key={uni.id} value={uni.id}>{uni.name}</option>
                                        ))}
                                    </select>
                                </div>
                                <div className="w-32 flex items-center bg-gray-50 border border-gray-200 rounded-xl px-3 py-2">
                                    <DollarSign size={14} className="text-gray-400 mr-1" />
                                    <input
                                        type="number"
                                        placeholder="Budget"
                                        className="bg-transparent text-xs w-full focus:outline-none text-gray-700"
                                        value={budget}
                                        onChange={(e) => setBudget(e.target.value ? Number(e.target.value) : '')}
                                    />
                                </div>
                            </div>
                            <div className="flex gap-2">
                                <button
                                    onClick={() => handleSend({ preventDefault: () => { } } as any, "Show me trending deals")}
                                    className="flex-1 flex items-center justify-center gap-1.5 bg-gray-50 text-gray-600 py-2 rounded-xl text-[10px] font-bold hover:bg-gray-100 transition-all border border-gray-100"
                                >
                                    <TrendingUp size={12} />
                                    Trending Deals
                                </button>
                                <button
                                    onClick={() => handleSend({ preventDefault: () => { } } as any, "Find best value items")}
                                    className="flex-1 flex items-center justify-center gap-1.5 bg-gray-50 text-gray-600 py-2 rounded-xl text-[10px] font-bold hover:bg-gray-100 transition-all border border-gray-100"
                                >
                                    <ShoppingBag size={12} />
                                    Best Value
                                </button>
                            </div>
                            <button
                                onClick={handleBudgetSubmit}
                                disabled={!budget || !universityId || isLoading}
                                className="flex items-center justify-center gap-2 bg-indigo-50 text-indigo-600 py-2.5 rounded-xl text-xs font-bold hover:bg-indigo-100 transition-all disabled:opacity-50"
                            >
                                <Sparkles size={14} />
                                Get Personal Recommendations
                            </button>
                        </div>
                    </div>

                    {/* Input */}
                    <form onSubmit={handleSend} className="p-4 border-t border-gray-100 flex items-center gap-2">
                        <input
                            type="text"
                            placeholder="Ask the AI helper..."
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            className="flex-1 bg-gray-100 rounded-2xl px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                        />
                        <button
                            type="submit"
                            disabled={!input.trim() || isLoading}
                            className="h-10 w-10 flex items-center justify-center rounded-2xl bg-indigo-600 text-white disabled:opacity-50 transition-all hover:bg-indigo-700"
                        >
                            <Send size={18} />
                        </button>
                    </form>
                </div>
            )}
        </div>
    );
}
