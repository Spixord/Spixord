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
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader';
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
        controls.enableDamping = true;
        controls.dampingFactor = 0.1;
        controls.minDistance = 0.5;
        controls.maxDistance = 10;

        // --- Load Model ---
        const loader = new GLTFLoader();
        loader.load(
            'src/assets/models/cube_model/Cube.gltf',
            (gltf) => {
                const model = gltf.scene;

                scene.add(model);

                // --- auto‐frame camera ---
                // 1. compute bounding box of the model
                const box = new Box3().setFromObject(model);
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
            <div className="rotating-gradient absolute top-5 -right-[150px] h-[300px] w-[300px] rounded-full bg-[linear-gradient(to_left,_transparent,_#426ff5,_#42b6f5,_#425af5,_#ad42f5,_#f2e3aa,_#ad0540)] opacity-75"></div>
            <div className="rotating-gradient absolute -top-[150px] -left-[100px] h-[1000px] w-[1000px] overflow-hidden rounded-full bg-[linear-gradient(to_top_right,transparent,transparent,#426ff5,#42b6f5,#425af5,#ad42f5,#f2e3aa,#ad0540,transparent,transparent)] opacity-75" />
            <div className="z-10 flex h-full w-full flex-col justify-between px-20 py-12 backdrop-blur-3xl">
                <div className="relative flex items-center justify-between text-white">
                    <div
                        className={
                            'b flex items-center gap-3 rounded-xl bg-white/20 p-3 backdrop-blur-3xl'
                        }
                    >
                        <Logo width={'24px'} />
                        <div className="text-2xl font-bold">SCHWARZ</div>
                    </div>

                    <div className="flex space-x-8">
                        <div>About Us</div>
                        <div>Stats</div>
                        <div>Docs</div>
                    </div>
                    <button
                        onClick={() => {
                            navigate('/login');
                        }}
                        className="cursor-pointer rounded-xl border-t border-l border-t-white/50 border-l-white/50 bg-white/10 px-6 py-3 backdrop-blur-xs"
                    >
                        Login
                    </button>
                </div>
                <div className={'relative items-center justify-between'}>
                    <div className="flex flex-col items-start gap-y-6">
                        <span className="bg-gradient-to-r from-blue-300 via-purple-500 to-pink-500 bg-clip-text text-lg tracking-[0.5em] text-transparent">
                            SCHWARZ
                        </span>
                        <span className="max-w-160 text-6xl text-white">
                            The new marketplace for buying and selling 3d assets
                        </span>
                        <span className="text-sm text-white">
                            Compete in A $100K Polars Testnet Trading
                            Competition.
                        </span>
                        <button className="rounded-xl bg-gradient-to-r from-blue-300 via-purple-500 to-pink-500 p-5 text-white shadow-2xl shadow-white/30">
                            Competition Participation
                        </button>
                    </div>
                    <div
                        ref={threeContainer}
                        className="absolute right-24 bottom-10 h-full w-96"
                    />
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
