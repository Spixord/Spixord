import { defineConfig } from '@rsbuild/core';
import { pluginReact } from '@rsbuild/plugin-react';
import { pluginSvgr } from '@rsbuild/plugin-svgr';
import { pluginBabel } from '@rsbuild/plugin-babel';
// import path from 'path';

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
    server: {
        port: 5173,
    },
    // source: {
    //     entry: {
    //         index: path.resolve(__dirname, 'src/waitlist-entry.tsx'),
    //     },
    // },
    // html: {
    //     template: path.resolve(__dirname, 'waitlist.html'),
    // },
    // output: {
    //     distPath: {
    //         root: 'dist-waitlist',
    //     },
    //     cleanDistPath: true,
    // },
    resolve: {
        alias: {
            '@assets': './src/assets',
            '@components': './src/components',
            '@contexts': './src/contexts',
            '@features': './src/features',
            '@graphql': './src/graphql',
            '@layouts': './src/layouts',
            '@pages': './src/pages',
            '@hooks': './src/hooks',
            '@utils': './src/utils',
            '@stores': './src/stores',
            '@types': './src/types',
        },
    },
});
