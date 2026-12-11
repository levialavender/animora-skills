import * as THREE from 'three';

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

/**
 * Shared vertex deformation sculpting a sphere into an authentic Good Smile Nendoroid / KyoAni
 * 3D chibi head: plump adorable rounded lower-mid cheeks, smooth cranium, gently refined eye plane,
 * and a soft subtle curved chin (never a pointy turnip or rigid billiard ball!).
 * Both the base head and the conforming face-decal cap run through this exact function.
 */
export function deformChibiHeadVertex(v: THREE.Vector3, extraRadialOffset = 0): THREE.Vector3 {
  const r = v.length();
  if (r < 1e-6) return v;
  const nx = v.x / r;
  const ny = v.y / r;
  const nz = v.z / r;

  // Authentic Nendoroid pillowy proportions (soft wider lower-mid oval, gentle height)
  let x = v.x * 1.055;
  let y = v.y * 0.945;
  let z = v.z * 0.965;

  const frontWeight = smoothstep(-0.25, 0.40, nz);
  const sideWeight = Math.abs(nx);

  // Soft plump chibi cheeks centered around lower-mid face (ny ~ -0.28)
  const cheekBand = Math.exp(-Math.pow((ny + 0.28) / 0.36, 2));
  x *= 1 + cheekBand * frontWeight * sideWeight * 0.055;
  z += cheekBand * frontWeight * sideWeight * 0.015;

  // Very gentle soft chin refinement (only slight 5.5% taper so head stays adorably round!)
  const chinMask = smoothstep(-0.42, -0.94, ny);
  x *= 1 - chinMask * 0.055;
  z *= 1 - chinMask * (nz < 0 ? 0.10 : 0.03);
  y -= chinMask * frontWeight * 0.010;

  // Slightly flatter gentle front eye plane so large anime eyes map crisply without distortion
  const facePlane = smoothstep(0.35, 0.96, nz) * Math.exp(-Math.pow((ny + 0.06) / 0.56, 2));
  z -= facePlane * 0.018;

  // Balanced cranium fullness in back
  const backCrown = smoothstep(-0.15, -0.75, nz) * smoothstep(-0.2, 0.55, ny);
  z -= backCrown * 0.014;

  v.set(x, y, z);

  if (extraRadialOffset !== 0) {
    const len = v.length();
    if (len > 1e-6) {
      v.multiplyScalar((len + extraRadialOffset) / len);
    }
  }
  return v;
}

// ============================================================================
// CACHED SINGLETON SCULPTED GEOMETRIES
// ============================================================================
let _headGeom: THREE.BufferGeometry | null = null;
let _faceCapGeom: THREE.BufferGeometry | null = null;
let _noseGeom: THREE.BufferGeometry | null = null;
let _hairCrownGeom: THREE.BufferGeometry | null = null;
let _hairBackShellGeom: THREE.BufferGeometry | null = null;
let _handLeftGeom: THREE.BufferGeometry | null = null;
let _handRightGeom: THREE.BufferGeometry | null = null;
let _necktieGeom: THREE.ExtrudeGeometry | null = null;
let _bowWingGeom: THREE.BufferGeometry | null = null;
let _bowTailGeom: THREE.ExtrudeGeometry | null = null;
let _shoeUpperGeom: THREE.BufferGeometry | null = null;
let _shoeSoleGeom: THREE.BufferGeometry | null = null;
let _collarVGeom: THREE.BufferGeometry | null = null;

const _torsoCache = new Map<string, THREE.BufferGeometry>();
const _skirtCache = new Map<string, THREE.BufferGeometry>();
const _openJacketCache = new Map<string, THREE.BufferGeometry>();
const _hairLockCache = new Map<string, THREE.BufferGeometry>();
const _backCurtainCache = new Map<string, THREE.BufferGeometry>();
const _taperedLimbCache = new Map<string, THREE.BufferGeometry>();

/** Sculpted Nendoroid chibi head with plump soft cheeks & subtle cute jawline */
export function getSculptedChibiHeadGeometry(): THREE.BufferGeometry {
  if (_headGeom) return _headGeom;
  const g = new THREE.SphereGeometry(0.455, 48, 36);
  const pos = g.attributes.position;
  const tmp = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    tmp.fromBufferAttribute(pos, i);
    deformChibiHeadVertex(tmp, 0);
    pos.setXYZ(i, tmp.x, tmp.y, tmp.z);
  }
  g.computeVertexNormals();
  _headGeom = g;
  return g;
}

