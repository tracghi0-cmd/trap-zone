import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { getPet3DDef, type PetCharacterId } from '../game/pet3dCatalog';
import {
  buildPet3DRig,
  isSoftwareWebGL,
  updatePet3DRig,
  type Pet3DRig,
  type PetAnimMode,
} from '../game/pet3dModels';
import { getPetPortraitStyle } from '../game/petSpriteFallback';

interface Pet3DPreviewCanvasProps {
  petId: PetCharacterId;
  animMode: PetAnimMode;
  className?: string;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(size / 2, size / 2, 6, size / 2, size / 2, size / 2);
    grad.addColorStop(0, 'rgba(20, 26, 36, 0.48)');
    grad.addColorStop(0.5, 'rgba(20, 26, 36, 0.2)');
    grad.addColorStop(1, 'rgba(20, 26, 36, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Single shared WebGLRenderer 360° turntable pedestal for the Shop VIP 3D Pets tab.
 * Features natural warm-cool studio lighting so Shell Fur strands, whiskers, and dark coats
 * read clearly at every rotation angle.
 */
export function Pet3DPreviewCanvas({ petId, animMode, className }: Pet3DPreviewCanvasProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const animModeRef = useRef<PetAnimMode>(animMode);
  const petIdRef = useRef<PetCharacterId>(petId);
  const swapRigRef = useRef<((id: PetCharacterId) => void) | null>(null);
  const [fallbackMode, setFallbackMode] = useState(false);

  useEffect(() => {
    animModeRef.current = animMode;
  }, [animMode]);

  useEffect(() => {
    petIdRef.current = petId;
    swapRigRef.current?.(petId);
  }, [petId]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const software = isSoftwareWebGL();
    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !software,
        alpha: true,
        powerPreference: software ? 'default' : 'high-performance',
        failIfMajorPerformanceCaveat: false,
      });
    } catch {
      setFallbackMode(true);
      return;
    }

    const dpr = Math.min(window.devicePixelRatio || 1, software ? 1 : 2);
    renderer.setPixelRatio(dpr);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.shadowMap.enabled = !software;
    if (!software) {
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    }
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.touchAction = 'none';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmrem.dispose();

    const width = Math.max(180, container.clientWidth);
    const height = Math.max(160, container.clientHeight);
    renderer.setSize(width, height, false);

    const camera = new THREE.PerspectiveCamera(32, width / height, 0.1, 40);
    camera.position.set(2.45, 1.48, 2.65);
    camera.lookAt(0, 0.66, 0);

    // Natural Warm-Cool Studio Lighting Rig (tailored to reveal Shell Fur sheen & dark coats)
    const hemi = new THREE.HemisphereLight(0xdfeaff, 0xa89888, 1.12);
    scene.add(hemi);

    const key = new THREE.DirectionalLight(0xfff1d6, 2.15);
    key.position.set(3.8, 5.4, 4.2);
    if (!software) {
      key.castShadow = true;
      key.shadow.mapSize.set(512, 512);
      key.shadow.camera.near = 1;
      key.shadow.camera.far = 16;
      key.shadow.camera.left = -2.2;
      key.shadow.camera.right = 2.2;
      key.shadow.camera.top = 2.2;
      key.shadow.camera.bottom = -2.2;
      key.shadow.bias = -0.0005;
      key.shadow.normalBias = 0.02;
    }
    scene.add(key);

    // Cool fill side light prevents harsh pitch-black shadows on black coats
    const fill = new THREE.DirectionalLight(0xcde2ff, 0.92);
    fill.position.set(-3.2, 2.0, 2.6);
    scene.add(fill);

    // Crisp back rim light illuminates wispy Shell Fur tips along the 360° silhouette
    const rim = new THREE.DirectionalLight(0xeef6ff, 1.25);
    rim.position.set(-3.0, 3.2, -3.5);
    scene.add(rim);

    // Matte warm-stone photography studio plinth
    const pedestalGeo = new THREE.CylinderGeometry(1.22, 1.36, 0.16, 48);
    const pedestalMat = new THREE.MeshStandardMaterial({
      color: 0xe6e8ec,
      roughness: 0.76,
      metalness: 0.04,
    });
    const pedestal = new THREE.Mesh(pedestalGeo, pedestalMat);
    pedestal.position.y = -0.08;
    pedestal.receiveShadow = true;
    scene.add(pedestal);

