import { useEffect, useRef, type MutableRefObject } from 'react';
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
import type { Pet3DSyncState } from '../game/types';

interface Pet3DOverlayCanvasProps {
  syncRef: MutableRefObject<Pet3DSyncState>;
  onWebGLStatusChange: (ready: boolean) => void;
}

/**
 * Transparent full-viewport WebGL overlay synced directly from the game loop's
 * mutable Pet3DSyncState ref (zero React re-renders per frame).
 * Uses the exact same 22 anatomical rigs & adaptive Multi-Layer Shell Fur (8 GPU / 3 software)
 * as the Shop turntable preview.
 */
export function Pet3DOverlayCanvas({ syncRef, onWebGLStatusChange }: Pet3DOverlayCanvasProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const statusCbRef = useRef(onWebGLStatusChange);
  statusCbRef.current = onWebGLStatusChange;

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
      statusCbRef.current(false);
      return;
    }

    const dpr = Math.min(window.devicePixelRatio || 1, software ? 1 : 2);
    renderer.setPixelRatio(dpr);
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.pointerEvents = 'none';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmrem.dispose();

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    renderer.setSize(width, height, false);

    // Orthographic camera mapped 1:1 to CSS pixels (Y upward, origin bottom-left)
    const camera = new THREE.OrthographicCamera(0, width, height, 0, -500, 500);
    camera.position.set(0, 0, 200);
    camera.lookAt(0, 0, 0);

    // Matched warm-cool studio rig so Shell Fur & clearcoat glass eyes gleam identically in gameplay
    const hemi = new THREE.HemisphereLight(0xdfeaff, 0xa89888, 1.1);
    scene.add(hemi);
    const key = new THREE.DirectionalLight(0xfff1d6, 2.1);
    key.position.set(180, 260, 290);
    scene.add(key);
    const fill = new THREE.DirectionalLight(0xcde2ff, 0.88);
    fill.position.set(-180, 100, 220);
    scene.add(fill);
    const rim = new THREE.DirectionalLight(0xeef6ff, 1.18);
    rim.position.set(-200, 160, -180);
    scene.add(rim);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    let currentPetId: PetCharacterId | null = null;
    let currentRig: Pet3DRig | null = null;
    let hasShownFirstFrame = false;
    let contextLost = false;
    let viewW = width;
    let viewH = height;

    const ensureRig = (petId: PetCharacterId) => {
      if (currentPetId === petId && currentRig) return;
      if (currentRig) {
        scene.remove(currentRig.group);
        currentRig.dispose();
        currentRig = null;
      }
      const def = getPet3DDef(petId);
      if (!def) {
        currentPetId = null;
        return;
      }
      const rig = buildPet3DRig(def, {
        maxAnisotropy: maxAniso,
        isSoftwareGl: software,
      });
      rig.group.visible = false;
      scene.add(rig.group);
      currentRig = rig;
      currentPetId = petId;
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
      contextLost = true;
      statusCbRef.current(false);
    };
    const onContextRestored = () => {
      contextLost = false;
      statusCbRef.current(true);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const resizeObserver = new ResizeObserver((entries) => {
      if (!renderer || contextLost) return;
      const rect = entries[0]?.contentRect;
      if (!rect || rect.width < 2 || rect.height < 2) return;
      viewW = rect.width;
      viewH = rect.height;
      camera.left = 0;
      camera.right = viewW;
      camera.top = viewH;
      camera.bottom = 0;
      camera.updateProjectionMatrix();
      renderer.setSize(viewW, viewH, false);
    });
    resizeObserver.observe(container);

    statusCbRef.current(true);

    let rafId = 0;
    let timerId = 0;
    let stopped = false;
    let lastMs = performance.now();
    let clearedWhenHidden = false;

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

      const s = syncRef.current;
      let renderedActive = false;

      if (!contextLost && renderer) {
        if (s.active && s.petId) {
          ensureRig(s.petId);
          if (currentRig) {
            clearedWhenHidden = false;
            currentRig.group.visible = true;
            const px = s.screenX;
            const py = viewH - s.screenY;
            const baseScale = (s.pixelSize * 0.88) / currentRig.naturalHeight;
            const swirlFactor = s.flushSwirl > 0 ? Math.max(0.08, 1 - s.flushSwirl * 0.92) : 1;

            currentRig.group.position.set(px, py, 0);
            currentRig.group.scale.set(
              baseScale * s.scaleX * (s.facing < 0 ? -1 : 1) * swirlFactor,
              baseScale * s.scaleY * s.gravityDir * swirlFactor,
              baseScale * swirlFactor
            );
            currentRig.group.rotation.y = s.facing < 0 ? -0.34 : 0.34;
            currentRig.group.rotation.z = s.flushSwirl > 0 ? s.flushSwirl * Math.PI * 6 : 0;

            const speed = Math.abs(s.vx);
            let mode: PetAnimMode = 'idle';
            if (!s.onGround && s.airTime > 0.04) {
              mode = 'jump';
            } else if (speed > 24) {
              mode = 'run';
            }

            const lookX = THREE.MathUtils.clamp((speed / 280) * 0.65, 0, 0.75);
            const lookY = mode === 'jump' ? THREE.MathUtils.clamp(-s.vy / 420, -0.75, 0.75) : 0.1;

            updatePet3DRig(currentRig, {
              mode,
              time: s.time,
              walkDist: s.walkDist,
              speedRatio: Math.min(1.4, speed / 340),
              airTime: s.airTime,
              vy: s.vy,
              dt,
              dead: s.dead,
              lookX,
              lookY,
            });

            renderer.render(scene, camera);
            renderedActive = true;
            if (!hasShownFirstFrame) {
              hasShownFirstFrame = true;
              statusCbRef.current(true);
            }
          }
        } else if (!clearedWhenHidden) {
          if (currentRig) currentRig.group.visible = false;
          renderer.clear();
          clearedWhenHidden = true;
        }
      }

      if (software && renderedActive) {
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
      if (rafId) cancelAnimationFrame(rafId);
      if (timerId) clearTimeout(timerId);
      resizeObserver.disconnect();
      statusCbRef.current(false);
      if (currentRig) {
        scene.remove(currentRig.group);
        currentRig.dispose();
      }
      envTarget.texture.dispose();
      envTarget.dispose();
      if (renderer) {
        renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
        renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
        renderer.dispose();
        if (renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
      }
    };
  }, [syncRef]);

  return (
    <div
      ref={mountRef}
      className="pointer-events-none fixed inset-0 z-[12]"
      aria-hidden="true"
    />
  );
}