/** Conforming sculpted face decal cap hugging the exact cheek/chin contour (+0.0085 clearance) */
export function getSculptedFaceCapGeometry(): THREE.BufferGeometry {
  if (_faceCapGeom) return _faceCapGeom;
  const g = new THREE.SphereGeometry(
    0.455,
    40,
    32,
    Math.PI / 2 - 0.78,
    1.56,
    Math.PI / 2 - 0.56,
    1.26
  );
  const pos = g.attributes.position;
  const tmp = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    tmp.fromBufferAttribute(pos, i);
    deformChibiHeadVertex(tmp, 0.0085);
    pos.setXYZ(i, tmp.x, tmp.y, tmp.z);
  }
  g.computeVertexNormals();
  _faceCapGeom = g;
  return g;
}

/** Tiny delicate 3D Nendoroid chibi nose relief (subtle cute bump catching cel light on 3/4 angles) */
export function getChibiNoseGeometry(): THREE.BufferGeometry {
  if (_noseGeom) return _noseGeom;
  const g = new THREE.SphereGeometry(0.019, 14, 12);
  g.scale(0.82, 1.05, 0.78);
  g.computeVertexNormals();
  _noseGeom = g;
  return g;
}

/**
 * Sculpted organic anime hair crown dome — replaces flat bowl-cut hemispheres!
 * Gently wraps upper cranium with plush Nendoroid volume, subtle center parting dimple,
 * and an arched hairline stopping cleanly ABOVE eyebrows so layered curved bangs emerge seamlessly!
 */
export function getSculptedHairCrownGeometry(): THREE.BufferGeometry {
  if (_hairCrownGeom) return _hairCrownGeom;
  const g = new THREE.SphereGeometry(0.455, 48, 32, 0, Math.PI * 2, 0, Math.PI * 0.52);
  const pos = g.attributes.position;
  const tmp = new THREE.Vector3();

  for (let i = 0; i < pos.count; i++) {
    tmp.fromBufferAttribute(pos, i);
    const r = tmp.length();
    const nx = tmp.x / r;
    const ny = tmp.y / r;
    const nz = tmp.z / r;

    deformChibiHeadVertex(tmp, 0);

    const upperPuff = smoothstep(0.0, 0.72, ny);
    const sidePuff = Math.abs(nx) * smoothstep(-0.1, 0.55, ny);
    tmp.x *= 1.088 + sidePuff * 0.036;
    tmp.y *= 1.078 + upperPuff * 0.038;
    tmp.z *= 1.082;

    // Subtle sculpted parting crown dimple right on top center
    const topPart = Math.exp(-Math.pow(nx / 0.14, 2)) * smoothstep(0.84, 0.99, ny);
    tmp.y -= topPart * 0.020;

    // Organic arched forehead hairline sitting cleanly above brows under sculpted bangs
    const frontRim = smoothstep(0.15, 0.85, nz) * (1 - smoothstep(0.08, 0.55, ny));
    const templeArch = Math.cos(nx * Math.PI * 1.15) * 0.5 + 0.5;
    tmp.y += frontRim * (0.072 + templeArch * 0.020);
    tmp.z += frontRim * 0.012;

    tmp.y += 0.030;
    tmp.z -= 0.016;

    pos.setXYZ(i, tmp.x, tmp.y, tmp.z);
  }
  g.computeVertexNormals();
  _hairCrownGeom = g;
  return g;
}

/**
 * Smooth seamless sculpted back-of-head & nape hair shell (castShadow=false).
 */
export function getSculptedHairBackShellGeometry(): THREE.BufferGeometry {
  if (_hairBackShellGeom) return _hairBackShellGeom;
  const g = new THREE.SphereGeometry(
    0.455,
    38,
    26,
    Math.PI * 0.88,
    Math.PI * 1.24,
    0.18,
    Math.PI * 0.72
  );
  const pos = g.attributes.position;
  const tmp = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    tmp.fromBufferAttribute(pos, i);
    const r = tmp.length();
    const ny = tmp.y / r;
    deformChibiHeadVertex(tmp, 0);
    const napeFlare = smoothstep(-0.15, -0.78, ny);
    tmp.x *= 1.10 + napeFlare * 0.035;
    tmp.y *= 1.075;
    tmp.z *= 1.095 + napeFlare * 0.055;
    tmp.y += 0.020;
    tmp.z -= 0.020;
    pos.setXYZ(i, tmp.x, tmp.y, tmp.z);
  }
  g.computeVertexNormals();
  _hairBackShellGeom = g;
  return g;
}

