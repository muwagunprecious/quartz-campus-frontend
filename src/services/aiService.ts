import { api } from '@/lib/api';

export const aiService = {
    getRecommendations: async (university_id: string, budget: number, category_id?: string) => {
        const response = await api.post('/ai/recommendations', {
            university_id,
            budget,
            category_id,
        });
        return response.data;
    },

    chat: async (message: string, university_id?: string, budget?: number) => {
        const response = await api.post('/ai/chat', {
            message,
            university_id,
            budget,
        });
        return response.data;
    },
};

export default aiService;
