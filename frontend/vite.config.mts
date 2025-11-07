import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import svgrPlugin from 'vite-plugin-svgr';
import relay from 'vite-plugin-relay';
import tailwindcss from '@tailwindcss/vite';
import * as path from 'path';

export default defineConfig({
    server: {
        host: '0.0.0.0',
        port: 5173,
        strictPort: true,
        watch: {
            usePolling: true,
            interval: 100,
        },
    },
    build: {
        rollupOptions: {
            input: {
                waitlist: path.resolve(__dirname, 'waitlist.html'),
            },
        },
        outDir: 'dist-waitlist',
        emptyOutDir: true,
    },
    base: '/',
    plugins: [
        react(),
        svgrPlugin({
            svgrOptions: {
                icon: true,
            },
        }),
        relay,
        tailwindcss(),
    ],
    resolve: {
        alias: {
            '@assets': path.resolve(__dirname, './src/assets'),
            '@components': path.resolve(__dirname, './src/components'),
            '@contexts': path.resolve(__dirname, './src/contexts'),
            '@features': path.resolve(__dirname, './src/features'),
            '@graphql': path.resolve(__dirname, './src/graphql'),
            '@layouts': path.resolve(__dirname, './src/layouts'),
            '@pages': path.resolve(__dirname, './src/pages'),
            '@hooks': path.resolve(__dirname, './src/hooks'),
            '@utils': path.resolve(__dirname, './src/utils'),
            '@stores': path.resolve(__dirname, './src/stores'),
            '@types': path.resolve(__dirname, './src/types'),
        },
    },
});
