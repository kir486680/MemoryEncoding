import { useMemo } from "react";
import * as THREE from "three";
import { mniToWorld } from "./coords";

// Semi-transparent MNI152 glass-brain shell built from brain.json (verts in MNI mm).
export default function Brain({ mesh }) {
  const geometry = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const verts = new Float32Array(mesh.vertices.length * 3);
    mesh.vertices.forEach((v, i) => {
      const [wx, wy, wz] = mniToWorld(v[0], v[1], v[2]);
      verts[i * 3] = wx;
      verts[i * 3 + 1] = wy;
      verts[i * 3 + 2] = wz;
    });
    g.setAttribute("position", new THREE.BufferAttribute(verts, 3));
    g.setIndex(mesh.faces.flat());
    g.computeVertexNormals();
    return g;
  }, [mesh]);

  return (
    <group>
      {/* solid-ish inner shell for depth cueing */}
      <mesh geometry={geometry}>
        <meshStandardMaterial
          color="#aab4c4"
          transparent
          opacity={0.1}
          roughness={0.9}
          metalness={0.0}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>
      {/* faint wireframe to read the brain's shape */}
      <mesh geometry={geometry}>
        <meshBasicMaterial
          color="#7f8ca3"
          wireframe
          transparent
          opacity={0.06}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}
