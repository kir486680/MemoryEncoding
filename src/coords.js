// MNI152 is RAS, mm: +x right, +y anterior, +z superior.
// Three.js is y-up. Map MNI -> world so superior is up and the brain faces +z:
//   world.x =  MNI.x  (right)
//   world.y =  MNI.z  (superior -> up)
//   world.z = -MNI.y  (anterior -> toward camera)
export function mniToWorld(x, y, z) {
  return [x, z, -y];
}
