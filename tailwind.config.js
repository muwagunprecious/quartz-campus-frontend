/** @type {import('tailwindcss').Config} */
module.exports = {
    content: [
        "./src/**/*.{js,ts,jsx,tsx,mdx}",
    ],
    theme: {
        extend: {
            colors: {
                primary: '#FF9900',
                secondary: '#00B756',
                deepblue: '#005BE4',
                gold: '#FFD700',
                mutedhex: '#E4E4E4',
                cardbg: '#FFFFFF',
                textprimary: '#0F1724',
                textmuted: '#6B7280',
                bgmain: '#FAFAFA',
            },
            fontFamily: {
                inter: ['Inter', 'sans-serif'],
                poppins: ['Poppins', 'sans-serif'],
            },
            borderRadius: {
                'lg': '12px',
                'md': '8px',
                'sm': '6px',
            },
            boxShadow: {
                'subtle': '0 6px 18px rgba(15, 23, 36, 0.06)',
            },
        },
    },
    plugins: [],
}
