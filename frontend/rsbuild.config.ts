import { defineConfig } from '@rsbuild/core';
import { pluginReact } from '@rsbuild/plugin-react';
import { pluginSvgr } from '@rsbuild/plugin-svgr';
import { pluginBabel } from '@rsbuild/plugin-babel';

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
      port: 5173
    },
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