"use client";

import React, { createContext, useContext, useEffect, useState } from 'react';
import api from '@/lib/api';
import { useRouter, usePathname } from 'next/navigation';
import { io, Socket } from 'socket.io-client';
import { toast } from 'react-hot-toast';

interface User {
    id: string;
    name: string;
    email: string;
    role: 'STUDENT' | 'SELLER' | 'RIDER' | 'ADMIN';
    university_id?: string;
    university?: {
        id: string;
        name: string;
        latitude: number;
        longitude: number;
        radius_km: number;
    };
    whatsapp_number?: string;
    clicks_made?: number;
}

interface AuthContextType {
    user: User | null;
    token: string | null;
    loading: boolean;
    login: (access_token: string, user: User) => void;
    logout: () => void;
    isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
    const [user, setUser] = useState<User | null>(null);
    const [token, setToken] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);
    const router = useRouter();
    const pathname = usePathname();

    useEffect(() => {
        const initAuth = async () => {
            const storedToken = localStorage.getItem('token');
            if (storedToken) {
                try {
                    // Verify token and get user profile
                    const response = await api.get('/auth/me');
                    setUser(response.data);
                    setToken(storedToken);
                } catch (error) {
                    console.error("Session verification failed", error);
                    logout();
                }
            }
            setLoading(false);
        };

        initAuth();
    }, []);

    // Global Socket Listener for Admin Messages
    useEffect(() => {
        if (!user || !token) return;

        const socket: Socket = io(process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:5006', {
            auth: { token },
            transports: ['websocket']
        });

        socket.on('connect', () => {
            console.log('Auth Socket Connected:', socket.id);
            socket.emit('join_user', { userId: user.id });
        });

        socket.on('admin_message', (data: any) => {
            console.log('Received Admin Message:', data);

            // Show persistent toast
            toast((t) => (
                <div className="flex flex-col gap-2 min-w-[300px]">
                    <div className="flex items-center gap-2 font-bold text-gray-900">
                        <span className="w-2 h-2 rounded-full bg-blue-600 animate-pulse"></span>
                        {data.from || 'Admin'} says:
                    </div>
                    <p className="text-sm text-gray-600 leading-relaxed">{data.message}</p>
                    <div className="flex justify-end pt-2">
                        <button
                            onClick={() => toast.dismiss(t.id)}
                            className="text-xs font-semibold text-blue-600 hover:text-blue-800"
                        >
                            Dismiss
                        </button>
                    </div>
                </div>
            ), {
                duration: 10000,
                position: 'top-center',
                style: {
                    background: '#fff',
                    border: '1px solid #e5e7eb',
                    boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
                    borderRadius: '12px',
                    padding: '16px',
                },
            });
        });

        return () => {
            socket.off('admin_message');
            socket.disconnect();
        };
    }, [user, token]);

    const login = (newAccessToken: string, newUser: User) => {
        localStorage.setItem('token', newAccessToken);
        localStorage.setItem('user', JSON.stringify(newUser));
        setToken(newAccessToken);
        setUser(newUser);

        console.log('Login successful, user role:', newUser.role);
        // Redirect based on role (case-insensitive)
        const role = newUser.role?.toUpperCase();
        switch (role) {
            case 'SELLER':
                console.log('Redirecting to /seller/dashboard');
                router.push('/seller/dashboard');
                break;
            case 'RIDER':
                console.log('Redirecting to /delivery/dashboard');
                router.push('/delivery/dashboard');
                break;
            case 'ADMIN':
                console.log('Redirecting to /admin/dashboard');
                router.push('/admin/dashboard');
                break;
            case 'STUDENT':
            default:
                console.log('Redirecting to home page');
                router.push('/');
                break;
        }
    };

    const logout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        setToken(null);
        setUser(null);
        router.push('/auth/login');
    };

    return (
        <AuthContext.Provider value={{ user, token, loading, login, logout, isAuthenticated: !!user }}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
}
