import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

interface BlochSphere3DProps {
  blochX: number; // <X> in [-1, 1]
  blochY: number; // <Y> in [-1, 1]
  blochZ: number; // <Z> in [-1, 1]
  resetSignal: number;
  isDark?: boolean;
}

const _targetDir = new THREE.Vector3();
const _currentDir = new THREE.Vector3(0, 1, 0);
const _up = new THREE.Vector3(0, 1, 0);
const _quat = new THREE.Quaternion();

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

export default function BlochSphere3D({
  blochX,
  blochY,
  blochZ,
  resetSignal,
  isDark = true,
}: BlochSphere3DProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const targetRef = useRef(new THREE.Vector3(blochY, blochZ, blochX));
  const triggerRenderRef = useRef<(() => void) | null>(null);
  const resetCamRef = useRef<(() => void) | null>(null);
  const themeUpdateRef = useRef<((dark: boolean) => void) | null>(null);

  useEffect(() => {
    themeUpdateRef.current?.(isDark);
  }, [isDark]);

  // Map quantum (x, y, z) -> Three.js (X=blochX, Y=blochZ (up=|0>), Z=blochY)
  useEffect(() => {
    targetRef.current.set(blochX, blochZ, blochY);
    if (targetRef.current.lengthSq() < 1e-6) {
      targetRef.current.set(0, 1, 0);
    } else {
      targetRef.current.normalize();
    }
    triggerRenderRef.current?.();
  }, [blochX, blochY, blochZ]);

  useEffect(() => {
    if (resetSignal > 0) {
      resetCamRef.current?.();
    }
  }, [resetSignal]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const width = container.clientWidth || 520;
    const height = container.clientHeight || 420;

    const scene = new THREE.Scene();
    const initBg = isDark ? 0x07090e : 0xf1f5f9;
    scene.background = new THREE.Color(initBg);
    scene.fog = new THREE.FogExp2(initBg, 0.045);

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    camera.position.set(2.9, 2.1, 3.2);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.minDistance = 2.4;
    controls.maxDistance = 8;
    controls.target.set(0, 0, 0);

    // Three-point studio lighting
    const hemi = new THREE.HemisphereLight(0x93c5fd, 0x0f172a, 0.85);
    scene.add(hemi);
    const keyLight = new THREE.DirectionalLight(0xfff7ed, 1.8);
    keyLight.position.set(4, 6, 5);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0x06b6d4, 1.2);
    rimLight.position.set(-5, -2, -4);
    scene.add(rimLight);

    // Composite Bloch Apparatus Group
    const blochGroup = new THREE.Group();
    scene.add(blochGroup);

    // Ground contact pedestal ring below sphere
    const baseRingGeo = new THREE.TorusGeometry(1.38, 0.012, 12, 96);
    baseRingGeo.rotateX(Math.PI / 2);
    const baseRingMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      metalness: 0.8,
      roughness: 0.3,
    });
    const baseRing = new THREE.Mesh(baseRingGeo, baseRingMat);
    baseRing.position.y = -1.25;
    blochGroup.add(baseRing);

    // Precision metallic coordinate rings (Equator, XZ, YZ)
    const ringMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      metalness: 0.85,
      roughness: 0.25,
    });
    const eqGeo = new THREE.TorusGeometry(1.005, 0.008, 12, 96);
    const eqRing = new THREE.Mesh(eqGeo, ringMat);
    eqRing.rotation.x = Math.PI / 2;
    blochGroup.add(eqRing);

    const mer1 = new THREE.Mesh(eqGeo, ringMat);
    blochGroup.add(mer1);

    const mer2 = new THREE.Mesh(eqGeo, ringMat);
    mer2.rotation.y = Math.PI / 2;
    blochGroup.add(mer2);

    // Translucent glass Bloch Sphere shell
    const sphereGeo = new THREE.SphereGeometry(1, 48, 36);
    const sphereMat = new THREE.MeshPhysicalMaterial({
      color: 0x0ea5e9,
      metalness: 0.08,
      roughness: 0.14,
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
      clearcoat: 1.0,
    });
    const sphereShell = new THREE.Mesh(sphereGeo, sphereMat);
    sphereShell.renderOrder = 2;
    blochGroup.add(sphereShell);

    // Axis Rods (X = coral, Y = emerald, Z = cyan)
    const buildAxis = (dir: THREE.Vector3, colorHex: number) => {
      const grp = new THREE.Group();
      const mat = new THREE.MeshStandardMaterial({
        color: colorHex,
        metalness: 0.4,
        roughness: 0.45,
      });
      const rodGeo = new THREE.CylinderGeometry(0.009, 0.009, 2.25, 12);
      const rod = new THREE.Mesh(rodGeo, mat);
      grp.add(rod);

      const tipGeo = new THREE.ConeGeometry(0.032, 0.09, 16);
      const tip = new THREE.Mesh(tipGeo, mat);
      tip.position.y = 1.14;
      grp.add(tip);

      const q = new THREE.Quaternion().setFromUnitVectors(_up, dir);
      grp.quaternion.copy(q);
      return grp;
    };

    blochGroup.add(buildAxis(new THREE.Vector3(1, 0, 0), 0xf59e0b)); // X axis (|+>, |->)
    blochGroup.add(buildAxis(new THREE.Vector3(0, 1, 0), 0x06b6d4)); // Z axis (|0>, |1>)
    blochGroup.add(buildAxis(new THREE.Vector3(0, 0, 1), 0x10b981)); // Y axis (|i>, |-i>)

    // State Vector Composite Group (Pivot at origin)
    const stateGroup = new THREE.Group();
    const vectorMat = new THREE.MeshStandardMaterial({
      color: 0x22d3ee,
      emissive: 0x0891b2,
      emissiveIntensity: 0.65,
      metalness: 0.35,
      roughness: 0.22,
    });
    const collarMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      metalness: 0.9,
      roughness: 0.15,
    });

    const coreSphere = new THREE.Mesh(new THREE.SphereGeometry(0.045, 20, 20), collarMat);
    blochGroup.add(coreSphere);

    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.86, 16), vectorMat);
    shaft.position.y = 0.43;
    stateGroup.add(shaft);

    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.04, 16), collarMat);
    collar.position.y = 0.86;
    stateGroup.add(collar);

    const head = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.14, 20), vectorMat);
    head.position.y = 0.95;
    stateGroup.add(head);

    blochGroup.add(stateGroup);

    // Equatorial projection line
    const projGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, 0, 0),
    ]);
    const projMat = new THREE.LineBasicMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: 0.7,
    });
    const projLine = new THREE.Line(projGeo, projMat);
    blochGroup.add(projLine);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let lastTime = performance.now();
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
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame((now) => {
        if (disposed) return;
        const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
        lastTime = now;
        renderDirty = false;

        // Exponential damping towards target Bloch vector
        _targetDir.copy(targetRef.current);
        const lambda = 12;
        _currentDir.x = THREE.MathUtils.damp(_currentDir.x, _targetDir.x, lambda, dt);
        _currentDir.y = THREE.MathUtils.damp(_currentDir.y, _targetDir.y, lambda, dt);
        _currentDir.z = THREE.MathUtils.damp(_currentDir.z, _targetDir.z, lambda, dt);
        const dist = _currentDir.distanceTo(_targetDir);
        const moving = dist > 0.002;
        if (!moving) {
          _currentDir.copy(_targetDir);
        } else {
          _currentDir.normalize();
        }

        _quat.setFromUnitVectors(_up, _currentDir);
        stateGroup.quaternion.copy(_quat);

        const posAttr = projGeo.attributes.position as THREE.BufferAttribute;
        posAttr.setXYZ(0, 0, 0, 0);
        posAttr.setXYZ(1, _currentDir.x, 0, _currentDir.z);
        posAttr.setXYZ(2, _currentDir.x, _currentDir.y, _currentDir.z);
        posAttr.needsUpdate = true;

        const controlsChanged = controls.update();
        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (renderDirty || moving || controlsChanged) {
            requestRender();
          }
        };

        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    };

    triggerRenderRef.current = requestRender;
    themeUpdateRef.current = (dark: boolean) => {
      const hex = dark ? 0x07090e : 0xf1f5f9;
      (scene.background as THREE.Color).setHex(hex);
      if (scene.fog instanceof THREE.FogExp2) scene.fog.color.setHex(hex);
      requestRender();
    };
    resetCamRef.current = () => {
      camera.position.set(2.9, 2.1, 3.2);
      controls.target.set(0, 0, 0);
      controls.update();
      requestRender();
    };

    const onControlChange = () => requestRender();
    controls.addEventListener('change', onControlChange);

    const onResize = () => {
      if (!container || disposed) return;
      const w = container.clientWidth || 520;
      const h = container.clientHeight || 420;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(container);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
    };
    const onContextRestored = () => requestRender();
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    requestRender();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      ro.disconnect();
      controls.removeEventListener('change', onControlChange);
      controls.dispose();
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh || (obj as THREE.Line).isLine) {
          const m = obj as THREE.Mesh;
          m.geometry?.dispose();
          if (Array.isArray(m.material)) m.material.forEach((mt) => mt.dispose());
          else m.material?.dispose();
        }
      });
      envTex.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <div className="relative w-full h-full min-h-[380px] rounded-lg overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-[#07090E]">
      <div ref={mountRef} className="w-full h-full" />
      <div className="pointer-events-none absolute top-3 left-3 flex flex-col gap-1 text-[11px] font-mono text-slate-700 dark:text-slate-300 bg-white/90 dark:bg-slate-950/85 border border-slate-200 dark:border-slate-800 px-2.5 py-1.5 rounded">
        <span className="text-cyan-600 dark:text-cyan-400">Z (Up): |0⟩ / |1⟩</span>
        <span className="text-amber-600 dark:text-amber-400">X (Right): |+⟩ / |−⟩</span>
        <span className="text-emerald-600 dark:text-emerald-400">Y (Depth): |i⟩ / |−i⟩</span>
      </div>
      <div className="pointer-events-none absolute bottom-3 right-3 text-[11px] font-mono text-slate-500 dark:text-slate-400 bg-white/90 dark:bg-slate-950/85 border border-slate-200 dark:border-slate-800 px-2 py-1 rounded">
        Drag to orbit · Scroll to zoom
      </div>
    </div>
  );
}
