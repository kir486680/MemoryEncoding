import { useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { computeLayout } from "./layout";

const tmp = new THREE.Object3D();
const col = new THREE.Color();
const BASE = new THREE.Color("#9fb3c8"); // uniform slate-cyan
const FLASH = new THREE.Color("#eaffff"); // bright cyan-white pulse
const SELECT = new THREE.Color("#ffffff");
const EMPTY = new Float32Array(0);

const PULSE_WIN = 0.18; // s after a spike that the neuron stays lit
const TAU = 0.05; // pulse decay constant (s)

// One sphere per neuron (uniform color). During playback, each neuron pulses
// bright at its spike times for the current trial; the clock lives here.
export default function Electrodes({
  units, sessionKey, psth, selectedId, onSelect, playRef, onTrialWrap,
}) {
  const ref = useRef();
  const [hovered, setHovered] = useState(null);
  const lastTrial = useRef(-1);
  const trialSpikes = useRef(null);

  const placed = useMemo(() => {
    const layout = computeLayout(units, sessionKey);
    lastTrial.current = -1; // force rebuild for new session
    return units.map((u) => ({ u, pos: layout.get(u.id) }));
  }, [units, sessionKey]);

  useFrame((_, delta) => {
    const mesh = ref.current;
    if (!mesh) return;
    const pr = playRef.current;
    const win = psth?.window || [-0.5, 1.5];

    // advance the trial clock
    if (pr.playing && psth && pr.nTrials > 0) {
      pr.t += Math.min(delta, 0.05) * pr.speed;
      if (pr.t > win[1]) {
        const nt = (pr.trial + 1) % pr.nTrials;
        pr.trial = nt;
        pr.t = win[0] + (pr.t - win[1]);
        onTrialWrap && onTrialWrap(nt);
      }
    }

    // (re)build per-neuron spike arrays for the current trial
    if (psth && lastTrial.current !== pr.trial) {
      lastTrial.current = pr.trial;
      trialSpikes.current = units.map((u) => {
        const r = psth.units[String(u.id)]?.raster?.[pr.trial];
        return r ? Float32Array.from(r) : EMPTY;
      });
    }

    const t = pr.t;
    const spikesAll = trialSpikes.current;
    for (let i = 0; i < placed.length; i++) {
      const p = placed[i];
      // pulse intensity = strongest recent spike
      let inten = 0;
      const sp = spikesAll ? spikesAll[i] : null;
      if (sp) {
        for (let k = 0; k < sp.length; k++) {
          const dt = t - sp[k];
          if (sp[k] > t) break; // future spikes
          if (dt <= PULSE_WIN) {
            const v = Math.exp(-dt / TAU);
            if (v > inten) inten = v;
          }
        }
      }
      const sel = p.u.id === selectedId;
      const hov = p.u.id === hovered;
      const baseS = sel ? 1.8 : hov ? 1.55 : 1.3;
      const scale = baseS * (1 + 1.7 * inten);
      tmp.position.set(p.pos[0], p.pos[1], p.pos[2]);
      tmp.scale.setScalar(scale);
      tmp.updateMatrix();
      mesh.setMatrixAt(i, tmp.matrix);

      col.copy(BASE);
      if (sel) col.lerp(SELECT, 0.4);
      if (inten > 0) col.lerp(FLASH, Math.min(1, inten));
      mesh.setColorAt(i, col);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  });

  return (
    <instancedMesh
      ref={ref}
      args={[null, null, placed.length]}
      onPointerMove={(e) => {
        e.stopPropagation();
        setHovered(placed[e.instanceId]?.u.id ?? null);
        document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => {
        setHovered(null);
        document.body.style.cursor = "auto";
      }}
      onClick={(e) => {
        e.stopPropagation();
        const p = placed[e.instanceId];
        if (p) onSelect(p.u);
      }}
    >
      <sphereGeometry args={[1, 16, 16]} />
      <meshStandardMaterial roughness={0.4} metalness={0.1} toneMapped={false} />
    </instancedMesh>
  );
}