/**
 * CONTINUOUS SCULPTED ANIME BACK-HAIR CURTAIN / MANTLE GEOMETRY
 * Eliminates jagged separated "tentacle strips" in rear-view shots!
 * Builds one lush, cohesive sculpted curved hair sheet wrapping behind the ears & nape
 * with soft vertical strand-sculpting flutes and an organic tapered/scalloped lower hem!
 */
export type BackCurtainVariant = 'shortSpiky' | 'bobInward' | 'shoulderWavy' | 'longFlowing';

export function getBackHairCurtainGeometry(variant: BackCurtainVariant): THREE.BufferGeometry {
  const cached = _backCurtainCache.get(variant);
  if (cached) return cached;

  const uSegs = 44;
  const vSegs = 16;
  const cols = uSegs + 1;
  // Wraps across the back ~215 degrees (theta=PI is straight back -Z; +/-1.88 rad reaches just behind ears!)
  const halfArc = variant === 'shortSpiky' ? 1.72 : 1.84;

  const totalDrop =
    variant === 'shortSpiky'
      ? 0.44
      : variant === 'bobInward'
      ? 0.56
      : variant === 'longFlowing'
      ? 1.08
      : 0.66; // shoulderWavy

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iv = 0; iv <= vSegs; iv++) {
    const v = iv / vSegs; // 0 = upper back crown merge, 1 = bottom hair hem
    for (let iu = 0; iu <= uSegs; iu++) {
      const u = iu / uSegs; // 0..1 across back from left ear to right ear
      const ang = Math.PI + (u - 0.5) * 2 * halfArc;
      const sx = Math.sin(ang);
      const cz = Math.cos(ang); // -1 at dead back center

      // Soft side-edge tapering near ears so curtain blends seamlessly into cheek side-locks
      const edgeMask = Math.sin(u * Math.PI); // 0 at outer ear edges, 1 at center back
      const edgeDrop = 0.72 + 0.28 * Math.pow(edgeMask, 0.45);

      // Gentle scalloped anime hair-lock hem silhouette at bottom
      const lockWaves =
        variant === 'shortSpiky'
          ? Math.sin(u * Math.PI * 11) * 0.042 + Math.cos(u * Math.PI * 6) * 0.022
          : Math.sin(u * Math.PI * 9) * 0.026 + Math.sin(u * Math.PI * 5) * 0.014;
      const hemScallop = smoothstep(0.55, 1.0, v) * lockWaves;

      // Start smoothly tucked INSIDE the crown at y=+0.22 so zero horizontal seam ever appears!
      const yStart = 0.22;
      const y = yStart - v * (totalDrop + 0.08) * edgeDrop + hemScallop;

      // Smooth crown merge (tucks gently inside dome at v=0, emerges seamlessly by v=0.22!)
      const crownTuck = (1 - smoothstep(0.0, 0.24, v)) * 0.055;

      // Radial bell contour matching back-of-head & curving gracefully inward or outward at hem!
      let baseR = 0.520;
      if (variant === 'bobInward') {
        baseR = 0.512 + Math.sin(v * Math.PI * 0.85) * 0.052 - Math.pow(v, 2.2) * 0.068;
      } else if (variant === 'shoulderWavy') {
        baseR = 0.510 + Math.sin(v * Math.PI) * 0.022 + Math.pow(v, 2.4) * 0.082;
      } else if (variant === 'longFlowing') {
        baseR = 0.515 + Math.sin(v * Math.PI * 1.3) * 0.032 + v * 0.072;
      } else {
        baseR = 0.506 - v * 0.028 + Math.pow(v, 2.4) * 0.068;
      }

      // Soft vertical sculpted strand flutes fading smoothly in below crown merge
      const fluteCount = variant === 'shortSpiky' ? 12 : 10;
      const fluteFade = smoothstep(0.12, 0.40, v);
      const flute = Math.cos(u * Math.PI * fluteCount) * (0.008 + v * 0.015) * edgeMask * fluteFade;
      const r = baseR - crownTuck + flute;

      // Ensure hair stays cleanly behind torso (never pokes through chest!)
      const x = sx * r;
      const z = Math.min(-0.04, cz * r * 0.96 - 0.02);

      positions.push(x, y, z);
      uvs.push(u, v);
    }
  }

  for (let iv = 0; iv < vSegs; iv++) {
    for (let iu = 0; iu < uSegs; iu++) {
      const a = iv * cols + iu;
      const b = iv * cols + iu + 1;
      const c = (iv + 1) * cols + iu;
      const d = (iv + 1) * cols + iu + 1;
      // Outward-facing surface triangles (DoubleSide material handles inner glimpse cleanly!)
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  _backCurtainCache.set(variant, geom);
  return geom;
}

/**
 * PARAMETRIC SCULPTED 3D ANIME HAIR STRAND / LOCK GEOMETRY
 * Sweeps a crisp almond-diamond anime hair cross-section along a smooth 3D Catmull-Rom curve.
 */
export function createSculptedHairLockGeometry(
  controlPoints: [number, number, number][],
  maxWidth: number,
  maxThick: number,
  options?: {
    taperRoot?: number;
    peakAt?: number;
    tipSharpness?: number;
    segments?: number;
    radialSegments?: number;
    refCenter?: [number, number, number];
    ridgeSharpness?: number;
  }
): THREE.BufferGeometry {
  const taperRoot = options?.taperRoot ?? 0.58;
  const peakAt = options?.peakAt ?? 0.30;
  const tipSharpness = options?.tipSharpness ?? 1.25;
  const segments = options?.segments ?? 18;
  const radialSegs = options?.radialSegments ?? 8;
  const refCenter = options?.refCenter ?? [0, 0.04, 0];
  const ridgeSharpness = options?.ridgeSharpness ?? 0.78;

  const key = JSON.stringify([
    controlPoints.map((p) => p.map((n) => Math.round(n * 1000))),
    Math.round(maxWidth * 1000),
    Math.round(maxThick * 1000),
    Math.round(taperRoot * 100),
    Math.round(peakAt * 100),
    Math.round(tipSharpness * 100),
    segments,
    radialSegs,
    refCenter.map((n) => Math.round(n * 100)),
  ]);
  const cached = _hairLockCache.get(key);
  if (cached) return cached;

  const vecPoints = controlPoints.map((p) => new THREE.Vector3(p[0], p[1], p[2]));
  const curve = new THREE.CatmullRomCurve3(vecPoints, false, 'centripetal', 0.5);
  const centerVec = new THREE.Vector3(refCenter[0], refCenter[1], refCenter[2]);

  const cols = radialSegs + 1;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const pt = new THREE.Vector3();
  const tangent = new THREE.Vector3();
  const rawOut = new THREE.Vector3();
  const B = new THREE.Vector3();
  const N = new THREE.Vector3();
  const prevB = new THREE.Vector3();
  const fallbackUp = new THREE.Vector3(0, 0, 1);

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    curve.getPoint(t, pt);
    curve.getTangent(t, tangent).normalize();

    rawOut.copy(pt).sub(centerVec);
    if (rawOut.lengthSq() < 1e-5 || Math.abs(rawOut.clone().normalize().dot(tangent)) > 0.96) {
      rawOut.copy(fallbackUp);
      if (Math.abs(rawOut.dot(tangent)) > 0.95) rawOut.set(1, 0, 0);
    }
    rawOut.normalize();

    B.crossVectors(rawOut, tangent);
    if (B.lengthSq() < 1e-6) {
      B.copy(prevB.lengthSq() > 0.1 ? prevB : new THREE.Vector3(1, 0, 0));
    } else {
      B.normalize();
    }
    if (i > 0 && B.dot(prevB) < 0) {
      B.negate();
    }
    prevB.copy(B);
    N.crossVectors(tangent, B).normalize();

    let profile: number;
    if (i === 0) {
      profile = 0.001;
    } else if (i === segments) {
      profile = 0.001;
    } else if (t < peakAt) {
      const k = smoothstep(0.0, peakAt, t);
      profile = taperRoot + (1 - taperRoot) * k;
    } else {
      const k = clamp((t - peakAt) / Math.max(0.001, 1 - peakAt), 0, 1);
      profile = Math.pow(1 - k, tipSharpness);
    }

    const w = maxWidth * profile;
    const th = maxThick * (0.20 + 0.80 * profile);

    for (let j = 0; j <= radialSegs; j++) {
      const frac = j / radialSegs;
      const ang = frac * Math.PI * 2;
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);

      const bx = ca * w;
      const nyShape =
        sa >= 0
          ? Math.pow(sa, ridgeSharpness) * th
          : -Math.pow(-sa, 1.1) * th * 0.48;

      positions.push(
        pt.x + B.x * bx + N.x * nyShape,
        pt.y + B.y * bx + N.y * nyShape,
        pt.z + B.z * bx + N.z * nyShape
      );
      uvs.push(frac, t);
    }
  }

  for (let i = 0; i < segments; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const a = i * cols + j;
      const b = i * cols + j + 1;
      const c = (i + 1) * cols + j;
      const d = (i + 1) * cols + j + 1;
      indices.push(a, b, c);
      indices.push(b, d, c);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  _hairLockCache.set(key, geom);
  return geom;
}

