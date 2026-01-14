/** @type {import('next').NextConfig} */
const nextConfig = {
    async redirects() {
        return [
            {
                source: '/login',
                destination: '/auth/login',
                permanent: true,
            },
            {
                source: '/register',
                destination: '/auth/signup',
                permanent: true,
            },
            {
                source: '/signup',
                destination: '/auth/signup',
                permanent: true,
            },
        ];
    },
    experimental: {
        optimizeCss: false,
    },
};

module.exports = nextConfig;
