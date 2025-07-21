import React, { useEffect, useRef } from 'react';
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
import { useNavigate } from 'react-router-dom';

const HeroSection = () => {
    const navigate = useNavigate();
    const threeContainer = useRef<HTMLDivElement>(null);

    useEffect(() => {
        gsap.to('.rotating-gradient', {
            rotation: 360,
            transformOrigin: '50% 50%',
            ease: 'none',
            duration: 15,
            repeat: -1,
        });
    }, []);

    useEffect(() => {
        if (!threeContainer.current) return;

        // --- Scene, Camera, Renderer ---
        const scene = new Scene();
        const width = threeContainer.current.clientWidth;
        const height = threeContainer.current.clientHeight;
        const camera = new PerspectiveCamera(65, width / height, 0.1, 1000);
        camera.position.set(0, 1.5, 3);

        const renderer = new WebGLRenderer({ antialias: true, alpha: true });
        renderer.setSize(width, height);
        renderer.setPixelRatio(window.devicePixelRatio);
        threeContainer.current.appendChild(renderer.domElement);

        // --- Lights ---
        const ambient = new AmbientLight(0xffffff, 0.6);
        const dirLight = new DirectionalLight(0xffffff, 0.8);
        dirLight.position.set(5, 10, 7.5);
        scene.add(ambient, dirLight);

        // --- Controls ---
        const controls = new OrbitControls(camera, renderer.domElement);
        controls.enableZoom = false;
        controls.enableDamping = true;
        controls.dampingFactor = 0.1;
        controls.minDistance = 0.5;
        controls.maxDistance = 10;
        // --- Auto‑rotate Setup ---
        controls.autoRotate = true; // turn on auto‑rotation
        controls.autoRotateSpeed = 2; // a smooth, slow spin

        // pause auto‑rotate when user drags…
        controls.addEventListener('start', () => {
            controls.autoRotate = false;
        });
        // …and resume when they let go
        controls.addEventListener('end', () => {
            controls.autoRotate = true;
        });

        // --- Load Model ---
        const loader = new FBXLoader();
        loader.load(
            'src/assets/models/logo_model/schwarz_metallic.fbx',
            (object) => {
                object.scale.set(-0.05, 0.05, 0.05);
                scene.add(object);

                // --- auto‐frame camera ---
                // 1. compute bounding box of the model
                const box = new Box3().setFromObject(object);
                const center = box.getCenter(new Vector3());
                const size = box.getSize(new Vector3());
                const maxDim = Math.max(size.x, size.y, size.z);

                // 2. figure out a camera distance that fits the model in view
                const fov = camera.fov * (Math.PI / 180); // convert vertical fov to radians
                // distance from center to camera:
                let cameraZ = Math.abs(maxDim / 2 / Math.tan(fov / 2));
                cameraZ *= 2; // add some padding

                // 3. reposition camera & controls target
                camera.position.set(center.x, center.y, center.z + cameraZ);
                camera.lookAt(center);
                controls.target.copy(center);
                controls.update();
            },
            (xhr) => {
                console.log(`Model ${(xhr.loaded / xhr.total) * 100}% loaded`);
            },
            (err) => console.error('Error loading model', err)
        );

        // --- Handle Resize ---
        const handleResize = () => {
            if (!threeContainer.current) return;
            const w = threeContainer.current.clientWidth;
            const h = threeContainer.current.clientHeight;
            renderer.setSize(w, h);
            camera.aspect = w / h;
            camera.updateProjectionMatrix();
        };
        window.addEventListener('resize', handleResize);

        const animate = () => {
            controls.update();
            renderer.render(scene, camera);
            requestAnimationFrame(animate);
        };
        animate();

        return () => {
            window.removeEventListener('resize', handleResize);
            controls.dispose();
            renderer.dispose();
            threeContainer.current?.removeChild(renderer.domElement);
        };
    }, []);

    return (
        <div className="relative flex h-screen w-full overflow-hidden bg-black">
            <div className="rotating-gradient absolute top-5 -right-[150px] h-[400px] w-[400px] rounded-full bg-[linear-gradient(to_left,_transparent,_#426ff5,_#42b6f5,_#425af5,_#ad42f5,_#f2e3aa,_#ad0540)] opacity-75"></div>
            <div className="rotating-gradient absolute -top-[150px] -left-[100px] h-[1000px] w-[1000px] overflow-hidden rounded-full bg-[linear-gradient(to_top_right,transparent,transparent,#426ff5,#42b6f5,#425af5,#ad42f5,#f2e3aa,#ad0540,transparent,transparent)] opacity-75" />
            <div className="z-10 flex h-full w-full flex-col px-20 py-12 backdrop-blur-3xl">
                <div className="relative grid grid-cols-3 items-center text-white">
                    <div className="flex items-center gap-3 justify-self-start rounded-xl bg-black/30 p-3 backdrop-blur-3xl">
                        <Logo width={'24px'} />
                        <span className="bg-gradient-to-r from-blue-300 via-purple-500 to-pink-500 bg-clip-text text-2xl font-bold tracking-[0.5em] text-transparent">
                            SCHWARZ
                        </span>
                    </div>

                    <div className="flex cursor-pointer space-x-3 justify-self-center">
                        <span
                            className="p-2 backdrop-blur-xs duration-300 hover:bg-white/10"
                            onClick={() => {
                                navigate('/store');
                            }}
                        >
                            Store
                        </span>
                        <span className="p-2 backdrop-blur-xs duration-300 hover:bg-white/10">
                            Studio
                        </span>
                        <span className="p-2 backdrop-blur-xs duration-300 hover:bg-white/10">
                            Leaderboard
                        </span>
                        <span className="p-2 backdrop-blur-xs duration-300 hover:bg-white/10">
                            Stats
                        </span>
                        <span className="p-2 backdrop-blur-xs duration-300 hover:bg-white/10">
                            About Us
                        </span>
                    </div>
                    <div className="flex justify-self-end">
                        <button
                            onClick={() => {
                                navigate('/login');
                            }}
                            className="cursor-pointer rounded-l-xl bg-white/10 px-6 py-3 backdrop-blur-3xl duration-300"
                        >
                            Log in
                        </button>
                        <button
                            onClick={() => {
                                navigate('/signup');
                            }}
                            className="cursor-pointer rounded-r-xl bg-black/30 px-6 py-3 backdrop-blur-3xl duration-300"
                        >
                            Sign up
                        </button>
                    </div>
                </div>
                <div
                    className={
                        'relative flex h-full items-center justify-between'
                    }
                >
                    <div className="flex basis-1/2 flex-col items-start gap-y-6">
                        <span className="max-w-160 text-6xl text-white">
                            High-Stakes 3D Trading Meets Realtime Vulkan
                            Domination
                        </span>
                        <span className="text-white">
                            A Unified Platform for 3D Asset Monetization, <br />
                            Real-Time Rendering, and Pipeline-Grade
                            Interoperability.
                        </span>
                        <button className="flex space-x-2 rounded-xl bg-gradient-to-r from-blue-300 via-purple-500 to-pink-500 px-8 py-5 text-white shadow-2xl shadow-white/30">
                            <span>Try Playground</span>
                            <svg
                                xmlns="http://www.w3.org/2000/svg"
                                height="24px"
                                viewBox="0 -960 960 960"
                                width="24px"
                                fill="#e3e3e3"
                            >
                                <path d="m216-160-56-56 464-464H360v-80h400v400h-80v-264L216-160Z" />
                            </svg>
                        </button>
                    </div>
                    <div ref={threeContainer} className="h-full basis-1/2" />
                </div>
                <div className="flex w-full justify-center gap-8 text-white">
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
