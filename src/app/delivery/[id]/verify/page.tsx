"use client";
import React, { useState } from 'react';
import { ShieldCheck, ChevronLeft, Truck, Package, CheckCircle, ArrowRight, Smartphone } from 'lucide-react';
import { useParams, useRouter } from 'next/navigation';
import { useDelivery } from '@/context/DeliveryContext';
import toast from 'react-hot-toast';

export default function DeliveryVerificationPage() {
    const { id } = useParams();
    const router = useRouter();
    const { verifyCode } = useDelivery();
    const [code, setCode] = useState(['', '', '', '']);
    const [isLoading, setIsLoading] = useState(false);

    const handleChange = (index: number, value: string) => {
        if (!/^\d*$/.test(value)) return;
        const newCode = [...code];
        newCode[index] = value.slice(-1);
        setCode(newCode);

        // Auto focus next
        if (value && index < 3) {
            const nextInput = document.getElementById(`code-${index + 1}`);
            nextInput?.focus();
        }
    };

    const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
        if (e.key === 'Backspace' && !code[index] && index > 0) {
            const prevInput = document.getElementById(`code-${index - 1}`);
            prevInput?.focus();
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const finalCode = code.join('');
        if (finalCode.length < 4) {
            toast.error("Please enter the full 4-digit code");
            return;
        }

        setIsLoading(true);
        try {
            await verifyCode(id as string, finalCode);
            toast.success("Delivery completed successfully!");
            router.push('/martgo');
        } catch (error) {
            toast.error("Invalid verification code. Please try again.");
            setIsLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-4">
            <div className="w-full max-w-md">
                {/* Brand Logo / Info */}
                <div className="text-center mb-8">
                    <div className="w-20 h-20 bg-primary rounded-3xl rotate-12 flex items-center justify-center text-white mx-auto shadow-2xl shadow-primary/30 mb-6">
                        <Truck size={40} className="-rotate-12" />
                    </div>
                    <h1 className="text-3xl font-black text-gray-900 mb-2">Verify Completion</h1>
                    <p className="text-gray-500 font-medium">Ask the receiver for the 4-digit security code.</p>
                </div>

                {/* Verification Card */}
                <div className="bg-white rounded-3xl p-8 shadow-xl shadow-gray-200/50 border border-gray-100">
                    <form onSubmit={handleSubmit} className="space-y-8">
                        {/* OTP Inputs */}
                        <div className="flex justify-center gap-4">
                            {code.map((digit, i) => (
                                <input
                                    key={i}
                                    id={`code-${i}`}
                                    type="text"
                                    inputMode="numeric"
                                    className="w-14 h-20 text-center text-3xl font-black text-deepblue bg-gray-50 border-2 border-gray-100 rounded-2xl focus:border-primary focus:bg-white focus:ring-0 transition-all"
                                    value={digit}
                                    onChange={(e) => handleChange(i, e.target.value)}
                                    onKeyDown={(e) => handleKeyDown(i, e)}
                                    autoFocus={i === 0}
                                />
                            ))}
                        </div>

                        {/* Tips */}
                        <div className="bg-blue-50/50 p-4 rounded-2xl space-y-3">
                            <div className="flex items-start gap-3">
                                <ShieldCheck className="text-primary mt-1 shrink-0" size={18} />
                                <p className="text-xs text-blue-800 leading-relaxed font-medium">
                                    Only complete this if you have physically handed over the package to the recipient.
                                </p>
                            </div>
                            <div className="flex items-start gap-3">
                                <Smartphone className="text-primary mt-1 shrink-0" size={18} />
                                <p className="text-xs text-blue-800 leading-relaxed font-medium">
                                    The receiver can find the code on their tracking page.
                                </p>
                            </div>
                        </div>

                        <button
                            type="submit"
                            disabled={isLoading || code.some(d => !d)}
                            className="w-full bg-gray-900 text-white py-5 rounded-2xl font-black text-lg hover:bg-black disabled:opacity-30 disabled:cursor-not-allowed transition-all shadow-2xl shadow-gray-400/20 flex items-center justify-center gap-3"
                        >
                            {isLoading ? (
                                <div className="w-6 h-6 border-4 border-white/30 border-t-white rounded-full animate-spin" />
                            ) : (
                                <>Confirm & Complete <ArrowRight size={22} /></>
                            )}
                        </button>
                    </form>
                </div>

                <button
                    onClick={() => router.back()}
                    className="mt-8 text-gray-400 hover:text-gray-600 font-bold text-sm flex items-center justify-center gap-2 mx-auto"
                >
                    <ChevronLeft size={18} /> Go back to tracking
                </button>
            </div>
        </div>
    );
}
