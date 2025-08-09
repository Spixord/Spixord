import React, { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useLazyLoadQuery } from 'react-relay';
import { AssetDetailQuery } from '@graphql/queries/AssetDetailQuery';
import { useNavigate } from 'react-router-dom';
import type { AssetDetailQuery as AssetDetailQueryType } from '@graphql/queries/__generated__/AssetDetailQuery.graphql';
import { Heading } from '@components/Heading';
import { useDeleteAsset } from '@graphql/mutations/DeleteAssetMutation';

const AssetDetailScreen: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const [activeTab, setActiveTab] = useState<'overview' | 'files' | 'specs'>('overview');
    const navigate = useNavigate();
    const deleteAsset = useDeleteAsset();
    const [showPreview, setShowPreview] = useState(false);
    const [currentModelUrl, setCurrentModelUrl] = useState<string | null>(null);
    const editorHost = 'http://localhost:4200';

    const data = useLazyLoadQuery<AssetDetailQueryType>(
        AssetDetailQuery,
        { id: id! },
        { fetchPolicy: 'store-or-network' }
    );

    const asset = data.asset;
    if (!asset) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-900 flex items-center justify-center">
                <div className="text-center">
                    <div className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                    <p className="text-gray-400 text-lg">Asset not found</p>
                </div>
            </div>
        );
    }

    const fixUrl = (url: string) =>
        url.replace('://localstack:4566', '://127.0.0.1:4566');

    const allFiles = asset.files ?? [];
    const filesNonNull = allFiles.filter(
        (f): f is NonNullable<typeof f> => f != null
    );
    const modelFiles = filesNonNull.filter((f) => f.fileType === 'model');
    const textureFiles = filesNonNull.filter((f) => f.fileType === 'texture');

    const previewUrl = asset.previewImage?.downloadUrl
        ? fixUrl(asset.previewImage.downloadUrl)
        : null;

    const getStatusBadge = (status: string) => {
        const statusColors = {
            published: 'bg-green-500/20 text-green-400 border-green-500/30',
            draft: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
            pending: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
            rejected: 'bg-red-500/20 text-red-400 border-red-500/30'
        };
        return statusColors[status.toLowerCase() as keyof typeof statusColors] || 
               'bg-gray-500/20 text-gray-400 border-gray-500/30';
    };

    const TabButton = ({ tab, label }: { tab: 'overview' | 'files' | 'specs', label: string }) => (
        <button
            onClick={() => setActiveTab(tab)}
            className={`px-6 py-3 rounded-lg font-medium transition-all duration-200 ${
                activeTab === tab
                    ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/25'
                    : 'text-gray-400 hover:text-white hover:bg-gray-800/50'
            }`}
        >
            {label}
        </button>
    );

    const handleDelete = () => {
      if (!window.confirm('Are you sure you want to delete this asset?')) {
        return;
      }
      deleteAsset(id!, {
        onSuccess: () => {
          // navigate back to wherever makes sense
          navigate('/studio');
        },
        onError: (err) => {
          alert('Delete failed: ' + err.message);
        }
      });
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-900">
            {/* Hero Section */}
            <div className="relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-r from-blue-600/10 to-purple-600/10"></div>
                <div className="relative max-w-7xl mx-auto px-6 py-12">
                    <div className="grid lg:grid-cols-2 gap-12 items-start">
                        {/* Preview Image */}
                        <div className="relative group">
                            <div className="aspect-square rounded-2xl overflow-hidden border border-gray-700/50 bg-gradient-to-br from-gray-800 to-gray-900 shadow-2xl">
                                {showPreview && currentModelUrl ? (
                                    <div className="w-full h-full relative">
                                    <button
                                        onClick={e => { e.stopPropagation(); setShowPreview(false); }}
                                        className="absolute top-2 right-2 z-10 rounded-full bg-black/30 text-white p-1"
                                    >
                                        ×
                                    </button>
                                    <iframe
                                        src={`${editorHost}/preview?modelUrl=${encodeURIComponent(currentModelUrl)}`}
                                        className="w-full h-full"
                                        title="3D Model Preview"
                                        allow="autoplay; fullscreen"
                                    />
                                    </div>
                                ) : previewUrl ? (
                                    <img
                                    src={previewUrl}
                                    alt="Asset Preview"
                                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                    />
                                ) : (
                                    <div className="w-full h-full flex items-center justify-center">
                                        <div className="text-center">
                                            <div className="w-24 h-24 mx-auto mb-4 rounded-full bg-gradient-to-r from-gray-700 to-gray-600 flex items-center justify-center">
                                                <svg className="w-12 h-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                                </svg>
                                            </div>
                                            <p className="text-gray-400 text-lg">No Preview Available</p>
                                        </div>
                                    </div>
                                )}
                            </div>
                            {!showPreview && asset.mainModelFile?.downloadUrl && (
                                <div className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                                <button
                                    onClick={e => {
                                    e.stopPropagation();
                                    const url = fixUrl(asset.mainModelFile?.downloadUrl!);
                                    setCurrentModelUrl(url);
                                    setShowPreview(true);
                                    }}
                                    className="rounded-full bg-white/20 backdrop-blur-sm px-4 py-2 text-sm text-white hover:bg-white/30 transition-colors"
                                >
                                    Preview 3D
                                </button>
                                </div>
                            )}
                            {/* Floating badges */}
                            {!showPreview && (
                            <div className="absolute top-4 left-4 flex gap-2">
                                <span className={`px-3 py-1 rounded-full text-sm font-medium border backdrop-blur-sm ${getStatusBadge(asset.status ?? '')}`}>
                                    {asset.status ? asset.status.charAt(0).toUpperCase() + asset.status.slice(1) : 'Unknown'}
                                </span>
                            </div>
                            )}
                        </div>

                        {/* Asset Info */}
                        <div className="space-y-8">
                            <div>
                                <Heading text={asset.title} classname="text-4xl lg:text-5xl font-bold bg-gradient-to-r from-white to-gray-300 bg-clip-text text-transparent mb-4" />
                                <p className="text-gray-300 text-lg leading-relaxed">
                                    {asset.description || 'No description available for this asset.'}
                                </p>
                            </div>

                            {/* Quick Stats */}
                            <div className="grid grid-cols-2 gap-4">
                                <div className="bg-gray-800/50 backdrop-blur-sm rounded-xl p-4 border border-gray-700/50">
                                    <p className="text-gray-400 text-sm mb-1">Format</p>
                                    <p className="text-white font-semibold text-lg">{asset.format}</p>
                                </div>
                                <div className="bg-gray-800/50 backdrop-blur-sm rounded-xl p-4 border border-gray-700/50">
                                    <p className="text-gray-400 text-sm mb-1">Poly Count</p>
                                    <p className="text-white font-semibold text-lg">{asset.polyCount?.toLocaleString() ?? 'N/A'}</p>
                                </div>
                                <div className="bg-gray-800/50 backdrop-blur-sm rounded-xl p-4 border border-gray-700/50">
                                    <p className="text-gray-400 text-sm mb-1">Price</p>
                                    <p className="text-white font-semibold text-lg">{asset.price ? `$${asset.price}` : 'Free'}</p>
                                </div>
                                <div className="bg-gray-800/50 backdrop-blur-sm rounded-xl p-4 border border-gray-700/50">
                                    <p className="text-gray-400 text-sm mb-1">Category</p>
                                    <p className="text-white font-semibold text-lg">{asset.category || 'Uncategorized'}</p>
                                </div>
                            </div>

                            {/* Tags */}
                            {asset.tags && (
                                <div>
                                    <p className="text-gray-400 text-sm mb-3">Tags</p>
                                    <div className="flex flex-wrap gap-2">
                                        {asset.tags?.filter((tag): tag is string => typeof tag === 'string').map((tag, index) => (

                                            <span
                                                key={index}
                                                className="px-3 py-1 bg-blue-500/20 text-blue-300 rounded-full text-sm border border-blue-500/30"
                                            >
                                                {tag.trim()}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Action Buttons */}
                            <div className="flex gap-4">
                                <button className="flex-1 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white font-semibold py-3 px-6 rounded-xl transition-all duration-200 shadow-lg shadow-blue-600/25 hover:shadow-blue-600/40">
                                    Add to Cart
                                </button>
                                <button
                                  onClick={handleDelete}
                                  className="px-6 py-3 bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 text-white rounded-xl border border-red-500 transition-all duration-200 shadow-lg shadow-red-600/25 hover:shadow-red-600/40"
                                >
                                  Delete Asset
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Tabbed Content */}
            <div className="max-w-7xl mx-auto px-6 pb-12">
                {/* Tab Navigation */}
                <div className="flex gap-2 my-8 bg-gray-800/30 backdrop-blur-sm p-2 rounded-xl border border-gray-700/50 w-fit">
                    <TabButton tab="overview" label="Overview" />
                    <TabButton tab="files" label="Files" />
                    <TabButton tab="specs" label="Specifications" />
                </div>

                {/* Tab Content */}
                <div className="bg-gray-800/30 backdrop-blur-sm rounded-2xl border border-gray-700/50 p-8">
                    {activeTab === 'overview' && (
                        <div className="space-y-6">
                            <div>
                                <h3 className="text-2xl font-semibold text-white mb-4">About This Asset</h3>
                                <p className="text-gray-300 leading-relaxed">
                                    {asset.description || 'This asset has no detailed description available. It includes high-quality 3D models and textures suitable for various applications.'}
                                </p>
                            </div>
                            
                            <div className="grid md:grid-cols-2 gap-6">
                                <div>
                                    <h4 className="text-lg font-medium text-white mb-3">File Information</h4>
                                    <div className="space-y-2 text-gray-300">
                                        <p>• Total Files: {allFiles.length}</p>
                                        <p>• Model Files: {modelFiles.length}</p>
                                        <p>• Texture Files: {textureFiles.length}</p>
                                    </div>
                                </div>
                                
                                <div>
                                    <h4 className="text-lg font-medium text-white mb-3">Asset Details</h4>
                                    <div className="space-y-2 text-gray-300">
                                        <p>• Format: {asset.format}</p>
                                        <p>• Polygon Count: {asset.polyCount?.toLocaleString() ?? 'N/A'}</p>
                                        <p>• Category: {asset.category || 'Uncategorized'}</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {activeTab === 'files' && (
                        <div className="space-y-8">
                            {/* Model Files */}
                            <div>
                                <h3 className="text-2xl font-semibold text-white mb-6 flex items-center gap-3">
                                    <div className="w-8 h-8 bg-blue-500/20 rounded-lg flex items-center justify-center">
                                        <svg className="w-5 h-5 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                                        </svg>
                                    </div>
                                    Model Files
                                    <span className="text-sm text-gray-400 bg-gray-700/50 px-2 py-1 rounded-full">
                                        {modelFiles.length}
                                    </span>
                                </h3>
                                {modelFiles.length > 0 ? (
                                    <div className="grid gap-3">
                                        {modelFiles.map((file) => {
                                            if (!file) return null;
                                            return (
                                                <a
                                                    key={file.name}
                                                    href={fixUrl(file.downloadUrl!)}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="group flex items-center gap-4 p-4 bg-gray-700/30 hover:bg-gray-700/50 rounded-xl border border-gray-600/30 hover:border-gray-500/50 transition-all duration-200"
                                                >
                                                    <div className="w-10 h-10 bg-blue-500/20 rounded-lg flex items-center justify-center group-hover:scale-110 transition-transform duration-200">
                                                        <svg className="w-5 h-5 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                                                        </svg>
                                                    </div>
                                                    <div className="flex-1">
                                                        <p className="text-white font-medium group-hover:text-blue-400 transition-colors duration-200">
                                                            {file.name}
                                                        </p>
                                                        <p className="text-gray-400 text-sm">Model File</p>
                                                    </div>
                                                    <svg className="w-5 h-5 text-gray-400 group-hover:text-white transition-colors duration-200" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                                    </svg>
                                                </a>
                                            );
                                        })}
                                    </div>
                                ) : (
                                    <div className="text-center py-12 text-gray-400">
                                        <svg className="w-16 h-16 mx-auto mb-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                        </svg>
                                        <p>No model files available</p>
                                    </div>
                                )}
                            </div>

                            {/* Texture Files */}
                            <div>
                                <h3 className="text-2xl font-semibold text-white mb-6 flex items-center gap-3">
                                    <div className="w-8 h-8 bg-purple-500/20 rounded-lg flex items-center justify-center">
                                        <svg className="w-5 h-5 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                        </svg>
                                    </div>
                                    Texture Files
                                    <span className="text-sm text-gray-400 bg-gray-700/50 px-2 py-1 rounded-full">
                                        {textureFiles.length}
                                    </span>
                                </h3>
                                {textureFiles.length > 0 ? (
                                    <div className="grid gap-3">
                                        {textureFiles.map((file) => {
                                            if (!file) return null;
                                            return (
                                                <a
                                                    key={file.name}
                                                    href={fixUrl(file.downloadUrl!)}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="group flex items-center gap-4 p-4 bg-gray-700/30 hover:bg-gray-700/50 rounded-xl border border-gray-600/30 hover:border-gray-500/50 transition-all duration-200"
                                                >
                                                    <div className="w-10 h-10 bg-purple-500/20 rounded-lg flex items-center justify-center group-hover:scale-110 transition-transform duration-200">
                                                        <svg className="w-5 h-5 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                                        </svg>
                                                    </div>
                                                    <div className="flex-1">
                                                        <p className="text-white font-medium group-hover:text-purple-400 transition-colors duration-200">
                                                            {file.name}
                                                        </p>
                                                        <p className="text-gray-400 text-sm">Texture File</p>
                                                    </div>
                                                    <svg className="w-5 h-5 text-gray-400 group-hover:text-white transition-colors duration-200" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                                    </svg>
                                                </a>
                                            );
                                        })}
                                    </div>
                                ) : (
                                    <div className="text-center py-12 text-gray-400">
                                        <svg className="w-16 h-16 mx-auto mb-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                        </svg>
                                        <p>No texture files available</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {activeTab === 'specs' && (
                        <div>
                            <h3 className="text-2xl font-semibold text-white mb-6">Technical Specifications</h3>
                            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                                <div className="bg-gray-700/30 rounded-xl p-6 border border-gray-600/30">
                                    <h4 className="text-lg font-medium text-white mb-3 flex items-center gap-2">
                                        <svg className="w-5 h-5 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                                        </svg>
                                        Format
                                    </h4>
                                    <p className="text-gray-300 text-lg font-medium">{asset.format}</p>
                                </div>
                                
                                <div className="bg-gray-700/30 rounded-xl p-6 border border-gray-600/30">
                                    <h4 className="text-lg font-medium text-white mb-3 flex items-center gap-2">
                                        <svg className="w-5 h-5 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                                        </svg>
                                        Polygon Count
                                    </h4>
                                    <p className="text-gray-300 text-lg font-medium">{asset.polyCount?.toLocaleString() ?? 'N/A'}</p>
                                </div>
                                
                                <div className="bg-gray-700/30 rounded-xl p-6 border border-gray-600/30">
                                    <h4 className="text-lg font-medium text-white mb-3 flex items-center gap-2">
                                        <svg className="w-5 h-5 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
                                        </svg>
                                        Category
                                    </h4>
                                    <p className="text-gray-300 text-lg font-medium">{asset.category || 'Uncategorized'}</p>
                                </div>
                                
                                <div className="bg-gray-700/30 rounded-xl p-6 border border-gray-600/30">
                                    <h4 className="text-lg font-medium text-white mb-3 flex items-center gap-2">
                                        <svg className="w-5 h-5 text-yellow-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
                                        </svg>
                                        Price
                                    </h4>
                                    <p className="text-gray-300 text-lg font-medium">{asset.price ? `$${asset.price}` : 'Free'}</p>
                                </div>
                                
                                <div className="bg-gray-700/30 rounded-xl p-6 border border-gray-600/30">
                                    <h4 className="text-lg font-medium text-white mb-3 flex items-center gap-2">
                                        <svg className="w-5 h-5 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                        </svg>
                                        Total Files
                                    </h4>
                                    <p className="text-gray-300 text-lg font-medium">{allFiles.length}</p>
                                </div>
                                
                                <div className="bg-gray-700/30 rounded-xl p-6 border border-gray-600/30">
                                    <h4 className="text-lg font-medium text-white mb-3 flex items-center gap-2">
                                        <svg className="w-5 h-5 text-cyan-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                        </svg>
                                        Status
                                    </h4>
                                    <span className={`inline-flex px-3 py-1 rounded-full text-sm font-medium border ${getStatusBadge(asset.status ?? '')}`}>
                                        {asset.status ? asset.status.charAt(0).toUpperCase() + asset.status.slice(1) : 'Unknown'}
                                    </span>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
        
    );
};

export default AssetDetailScreen;