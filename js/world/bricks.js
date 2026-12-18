// The smallest building blocks. Everything in the world is made with these.
import * as THREE from 'three';
import { isFelt } from '../theme.js';
import { mergeGeometries } from '../../vendor/BufferGeometryUtils.js';

/** A soft wool texture: many short fibres on a light base. Colours come from the pieces, the fibres only add fuzz. */
export function feltTexture(size = 256, seed = 3) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const x = c.getContext('2d');
  x.fillStyle = '#ffffff';
  x.fillRect(0, 0, size, size);
  let s = seed;
  const rnd = () => ((s = Math.imul(s ^ (s >>> 15), 2246822519) + 1) >>> 0) / 4294967296;
  for (let i = 0; i < size * 60; i++) {
    const g = rnd() < 0.5 ? 140 + rnd() * 60 : 235 + rnd() * 20;
    x.strokeStyle = `rgba(${g},${g},${g},${0.45 + rnd() * 0.5})`;
    x.lineWidth = size * (0.008 + rnd() * 0.01);
    const px = rnd() * size, py = rnd() * size, a = rnd() * Math.PI * 2, l = size * (0.05 + rnd() * 0.12);
    x.beginPath();
    x.moveTo(px, py);
    x.quadraticCurveTo(px + Math.cos(a + 0.6) * l / 2, py + Math.sin(a + 0.6) * l / 2, px + Math.cos(a) * l, py + Math.sin(a) * l);
    x.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** A box with soft, round edges, like a little piece of felt. */
export function puffyBox(w, h, d, round = 0.3) {
  const g = new THREE.BoxGeometry(w, h, d, 4, 4, 4);
  const r = Math.min(w, h, d) * round;
  const hx = w / 2 - r, hy = h / 2 - r, hz = d / 2 - r;
  const pos = g.attributes.position, nor = g.attributes.normal;
  const p = new THREE.Vector3(), inner = new THREE.Vector3(), n = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    p.fromBufferAttribute(pos, i);
    inner.set(Math.max(-hx, Math.min(hx, p.x)), Math.max(-hy, Math.min(hy, p.y)), Math.max(-hz, Math.min(hz, p.z)));
    n.subVectors(p, inner);
    if (n.lengthSq() < 1e-12) n.fromBufferAttribute(nor, i);
    n.normalize();
    p.copy(inner).addScaledVector(n, r);
    pos.setXYZ(i, p.x, p.y, p.z);
    nor.setXYZ(i, n.x, n.y, n.z);
  }
  return g;
}

export const feltMap = feltTexture();
/** Wool-like material: soft fabric sheen and a fibre bump, so it reads as felt rather than plastic. */
export function feltMaterial(extra = {}) {
  return new THREE.MeshPhysicalMaterial({
    map: feltMap, bumpMap: feltMap, bumpScale: 2, roughness: 1, metalness: 0,
    ...extra,
  });
}
// LEGO: plain plastic colours. Felt: wool texture with a fibre bump.
export const brickMaterial = isFelt ? feltMaterial({ vertexColors: true }) : new THREE.MeshLambertMaterial({ vertexColors: true });
/** Same look, but it darkens during a "My places" search. Landmarks that match the search keep brickMaterial. */
export const dimmableMaterial = brickMaterial.clone();

/**
 * Collects coloured parts, then merges them into ONE geometry (one draw call).
 * y is always the BOTTOM of a part, which makes stacking easy.
 */
export class BrickBuilder {
  parts = [];

  add(geometry, color, matrix) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry;
    if (isFelt) { if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); } // felt needs uv for its wool texture
    else g.deleteAttribute('uv');
    if (matrix) g.applyMatrix4(matrix);
    const c = new THREE.Color(color);
    const count = g.attributes.position.count;
    const colors = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) c.toArray(colors, i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    this.parts.push(g);
    return this;
  }

  /** A brick centred on (x, z), standing on y. */
  box(x, y, z, w, h, d, color) {
    const g = isFelt ? puffyBox(w * 0.97, h * 0.96, d * 0.97) : new THREE.BoxGeometry(w * 0.97, h * 0.96, d * 0.97);
    g.translate(x, y + h / 2, z);
    return this.add(g, color);
  }

  /** A brick with round studs on top. In felt there are no studs: the same soft piece as box(). */
  studded(x, y, z, w, h, d, color) {
    this.box(x, y, z, w, h, d, color);
    if (isFelt) return this;
    const nx = Math.max(1, Math.floor(w)), nz = Math.max(1, Math.floor(d));
    for (let i = 0; i < nx; i++)
      for (let j = 0; j < nz; j++)
        this.cylinder(x - w / 2 + (i + 0.5) * w / nx, y + h, z - d / 2 + (j + 0.5) * d / nz,
          0.28, 0.28, 0.18, color, 8);
    return this;
  }

  cylinder(x, y, z, rTop, rBottom, h, color, sides = 10) {
    const g = new THREE.CylinderGeometry(rTop, rBottom, h, isFelt ? Math.max(sides, 16) : sides);
    g.translate(x, y + h / 2, z);
    return this.add(g, color);
  }

  sphere(x, y, z, r, color) {
    const g = isFelt ? new THREE.SphereGeometry(r, 16, 12) : new THREE.SphereGeometry(r, 10, 8);
    g.translate(x, y, z);
    return this.add(g, color);
  }

  /** A thin bar between two points (for lattice towers and cables). */
  strut(a, b, thickness, color) {
    const from = new THREE.Vector3(...a), to = new THREE.Vector3(...b);
    const dir = to.clone().sub(from);
    const g = isFelt ? puffyBox(thickness, dir.length(), thickness, 0.45) : new THREE.BoxGeometry(thickness, dir.length(), thickness);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
    const m = new THREE.Matrix4().compose(from.add(to).multiplyScalar(0.5), q, new THREE.Vector3(1, 1, 1));
    return this.add(g, color, m);
  }

  geometry() {
    const merged = mergeGeometries(this.parts, false);
    this.parts.forEach(p => p.dispose());
    this.parts = [];
    return merged;
  }

  mesh() {
    const mesh = new THREE.Mesh(this.geometry(), brickMaterial);
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  }
}