/**
 * SILKY SEAMLESS TAPERED LIMB SEGMENT (Zero "Michelin-Man" joint pinching!)
 * Pure tapered frustum spanning smoothly from y=0 (exact radius = topRadius, tangent to proximal joint sphere!)
 * down to y=-length (exact radius = bottomRadius, tangent to distal joint sphere!).
 * When paired with exact-radius joint spheres at y=0 and y=-length, limbs bend smoothly like one continuous tube!
 */
export function getTaperedLimbGeometry(
  topRadius: number,
  bottomRadius: number,
  length: number
): THREE.BufferGeometry {
  const key = `smooth|${topRadius.toFixed(4)}|${bottomRadius.toFixed(4)}|${length.toFixed(4)}`;
  const cached = _taperedLimbCache.get(key);
  if (cached) return cached;

  // Open-ended smooth tapered cylinder centered along [0 .. -length]
  // Slight organic sleeve/calf softness with ZERO inward pinch at joints!
  const geom = new THREE.CylinderGeometry(topRadius, bottomRadius, length, 20, 4, true);
  geom.translate(0, -length * 0.5, 0);
  geom.computeVertexNormals();
  _taperedLimbCache.set(key, geom);
  return geom;
}

/**
 * Sculpted Nendoroid chibi hand with rounded palm + cute sculpted inner thumb (mirrored cleanly!).
 */
