import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export type SolidShape = 'cylinder' | 'cone' | 'sphere' | 'prism';

interface SolidViewer3DProps {
  shape: SolidShape;
  dimR: number;
  dimH: number;
  dimW: number;
  isDark?: boolean;
}

function detectSoftwareWebGL(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export default function SolidViewer3D({
  shape,
  dimR,
  dimH,
  dimW,
  isDark = true,
}: SolidViewer3DProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const updateSolidRef = useRef<((s: SolidShape, r: number, h: number, w: number) => void) | null>(null);
  const updateThemeRef = useRef<((dark: boolean) => void) | null>(null);

  useEffect(() => {
    updateSolidRef.current?.(shape, dimR, dimH, dimW);
  }, [shape, dimR, dimH, dimW]);

  useEffect(() => {
    updateThemeRef.current?.(isDark);
  }, [isDark]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const width = container.clientWidth || 460;
    const height = container.clientHeight || 320;

    const scene = new THREE.Scene();
    const initBg = isDark ? 0x07090e : 0xf1f5f9;
    scene.background = new THREE.Color(initBg);
    scene.fog = new THREE.FogExp2(initBg, 0.035);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(4.2, 3.0, 4.6);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.minDistance = 2.8;
    controls.maxDistance = 12;
    controls.target.set(0, 0, 0);

    // Three-point lighting
    const hemi = new THREE.HemisphereLight(0xbae6fd, 0x0f172a, 0.9);
    scene.add(hemi);
    const key = new THREE.DirectionalLight(0xfff7ed, 1.7);
    key.position.set(5, 7, 5);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0x06b6d4, 1.15);
    rim.position.set(-5, -2, -5);
    scene.add(rim);

    // Subtle measurement base ring
    const baseRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.9, 0.014, 12, 72),
      new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.7, roughness: 0.3 }),
    );
    baseRing.rotation.x = Math.PI / 2;
    baseRing.position.y = -1.35;
    scene.add(baseRing);

    const solidGroup = new THREE.Group();
    scene.add(solidGroup);

    const bodyMat = new THREE.MeshPhysicalMaterial({
      color: 0x06b6d4,
      metalness: 0.18,
      roughness: 0.22,
      transparent: true,
      opacity: 0.68,
      clearcoat: 1.0,
    });
    const edgeMat = new THREE.LineBasicMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: 0.9,
    });

    let activeMesh: THREE.Mesh | null = null;
    let activeEdges: THREE.LineSegments | null = null;

    const rebuildSolid = (s: SolidShape, r: number, h: number, w: number) => {
      if (activeMesh) {
        solidGroup.remove(activeMesh);
        activeMesh.geometry.dispose();
      }
      if (activeEdges) {
        solidGroup.remove(activeEdges);
        activeEdges.geometry.dispose();
      }

      const maxD = Math.max(r, h, w, 1);
      const normR = (r / maxD) * 1.15;
      const normH = (h / maxD) * 2.1;
      const normW = (w / maxD) * 1.15;

      let geo: THREE.BufferGeometry;
      if (s === 'cylinder') {
        geo = new THREE.CylinderGeometry(normR, normR, normH, 36);
      } else if (s === 'cone') {
        geo = new THREE.ConeGeometry(normR, normH, 36);
      } else if (s === 'sphere') {
        const sr = Math.min(1.35, 0.45 + (r / 15) * 0.9);
        geo = new THREE.SphereGeometry(sr, 36, 26);
      } else {
        geo = new THREE.BoxGeometry(normR * 1.5, normH, normW * 1.5);
      }

      activeMesh = new THREE.Mesh(geo, bodyMat);
      activeEdges = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 22), edgeMat);
      solidGroup.add(activeMesh, activeEdges);
    };

    rebuildSolid(shape, dimR, dimH, dimW);

    let frameId = 0;
    let disposed = false;

    const afterDraw = (cb: () => void) => {
      if (disposed) return;
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const requestRender = () => {
      if (disposed) return;
      solidGroup.rotation.y += 0.006;
      controls.update();
      renderer.render(scene, camera);
      if (isSoftwareGl) {
        afterDraw(() => {
          if (!disposed) frameId = requestAnimationFrame(requestRender);
        });
      } else {
        frameId = requestAnimationFrame(requestRender);
      }
    };

    updateSolidRef.current = (s, r, h, w) => {
      rebuildSolid(s, r, h, w);
    };
    updateThemeRef.current = (dark: boolean) => {
      const hex = dark ? 0x07090e : 0xf1f5f9;
      (scene.background as THREE.Color).setHex(hex);
      if (scene.fog instanceof THREE.FogExp2) scene.fog.color.setHex(hex);
    };

    if (!isSoftwareGl) renderer.compile(scene, camera);
    frameId = requestAnimationFrame(requestRender);

    const onResize = () => {
      if (!container || disposed) return;
      const w = container.clientWidth || 460;
      const h = container.clientHeight || 320;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(container);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      ro.disconnect();
      controls.dispose();
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      if (activeMesh) activeMesh.geometry.dispose();
      if (activeEdges) activeEdges.geometry.dispose();
      bodyMat.dispose();
      edgeMat.dispose();
      baseRing.geometry.dispose();
      (baseRing.material as THREE.Material).dispose();
      envTex.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <div className="relative w-full h-[320px] rounded-lg overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-[#07090E]">
      <div ref={mountRef} className="w-full h-full" />
      <div className="pointer-events-none absolute bottom-2.5 right-2.5 text-[11px] font-mono text-slate-500 dark:text-slate-400 bg-white/90 dark:bg-slate-950/85 border border-slate-200 dark:border-slate-800 px-2 py-0.5 rounded">
        Drag to rotate 3D solid · Scroll to zoom
      </div>
    </div>
  );
}
