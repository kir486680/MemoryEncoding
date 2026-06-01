import { mniToWorld } from "./coords";

// Force-directed spread so neurons that share an electrode-bundle coordinate
// (often many at the exact same x,y,z) are pushed apart to a minimum distance
// and become individually visible/clickable — while a spring keeps each cluster
// anchored near its true anatomical site.
//
// Returns: Map<unitId, [x, y, z]>  (world coords)
export function computeLayout(units, sessionKey, opts = {}) {
  const minDist = opts.minDist ?? 4.2; // mm between neuron centers
  const iters = opts.iters ?? 300;
  const springK = opts.springK ?? 0.05; // pull back toward true site each step

  // deterministic seeded RNG so the layout is stable across re-renders
  let seed = hash(sessionKey);
  const rand = () => {
    seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5;
    return (seed >>> 0) / 4294967295;
  };

  const n = units.length;
  const anchor = new Array(n);
  const pos = new Array(n);
  for (let i = 0; i < n; i++) {
    const u = units[i];
    const a = mniToWorld(u.x, u.y, u.z);
    anchor[i] = a;
    // tiny random initial offset so coincident points have a push direction
    pos[i] = [
      a[0] + (rand() - 0.5) * 1.5,
      a[1] + (rand() - 0.5) * 1.5,
      a[2] + (rand() - 0.5) * 1.5,
    ];
  }

  const min2 = minDist * minDist;
  for (let it = 0; it < iters; it++) {
    let moved = false;
    // pairwise repulsion (n is ~tens to ~100 per session → cheap)
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        let dx = pos[j][0] - pos[i][0];
        let dy = pos[j][1] - pos[i][1];
        let dz = pos[j][2] - pos[i][2];
        let d2 = dx * dx + dy * dy + dz * dz;
        if (d2 >= min2) continue;
        let d = Math.sqrt(d2) || 1e-4;
        if (d < 1e-3) {
          // exactly coincident: jitter apart in a random direction
          dx = rand() - 0.5; dy = rand() - 0.5; dz = rand() - 0.5;
          d = Math.hypot(dx, dy, dz) || 1e-4;
        }
        const push = (minDist - d) / 2;
        const ux = (dx / d) * push, uy = (dy / d) * push, uz = (dz / d) * push;
        pos[i][0] -= ux; pos[i][1] -= uy; pos[i][2] -= uz;
        pos[j][0] += ux; pos[j][1] += uy; pos[j][2] += uz;
        moved = true;
      }
    }
    // spring each point back toward its anatomical anchor
    for (let i = 0; i < n; i++) {
      pos[i][0] += (anchor[i][0] - pos[i][0]) * springK;
      pos[i][1] += (anchor[i][1] - pos[i][1]) * springK;
      pos[i][2] += (anchor[i][2] - pos[i][2]) * springK;
    }
    if (!moved && it > 5) break;
  }

  const out = new Map();
  for (let i = 0; i < n; i++) out.set(units[i].id, pos[i]);
  return out;
}

function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0 || 123456789;
}