export function getSculptedHandGeometry(side: -1 | 1): THREE.BufferGeometry {
  if (side === -1 && _handLeftGeom) return _handLeftGeom;
  if (side === 1 && _handRightGeom) return _handRightGeom;

  const g = new THREE.SphereGeometry(0.058, 20, 16);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    x *= 0.90;
    y *= 1.10;
    z *= 0.78;

    const fingerCurl = smoothstep(0.0, -0.060, y);
    z += fingerCurl * 0.011;

    const innerDir = -side;
    const thumbX = x * innerDir;
    const thumbMask =
      smoothstep(0.012, 0.048, thumbX) *
      Math.exp(-Math.pow((y - 0.010) / 0.026, 2)) *
      smoothstep(-0.014, 0.032, z);
    x += innerDir * thumbMask * 0.026;
    z += thumbMask * 0.016;
    y -= thumbMask * 0.006;

    pos.setXYZ(i, x, y, z);
  }
  g.computeVertexNormals();
  if (side === -1) _handLeftGeom = g;
  else _handRightGeom = g;
  return g;
}

/**
 * Sculpted anatomical chibi torso shells (fuller tailored lower hem so hip joints stay 100% hidden!).
 */
export type TorsoProfileVariant =
  | 'femaleBlouse'
  | 'maleBlazer'
  | 'winterCoat'
  | 'homeSweater'
  | 'innerShirt';

