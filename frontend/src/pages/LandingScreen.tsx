import React, { useEffect, useRef, useCallback } from 'react';
import { gsap } from 'gsap';
import {
    AmbientLight,
    Box3,
    DirectionalLight,
    PerspectiveCamera,
    Scene,
    Vector3,
    WebGLRenderer,
} from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls';
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader';
import Logo from '@assets/svg/logo';
import { Link, useNavigate } from 'react-router-dom';
import Notifications from '@assets/svg/notifications';
import { UserProfileDropdown } from '@components/UserProfileDropdown';
import { useAuthStore } from '@stores/authStore';

// Cache for Three.js resources to prevent recreation
const threeCache = {
    model: null as any,
    modelPromise: null as Promise<any> | null,
};

const HeroSection = () => {
    const navigate = useNavigate();
    const threeContainer = useRef<HTMLDivElement>(null);
    const animationRef = useRef<gsap.core.Tween | null>(null);
    const rendererRef = useRef<WebGLRenderer | null>(null);
    const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
    const user = useAuthStore((state) => state.user);

    // Memoized model loader to prevent multiple loads
    const loadModel = useCallback(async () => {
        if (threeCache.model) {
            return threeCache.model.clone(); // Return cloned cached model
        }

        if (threeCache.modelPromise) {
            const cachedModel = await threeCache.modelPromise;
            return cachedModel.clone();
        }

        threeCache.modelPromise = new Promise((resolve, reject) => {
            const loader = new FBXLoader();
            loader.load(
                'src/assets/models/logo_model/schwarz_metallic.fbx',
                (object) => {
                    object.scale.set(-0.05, 0.05, 0.05);
                    threeCache.model = object;
                    resolve(object);
                },
                (xhr) => {
                    console.log(
                        `Model ${(xhr.loaded / xhr.total) * 100}% loaded`
                    );
                },
                (err) => {
                    console.error('Error loading model', err);
                    reject(err);
                }
            );
        });

        return await threeCache.modelPromise;
    }, []);

    // Optimized GSAP animation with better lifecycle management
    useEffect(() => {
        // Kill existing animation before creating new one
        if (animationRef.current) {
            animationRef.current.kill();
        }

        // Check if element exists and create animation
        const element = document.querySelector('.rotating-gradient');
        if (element) {
            animationRef.current = gsap.to('.rotating-gradient', {
                rotation: 360,
                transformOrigin: '50% 50%',
                ease: 'none',
                duration: 15,
                repeat: -1,
            });
        }

        return () => {
            if (animationRef.current) {
                animationRef.current.kill();
            }
        };
    }, []);

    useEffect(() => {
        if (!threeContainer.current) return;

        let animationId: number;
        let scene: Scene;
        let camera: PerspectiveCamera;
        let renderer: WebGLRenderer;
        let controls: OrbitControls;

        const initThreeJS = async () => {
            // --- Scene, Camera, Renderer ---
            scene = new Scene();
            const width = threeContainer.current!.clientWidth;
            const height = threeContainer.current!.clientHeight;
            camera = new PerspectiveCamera(65, width / height, 0.1, 1000);
            camera.position.set(0, 1.5, 3);

            // Reuse renderer if possible or create new one
            renderer = new WebGLRenderer({
                antialias: true,
                alpha: true,
                powerPreference: 'high-performance', // Performance hint
                stencil: false, // Disable if not needed
                depth: true,
            });
            renderer.setSize(width, height);
            renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2)); // Cap pixel ratio for performance
            rendererRef.current = renderer;
            threeContainer.current!.appendChild(renderer.domElement);

            // --- Lights ---
            const ambient = new AmbientLight(0xffffff, 0.6);
            const dirLight = new DirectionalLight(0xffffff, 0.8);
            dirLight.position.set(5, 10, 7.5);
            scene.add(ambient, dirLight);

            // --- Controls ---
            controls = new OrbitControls(camera, renderer.domElement);
            controls.enableZoom = false;
            controls.enableDamping = true;
            controls.dampingFactor = 0.1;
            controls.minDistance = 0.5;
            controls.maxDistance = 10;
            controls.autoRotate = true;
            controls.autoRotateSpeed = 2;

            // Pause auto‑rotate when user drags
            controls.addEventListener('start', () => {
                controls.autoRotate = false;
            });
            controls.addEventListener('end', () => {
                controls.autoRotate = true;
            });

            // --- Load Model with caching ---
            try {
                const modelObject = await loadModel();
                const clonedModel = modelObject.clone
                    ? modelObject.clone()
                    : modelObject;
                scene.add(clonedModel);

                // Auto-frame camera
                const box = new Box3().setFromObject(clonedModel);
                const center = box.getCenter(new Vector3());
                const size = box.getSize(new Vector3());
                const maxDim = Math.max(size.x, size.y, size.z);

                const fov = camera.fov * (Math.PI / 180);
                let cameraZ = Math.abs(maxDim / 2 / Math.tan(fov / 2));
                cameraZ *= 2;

                camera.position.set(center.x, center.y, center.z + cameraZ);
                camera.lookAt(center);
                controls.target.copy(center);
                controls.update();

                // Start animation loop only after model is loaded
                const animate = () => {
                    animationId = requestAnimationFrame(animate);
                    controls.update();
                    renderer.render(scene, camera);
                };
                animate();
            } catch (error) {
                console.error('Failed to load model:', error);
            }
        };

        // --- Handle Resize ---
        const handleResize = () => {
            if (!threeContainer.current || !camera || !renderer) return;
            const w = threeContainer.current.clientWidth;
            const h = threeContainer.current.clientHeight;
            renderer.setSize(w, h);
            camera.aspect = w / h;
            camera.updateProjectionMatrix();
        };

        window.addEventListener('resize', handleResize);

        // Initialize with a small delay to ensure DOM is ready
        const timeoutId = setTimeout(initThreeJS, 0);

        return () => {
            clearTimeout(timeoutId);
            window.removeEventListener('resize', handleResize);

            if (animationId) {
                cancelAnimationFrame(animationId);
            }

            if (controls) {
                controls.dispose();
            }

            if (renderer) {
                renderer.dispose();
                if (threeContainer.current?.contains(renderer.domElement)) {
                    threeContainer.current.removeChild(renderer.domElement);
                }
            }
        };
    }, [loadModel]);

    return (
        <div className="relative flex h-screen w-full overflow-hidden bg-neutral-50 dark:bg-neutral-900">
            {/* Responsive gradient backgrounds */}
            <div className="rotating-gradient absolute top-2 -right-[100px] h-[200px] w-[200px] rounded-full bg-[linear-gradient(to_left,_transparent,_#426ff5,_#42b6f5,_#425af5,_#ad42f5,_#f2e3aa,_#ad0540)] opacity-75 sm:top-5 sm:-right-[150px] sm:h-[300px] sm:w-[300px] lg:-right-[150px] lg:h-[400px] lg:w-[400px]"></div>
            <div className="rotating-gradient absolute -top-[100px] -left-[50px] h-[600px] w-[600px] overflow-hidden rounded-full bg-[linear-gradient(to_top_right,transparent,transparent,#426ff5,#42b6f5,#425af5,#ad42f5,#f2e3aa,#ad0540,transparent,transparent)] opacity-75 sm:-top-[150px] sm:-left-[100px] sm:h-[800px] sm:w-[800px] lg:h-[1000px] lg:w-[1000px]" />

            {/* Main content container with responsive padding */}
            <div className="z-10 flex h-full w-full flex-col px-4 py-4 backdrop-blur-3xl sm:px-8 sm:py-6 lg:px-20 lg:py-12">
                {/* Header navigation - responsive grid */}
                <div className="relative grid grid-cols-2 items-center gap-4 lg:grid-cols-3 dark:text-neutral-50">
                    {/* Logo section */}
                    <Link
                        to="/"
                        className="flex items-center gap-2 justify-self-start rounded-xl bg-neutral-50 p-2 shadow-2xl shadow-neutral-900/30 sm:gap-3 sm:p-3 dark:bg-neutral-900"
                    >
                        <Logo width={'20px'} classname="sm:w-6" />
                        <span className="bg-gradient-to-r from-blue-300 via-purple-500 to-pink-500 bg-clip-text text-sm font-bold tracking-[0.2em] text-transparent sm:text-xl sm:tracking-[0.5em] lg:text-2xl">
                            SCHWARZ
                        </span>
                    </Link>

                    {/* Navigation menu - hidden on mobile, shown on desktop */}
                    <div className="hidden cursor-pointer space-x-3 justify-self-center text-nowrap lg:flex">
                        <span
                            className="p-2 backdrop-blur-xs duration-300 hover:bg-neutral-900/10 dark:hover:bg-neutral-50/10"
                            onClick={() => {
                                navigate('/store');
                            }}
                        >
                            Store
                        </span>
                        <span
                            onClick={() => {
                                navigate('/studio');
                            }}
                            className="p-2 backdrop-blur-xs duration-300 hover:bg-neutral-900/10 dark:hover:bg-neutral-50/10"
                        >
                            Studio
                        </span>
                        <span className="p-2 backdrop-blur-xs duration-300 hover:bg-neutral-900/10 dark:hover:bg-neutral-50/10">
                            Leaderboard
                        </span>
                        <span className="p-2 backdrop-blur-xs duration-300 hover:bg-neutral-900/10 dark:hover:bg-neutral-50/10">
                            Community
                        </span>
                        <span className="p-2 backdrop-blur-xs duration-300 hover:bg-neutral-900/10 dark:hover:bg-neutral-50/10">
                            About Us
                        </span>
                    </div>

                    {/* User profile/auth section */}
                    <div className="flex justify-self-end lg:col-start-3">
                        {isAuthenticated ? (
                            <div className="flex items-center gap-4 lg:gap-8">
                                <Notifications
                                    height="20px"
                                    width="20px"
                                    classname="hidden fill-neutral-900 sm:block lg:h-6 lg:w-6 dark:fill-neutral-50"
                                />
                                {user && (
                                    <UserProfileDropdown
                                        first_name={user.firstName}
                                        last_name={user.lastName}
                                        email={user.email}
                                    />
                                )}
                            </div>
                        ) : (
                            <div className="flex flex-col gap-2 sm:flex-row sm:gap-0">
                                <Link
                                    to="/login"
                                    className="px-2 py-1 text-sm transition-all duration-300 ease-in-out hover:text-blue-500 sm:px-4 sm:py-2 sm:text-base dark:text-neutral-100"
                                >
                                    Login
                                </Link>
                                <Link
                                    to="/signup"
                                    className="rounded-md bg-neutral-900 px-2 py-1 text-sm text-neutral-50 transition-all duration-300 ease-in-out hover:shadow-[rgba(0,_0,_0,_0.4)_0px_30px_90px] sm:ml-4 sm:px-4 sm:py-2 sm:text-base dark:bg-neutral-200 dark:text-neutral-900"
                                >
                                    Signup
                                </Link>
                            </div>
                        )}
                    </div>
                </div>

                {/* Main hero content */}
                <div className="relative flex h-full flex-col lg:flex-row lg:items-center lg:justify-between">
                    {/* Text content - responsive sizing and spacing */}
                    <div className="flex flex-col items-start gap-y-3 pt-8 sm:gap-y-4 lg:basis-1/2 lg:gap-y-6 lg:pt-0 dark:text-neutral-50">
                        <span className="max-w-full text-2xl leading-tight sm:text-4xl lg:max-w-160 lg:text-6xl">
                            High-Stakes 3D Trading Meets Realtime Vulkan
                            Domination
                        </span>
                        <span className="text-sm leading-relaxed sm:text-base lg:text-lg">
                            A Unified Platform for 3D Asset Monetization,{' '}
                            <br className="hidden sm:block" />
                            Real-Time Rendering, and Pipeline-Grade
                            Interoperability.
                        </span>
                        <button className="flex cursor-pointer items-center space-x-2 rounded-xl bg-gradient-to-r from-blue-300 via-purple-500 to-pink-500 px-4 py-3 text-sm shadow-2xl shadow-neutral-900/30 sm:px-6 sm:py-4 sm:text-base lg:px-8 lg:py-5 dark:shadow-neutral-50/30">
                            <span>Try Playground</span>
                            <svg
                                xmlns="http://www.w3.org/2000/svg"
                                height="20px"
                                viewBox="0 -960 960 960"
                                width="20px"
                                className="sm:h-6 sm:w-6 dark:fill-neutral-50"
                            >
                                <path d="m216-160-56-56 464-464H360v-80h400v400h-80v-264L216-160Z" />
                            </svg>
                        </button>
                    </div>

                    {/* Three.js container - responsive sizing */}
                    <div
                        ref={threeContainer}
                        className="mt-4 h-64 sm:h-80 lg:mt-0 lg:h-full lg:basis-1/2"
                    />
                </div>

                {/* Bottom sponsors section - responsive text */}
                <div className="flex w-full justify-center gap-4 text-sm sm:gap-6 sm:text-base lg:gap-8 dark:text-neutral-50">
                    <span>Polkadot</span>
                    <span>ethereum</span>
                    <span>BINANCE</span>
                </div>
            </div>
        </div>
    );
};

export const LandingScreen = () => {
    return (
        <div className="min-h-screen">
            <HeroSection />
        </div>
    );
};
