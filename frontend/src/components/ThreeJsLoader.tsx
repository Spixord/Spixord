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
const threeCache = {
    model: null as any,
    modelPromise: null as Promise<any> | null,
};

interface ThreeJsLoaderFieldProps {
    classname?: string;
    modelpath?: string;
}

const ThreeJsLoader: React.FC<ThreeJsLoaderFieldProps> = ({
    classname,
    modelpath = 'src/assets/models/logo_model/schwarz_metallic.fbx',
}) => {
    const threeContainer = useRef<HTMLDivElement>(null);
    const animationRef = useRef<gsap.core.Tween | null>(null);
    const rendererRef = useRef<WebGLRenderer | null>(null);
    const loadModel = useCallback(async () => {
        if (threeCache.model) {
            return threeCache.model.clone();
        }

        if (threeCache.modelPromise) {
            const cachedModel = await threeCache.modelPromise;
            return cachedModel.clone();
        }

        threeCache.modelPromise = new Promise((resolve, reject) => {
            const loader = new FBXLoader();
            loader.load(
                `${modelpath}`,
                (object) => {
                    object.scale.set(-0.05, 0.05, 0.05);
                    threeCache.model = object;
                    resolve(object);
                },
                (xhr) => {
                    // console.log(
                    //     `Model ${(xhr.loaded / xhr.total) * 100}% loaded`
                    // );
                },
                (err) => {
                    console.error('Error loading model', err);
                    reject(err);
                }
            );
        });

        return await threeCache.modelPromise;
    }, []);

    useEffect(() => {
        // Kill existing animation before creating new one
        if (animationRef.current) {
            animationRef.current.kill();
        }

        // Check if element exists and create animation
        const element = document.querySelector('.rotating-gradient');
        if (element) {
            animationRef.current = gsap.to('.rotating-gradient', {
                rotation: '+=360',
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

    return <div ref={threeContainer} className={`${classname}`} />;
};

export default ThreeJsLoader;