export function getSculptedTorsoGeometry(variant: TorsoProfileVariant): THREE.BufferGeometry {
  const cached = _torsoCache.get(variant);
  if (cached) return cached;

  let profile: [number, number][];
  let zScale = 0.88;

  if (variant === 'femaleBlouse') {
    profile = [
      [0.0, 0.285],
      [0.095, 0.280],
      [0.165, 0.250],
      [0.194, 0.195],
      [0.190, 0.115],
      [0.175, 0.025],
      [0.186, -0.055],
      [0.208, -0.115],
      [0.0, -0.125],
    ];
    zScale = 0.88;
  } else if (variant === 'winterCoat') {
    profile = [
      [0.0, 0.295],
      [0.115, 0.290],
      [0.198, 0.255],
      [0.218, 0.175],
      [0.226, 0.060],
      [0.246, -0.080],
      [0.278, -0.220],
      [0.292, -0.320],
      [0.280, -0.340],
      [0.0, -0.340],
    ];
    zScale = 0.92;
  } else if (variant === 'homeSweater') {
    profile = [
      [0.0, 0.288],
      [0.105, 0.284],
      [0.188, 0.252],
      [0.208, 0.175],
      [0.212, 0.060],
      [0.224, -0.075],
      [0.238, -0.205],
      [0.232, -0.265],
      [0.206, -0.288],
      [0.0, -0.292],
    ];
    zScale = 0.90;
  } else if (variant === 'innerShirt') {
    profile = [
      [0.0, 0.275],
      [0.10, 0.270],
      [0.168, 0.240],
      [0.180, 0.155],
      [0.180, 0.020],
      [0.192, -0.130],
      [0.204, -0.255],
      [0.0, -0.265],
    ];
    zScale = 0.88;
  } else {
    // maleBlazer — crisp tailored school blazer cleanly clearing hips & thighs!
    profile = [
      [0.0, 0.292],
      [0.110, 0.288],
      [0.194, 0.255],
      [0.210, 0.175],
      [0.212, 0.065],
      [0.224, -0.055],
      [0.248, -0.185],
      [0.260, -0.275],
      [0.248, -0.295],
      [0.0, -0.295],
    ];
    zScale = 0.92;
  }

  // CRITICAL: THREE.LatheGeometry requires points ordered strictly BOTTOM (-Y) -> TOP (+Y) for outward normals!
  const pts = [...profile].reverse().map(([r, y]) => new THREE.Vector2(r, y));
  const geom = new THREE.LatheGeometry(pts, 28);
  geom.scale(1, 1, zScale);
  geom.computeVertexNormals();
  _torsoCache.set(variant, geom);
  return geom;
}

/**
 * TRUE 3D ACCORDION-PLEATED ANIME SKIRT GEOMETRY!
 */
