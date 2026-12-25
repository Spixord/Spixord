import { defineConfig } from '@rsbuild/core';
import { pluginReact } from '@rsbuild/plugin-react';
import { pluginSvgr } from '@rsbuild/plugin-svgr';
import { pluginBabel } from '@rsbuild/plugin-babel';
import * as path from 'node:path';

export default defineConfig({
    plugins: [
        pluginReact(),
        pluginSvgr(),
        pluginBabel({
            babelLoaderOptions: {
                plugins: [
                    [
                        'relay',
                        {
                            language: 'typescript',
                        },
                    ],
                ],
            },
        }),
    ],

    html: {
        template: './index.html',
    },

    server: {
        host: '0.0.0.0',
        port: 5173,
        strictPort: true,
    },

    dev: {
        client: {
            path: '/rsbuild-hmr',
        },
        assetPrefix: '/',
    },

    output: {
        distPath: {
            root: 'dist-waitlist',
        },
        cleanDistPath: true,
    },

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
            '@shared-types': path.resolve(__dirname, './src/types'),
        },
    },
});
