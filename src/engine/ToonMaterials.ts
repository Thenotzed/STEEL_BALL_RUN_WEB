import * as THREE from 'three';

let sharedToonMap: THREE.DataTexture | null = null;
let sharedOutlineMat: THREE.MeshBasicMaterial | null = null;

export function getSharedToonGradientMap(): THREE.DataTexture {
  if (sharedToonMap) return sharedToonMap;

  // 4-band crisp manga shading ramp in RGBAFormat for full WebGL2 compatibility
  const shades = [78, 138, 205, 255];
  const data = new Uint8Array(shades.length * 4);
  for (let i = 0; i < shades.length; i++) {
    const v = shades[i]!;
    data[i * 4] = v;
    data[i * 4 + 1] = v;
    data[i * 4 + 2] = v;
    data[i * 4 + 3] = 255;
  }

  const tex = new THREE.DataTexture(data, shades.length, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;

  sharedToonMap = tex;
  return tex;
}

export function createToonMaterial(
  color: number,
  extra: Partial<THREE.MeshToonMaterialParameters> = {}
): THREE.MeshToonMaterial {
  return new THREE.MeshToonMaterial({
    color,
    gradientMap: getSharedToonGradientMap(),
    ...extra
  });
}

export function getInkOutlineMaterial(): THREE.MeshBasicMaterial {
  if (sharedOutlineMat) return sharedOutlineMat;
  sharedOutlineMat = new THREE.MeshBasicMaterial({
    color: 0x110d17,
    side: THREE.BackSide
  });
  return sharedOutlineMat;
}

export function addInkOutline(mesh: THREE.Mesh, thickness = 1.07): THREE.Mesh {
  const outline = new THREE.Mesh(mesh.geometry, getInkOutlineMaterial());
  outline.scale.setScalar(thickness);
  mesh.add(outline);
  return outline;
}