export function getPleatedSkirtGeometry(
  topRadius = 0.188,
  bottomRadius = 0.352,
  height = 0.34,
  pleatCount = 16
): THREE.BufferGeometry {
  const key = `${topRadius.toFixed(3)}|${bottomRadius.toFixed(3)}|${height.toFixed(3)}|${pleatCount}`;
  const cached = _skirtCache.get(key);
  if (cached) return cached;

  const radialSegs = pleatCount * 4;
  const heightSegs = 10;
  const cols = radialSegs + 1;

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iy = 0; iy <= heightSegs; iy++) {
    const v = iy / heightSegs;
    const y = height * 0.5 - v * height;
    const flare = Math.pow(v, 0.88);
    const baseR = topRadius + (bottomRadius - topRadius) * flare;
    const pleatAmp = smoothstep(0.06, 0.95, v) * 0.024;

    for (let ix = 0; ix <= radialSegs; ix++) {
      const u = ix / radialSegs;
      const theta = u * Math.PI * 2;
      const phase = theta * pleatCount;
      const pleatWave = Math.cos(phase) * 0.78 + Math.sin(phase * 2) * 0.22;
      const r = baseR + pleatWave * pleatAmp;
      const x = Math.sin(theta) * r;
      const z = Math.cos(theta) * r * 0.92;
      const yOffset = v > 0.8 ? pleatWave * 0.005 * (v - 0.8) * 5 : 0;

      positions.push(x, y + yOffset, z);
      uvs.push(u, v);
    }
  }

  for (let iy = 0; iy < heightSegs; iy++) {
    for (let ix = 0; ix < radialSegs; ix++) {
      const a = iy * cols + ix;
      const b = iy * cols + ix + 1;
      const c = (iy + 1) * cols + ix;
      const d = (iy + 1) * cols + ix + 1;
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  _skirtCache.set(key, geom);
  return geom;
}

/**
 * Smoothly sculpted curved Open Jacket wrap shell (replaces colliding boxes!).
 */
export function getCurvedOpenJacketGeometry(
  openHalfAngle = 0.44,
  height = 0.58
): THREE.BufferGeometry {
  const key = `${openHalfAngle.toFixed(3)}|${height.toFixed(3)}`;
  const cached = _openJacketCache.get(key);
  if (cached) return cached;

  const arcSegs = 28;
  const heightSegs = 10;
  const wallThick = 0.026;
  const startAngle = openHalfAngle;
  const totalArc = Math.PI * 2 - openHalfAngle * 2;

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const radiusAt = (v: number): number => {
    if (v < 0.14) return 0.178 + (v / 0.14) * 0.038;
    if (v < 0.55) return 0.216 + ((v - 0.14) / 0.41) * 0.014;
    return 0.230 + ((v - 0.55) / 0.45) * 0.036;
  };

  const cols = arcSegs + 1;
  const rows = heightSegs + 1;
  const layerVerts = rows * cols;

  for (let layer = 0; layer < 2; layer++) {
    const rOffset = layer === 0 ? wallThick * 0.5 : -wallThick * 0.5;
    for (let iy = 0; iy <= heightSegs; iy++) {
      const v = iy / heightSegs;
      const y = height * 0.5 - v * height;
      const baseR = radiusAt(v) + rOffset;
      for (let ix = 0; ix <= arcSegs; ix++) {
        const u = ix / arcSegs;
        const theta = startAngle + u * totalArc;
        const x = Math.sin(theta) * baseR;
        const z = Math.cos(theta) * baseR * 0.91;
        positions.push(x, y, z);
        uvs.push(u, v);
      }
    }
  }

  for (let iy = 0; iy < heightSegs; iy++) {
    for (let ix = 0; ix < arcSegs; ix++) {
      const a = iy * cols + ix;
      const b = iy * cols + ix + 1;
      const c = (iy + 1) * cols + ix;
      const d = (iy + 1) * cols + ix + 1;
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }
  for (let iy = 0; iy < heightSegs; iy++) {
    for (let ix = 0; ix < arcSegs; ix++) {
      const a = layerVerts + iy * cols + ix;
      const b = layerVerts + iy * cols + ix + 1;
      const c = layerVerts + (iy + 1) * cols + ix;
      const d = layerVerts + (iy + 1) * cols + ix + 1;
      indices.push(a, b, c);
      indices.push(b, d, c);
    }
  }
  for (let iy = 0; iy < heightSegs; iy++) {
    const o0 = iy * cols;
    const o1 = (iy + 1) * cols;
    const i0 = layerVerts + iy * cols;
    const i1 = layerVerts + (iy + 1) * cols;
    indices.push(o0, i0, o1);
    indices.push(i0, i1, o1);

    const ro0 = iy * cols + arcSegs;
    const ro1 = (iy + 1) * cols + arcSegs;
    const ri0 = layerVerts + iy * cols + arcSegs;
    const ri1 = layerVerts + (iy + 1) * cols + arcSegs;
    indices.push(ro0, ro1, ri0);
    indices.push(ri0, ro1, ri1);
  }
  for (let ix = 0; ix < arcSegs; ix++) {
    const to0 = ix;
    const to1 = ix + 1;
    const ti0 = layerVerts + ix;
    const ti1 = layerVerts + ix + 1;
    indices.push(to0, to1, ti0);
    indices.push(ti0, to1, ti1);

    const bo0 = heightSegs * cols + ix;
    const bo1 = heightSegs * cols + ix + 1;
    const bi0 = layerVerts + heightSegs * cols + ix;
    const bi1 = layerVerts + heightSegs * cols + ix + 1;
    indices.push(bo0, bi0, bo1);
    indices.push(bi0, bi1, bo1);
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  _openJacketCache.set(key, geom);
  return geom;
}

/** Beveled 3D sculpted anime necktie blade */
export function getSculptedNecktieGeometry(): THREE.ExtrudeGeometry {
  if (_necktieGeom) return _necktieGeom;
  const s = new THREE.Shape();
  s.moveTo(-0.017, 0.0);
  s.lineTo(0.017, 0.0);
  s.lineTo(0.028, -0.17);
  s.lineTo(0.0, -0.22);
  s.lineTo(-0.028, -0.17);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, {
    depth: 0.014,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.005,
    bevelSegments: 3,
  });
  g.computeVertexNormals();
  _necktieGeom = g;
  return g;
}

/** Sculpted puffy curved bow wing */
export function getSculptedBowWingGeometry(): THREE.BufferGeometry {
  if (_bowWingGeom) return _bowWingGeom;
  const g = new THREE.SphereGeometry(0.10, 20, 14);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    x += 0.10;
    const u = clamp(x / 0.20, 0, 1);
    const pinch = 0.24 + 0.92 * Math.pow(u, 0.65);
    const archY = Math.sin(u * Math.PI) * 0.016;
    const crease = Math.exp(-Math.pow(y / 0.025, 2)) * u * 0.014;

    x *= 1.15;
    y = y * pinch * 0.85 + archY;
    z = z * (0.36 + 0.24 * u) - crease;

    pos.setXYZ(i, x, y, z);
  }
  g.computeVertexNormals();
  _bowWingGeom = g;
  return g;
}

/** Graceful flared swallowtail ribbon tail */
export function getSculptedBowTailGeometry(): THREE.ExtrudeGeometry {
  if (_bowTailGeom) return _bowTailGeom;
  const s = new THREE.Shape();
  s.moveTo(-0.018, 0);
  s.lineTo(0.018, 0);
  s.lineTo(0.036, -0.165);
  s.lineTo(0.0, -0.135);
  s.lineTo(-0.036, -0.165);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, {
    depth: 0.012,
    bevelEnabled: true,
    bevelThickness: 0.005,
    bevelSize: 0.004,
    bevelSegments: 2,
  });
  g.computeVertexNormals();
  _bowTailGeom = g;
  return g;
}

