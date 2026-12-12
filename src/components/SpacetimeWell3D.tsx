import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GeodesicParticle, flammEmbeddingY, stepSchwarzschildParticle } from '../utils/physicsEngines';

export type SpacetimeMode = 'schwarzschild' | 'binary' | 'lensing';

interface SpacetimeWell3DProps {
  mode: SpacetimeMode;
  massSolar: number; // 1 .. 10
  impactParam: number; // b in units of GM/c^2
  initialVelocity: number; // v/c for massive test body
  isPlaying: boolean;
  launchSignal: number;
  clearSignal: number;
  resetCamSignal: number;
  isDark?: boolean;
  onTelemetry: (info: {
    activeCount: number;
    capturedCount: number;
    minR: number;
    timeDilation: number;
  }) => void;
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

export default function SpacetimeWell3D({
  mode,
  massSolar,
  impactParam,
  initialVelocity,
  isPlaying,
  launchSignal,
  clearSignal,
  resetCamSignal,
  isDark = true,
  onTelemetry,
}: SpacetimeWell3DProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const stateRef = useRef({
    mode,
    massSolar,
    impactParam,
    initialVelocity,
    isPlaying,
  });
  stateRef.current = { mode, massSolar, impactParam, initialVelocity, isPlaying };

  const telemetryRef = useRef(onTelemetry);
  telemetryRef.current = onTelemetry;

  const actionsRef = useRef<{
    launch: () => void;
    clear: () => void;
    resetCam: () => void;
    rebuildGrid: () => void;
    setTheme: (dark: boolean) => void;
  } | null>(null);

  useEffect(() => {
    actionsRef.current?.setTheme(isDark);
  }, [isDark]);

  useEffect(() => {
    actionsRef.current?.rebuildGrid();
  }, [mode, massSolar]);

  useEffect(() => {
    if (launchSignal > 0) actionsRef.current?.launch();
  }, [launchSignal]);

  useEffect(() => {
    if (clearSignal > 0) actionsRef.current?.clear();
  }, [clearSignal]);

  useEffect(() => {
    if (resetCamSignal > 0) actionsRef.current?.resetCam();
  }, [resetCamSignal]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const width = container.clientWidth || 720;
    const height = container.clientHeight || 480;

    const scene = new THREE.Scene();
    const initBg = isDark ? 0x07090e : 0xf1f5f9;
    scene.background = new THREE.Color(initBg);
    scene.fog = new THREE.FogExp2(initBg, 0.018);

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 150);
    camera.position.set(0, 12.5, 17.5);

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

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 6;
    controls.maxDistance = 42;
    controls.maxPolarAngle = Math.PI * 0.49;

    // Lights
    const hemi = new THREE.HemisphereLight(0x93c5fd, 0x0f172a, 0.8);
    scene.add(hemi);
    const key = new THREE.DirectionalLight(0xfffbeb, 1.6);
    key.position.set(10, 18, 10);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0x06b6d4, 1.1);
    rim.position.set(-12, 6, -12);
    scene.add(rim);

    // Spacetime Mesh Grid (Polar/Cartesian high-resolution surface)
    const SEG = 68;
    const SIZE = 24;
    const fabricGeo = new THREE.PlaneGeometry(SIZE, SIZE, SEG, SEG);
    fabricGeo.rotateX(-Math.PI / 2);

