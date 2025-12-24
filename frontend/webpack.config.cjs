const path = require('path');
const webpack = require('webpack');
const HtmlWebpackPlugin = require('html-webpack-plugin');
const MiniCssExtractPlugin = require('mini-css-extract-plugin');
const { container } = webpack;
const { ModuleFederationPlugin } = container;
const Dotenv = require('dotenv-webpack');

module.exports = (env, argv) => {
    const isProd = argv.mode === 'production';
    const publicPath = isProd ? 'auto' : '/spixord/';

    return {
        mode: isProd ? 'production' : 'development',
        target: 'web',

        entry: path.resolve(__dirname, './src/index.jsx'),

        output: {
            path: path.resolve(__dirname, 'dist'),
            filename: isProd ? 'js/[name].[contenthash:8].js' : 'js/[name].js',
            chunkFilename: isProd ? 'js/[name].[contenthash:8].js' : 'js/[name].js',
            clean: true,
            publicPath,
            uniqueName: 'spixord',
        },

        devtool: isProd ? 'source-map' : 'eval-cheap-module-source-map',

        devServer: {
            host: '0.0.0.0',
            port: 5173,
            historyApiFallback: true,
            allowedHosts: 'all',
            headers: {
                'Access-Control-Allow-Origin': '*',
            },
            static: {
                directory: path.join(__dirname, 'public'),
                publicPath,
            },
            devMiddleware: {
                publicPath,
            },
        },

        resolve: {
            extensions: ['.tsx', '.ts', '.js', '.jsx', '.mjs'],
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

        module: {
            rules: [
                {
                    test: /\.[jt]sx?$/,
                    exclude: /node_modules/,
                    use: {
                        loader: 'babel-loader',
                        options: {
                            babelrc: false,
                            presets: [
                                ['@babel/preset-env', { targets: { browsers: 'last 2 versions' } }],
                                ['@babel/preset-react', { runtime: 'automatic' }],
                                ['@babel/preset-typescript'],
                            ],
                            plugins: ['babel-plugin-relay'],
                        },
                    },
                },
                {
                    test: /\.css$/i,
                    use: [
                        isProd ? MiniCssExtractPlugin.loader : 'style-loader',
                        'css-loader',
                        'postcss-loader',
                    ],
                },
                {
                    test: /\.svg$/i,
                    issuer: /\.[jt]sx?$/,
                    use: ['@svgr/webpack'],
                },
                {
                    test: /\.(png|jpe?g|gif|ico|webp)$/i,
                    type: 'asset/resource',
                    generator: {
                        filename: 'assets/images/[name]-[hash][ext]',
                    },
                },
                {
                    test: /\.(woff2?|eot|ttf|otf)$/i,
                    type: 'asset/resource',
                    generator: {
                        filename: 'assets/fonts/[name]-[hash][ext]',
                    },
                },
            ],
        },

        plugins: [
            new Dotenv({
                path: path.resolve(__dirname, '.env.local'),
                systemvars: true,
            }),

            new ModuleFederationPlugin({
                name: 'spixord',
                filename: 'remoteEntry.js',
                exposes: {
                    './mount': './src/bootstrap.js',
                },
            }),

            new HtmlWebpackPlugin({
                template: path.resolve(__dirname, 'index.html'),
            }),

            // Only extract CSS in production
            isProd && new MiniCssExtractPlugin({
                filename: 'css/[name].[contenthash:8].css',
                chunkFilename: 'css/[name].[contenthash:8].css',
            }),
        ].filter(Boolean),
    };
};