    const accentRingGeo = new THREE.TorusGeometry(1.22, 0.018, 10, 56);
    const accentRingMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      roughness: 0.35,
      metalness: 0.45,
    });
    const accentRing = new THREE.Mesh(accentRingGeo, accentRingMat);
    accentRing.rotation.x = Math.PI / 2;
    accentRing.position.y = 0.004;
    scene.add(accentRing);

    // Soft radial contact shadow plane right beneath paws (prevents floating look)
    const shadowTex = createContactShadowTexture();
    const shadowGeo = new THREE.PlaneGeometry(1.75, 1.45);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.72,
    });
    const contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.y = 0.012;
    scene.add(contactShadow);

    const turntable = new THREE.Group();
    scene.add(turntable);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    let currentRig: Pet3DRig | null = null;
    const loadRig = (id: PetCharacterId) => {
      if (currentRig) {
        turntable.remove(currentRig.group);
        currentRig.dispose();
        currentRig = null;
      }
      const def = getPet3DDef(id);
      if (!def) return;
      const rig = buildPet3DRig(def, {
        maxAnisotropy: maxAniso,
        isSoftwareGl: software,
      });
      // Normalize height cleanly so Munchkin & Maine Coon both frame royally
      const fitScale = 1.24 / Math.max(0.85, rig.naturalHeight);
      rig.group.scale.multiplyScalar(fitScale);
      turntable.add(rig.group);
      currentRig = rig;
      accentRingMat.color.set(def.auraColor);
    };

    swapRigRef.current = loadRig;
    loadRig(petIdRef.current);

    if (!software) {
      renderer.compile(scene, camera);
    }

    // Smooth pointer-drag 360° orbit
    let dragging = false;
    let lastPointerX = 0;
    let targetYaw = -0.45;
    let currentYaw = -0.45;

    const onPointerDown = (e: PointerEvent) => {
      dragging = true;
      lastPointerX = e.clientX;
      renderer?.domElement.setPointerCapture(e.pointerId);
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - lastPointerX;
      lastPointerX = e.clientX;
      targetYaw += dx * 0.012;
    };
    const onPointerUp = (e: PointerEvent) => {
      dragging = false;
      try {
        renderer?.domElement.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore if not captured
      }
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointercancel', onPointerUp);

    let contextLost = false;
    const onContextLost = (e: Event) => {
      e.preventDefault();
      contextLost = true;
      setFallbackMode(true);
    };
    const onContextRestored = () => {
      contextLost = false;
      setFallbackMode(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const resizeObserver = new ResizeObserver((entries) => {
      if (!renderer || contextLost) return;
      const rect = entries[0]?.contentRect;
      if (!rect || rect.width < 10 || rect.height < 10) return;
      camera.aspect = rect.width / rect.height;
      camera.updateProjectionMatrix();
      renderer.setSize(rect.width, rect.height, false);
    });
    resizeObserver.observe(container);

    let rafId = 0;
    let timerId = 0;
    let stopped = false;
    let lastMs = performance.now();
    let elapsed = 0;

    const afterDraw = (cb: () => void) => {
      if (!renderer || stopped) return;
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync !== 'function') {
        timerId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (stopped) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          timerId = window.setTimeout(poll, 6);
        } else {
          if (sync) gl.deleteSync(sync);
          timerId = window.setTimeout(cb, 80);
        }
      };
      timerId = window.setTimeout(poll, 6);
    };

    const frame = () => {
      if (stopped) return;
      rafId = 0;
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastMs) * 0.001));
      lastMs = now;
      elapsed += dt;

      if (!contextLost && renderer && currentRig) {
        if (!dragging && !software) {
          targetYaw += dt * 0.4;
        }
        currentYaw = THREE.MathUtils.damp(currentYaw, targetYaw, 10, dt);
        turntable.rotation.y = currentYaw;

        const mode = animModeRef.current;
        const jumpLift = mode === 'jump' ? Math.max(0, Math.sin(elapsed * 4.2)) * 0.4 : 0;
        currentRig.group.position.y = jumpLift;
        contactShadow.scale.setScalar(1 - jumpLift * 0.45);
        shadowMat.opacity = Math.max(0.28, 0.72 - jumpLift * 0.65);

        // Interactive eye tracking: pupils subtly follow viewer camera across 360° orbit
        const camAngle = Math.atan2(camera.position.z, camera.position.x);
        const relYaw = camAngle + currentYaw;
        const lookX = THREE.MathUtils.clamp(Math.sin(relYaw), -1, 1) * 0.85;
        const lookY = mode === 'jump' ? (Math.cos(elapsed * 4.2) > 0 ? 0.38 : -0.22) : Math.sin(elapsed * 0.85) * 0.16;

        updatePet3DRig(currentRig, {
          mode,
          time: elapsed,
          speedRatio: 1,
          vy: mode === 'jump' ? Math.cos(elapsed * 4.2) * -120 : 0,
          dt,
          lookX,
          lookY,
        });

        renderer.render(scene, camera);
      }

      if (software) {
        afterDraw(() => {
          if (!stopped) rafId = requestAnimationFrame(frame);
        });
      } else {
        rafId = requestAnimationFrame(frame);
      }
    };

    rafId = requestAnimationFrame(frame);

    return () => {
      stopped = true;
      swapRigRef.current = null;
      if (rafId) cancelAnimationFrame(rafId);
      if (timerId) clearTimeout(timerId);
      resizeObserver.disconnect();
      if (currentRig) {
        turntable.remove(currentRig.group);
        currentRig.dispose();
      }
      pedestalGeo.dispose();
      pedestalMat.dispose();
      accentRingGeo.dispose();
      accentRingMat.dispose();
      shadowGeo.dispose();
      shadowMat.dispose();
      shadowTex.dispose();
      envTarget.texture.dispose();
      envTarget.dispose();
      if (renderer) {
        renderer.domElement.removeEventListener('pointerdown', onPointerDown);
        renderer.domElement.removeEventListener('pointermove', onPointerMove);
        renderer.domElement.removeEventListener('pointerup', onPointerUp);
        renderer.domElement.removeEventListener('pointercancel', onPointerUp);
        renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
        renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
        renderer.dispose();
        if (renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
      }
    };
  }, []);

  if (fallbackMode) {
    return (
      <div className={`relative flex items-center justify-center overflow-hidden ${className ?? ''}`}>
        <div
          className="h-36 w-36 bg-no-repeat"
          style={getPetPortraitStyle(petId)}
          aria-label="Xem trước thú cưng"
        />
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      className={`relative cursor-grab select-none active:cursor-grabbing ${className ?? ''}`}
      title="Kéo để xoay 360°"
    />
  );
}