    const count = fabricGeo.attributes.position.count;
    const colors = new Float32Array(count * 3);
    fabricGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const fabricMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.45,
      metalness: 0.35,
      wireframe: true,
      transparent: true,
      opacity: 0.88,
    });
    const fabricMesh = new THREE.Mesh(fabricGeo, fabricMat);
    scene.add(fabricMesh);

    // Subtle solid translucent under-surface for depth perception
    const underMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.65,
      metalness: 0.2,
      transparent: true,
      opacity: 0.24,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const underMesh = new THREE.Mesh(fabricGeo, underMat);
    underMesh.position.y = -0.02;
    scene.add(underMesh);

    // Composite Central Singularity / Star Assembly
    const coreGroup = new THREE.Group();
    scene.add(coreGroup);

    const horizonMesh = new THREE.Mesh(
      new THREE.SphereGeometry(1, 32, 24),
      new THREE.MeshStandardMaterial({
        color: 0x020617,
        metalness: 0.9,
        roughness: 0.1,
      }),
    );
    coreGroup.add(horizonMesh);

    const photonRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.5, 0.025, 12, 72),
      new THREE.MeshStandardMaterial({
        color: 0x22d3ee,
        emissive: 0x06b6d4,
        emissiveIntensity: 0.8,
        roughness: 0.2,
      }),
    );
    photonRing.rotation.x = Math.PI / 2;
    coreGroup.add(photonRing);

    const iscoRing = new THREE.Mesh(
      new THREE.TorusGeometry(3.0, 0.018, 10, 96),
      new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        emissive: 0xd97706,
        emissiveIntensity: 0.45,
        roughness: 0.3,
      }),
    );
    iscoRing.rotation.x = Math.PI / 2;
    coreGroup.add(iscoRing);

    // Binary companion bodies (visible in binary mode)
    const binaryGroup = new THREE.Group();
    const massMat = new THREE.MeshStandardMaterial({
      color: 0x020617,
      emissive: 0x0891b2,
      emissiveIntensity: 0.3,
      metalness: 0.85,
      roughness: 0.2,
    });
    const companionA = new THREE.Mesh(new THREE.SphereGeometry(0.45, 24, 24), massMat);
    const companionB = new THREE.Mesh(new THREE.SphereGeometry(0.45, 24, 24), massMat);
    const ringA = new THREE.Mesh(
      new THREE.TorusGeometry(0.68, 0.02, 10, 48),
      new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x06b6d4, emissiveIntensity: 0.7 }),
    );
    ringA.rotation.x = Math.PI / 2;
    companionA.add(ringA);
    const ringB = ringA.clone();
    companionB.add(ringB);
    binaryGroup.add(companionA, companionB);
    scene.add(binaryGroup);

    // Active Geodesic Particles & Trails
    let nextId = 1;
    interface ParticleVisual {
      data: GeodesicParticle;
      mesh: THREE.Mesh;
      line: THREE.Line;
    }
    const visuals: ParticleVisual[] = [];
    const particleGroup = new THREE.Group();
    scene.add(particleGroup);

    const getRs = () => 0.45 + stateRef.current.massSolar * 0.14;

    const spawnInitialParticles = () => {
      // Clear existing
      while (visuals.length > 0) {
        const v = visuals.pop()!;
        particleGroup.remove(v.mesh);
        particleGroup.remove(v.line);
        v.mesh.geometry.dispose();
        (v.mesh.material as THREE.Material).dispose();
        v.line.geometry.dispose();
        (v.line.material as THREE.Material).dispose();
      }
      const rs = getRs();
      if (stateRef.current.mode === 'lensing') {
        // Fan of light rays at different impact parameters
        const bs = [-5.8, -4.4, -3.3, -2.5, 2.5, 3.3, 4.4, 5.8];
        for (const b of bs) {
          addParticle(true, b, 1.0);
        }
      } else if (stateRef.current.mode === 'schwarzschild') {
        addParticle(false, stateRef.current.impactParam, stateRef.current.initialVelocity);
      }
    };

    const addParticle = (isPhoton: boolean, b: number, v0: number) => {
      const rs = getRs();
      const startX = -10.5;
      const startZ = b;
      const r = Math.hypot(startX, startZ);
      const phi = Math.atan2(startZ, startX);

      // Tangential & radial velocity decomposition for incoming along +X
      const speed = isPhoton ? 1.0 : Math.max(0.18, Math.min(0.95, v0));
      const vr = speed * Math.cos(phi);
      const L = -speed * r * Math.sin(phi); // r^2 * dphi/dt = x*vy - y*vx; since vy=0, vx=speed => -z*speed

      const data: GeodesicParticle = {
        id: nextId++,
        r,
        phi,
        vr,
        L,
        isPhoton,
        captured: false,
        escaped: false,
        trail: [{ x: startX, z: startZ }],
      };

      const colorHex = isPhoton ? 0x22d3ee : 0xf59e0b;
      const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(isPhoton ? 0.12 : 0.18, 16, 16),
        new THREE.MeshStandardMaterial({
          color: colorHex,
          emissive: colorHex,
          emissiveIntensity: 0.9,
          roughness: 0.2,
        }),
      );
      const y = flammEmbeddingY(r, rs) + 0.18;
      mesh.position.set(startX, y, startZ);

      const lineGeo = new THREE.BufferGeometry();
      const lineMat = new THREE.LineBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.85,
      });
      const line = new THREE.Line(lineGeo, lineMat);

      particleGroup.add(mesh, line);
      visuals.push({ data, mesh, line });
    };

    const updateFabric = (elapsed: number) => {
      const { mode: curMode } = stateRef.current;
      const rs = getRs();
      const pos = fabricGeo.attributes.position as THREE.BufferAttribute;
      const col = fabricGeo.attributes.color as THREE.BufferAttribute;

      const isBinary = curMode === 'binary';
      coreGroup.visible = !isBinary;
      binaryGroup.visible = isBinary;

      // Scale horizon / rings
      horizonMesh.scale.setScalar(rs);
      photonRing.scale.setScalar(rs);
      iscoRing.scale.setScalar(rs);
      const coreY = flammEmbeddingY(rs, rs);
      coreGroup.position.y = coreY + 0.35;

      const omega = 1.6 + stateRef.current.massSolar * 0.12;
      const sep = 2.1;
      const bx1 = Math.cos(elapsed * omega) * sep;
      const bz1 = Math.sin(elapsed * omega) * sep;
      const bx2 = -bx1;
      const bz2 = -bz1;

      if (isBinary) {
        const y1 = flammEmbeddingY(0.45, rs * 0.55) + 0.35;
        companionA.position.set(bx1, y1 * 0.55, bz1);
        companionB.position.set(bx2, y1 * 0.55, bz2);
      }

      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const z = pos.getZ(i);
        let y = 0;

        if (isBinary) {
          const r1 = Math.hypot(x - bx1, z - bz1);
          const r2 = Math.hypot(x - bx2, z - bz2);
          const rMid = Math.hypot(x, z);
          const phi = Math.atan2(z, x);
          const well1 = -1.6 * (rs / Math.max(0.65, r1));
          const well2 = -1.6 * (rs / Math.max(0.65, r2));
          // Outgoing quadrupole gravitational wave h_+ ~ cos(2(phi - omega*t) - k*r) / sqrt(r)
          const wave =
            rMid > 1.8
              ? (0.28 * rs * Math.cos(2 * (phi - elapsed * omega) - 1.35 * rMid)) /
                Math.sqrt(rMid + 0.5)
              : 0;
          y = Math.max(-4.8, well1 + well2 + wave);
        } else {
          const r = Math.hypot(x, z);
          y = flammEmbeddingY(r, rs);
        }

        pos.setY(i, y);

        // Color ramp: deep well -> cyan/amber glow, flat outer grid -> cool slate
        const depthNorm = Math.min(1, Math.abs(y) / 4.2);
        if (depthNorm < 0.45) {
          const t = depthNorm / 0.45;
          col.setXYZ(i, 0.14 + t * 0.02, 0.24 + t * 0.48, 0.38 + t * 0.52);
        } else {
          const t = (depthNorm - 0.45) / 0.55;
          col.setXYZ(i, 0.16 + t * 0.8, 0.72 - t * 0.12, 0.9 - t * 0.72);
        }
      }
      pos.needsUpdate = true;
      col.needsUpdate = true;
      fabricGeo.computeVertexNormals();
    };

    actionsRef.current = {
      launch: () => {
        const { mode: curMode, impactParam: b, initialVelocity: v } = stateRef.current;
        addParticle(curMode === 'lensing', b, v);
      },
      clear: () => {
        while (visuals.length > 0) {
          const v = visuals.pop()!;
          particleGroup.remove(v.mesh);
          particleGroup.remove(v.line);
          v.mesh.geometry.dispose();
          (v.mesh.material as THREE.Material).dispose();
          v.line.geometry.dispose();
          (v.line.material as THREE.Material).dispose();
        }
      },
      resetCam: () => {
        camera.position.set(0, 12.5, 17.5);
        controls.target.set(0, -0.5, 0);
        controls.update();
      },
      rebuildGrid: () => {
        spawnInitialParticles();
        updateFabric(0);
      },
      setTheme: (dark: boolean) => {
        const hex = dark ? 0x07090e : 0xf1f5f9;
        (scene.background as THREE.Color).setHex(hex);
        if (scene.fog instanceof THREE.FogExp2) scene.fog.color.setHex(hex);
      },
    };

    spawnInitialParticles();
    updateFabric(0);
    if (!isSoftwareGl) renderer.compile(scene, camera);

    let frameId = 0;
    let disposed = false;
    let elapsed = 0;
    let lastTime = performance.now();
    let frameCounter = 0;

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

    const tick = (now: number) => {
      if (disposed) return;
      const dt = Math.min(0.05, Math.max(0.005, (now - lastTime) / 1000));
      lastTime = now;

      const rs = getRs();
      if (stateRef.current.isPlaying) {
        elapsed += dt;
        if (stateRef.current.mode === 'binary') {
          updateFabric(elapsed);
        }
        for (const v of visuals) {
          // Sub-step RK4 for crisp perihelion precession & strong-field bending
          for (let s = 0; s < 3; s++) {
            stepSchwarzschildParticle(v.data, rs, dt * 1.4);
          }
          const px = v.data.r * Math.cos(v.data.phi);
          const pz = v.data.r * Math.sin(v.data.phi);
          const py = flammEmbeddingY(v.data.r, rs) + 0.18;
          v.mesh.position.set(px, py, pz);

          const pts = v.data.trail.map(
            (pt) => new THREE.Vector3(pt.x, flammEmbeddingY(Math.hypot(pt.x, pt.z), rs) + 0.16, pt.z),
          );
          v.line.geometry.setFromPoints(pts);
        }
      }

      if (frameCounter % 10 === 0) {
        let minR = Infinity;
        let capturedCount = 0;
        for (const v of visuals) {
          if (v.data.r < minR) minR = v.data.r;
          if (v.data.captured) capturedCount++;
        }
        const safeR = Number.isFinite(minR) ? minR : rs * 4;
        const dilation = Math.sqrt(Math.max(0.001, 1 - rs / Math.max(rs * 1.01, safeR)));
        telemetryRef.current({
          activeCount: visuals.length,
          capturedCount,
          minR: Number.isFinite(minR) ? minR : 0,
          timeDilation: dilation,
        });
      }
      frameCounter++;

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(() => tick(performance.now()));
      else frameId = requestAnimationFrame(tick);
    };

    if (isSoftwareGl) afterDraw(() => tick(performance.now()));
    else frameId = requestAnimationFrame(tick);

    const onResize = () => {
      if (!container || disposed) return;
      const w = container.clientWidth || 720;
      const h = container.clientHeight || 480;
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
    <div className="relative w-full h-full min-h-[440px] rounded-lg overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-[#07090E]">
      <div ref={mountRef} className="w-full h-full" />
      <div className="pointer-events-none absolute top-3 left-3 flex flex-col gap-1 text-[11px] font-mono text-slate-700 dark:text-slate-300 bg-white/90 dark:bg-slate-950/85 border border-slate-200 dark:border-slate-800 px-2.5 py-1.5 rounded">
        <span className="text-cyan-600 dark:text-cyan-400">Cyan Ring: Photon Sphere (1.5 rₛ) · Photons</span>
        <span className="text-amber-600 dark:text-amber-400">Amber Ring: ISCO (3.0 rₛ) · Massive Orbiters</span>
      </div>
      <div className="pointer-events-none absolute bottom-3 right-3 text-[11px] font-mono text-slate-500 dark:text-slate-400 bg-white/90 dark:bg-slate-950/85 border border-slate-200 dark:border-slate-800 px-2 py-1 rounded">
        Drag to orbit · Scroll to zoom
      </div>
    </div>
  );
}