/** Cute sculpted Nendoroid anime shoe upper */
export function getSculptedShoeUpperGeometry(): THREE.BufferGeometry {
  if (_shoeUpperGeom) return _shoeUpperGeom;
  const g = new THREE.SphereGeometry(0.086, 22, 16);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    x *= 0.95;
    y *= 0.68;
    z *= 1.46;
    z += 0.040;
    const toeMask = smoothstep(0.03, 0.14, z);
    x *= 1 + toeMask * 0.08;
    if (y < -0.046) {
      y = -0.046 + (y + 0.046) * 0.12;
    }
    pos.setXYZ(i, x, y, z);
  }
  g.computeVertexNormals();
  _shoeUpperGeom = g;
  return g;
}

/** Sculpted crisp outsole platform matching the shoe upper footprint */
export function getSculptedShoeSoleGeometry(): THREE.BufferGeometry {
  if (_shoeSoleGeom) return _shoeSoleGeom;
  const s = new THREE.Shape();
  s.moveTo(0, -0.086);
  s.bezierCurveTo(0.074, -0.086, 0.080, -0.015, 0.082, 0.044);
  s.bezierCurveTo(0.092, 0.122, 0.068, 0.172, 0.0, 0.172);
  s.bezierCurveTo(-0.068, 0.172, -0.092, 0.122, -0.082, 0.044);
  s.bezierCurveTo(-0.080, -0.015, -0.074, -0.086, 0, -0.086);
  const g = new THREE.ExtrudeGeometry(s, {
    depth: 0.022,
    bevelEnabled: true,
    bevelThickness: 0.005,
    bevelSize: 0.005,
    bevelSegments: 2,
    curveSegments: 18,
  });
  g.rotateX(Math.PI / 2);
  g.computeVertexNormals();
  _shoeSoleGeom = g;
  return g;
}

/** Sculpted curved V-drape sailor collar shawl (ordered bottom -> top for outward LatheGeometry normals!) */
export function getSailorCollarDrapeGeometry(): THREE.BufferGeometry {
  if (_collarVGeom) return _collarVGeom;
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.210, -0.068),
    new THREE.Vector2(0.232, -0.055),
    new THREE.Vector2(0.228, 0.015),
    new THREE.Vector2(0.195, 0.060),
    new THREE.Vector2(0.115, 0.075),
  ];
  const g = new THREE.LatheGeometry(pts, 28);
  g.scale(1, 1, 0.90);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    let y = pos.getY(i);
    const z = pos.getZ(i);
    const frontCenter = smoothstep(0.06, 0.21, z) * Math.exp(-Math.pow(x / 0.11, 2));
    y -= frontCenter * 0.065;
    pos.setY(i, y);
  }
  g.computeVertexNormals();
  _collarVGeom = g;
  return g;
}
