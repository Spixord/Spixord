import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader';
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader';
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader';
import { Text } from '@components/Text';

const loadModel = (url: string): Promise<THREE.Object3D> => {
    const ext = url.split('?')[0].split('.').pop()?.toLowerCase();

    return new Promise((resolve, reject) => {
        if (ext === 'gltf' || ext === 'glb') {
            new GLTFLoader().load(
                url,
                (g) => resolve(g.scene),
                undefined,
                reject
            );
        } else if (ext === 'fbx') {
            new FBXLoader().load(url, resolve, undefined, reject);
        } else if (ext === 'obj') {
            new OBJLoader().load(url, resolve, undefined, reject);
        } else {
            reject(new Error(`Unsupported file format: ${ext}`));
        }
    });
};

const ModelViewer: React.FC<{ modelUrl: string }> = ({ modelUrl }) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const [status, setStatus] = useState<'loading' | 'ready' | 'error'>(
        'loading'
    );
    const [errorMessage, setErrorMessage] = useState('');

    useEffect(() => {
        const container = containerRef.current;
        if (!container) return;

        let disposed = false;
        setStatus('loading');

        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 2000);
        const renderer = new THREE.WebGLRenderer({
            antialias: true,
            alpha: true,
        });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        container.appendChild(renderer.domElement);

        scene.add(new THREE.HemisphereLight(0xffffff, 0x444444, 1.2));
        const sun = new THREE.DirectionalLight(0xffffff, 1.5);
        sun.position.set(5, 10, 7);
        scene.add(sun);

        const controls = new OrbitControls(camera, renderer.domElement);
        controls.enableDamping = true;
        camera.position.set(4, 3, 4);

        const resize = () => {
            const { clientWidth: w, clientHeight: h } = container;
            renderer.setSize(w, h);
            camera.aspect = w / h;
            camera.updateProjectionMatrix();
        };
        const observer = new ResizeObserver(resize);
        observer.observe(container);
        resize();

        loadModel(modelUrl)
            .then((model) => {
                if (disposed) return;

                // Normalize: scale to a 3-unit box and center at the origin
                const box = new THREE.Box3().setFromObject(model);
                const size = box.getSize(new THREE.Vector3());
                const center = box.getCenter(new THREE.Vector3());
                const scale = 3 / Math.max(size.x, size.y, size.z);

                model.scale.setScalar(scale);
                model.position.copy(center).multiplyScalar(-scale);
                scene.add(model);
                setStatus('ready');
            })
            .catch((err: unknown) => {
                if (disposed) return;
                setErrorMessage(
                    err instanceof Error ? err.message : 'Failed to load model.'
                );
                setStatus('error');
            });

        renderer.setAnimationLoop(() => {
            controls.update();
            renderer.render(scene, camera);
        });

        return () => {
            disposed = true;
            observer.disconnect();
            renderer.setAnimationLoop(null);
            controls.dispose();
            scene.traverse((object) => {
                if (!(object instanceof THREE.Mesh)) return;
                object.geometry.dispose();
                [object.material].flat().forEach((m) => m.dispose());
            });
            renderer.dispose();
            renderer.domElement.remove();
        };
    }, [modelUrl]);

    return (
        <div className="relative h-full w-full">
            <div ref={containerRef} className="h-full w-full" />

            {status === 'loading' && (
                <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-surface-muted">
                    <div
                        className="h-10 w-10 animate-spin rounded-full border-4 border-border-strong border-t-primary"
                        aria-hidden="true"
                    />
                    <Text size="sm" color="muted">
                        Loading 3D model...
                    </Text>
                </div>
            )}

            {status === 'error' && (
                <div
                    role="alert"
                    className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-1 bg-surface-muted p-6 text-center"
                >
                    <Text weight="semibold">Preview failed</Text>
                    <Text size="sm" color="muted">
                        {errorMessage}
                    </Text>
                </div>
            )}

            {status === 'ready' && (
                <p className="pointer-events-none absolute bottom-3 left-3 rounded-control bg-neutral-950/70 px-3 py-1.5 text-xs text-neutral-100">
                    Drag to rotate, right-drag to pan, scroll to zoom
                </p>
            )}
        </div>
    );
};

export default ModelViewer;
