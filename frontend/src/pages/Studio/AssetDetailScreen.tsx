import React, { useEffect, useState, useRef } from 'react';
import { useParams, useLocation, Link } from 'react-router-dom';
import { useLazyLoadQuery, useMutation, useFragment } from 'react-relay';
import { AssetDetailQuery } from '@graphql/queries/AssetDetailQuery';
import { useNavigate } from 'react-router-dom';
import type { AssetDetailQuery as AssetDetailQueryType } from '@graphql/queries/__generated__/AssetDetailQuery.graphql';
import { Heading } from '@components/Heading';
import { useDeleteAsset } from '@graphql/mutations/DeleteAssetMutation';
import { AssetCommentsQuery } from '@graphql/queries/AssetCommentsQuery';
import { CreateCommentMutation } from '@graphql/mutations/CreateCommentMutation';
import { DeleteCommentMutation } from '@graphql/mutations/DeleteCommentMutation';
import { ReportCommentMutation } from '@graphql/mutations/ReportCommentMutation';
import { UpdateCommentMutation } from '@graphql/mutations/UpdateCommentMutation';
import { CommentFragment } from '@graphql/fragments/CommentFragment';
import type { AssetCommentsQuery as AssetCommentsQueryType } from '@graphql/queries/__generated__/AssetCommentsQuery.graphql';
import type { CreateCommentMutation as CreateCommentMutationType } from '@graphql/mutations/__generated__/CreateCommentMutation.graphql';
import type { DeleteCommentMutation as DeleteCommentMutationType } from '@graphql/mutations/__generated__/DeleteCommentMutation.graphql';
import type { ReportCommentMutation as ReportCommentMutationType } from '@graphql/mutations/__generated__/ReportCommentMutation.graphql';
import type { UpdateCommentMutation as UpdateCommentMutationType } from '@graphql/mutations/__generated__/UpdateCommentMutation.graphql';
import type { CommentFragment$key } from '@graphql/fragments/__generated__/CommentFragment.graphql';
import { useAuthStore } from '@stores/authStore';
import environment from '../../environment';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader';
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader';
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader';

