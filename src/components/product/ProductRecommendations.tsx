"use client";

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { productService, Product } from '@/services/productService';
import Loader from '../common/Loader';

interface ProductRecommendationsProps {
    categoryId?: string;
    currentProductId?: string;
}

export default function ProductRecommendations({ categoryId, currentProductId }: ProductRecommendationsProps) {
    const [products, setProducts] = useState<Product[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchRecommendations = async () => {
            try {
                const params: any = { limit: 4 };
                if (categoryId) params.category_id = categoryId;

                const data = await productService.getProducts(params);
                let list = Array.isArray(data) ? data : (data.data || []);

                // Filter out current product
                if (currentProductId) {
                    list = list.filter((p: Product) => p.id !== currentProductId);
                }

                setProducts(list.slice(0, 4));
            } catch (error) {
                console.error("Failed to fetch recommendations", error);
            } finally {
                setLoading(false);
            }
        };

        fetchRecommendations();
    }, [categoryId, currentProductId]);

    if (loading) return <div className="py-8 flex justify-center"><Loader size="sm" /></div>;
    if (products.length === 0) return null;

    return (
        <section className="mt-12 mb-8">
            <h3 className="text-xl font-bold text-gray-900 mb-6">Products You Might Like</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                {products.map((product) => (
                    <Link href={`/product/${product.id}`} key={product.id} className="group block">
                        <div className="aspect-square bg-gray-100 rounded-lg overflow-hidden mb-3 relative">
                            <img
                                src={product.images?.[0]?.url || 'https://placehold.co/300x300?text=Product'}
                                alt={product.title}
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            />
                        </div>
                        <h4 className="font-medium text-gray-900 truncate">{product.title}</h4>
                        <p className="text-primary font-bold">₦{product.price.toLocaleString()}</p>
                    </Link>
                ))}
            </div>
        </section>
    );
}