const AssetDetailScreen: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const location = useLocation();
    const [activeTab, setActiveTab] = useState<
        'overview' | 'files' | 'specs' | 'comments'
    >('overview');

    const navigate = useNavigate();
    const deleteAsset = useDeleteAsset();
    const [createComment] = useMutation<CreateCommentMutationType>(
        CreateCommentMutation
    );
    const [deleteComment] = useMutation<DeleteCommentMutationType>(
        DeleteCommentMutation
    );
    const [updateComment] = useMutation<UpdateCommentMutationType>(
        UpdateCommentMutation
    );
    const [reportComment] = useMutation<ReportCommentMutationType>(
        ReportCommentMutation
    );

    const [websocket, setWebsocket] = useState<WebSocket | null>(null);
    const [isConnected, setIsConnected] = useState(false);

    const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
    const user = useAuthStore((state) => state.user);

    // Determine context based on URL path
    const isStudioContext = location.pathname.includes('/studio/');
    const isMarketplaceContext = location.pathname.includes('/store/');

    // preview state

    const [showPreview, setShowPreview] = useState(true); // Changed to true

    const [isLoadingPreview, setIsLoadingPreview] = useState(false);
    const [previewError, setPreviewError] = useState<string | null>(null);
    const viewerContainerRef = useRef<HTMLDivElement | null>(null);
    const sceneRef = useRef<THREE.Scene | null>(null);
    const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
    const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
    const controlsRef = useRef<OrbitControls | null>(null);
    const animationFrameRef = useRef<number | null>(null);

    const [newComment, setNewComment] = useState('');
    const [isSubmittingComment, setIsSubmittingComment] = useState(false);
    const [editingCommentId, setEditingCommentId] = useState<string | null>(
        null
    );
    // const [editingContent, setEditingContent] = useState('');
    const [reportingCommentId, setReportingCommentId] = useState<string | null>(
        null
    );
    const [reportReason, setReportReason] = useState('');
    const iframeRef = useRef<HTMLIFrameElement | null>(null);

    // editor path is proxied by nginx at /editor
    const editorPreviewBase = '/editor/preview';

    const data = useLazyLoadQuery<AssetDetailQueryType>(
        AssetDetailQuery,
        { id: id! },
        { fetchPolicy: 'store-or-network' }
    );

    const asset = data.asset;
    if (!asset) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-gray-900 via-black to-gray-900">
                <div className="text-center">
                    <div className="mx-auto mb-4 h-16 w-16 animate-spin rounded-full border-4 border-blue-500 border-t-transparent"></div>
                    <p className="text-lg text-gray-400">Asset not found</p>
                </div>
            </div>
        );
    }

    const fixUrl = (url: string) =>
        url.replace('://localstack:4566', '://127.0.0.1:4566');

    const [currentModelUrl, setCurrentModelUrl] = useState<string | null>(
        asset.mainModelFile?.downloadUrl
            ? fixUrl(asset.mainModelFile.downloadUrl)
            : null
    );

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
            rejected: 'bg-red-500/20 text-red-400 border-red-500/30',
        };
        return (
            statusColors[status.toLowerCase() as keyof typeof statusColors] ||
            'bg-gray-500/20 text-gray-400 border-gray-500/30'
        );
    };

    const TabButton = ({
        tab,
        label,
    }: {
        tab: 'overview' | 'files' | 'specs' | 'comments';
        label: string;
    }) => (
        <button
            onClick={() => setActiveTab(tab)}
            className={`rounded-lg px-6 py-3 font-medium transition-all duration-200 ${
                activeTab === tab
                    ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/25'
                    : 'text-gray-400 hover:bg-gray-800/50 hover:text-white'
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
                navigate('/studio');
            },
            onError: (err) => {
                alert('Delete failed: ' + err.message);
            },
        });
    };

    const handleAddToCart = () => {
        // Implement add to cart logic
        console.log('Adding to cart:', asset.assetId);
        // You might want to show a success message or update cart state
    };

    const handlePurchase = () => {
        // Implement purchase logic
        console.log('Purchasing:', asset.assetId);
        // Navigate to checkout or show purchase modal
    };

    useEffect(() => {
        if (asset.mainModelFile?.downloadUrl) {
            setCurrentModelUrl(fixUrl(asset.mainModelFile.downloadUrl));
        }
    }, [asset.mainModelFile?.downloadUrl]);

    useEffect(() => {
        if (!showPreview || !currentModelUrl || !viewerContainerRef.current)
            return;

        const container = viewerContainerRef.current;
        const width = container.clientWidth;
        const height = container.clientHeight;

        // Scene setup
        const scene = new THREE.Scene();
        scene.background = new THREE.Color(0x1a1a2e);
        sceneRef.current = scene;

        // Camera setup
        const camera = new THREE.PerspectiveCamera(
            50,
            width / height,
            0.1,
            2000
        );
        camera.position.set(0, 0, 5);
        cameraRef.current = camera;

        // Renderer setup
        const renderer = new THREE.WebGLRenderer({ antialias: true });
        renderer.setSize(width, height);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        renderer.shadowMap.enabled = true;
        container.appendChild(renderer.domElement);
        rendererRef.current = renderer;

        // Enhanced Lighting
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
        scene.add(ambientLight);

        const directionalLight1 = new THREE.DirectionalLight(0xffffff, 0.8);
        directionalLight1.position.set(5, 10, 7);
        directionalLight1.castShadow = true;
        scene.add(directionalLight1);

        const directionalLight2 = new THREE.DirectionalLight(0xffffff, 0.4);
        directionalLight2.position.set(-5, -5, -5);
        scene.add(directionalLight2);

        const hemisphereLight = new THREE.HemisphereLight(
            0xffffff,
            0x444444,
            0.3
        );
        scene.add(hemisphereLight);

        // Controls - Initialize before loading model
        const controls = new OrbitControls(camera, renderer.domElement);
        controls.enableDamping = true;
        controls.dampingFactor = 0.05;
        controls.screenSpacePanning = false;
        controls.minDistance = 1;
        controls.maxDistance = 100;
        controls.maxPolarAngle = Math.PI;
        controls.target.set(0, 0, 0);
        controlsRef.current = controls;

        // Load model
        setIsLoadingPreview(true);
        setPreviewError(null);

        const urlWithoutQuery = currentModelUrl.split('?')[0];
        const fileExtension = urlWithoutQuery.split('.').pop()?.toLowerCase();
        let loader: GLTFLoader | FBXLoader | OBJLoader;

        if (fileExtension === 'gltf' || fileExtension === 'glb') {
            loader = new GLTFLoader();
        } else if (fileExtension === 'fbx') {
            loader = new FBXLoader();
        } else if (fileExtension === 'obj') {
            loader = new OBJLoader();
        } else {
            setPreviewError(`Unsupported file format: ${fileExtension}`);
            setIsLoadingPreview(false);
            return;
        }

        loader.load(
            currentModelUrl,
            (object) => {
                const model = 'scene' in object ? object.scene : object;

                // Calculate bounding box
                const box = new THREE.Box3().setFromObject(model);
                const center = box.getCenter(new THREE.Vector3());
                const size = box.getSize(new THREE.Vector3());

                // Get the maximum dimension
                const maxDim = Math.max(size.x, size.y, size.z);
                const scale = 3 / maxDim; // Scale to fit in view

                // Center the model
                model.position.x = -center.x * scale;
                model.position.y = -center.y * scale;
                model.position.z = -center.z * scale;
                model.scale.set(scale, scale, scale);

                // Add model to scene
                scene.add(model);

                // Position camera based on model size
                const distance = maxDim * 2;
                camera.position.set(
                    distance * 0.7,
                    distance * 0.5,
                    distance * 0.7
                );
                camera.lookAt(0, 0, 0);

                // Update controls
                controls.target.set(0, 0, 0);
                controls.update();

                setIsLoadingPreview(false);
            },
            (progress) => {
                if (progress.lengthComputable) {
                    const percentComplete =
                        (progress.loaded / progress.total) * 100;
                    console.log(
                        'Loading progress:',
                        percentComplete.toFixed(2) + '%'
                    );
                }
            },
            (error) => {
                console.error('Error loading model:', error);
                setPreviewError(
                    'Failed to load 3D model. Please check the file format and try again.'
                );
                setIsLoadingPreview(false);
            }
        );

        // Animation loop
        const animate = () => {
            animationFrameRef.current = requestAnimationFrame(animate);
            controls.update();
            renderer.render(scene, camera);
        };
        animate();

        // Handle window resize
        const handleResize = () => {
            if (!container) return;
            const newWidth = container.clientWidth;
            const newHeight = container.clientHeight;

            camera.aspect = newWidth / newHeight;
            camera.updateProjectionMatrix();
            renderer.setSize(newWidth, newHeight);
        };
        window.addEventListener('resize', handleResize);

        // Cleanup
        return () => {
            window.removeEventListener('resize', handleResize);
            if (animationFrameRef.current) {
                cancelAnimationFrame(animationFrameRef.current);
            }
            if (controlsRef.current) {
                controlsRef.current.dispose();
            }
            if (rendererRef.current) {
                rendererRef.current.dispose();
                if (
                    container &&
                    rendererRef.current.domElement.parentNode === container
                ) {
                    container.removeChild(rendererRef.current.domElement);
                }
            }
            // Clear scene
            if (sceneRef.current) {
                sceneRef.current.traverse((object) => {
                    if (object instanceof THREE.Mesh) {
                        object.geometry.dispose();
                        if (Array.isArray(object.material)) {
                            object.material.forEach((material) =>
                                material.dispose()
                            );
                        } else {
                            object.material.dispose();
                        }
                    }
                });
            }
        };
    }, [showPreview, currentModelUrl]);

    useEffect(() => {
        if (!id) return;

        const wsUrl = `ws://${window.location.host}/ws/comments/${id}/`;
        const ws = new WebSocket(wsUrl);

        ws.onopen = () => {
            setIsConnected(true);
            console.log('WebSocket connected');
        };

        ws.onmessage = (event) => {
            try {
                const data = JSON.parse(event.data);
                if (
                    data.type === 'comment_update' ||
                    data.type === 'comment_delete' ||
                    data.type === 'comment_message'
                ) {
                    handleRealTimeCommentUpdate(data.data);
                }
            } catch (error) {
                console.error('Error parsing WebSocket message:', error);
            }
        };

        ws.onclose = () => {
            setIsConnected(false);
            console.log('WebSocket disconnected');
        };

        ws.onerror = (error) => {
            console.error('WebSocket error:', error);
        };

        setWebsocket(ws);

        return () => {
            ws.close();
        };
    }, [id]);

    const handleRealTimeCommentUpdate = (updateData: any) => {
        const { mutation_type, comment, deleted_comment_id } = updateData;

        // Skip updates from the current user to avoid duplicates
        // if (comment?.user_id === user?.id) return;

        if (mutation_type === 'CREATE' && comment) {
            // Add the new comment to the connection
            const newEdge = {
                cursor: btoa(`${comment.created_at}::${comment.comment_id}`), // Create cursor
                node: {
                    __id: `CommentType:${comment.comment_id}`,
                    ...comment,
                },
            };

            // Update Relay store
            environment.commitUpdate((store) => {
                const root = store.getRoot();
                const assetCommentsField = root.getLinkedRecord(
                    'assetComments',
                    {
                        assetId: id,
                        first: 10,
                    }
                );

                if (assetCommentsField) {
                    const edges =
                        assetCommentsField.getLinkedRecords('edges') || [];
                    const newCommentRecord = store.create(
                        newEdge.node.__id,
                        'CommentType'
                    );

                    // Set all comment fields with proper field mapping
                    Object.keys(comment).forEach((key) => {
                        if (key !== '__id') {
                            // Handle field name mapping between WebSocket and GraphQL
                            let recordKey = key;
                            let value = comment[key];

                            // Map WebSocket field names to GraphQL field names
                            switch (key) {
                                case 'user_id':
                                    recordKey = 'userId';
                                    break;
                                case 'comment_id':
                                    recordKey = 'commentId';
                                    break;
                                case 'created_at':
                                    recordKey = 'createdAt';
                                    break;
                                case 'edited_at':
                                    recordKey = 'editedAt';
                                    break;
                                case 'author_display_name':
                                    recordKey = 'authorDisplayName';
                                    break;
                                default:
                                    recordKey = key;
                            }

                            newCommentRecord.setValue(value, recordKey);
                        }
                    });

                    // Ensure userId is set for the current user's comments
                    // This is crucial for showing edit/delete buttons
                    if (
                        comment.user_id === user?.id ||
                        comment.userId === user?.id
                    ) {
                        newCommentRecord.setValue(user?.id, 'userId');
                    }

                    const newEdgeRecord = store.create(
                        `edge_${comment.comment_id}`,
                        'CommentEdge'
                    );
                    newEdgeRecord.setValue(newEdge.cursor, 'cursor');
                    newEdgeRecord.setLinkedRecord(newCommentRecord, 'node');

                    // Add to beginning of edges array
                    assetCommentsField.setLinkedRecords(
                        [newEdgeRecord, ...edges],
                        'edges'
                    );
                }
            });
        } else if (mutation_type === 'UPDATE' && comment) {
            environment.commitUpdate((store) => {
                const commentId = comment.comment_id || comment.commentId;
                const commentRecord = store.get(`CommentType:${commentId}`);

                if (commentRecord) {
                    commentRecord.setValue(comment.content, 'content');
                    commentRecord.setValue(
                        comment.edited_at || comment.editedAt,
                        'editedAt'
                    );

                    // Ensure userId is maintained during updates
                    if (
                        comment.user_id === user?.id ||
                        comment.userId === user?.id
                    ) {
                        commentRecord.setValue(user?.id, 'userId');
                    }
                    commentRecord.invalidateRecord();
                }
            });
        } else if (mutation_type === 'DELETE' && deleted_comment_id) {
            // **FIXED**: Use the correct record ID format and proper deletion
            environment.commitUpdate((store) => {
                const commentRecord = store.get(
                    `CommentType:${deleted_comment_id}`
                );
                if (commentRecord) {
                    // Mark as deleted and clear content
                    commentRecord.setValue('deleted', 'status');
                    commentRecord.setValue(null, 'content');

                    // **CRITICAL**: Force Relay to notify components of the change
                    commentRecord.invalidateRecord();

                    // Alternatively, you could remove the edge from the connection:
                    // This approach removes the comment entirely from the list
                    const root = store.getRoot();
                    const assetCommentsField = root.getLinkedRecord(
                        'assetComments',
                        {
                            assetId: id,
                            first: 10,
                        }
                    );

                    if (assetCommentsField) {
                        const edges =
                            assetCommentsField.getLinkedRecords('edges') || [];
                        const filteredEdges = edges.filter((edge) => {
                            const node = edge?.getLinkedRecord('node');
                            return (
                                node?.getValue('commentId') !==
                                deleted_comment_id
                            );
                        });
                        assetCommentsField.setLinkedRecords(
                            filteredEdges,
                            'edges'
                        );
                    }
                }
            });
        }
    };

    const buildEditorPreviewSrc = (modelUrl: string) =>
        `${editorPreviewBase}?modelUrl=${encodeURIComponent(modelUrl)}`;

    // Render different action buttons based on context
    const renderActionButtons = () => {
        if (isStudioContext) {
            return (
                <div className="flex gap-4">
                    <button
                        onClick={() => navigate(`/analytics/${asset.assetId}`)}
                        className="flex-1 rounded-xl bg-gradient-to-r from-green-600 to-green-700 px-6 py-3 font-semibold text-white shadow-lg shadow-green-600/25 transition-all duration-200 hover:from-green-700 hover:to-green-800 hover:shadow-green-600/40"
                    >
                        View Analytics
                    </button>
                    <button
                        onClick={() =>
                            navigate(`/studio/edit/${asset.assetId}`)
                        } // Assuming you have an edit route
                        className="rounded-xl border border-blue-500 bg-gradient-to-r from-blue-600 to-blue-700 px-6 py-3 text-white shadow-lg shadow-blue-600/25 transition-all duration-200 hover:from-blue-700 hover:to-blue-800 hover:shadow-blue-600/40"
                    >
                        Edit Asset
                    </button>
                    <button
                        onClick={handleDelete}
                        className="rounded-xl border border-red-500 bg-gradient-to-r from-red-600 to-red-700 px-6 py-3 text-white shadow-lg shadow-red-600/25 transition-all duration-200 hover:from-red-700 hover:to-red-800 hover:shadow-red-600/40"
                    >
                        Delete Asset
                    </button>
                </div>
            );
        } else if (isMarketplaceContext) {
            return (
                <div className="flex gap-4">
                    <button
                        onClick={handleAddToCart}
                        className="flex-1 rounded-xl bg-gradient-to-r from-blue-600 to-blue-700 px-6 py-3 font-semibold text-white shadow-lg shadow-blue-600/25 transition-all duration-200 hover:from-blue-700 hover:to-blue-800 hover:shadow-blue-600/40"
                    >
                        Add to Cart
                    </button>
                    {asset.price && asset.price > 0 ? (
                        <button
                            onClick={handlePurchase}
                            className="rounded-xl bg-gradient-to-r from-green-600 to-green-700 px-6 py-3 text-white shadow-lg shadow-green-600/25 transition-all duration-200 hover:from-green-700 hover:to-green-800 hover:shadow-green-600/40"
                        >
                            Buy Now
                        </button>
                    ) : null}
                    <button
                        onClick={() => navigate(-1)}
                        className="rounded-xl border border-gray-500 bg-gradient-to-r from-gray-600 to-gray-700 px-6 py-3 text-white transition-all duration-200 hover:from-gray-700 hover:to-gray-800"
                    >
                        Back
                    </button>
                </div>
            );
        }

        // Fallback for other contexts
        return (
            <div className="flex gap-4">
                <button
                    onClick={() => navigate(-1)}
                    className="rounded-xl border border-gray-500 bg-gradient-to-r from-gray-600 to-gray-700 px-6 py-3 text-white transition-all duration-200 hover:from-gray-700 hover:to-gray-800"
                >
                    Back
                </button>
            </div>
        );
    };

    // Different header based on context
    const getContextualHeader = () => {
        if (isStudioContext) {
            return (
                <div className="mb-4 flex items-center gap-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-500/20">
                        <svg
                            className="h-5 w-5 text-blue-400"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                        >
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 11.172V5l-1-1z"
                            />
                        </svg>
                    </div>
                    <span className="font-medium text-blue-400">
                        Your Studio
                    </span>
                </div>
            );
        } else if (isMarketplaceContext) {
            return (
                <div className="mb-4 flex items-center gap-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-green-500/20">
                        <svg
                            className="h-5 w-5 text-green-400"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                        >
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"
                            />
                        </svg>
                    </div>
                    <span className="font-medium text-green-400">
                        Marketplace
                    </span>
                </div>
            );
        }
        return null;
    };

    // Add comments query
    const commentsData = useLazyLoadQuery<AssetCommentsQueryType>(
        AssetCommentsQuery,
        { assetId: id!, first: 10 },
        { fetchPolicy: 'store-or-network' }
    );

    // Add comment handling functions
    const handleSubmitComment = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newComment.trim() || isSubmittingComment) return;

        setIsSubmittingComment(true);
        const name = user?.firstName + ' ' + user?.lastName;

        createComment({
            variables: {
                input: {
                    assetId: id!,
                    content: newComment.trim(),
                    authorDisplayName: name,
                },
            },
            onCompleted: (response) => {
                if (response.createComment?.success) {
                    setNewComment('');
                    // Optionally refetch comments or use optimistic updates
                } else {
                    alert(
                        response.createComment?.error ||
                            'Failed to create comment'
                    );
                }
                setIsSubmittingComment(false);
            },
            onError: (error) => {
                alert('Failed to create comment: ' + error.message);
                setIsSubmittingComment(false);
            },
        });
    };

    const handleDeleteComment = async (commentId: string) => {
        if (!window.confirm('Are you sure you want to delete this comment?'))
            return;

        deleteComment({
            variables: {
                input: { commentId },
            },
            onCompleted: (response) => {
                if (!response.deleteComment?.success) {
                    alert(
                        response.deleteComment?.error ||
                            'Failed to delete comment'
                    );
                }
            },
            onError: (error) => {
                alert('Failed to delete comment: ' + error.message);
            },
        });
    };

    const handleUpdateComment = async (commentId: string, content: string) => {
        if (!content.trim()) return;

        const originalContent = content.trim();

        updateComment({
            variables: {
                input: {
                    commentId,
                    content: originalContent,
                },
            },
            onCompleted: (response) => {
                if (response.updateComment?.success) {
                    setEditingCommentId(null);
                    // Remove this line since we no longer have editingContent state:
                    // setEditingContent('');
                } else {
                    alert(
                        response.updateComment?.error ||
                            'Failed to update comment'
                    );
                }
            },
            onError: (error) => {
                alert('Failed to update comment: ' + error.message);
            },
        });
    };

    const handleReportComment = async (commentId: string) => {
        reportComment({
            variables: {
                input: {
                    commentId,
                    reason: reportReason.trim(),
                },
            },
            onCompleted: (response: ReportCommentMutationType['response']) => {
                if (response.reportComment?.success) {
                    setReportingCommentId(null);
                    setReportReason('');
                    alert('Comment reported successfully');
                } else {
                    alert(
                        response.reportComment?.error ||
                            'Failed to report comment'
                    );
                }
            },
            onError: (error) => {
                alert('Failed to report comment: ' + error.message);
            },
        });
    };

    const formatDate = (dateString: string) => {
        return new Date(dateString).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
        });
    };

    interface CommentItemProps {
        commentRef: CommentFragment$key;
        onDelete: (commentId: string) => void;
        onUpdate: (commentId: string, content: string) => void;
        onReport: (commentId: string) => void;
        editingCommentId: string | null;
        setEditingCommentId: (id: string | null) => void;
        // editingContent: string;
        // setEditingContent: (content: string) => void;
        reportingCommentId: string | null;
        setReportingCommentId: (id: string | null) => void;
        reportReason: string;
        setReportReason: (reason: string) => void;
    }

    const CommentItem: React.FC<CommentItemProps> = ({
        commentRef,
        onDelete,
        onUpdate,
        onReport,
        editingCommentId,
        setEditingCommentId,
        // editingContent,
        // setEditingContent,
        reportingCommentId,
        setReportingCommentId,
        reportReason,
        setReportReason,
    }) => {
        const comment = useFragment(CommentFragment, commentRef);
        const [localEditingContent, setLocalEditingContent] = useState('');

        const isEditing = editingCommentId === comment.commentId;
        const isReporting = reportingCommentId === comment.commentId;
        useEffect(() => {
            if (isEditing && !localEditingContent) {
                setLocalEditingContent(comment.content || '');
            }
        }, [isEditing, comment.content, localEditingContent]);

        const formatDate = (dateString: string) => {
            return new Date(dateString).toLocaleString('en-US', {
                year: 'numeric',
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
                timeZone: 'Asia/Kolkata',
            });
        };

        const handleStartEdit = () => {
            setEditingCommentId(comment.commentId);
        };

        // Handle canceling edit
        const handleCancelEdit = () => {
            setEditingCommentId(null);
            setLocalEditingContent('');
        };

        // Handle saving edit
        const handleSaveEdit = () => {
            onUpdate(comment.commentId, localEditingContent.trim());
            setEditingCommentId(null);
            setLocalEditingContent('');
        };

        if (!comment || comment.status === 'deleted') return null;

        return (
            <div className="rounded-xl border border-gray-600/30 bg-gray-700/30 p-6">
                <div className="mb-4 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-500/20">
                            <span className="text-sm font-medium text-blue-400">
                                {comment.authorDisplayName
                                    ?.charAt(0)
                                    .toUpperCase() || 'G'}
                            </span>
                        </div>
                        <div>
                            <p className="font-medium text-white">
                                {comment.authorDisplayName || 'Guest'}
                            </p>
                            <p className="text-sm text-gray-400">
                                {formatDate(comment.createdAt ?? '')}
                                {comment.editedAt && ' (edited)'}
                            </p>
                        </div>
                    </div>

                    {/* Comment Actions */}
                    <div className="flex items-center gap-2">
                        {/* Edit button - only show if user owns the comment */}
                        {/* {comment.userId && isAuthenticated && ( */}
                        <button
                            onClick={handleStartEdit}
                            className="text-gray-400 hover:text-blue-400"
                            title="Edit comment"
                        >
                            <svg
                                className="h-4 w-4"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                                />
                            </svg>
                        </button>
                        {/* )} */}

                        {/* Delete button - only show if user owns the comment */}
                        {/* {comment.userId && isAuthenticated && ( */}
                        <button
                            onClick={() => onDelete(comment.commentId)}
                            className="text-gray-400 hover:text-red-400"
                            title="Delete comment"
                        >
                            <svg
                                className="h-4 w-4"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                                />
                            </svg>
                        </button>
                        {/* )} */}

                        {/* Report button - show for all users */}
                        <button
                            onClick={() =>
                                setReportingCommentId(comment.commentId)
                            }
                            className="text-gray-400 hover:text-yellow-400"
                            title="Report comment"
                        >
                            <svg
                                className="h-4 w-4"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.732-.833-2.464 0L4.34 16.5c-.77.833.192 2.5 1.732 2.5z"
                                />
                            </svg>
                        </button>
                    </div>
                </div>

                {/* Comment Content or Edit Form */}
                {isEditing ? (
                    <div className="space-y-3">
                        <textarea
                            value={localEditingContent}
                            onChange={(e) =>
                                setLocalEditingContent(e.target.value)
                            }
                            className="w-full resize-none rounded-lg border border-gray-600 bg-gray-800 p-3 text-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none"
                            rows={3}
                            maxLength={5000}
                            autoFocus
                        />
                        <div className="flex items-center gap-2">
                            <button
                                onClick={handleSaveEdit}
                                disabled={!localEditingContent.trim()}
                                className="rounded bg-blue-600 px-3 py-1 text-sm text-white transition-colors hover:bg-blue-700 disabled:opacity-50"
                            >
                                Save
                            </button>
                            <button
                                onClick={handleCancelEdit}
                                className="rounded bg-gray-600 px-3 py-1 text-sm text-white transition-colors hover:bg-gray-700"
                            >
                                Cancel
                            </button>
                        </div>
                    </div>
                ) : (
                    <p className="whitespace-pre-wrap text-gray-300">
                        {comment.content}
                    </p>
                )}

                {/* Report Form */}
                {isReporting && (
                    <div className="mt-4 space-y-3 rounded-lg border border-yellow-600/30 bg-yellow-500/10 p-4">
                        <h5 className="font-medium text-yellow-400">
                            Report Comment
                        </h5>
                        <textarea
                            value={reportReason}
                            onChange={(e) => setReportReason(e.target.value)}
                            placeholder="Please describe why you're reporting this comment..."
                            className="w-full resize-none rounded border border-gray-600 bg-gray-800 p-2 text-white placeholder-gray-400"
                            rows={2}
                        />
                        <div className="flex gap-2">
                            <button
                                onClick={() => onReport(comment.commentId)}
                                className="rounded bg-yellow-600 px-3 py-1 text-sm text-white transition-colors hover:bg-yellow-700"
                            >
                                Submit Report
                            </button>
                            <button
                                onClick={() => {
                                    setReportingCommentId(null);
                                    setReportReason('');
                                }}
                                className="rounded bg-gray-600 px-3 py-1 text-sm text-white transition-colors hover:bg-gray-700"
                            >
                                Cancel
                            </button>
                        </div>
                    </div>
                )}
            </div>
        );
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-900">
            {/* Hero Section */}
            <div className="relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-r from-blue-600/10 to-purple-600/10"></div>
                <div className="relative mx-auto max-w-7xl px-6 py-12">
                    <div className="grid items-start gap-12 lg:grid-cols-2">
                        {/* Replace the entire preview image div with this */}
                        <div className="group relative">
                            <div className="aspect-square overflow-hidden rounded-2xl border border-gray-700/50 bg-gradient-to-br from-gray-800 to-gray-900 shadow-2xl">
                                {currentModelUrl &&
                                asset.mainModelFile?.downloadUrl ? (
                                    <div className="relative h-full w-full">
                                        {/* Toggle button - Switch between 3D and static preview */}
                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                setShowPreview(!showPreview);
                                            }}
                                            className="absolute top-4 right-4 z-10 flex items-center gap-2 rounded-lg bg-black/50 px-3 py-2 text-sm text-white backdrop-blur-sm transition-colors hover:bg-black/70"
                                            title={
                                                showPreview
                                                    ? 'Show static preview'
                                                    : 'Show 3D preview'
                                            }
                                        >
                                            {showPreview ? (
                                                <>
                                                    <svg
                                                        className="h-4 w-4"
                                                        fill="none"
                                                        stroke="currentColor"
                                                        viewBox="0 0 24 24"
                                                    >
                                                        <path
                                                            strokeLinecap="round"
                                                            strokeLinejoin="round"
                                                            strokeWidth={2}
                                                            d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                                                        />
                                                    </svg>
                                                    Image
                                                </>
                                            ) : (
                                                <>
                                                    <svg
                                                        className="h-4 w-4"
                                                        fill="none"
                                                        stroke="currentColor"
                                                        viewBox="0 0 24 24"
                                                    >
                                                        <path
                                                            strokeLinecap="round"
                                                            strokeLinejoin="round"
                                                            strokeWidth={2}
                                                            d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z"
                                                        />
                                                        <path
                                                            strokeLinecap="round"
                                                            strokeLinejoin="round"
                                                            strokeWidth={2}
                                                            d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                                                        />
                                                    </svg>
                                                    3D View
                                                </>
                                            )}
                                        </button>

                                        {showPreview ? (
                                            <>
                                                {/* Loading overlay */}
                                                {isLoadingPreview && (
                                                    <div className="absolute inset-0 z-20 flex items-center justify-center bg-gray-900/70">
                                                        <div className="text-center text-white">
                                                            <div className="mx-auto mb-4 h-12 w-12 animate-spin rounded-full border-4 border-blue-500 border-t-transparent"></div>
                                                            <p>
                                                                Loading 3D
                                                                Model...
                                                            </p>
                                                        </div>
                                                    </div>
                                                )}

                                                {/* Error overlay */}
                                                {previewError && (
                                                    <div className="absolute inset-0 z-30 flex items-center justify-center bg-gray-900/80">
                                                        <div className="max-w-md p-6 text-center text-white">
                                                            <div className="mb-4 text-6xl text-red-400">
                                                                ⚠
                                                            </div>
                                                            <h2 className="mb-2 text-xl font-bold">
                                                                Preview Failed
                                                            </h2>
                                                            <p className="mb-4 text-gray-300">
                                                                {previewError}
                                                            </p>
                                                            <button
                                                                onClick={() => {
                                                                    setShowPreview(
                                                                        false
                                                                    );
                                                                }}
                                                                className="rounded bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
                                                            >
                                                                Show Image
                                                                Instead
                                                            </button>
                                                        </div>
                                                    </div>
                                                )}

                                                {/* 3D Viewer Container */}
                                                <div
                                                    ref={viewerContainerRef}
                                                    className="h-full w-full"
                                                />

                                                {/* Controls hint */}
                                                {!isLoadingPreview &&
                                                    !previewError && (
                                                        <div className="absolute bottom-4 left-4 rounded-lg bg-black/50 px-3 py-2 text-xs text-white backdrop-blur-sm">
                                                            🖱️ Left click:
                                                            Rotate • Right
                                                            click: Pan • Scroll:
                                                            Zoom
                                                        </div>
                                                    )}
                                            </>
                                        ) : // Static preview image fallback
                                        previewUrl ? (
                                            <img
                                                src={previewUrl}
                                                alt="Asset Preview"
                                                className="h-full w-full object-cover"
                                            />
                                        ) : (
                                            <div className="flex h-full w-full items-center justify-center">
                                                <div className="text-center">
                                                    <div className="mx-auto mb-4 flex h-24 w-24 items-center justify-center rounded-full bg-gradient-to-r from-gray-700 to-gray-600">
                                                        <svg
                                                            className="h-12 w-12 text-gray-400"
                                                            fill="none"
                                                            stroke="currentColor"
                                                            viewBox="0 0 24 24"
                                                        >
                                                            <path
                                                                strokeLinecap="round"
                                                                strokeLinejoin="round"
                                                                strokeWidth={
                                                                    1.5
                                                                }
                                                                d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                                                            />
                                                        </svg>
                                                    </div>
                                                    <p className="text-lg text-gray-400">
                                                        No Preview Available
                                                    </p>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                ) : previewUrl ? (
                                    // Fallback to static image if no 3D model
                                    <img
                                        src={previewUrl}
                                        alt="Asset Preview"
                                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                                    />
                                ) : (
                                    <div className="flex h-full w-full items-center justify-center">
                                        <div className="text-center">
                                            <div className="mx-auto mb-4 flex h-24 w-24 items-center justify-center rounded-full bg-gradient-to-r from-gray-700 to-gray-600">
                                                <svg
                                                    className="h-12 w-12 text-gray-400"
                                                    fill="none"
                                                    stroke="currentColor"
                                                    viewBox="0 0 24 24"
                                                >
                                                    <path
                                                        strokeLinecap="round"
                                                        strokeLinejoin="round"
                                                        strokeWidth={1.5}
                                                        d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                                                    />
                                                </svg>
                                            </div>
                                            <p className="text-lg text-gray-400">
                                                No Preview Available
                                            </p>
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* Status badge */}
                            <div className="absolute top-4 left-4 flex gap-2">
                                <span
                                    className={`rounded-full border px-3 py-1 text-sm font-medium backdrop-blur-sm ${getStatusBadge(asset.status ?? '')}`}
                                >
                                    {asset.status
                                        ? asset.status.charAt(0).toUpperCase() +
                                          asset.status.slice(1)
                                        : 'Unknown'}
                                </span>
                            </div>
                        </div>

                        {/* Asset Info */}
                        <div className="space-y-8">
                            {getContextualHeader()}

                            <div>
                                <Heading
                                    text={asset.title}
                                    classname="mb-4 bg-gradient-to-r from-white to-gray-300 bg-clip-text text-4xl font-bold text-transparent lg:text-5xl"
                                />
                                <p className="text-lg leading-relaxed text-gray-300">
                                    {asset.description ||
                                        'No description available for this asset.'}
                                </p>
                            </div>

                            {/* Quick Stats */}
                            <div className="grid grid-cols-2 gap-4">
                                <div className="rounded-xl border border-gray-700/50 bg-gray-800/50 p-4 backdrop-blur-sm">
                                    <p className="mb-1 text-sm text-gray-400">
                                        Format
                                    </p>
                                    <p className="text-lg font-semibold text-white">
                                        {asset.format}
                                    </p>
                                </div>
                                <div className="rounded-xl border border-gray-700/50 bg-gray-800/50 p-4 backdrop-blur-sm">
                                    <p className="mb-1 text-sm text-gray-400">
                                        Poly Count
                                    </p>
                                    <p className="text-lg font-semibold text-white">
                                        {asset.polyCount?.toLocaleString() ??
                                            'N/A'}
                                    </p>
                                </div>
                                <div className="rounded-xl border border-gray-700/50 bg-gray-800/50 p-4 backdrop-blur-sm">
                                    <p className="mb-1 text-sm text-gray-400">
                                        Price
                                    </p>
                                    <p className="text-lg font-semibold text-white">
                                        {asset.price
                                            ? `$${asset.price}`
                                            : 'Free'}
                                    </p>
                                </div>
                                <div className="rounded-xl border border-gray-700/50 bg-gray-800/50 p-4 backdrop-blur-sm">
                                    <p className="mb-1 text-sm text-gray-400">
                                        Category
                                    </p>
                                    <p className="text-lg font-semibold text-white">
                                        {asset.category || 'Uncategorized'}
                                    </p>
                                </div>
                            </div>

                            {/* Tags */}
                            {asset.tags && (
                                <div>
                                    <p className="mb-3 text-sm text-gray-400">
                                        Tags
                                    </p>
                                    <div className="flex flex-wrap gap-2">
                                        {asset.tags
                                            ?.filter(
                                                (tag): tag is string =>
                                                    typeof tag === 'string'
                                            )
                                            .map((tag, index) => (
                                                <span
                                                    key={index}
                                                    className="rounded-full border border-blue-500/30 bg-blue-500/20 px-3 py-1 text-sm text-blue-300"
                                                >
                                                    {tag.trim()}
                                                </span>
                                            ))}
                                    </div>
                                </div>
                            )}

                            {/* Context-specific Action Buttons */}
                            {renderActionButtons()}
                        </div>
                    </div>
                </div>
            </div>

            {/* Tabbed Content - Show/hide certain tabs based on context */}
            <div className="mx-auto max-w-7xl px-6 pb-12">
                {/* Tab Navigation */}
                <div className="my-8 flex w-fit gap-2 rounded-xl border border-gray-700/50 bg-gray-800/30 p-2 backdrop-blur-sm">
                    <TabButton tab="overview" label="Overview" />
                    {isStudioContext && <TabButton tab="files" label="Files" />}
                    <TabButton tab="specs" label="Specifications" />
                    <TabButton
                        tab="comments"
                        label={`Comments (${commentsData.assetComments?.edges?.length || 0})`}
                    />
                </div>

                {/* Tab Content */}
                <div className="rounded-2xl border border-gray-700/50 bg-gray-800/30 p-8 backdrop-blur-sm">
                    {activeTab === 'overview' && (
                        <div className="space-y-6">
                            <div>
                                <h3 className="mb-4 text-2xl font-semibold text-white">
                                    About This Asset
                                </h3>
                                <p className="leading-relaxed text-gray-300">
                                    {asset.description ||
                                        'This asset has no detailed description available. It includes high-quality 3D models and textures suitable for various applications.'}
                                </p>
                            </div>

                            <div className="grid gap-6 md:grid-cols-2">
                                <div>
                                    <h4 className="mb-3 text-lg font-medium text-white">
                                        File Information
                                    </h4>
                                    <div className="space-y-2 text-gray-300">
                                        <p>• Total Files: {allFiles.length}</p>
                                        <p>
                                            • Model Files: {modelFiles.length}
                                        </p>
                                        <p>
                                            • Texture Files:{' '}
                                            {textureFiles.length}
                                        </p>
                                    </div>
                                </div>

                                <div>
                                    <h4 className="mb-3 text-lg font-medium text-white">
                                        Asset Details
                                    </h4>
                                    <div className="space-y-2 text-gray-300">
                                        <p>• Format: {asset.format}</p>
                                        <p>
                                            • Polygon Count:{' '}
                                            {asset.polyCount?.toLocaleString() ??
                                                'N/A'}
                                        </p>
                                        <p>
                                            • Category:{' '}
                                            {asset.category || 'Uncategorized'}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Files tab only visible in studio context */}
                    {activeTab === 'files' && isStudioContext && (
                        <div className="space-y-8">
                            {/* Model Files */}
                            <div>
                                <h3 className="mb-6 flex items-center gap-3 text-2xl font-semibold text-white">
                                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-500/20">
                                        <svg
                                            className="h-5 w-5 text-blue-400"
                                            fill="none"
                                            stroke="currentColor"
                                            viewBox="0 0 24 24"
                                        >
                                            <path
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                                strokeWidth={2}
                                                d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"
                                            />
                                        </svg>
                                    </div>
                                    Model Files
                                    <span className="rounded-full bg-gray-700/50 px-2 py-1 text-sm text-gray-400">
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
                                                    href={fixUrl(
                                                        file.downloadUrl!
                                                    )}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="group flex items-center gap-4 rounded-xl border border-gray-600/30 bg-gray-700/30 p-4 transition-all duration-200 hover:border-gray-500/50 hover:bg-gray-700/50"
                                                >
                                                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-500/20 transition-transform duration-200 group-hover:scale-110">
                                                        <svg
                                                            className="h-5 w-5 text-blue-400"
                                                            fill="none"
                                                            stroke="currentColor"
                                                            viewBox="0 0 24 24"
                                                        >
                                                            <path
                                                                strokeLinecap="round"
                                                                strokeLinejoin="round"
                                                                strokeWidth={2}
                                                                d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z"
                                                            />
                                                        </svg>
                                                    </div>
                                                    <div className="flex-1">
                                                        <p className="font-medium text-white transition-colors duration-200 group-hover:text-blue-400">
                                                            {file.name}
                                                        </p>
                                                        <p className="text-sm text-gray-400">
                                                            Model File
                                                        </p>
                                                    </div>
                                                    <svg
                                                        className="h-5 w-5 text-gray-400 transition-colors duration-200 group-hover:text-white"
                                                        fill="none"
                                                        stroke="currentColor"
                                                        viewBox="0 0 24 24"
                                                    >
                                                        <path
                                                            strokeLinecap="round"
                                                            strokeLinejoin="round"
                                                            strokeWidth={2}
                                                            d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                                                        />
                                                    </svg>
                                                </a>
                                            );
                                        })}
                                    </div>
                                ) : (
                                    <div className="py-12 text-center text-gray-400">
                                        <svg
                                            className="mx-auto mb-4 h-16 w-16 text-gray-500"
                                            fill="none"
                                            stroke="currentColor"
                                            viewBox="0 0 24 24"
                                        >
                                            <path
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                                strokeWidth={1.5}
                                                d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                                            />
                                        </svg>
                                        <p>No model files available</p>
                                    </div>
                                )}
                            </div>

                            {/* Texture Files */}
                            <div>
                                <h3 className="mb-6 flex items-center gap-3 text-2xl font-semibold text-white">
                                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-purple-500/20">
                                        <svg
                                            className="h-5 w-5 text-purple-400"
                                            fill="none"
                                            stroke="currentColor"
                                            viewBox="0 0 24 24"
                                        >
                                            <path
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                                strokeWidth={2}
                                                d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                                            />
                                        </svg>
                                    </div>
                                    Texture Files
                                    <span className="rounded-full bg-gray-700/50 px-2 py-1 text-sm text-gray-400">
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
                                                    href={fixUrl(
                                                        file.downloadUrl!
                                                    )}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="group flex items-center gap-4 rounded-xl border border-gray-600/30 bg-gray-700/30 p-4 transition-all duration-200 hover:border-gray-500/50 hover:bg-gray-700/50"
                                                >
                                                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-purple-500/20 transition-transform duration-200 group-hover:scale-110">
                                                        <svg
                                                            className="h-5 w-5 text-purple-400"
                                                            fill="none"
                                                            stroke="currentColor"
                                                            viewBox="0 0 24 24"
                                                        >
                                                            <path
                                                                strokeLinecap="round"
                                                                strokeLinejoin="round"
                                                                strokeWidth={2}
                                                                d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                                                            />
                                                        </svg>
                                                    </div>
                                                    <div className="flex-1">
                                                        <p className="font-medium text-white transition-colors duration-200 group-hover:text-purple-400">
                                                            {file.name}
                                                        </p>
                                                        <p className="text-sm text-gray-400">
                                                            Texture File
                                                        </p>
                                                    </div>
                                                    <svg
                                                        className="h-5 w-5 text-gray-400 transition-colors duration-200 group-hover:text-white"
                                                        fill="none"
                                                        stroke="currentColor"
                                                        viewBox="0 0 24 24"
                                                    >
                                                        <path
                                                            strokeLinecap="round"
                                                            strokeLinejoin="round"
                                                            strokeWidth={2}
                                                            d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                                                        />
                                                    </svg>
                                                </a>
                                            );
                                        })}
                                    </div>
                                ) : (
                                    <div className="py-12 text-center text-gray-400">
                                        <svg
                                            className="mx-auto mb-4 h-16 w-16 text-gray-500"
                                            fill="none"
                                            stroke="currentColor"
                                            viewBox="0 0 24 24"
                                        >
                                            <path
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                                strokeWidth={1.5}
                                                d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                                            />
                                        </svg>
                                        <p>No texture files available</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {activeTab === 'specs' && (
                        <div>
                            <h3 className="mb-6 text-2xl font-semibold text-white">
                                Technical Specifications
                            </h3>
                            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                                <div className="rounded-xl border border-gray-600/30 bg-gray-700/30 p-6">
                                    <h4 className="mb-3 flex items-center gap-2 text-lg font-medium text-white">
                                        <svg
                                            className="h-5 w-5 text-blue-400"
                                            fill="none"
                                            stroke="currentColor"
                                            viewBox="0 0 24 24"
                                        >
                                            <path
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                                strokeWidth={2}
                                                d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
                                            />
                                        </svg>
                                        Format
                                    </h4>
                                    <p className="text-lg font-medium text-gray-300">
                                        {asset.format}
                                    </p>
                                </div>

                                <div className="rounded-xl border border-gray-600/30 bg-gray-700/30 p-6">
                                    <h4 className="mb-3 flex items-center gap-2 text-lg font-medium text-white">
                                        <svg
                                            className="h-5 w-5 text-green-400"
                                            fill="none"
                                            stroke="currentColor"
                                            viewBox="0 0 24 24"
                                        >
                                            <path
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                                strokeWidth={2}
                                                d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6"
                                            />
                                        </svg>
                                        Polygon Count
                                    </h4>
                                    <p className="text-lg font-medium text-gray-300">
                                        {asset.polyCount?.toLocaleString() ??
                                            'N/A'}
                                    </p>
                                </div>

                                <div className="rounded-xl border border-gray-600/30 bg-gray-700/30 p-6">
                                    <h4 className="mb-3 flex items-center gap-2 text-lg font-medium text-white">
                                        <svg
                                            className="h-5 w-5 text-purple-400"
                                            fill="none"
                                            stroke="currentColor"
                                            viewBox="0 0 24 24"
                                        >
                                            <path
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                                strokeWidth={2}
                                                d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z"
                                            />
                                        </svg>
                                        Category
                                    </h4>
                                    <p className="text-lg font-medium text-gray-300">
                                        {asset.category || 'Uncategorized'}
                                    </p>
                                </div>

                                <div className="rounded-xl border border-gray-600/30 bg-gray-700/30 p-6">
                                    <h4 className="mb-3 flex items-center gap-2 text-lg font-medium text-white">
                                        <svg
                                            className="h-5 w-5 text-yellow-400"
                                            fill="none"
                                            stroke="currentColor"
                                            viewBox="0 0 24 24"
                                        >
                                            <path
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                                strokeWidth={2}
                                                d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1"
                                            />
                                        </svg>
                                        Price
                                    </h4>
                                    <p className="text-lg font-medium text-gray-300">
                                        {asset.price
                                            ? `${asset.price}`
                                            : 'Free'}
                                    </p>
                                </div>

                                <div className="rounded-xl border border-gray-600/30 bg-gray-700/30 p-6">
                                    <h4 className="mb-3 flex items-center gap-2 text-lg font-medium text-white">
                                        <svg
                                            className="h-5 w-5 text-red-400"
                                            fill="none"
                                            stroke="currentColor"
                                            viewBox="0 0 24 24"
                                        >
                                            <path
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                                strokeWidth={2}
                                                d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                                            />
                                        </svg>
                                        Total Files
                                    </h4>
                                    <p className="text-lg font-medium text-gray-300">
                                        {allFiles.length}
                                    </p>
                                </div>

                                <div className="rounded-xl border border-gray-600/30 bg-gray-700/30 p-6">
                                    <h4 className="mb-3 flex items-center gap-2 text-lg font-medium text-white">
                                        <svg
                                            className="h-5 w-5 text-cyan-400"
                                            fill="none"
                                            stroke="currentColor"
                                            viewBox="0 0 24 24"
                                        >
                                            <path
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                                strokeWidth={2}
                                                d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                                            />
                                        </svg>
                                        Status
                                    </h4>
                                    <span
                                        className={`inline-flex rounded-full border px-3 py-1 text-sm font-medium ${getStatusBadge(asset.status ?? '')}`}
                                    >
                                        {asset.status
                                            ? asset.status
                                                  .charAt(0)
                                                  .toUpperCase() +
                                              asset.status.slice(1)
                                            : 'Unknown'}
                                    </span>
                                </div>
                            </div>
                        </div>
                    )}
                    {activeTab === 'comments' && (
                        <div className="space-y-8">
                            <div>
                                <h3 className="mb-6 flex items-center gap-3 text-2xl font-semibold text-white">
                                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-green-500/20">
                                        <svg
                                            className="h-5 w-5 text-green-400"
                                            fill="none"
                                            stroke="currentColor"
                                            viewBox="0 0 24 24"
                                        >
                                            <path
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                                strokeWidth={2}
                                                d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
                                            />
                                        </svg>
                                    </div>
                                    Comments
                                    <span className="rounded-full bg-gray-700/50 px-2 py-1 text-sm text-gray-400">
                                        {commentsData.assetComments?.edges
                                            ?.length || 0}
                                    </span>
                                </h3>

                                {/* Comment Form */}
                                {isAuthenticated && (
                                    <form
                                        onSubmit={handleSubmitComment}
                                        className="mb-8 rounded-xl border border-gray-600/30 bg-gray-700/30 p-6"
                                    >
                                        <h4 className="mb-4 text-lg font-medium text-white">
                                            Add a Comment
                                        </h4>
                                        <div className="space-y-4">
                                            <textarea
                                                value={newComment}
                                                onChange={(e) =>
                                                    setNewComment(
                                                        e.target.value
                                                    )
                                                }
                                                placeholder="Share your thoughts about this asset..."
                                                className="w-full resize-none rounded-lg border border-gray-600 bg-gray-800 p-3 text-white placeholder-gray-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none"
                                                rows={4}
                                                maxLength={5000}
                                                disabled={isSubmittingComment}
                                            />
                                            <div className="flex items-center justify-between">
                                                <span className="text-sm text-gray-400">
                                                    {newComment.length}/5000
                                                    characters
                                                </span>
                                                <button
                                                    type="submit"
                                                    disabled={
                                                        !newComment.trim() ||
                                                        isSubmittingComment
                                                    }
                                                    className="rounded-lg bg-blue-600 px-4 py-2 text-white transition-all duration-200 hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                                                >
                                                    {isSubmittingComment
                                                        ? 'Posting...'
                                                        : 'Post Comment'}
                                                </button>
                                            </div>
                                        </div>
                                    </form>
                                )}

                                {/* Login prompt for non-authenticated users */}
                                {!isAuthenticated && (
                                    <div className="mb-8 rounded-xl border border-blue-600/30 bg-blue-500/10 p-6">
                                        <p className="text-center text-blue-400">
                                            Please{' '}
                                            <Link
                                                to="/login"
                                                className="text-blue-500 underline hover:text-blue-600"
                                            >
                                                log in
                                            </Link>{' '}
                                            to post comments
                                        </p>
                                    </div>
                                )}

                                {/* Comments List */}
                                <div className="space-y-4">
                                    {!commentsData.assetComments?.edges
                                        ?.length ? (
                                        <div className="py-12 text-center text-gray-400">
                                            <svg
                                                className="mx-auto mb-4 h-16 w-16 text-gray-500"
                                                fill="none"
                                                stroke="currentColor"
                                                viewBox="0 0 24 24"
                                            >
                                                <path
                                                    strokeLinecap="round"
                                                    strokeLinejoin="round"
                                                    strokeWidth={1.5}
                                                    d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
                                                />
                                            </svg>
                                            <p className="text-lg">
                                                No comments yet
                                            </p>
                                            <p className="mt-2 text-sm">
                                                Be the first to share your
                                                thoughts!
                                            </p>
                                        </div>
                                    ) : (
                                        commentsData.assetComments?.edges?.map(
                                            (edge, index) => {
                                                if (!edge?.node) return null;

                                                const uniqueKey =
                                                    edge.cursor ||
                                                    `comment-${index}`;

                                                return (
                                                    <CommentItem
                                                        key={uniqueKey}
                                                        commentRef={edge.node}
                                                        onDelete={
                                                            handleDeleteComment
                                                        }
                                                        onUpdate={
                                                            handleUpdateComment
                                                        }
                                                        onReport={
                                                            handleReportComment
                                                        }
                                                        editingCommentId={
                                                            editingCommentId
                                                        }
                                                        setEditingCommentId={
                                                            setEditingCommentId
                                                        }
                                                        // editingContent={
                                                        //     editingContent
                                                        // }
                                                        // setEditingContent={
                                                        //     setEditingContent
                                                        // }
                                                        reportingCommentId={
                                                            reportingCommentId
                                                        }
                                                        setReportingCommentId={
                                                            setReportingCommentId
                                                        }
                                                        reportReason={
                                                            reportReason
                                                        }
                                                        setReportReason={
                                                            setReportReason
                                                        }
                                                    />
                                                );
                                            }
                                        )
                                    )}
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
