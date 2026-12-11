import * as THREE from 'three';

let _toonGradient: THREE.DataTexture | null = null;
let _contactShadowTex: THREE.CanvasTexture | null = null;
let _softAuraTex: THREE.CanvasTexture | null = null;
let _goldenAuraTex: THREE.CanvasTexture | null = null;
let _blueAuraTex: THREE.CanvasTexture | null = null;
let _sakuraAuraTex: THREE.CanvasTexture | null = null;
let _woodFloorTex: THREE.CanvasTexture | null = null;
let _pastelGridTex: THREE.CanvasTexture | null = null;
let _heartGeom: THREE.ExtrudeGeometry | null = null;

/**
 * 5-step silky smooth-anime toon ramp (scalar data -> default NoColorSpace per threejs-materials r186).
 */
export function getToonGradient(): THREE.DataTexture {
  if (_toonGradient) return _toonGradient;
  const steps = new Uint8Array([116, 162, 206, 238, 255]);
  const tex = new THREE.DataTexture(steps, 5, 1, THREE.RedFormat);
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  _toonGradient = tex;
  return tex;
}

export type AnimeMaterialVariant = 'cloth' | 'skin' | 'hair' | 'accent';

export interface AnimeToonMaterialOptions {
  color: string | THREE.Color;
  ghostTint?: string;
  opacity?: number;
  emissiveColor?: string;
  emissiveIntensity?: number;
  variant?: AnimeMaterialVariant;
  side?: THREE.Side;
  rimStrength?: number;
  hairSheen?: number;
}

/**
 * Studio Nendoroid / Anime Cel-Toon Material (Three.js r186 WebGLRenderer).
 * Enhances MeshToonMaterial via one shared compiled shader program (`animora-anime-toon-v2`) with:
 * - Hue-shifted shadows (rosy peach on skin, cool plum-violet on cloth/hair — never muddy grey!)
 * - Crisp view-space Fresnel studio rim highlight
 * - Glossy anime hair "angel ring" halo highlight band (`variant: 'hair'`)
 * - Soft porcelain subsurface cheek warmth (`variant: 'skin'`)
 */
export function createAnimeToonMaterial(opts: AnimeToonMaterialOptions): THREE.MeshToonMaterial {
  const {
    color: baseColor,
    ghostTint,
    opacity = 1,
    emissiveColor,
    emissiveIntensity = 0,
    variant = 'cloth',
    side = THREE.FrontSide,
    rimStrength,
    hairSheen,
  } = opts;

  const col = baseColor instanceof THREE.Color ? baseColor.clone() : new THREE.Color(baseColor);
  if (ghostTint) {
    col.lerp(new THREE.Color(ghostTint), 0.55);
  }
  const isTransparent = opacity < 0.995 || Boolean(ghostTint);

  // Curated per-variant shading presets
  let shadowTint = new THREE.Color('#C8C0EE'); // cool indigo-violet anime cloth shadow tint
  let shadowStrength = 0.55;
  let rimColor = new THREE.Color('#F5F0FF');
  let defaultRim = 0.22;
  let rimPower = 3.1;
  let defaultSheen = 0.0;
  let sheenColor = new THREE.Color('#FFFFFF');
  let subsurface = 0.0;

  if (variant === 'skin') {
    // Warm rosy-peach shadow tint keeps Nendoroid porcelain faces luminous & alive!
    shadowTint = new THREE.Color('#F5B8A8');
    shadowStrength = 0.72;
    rimColor = new THREE.Color('#FFF5EB');
    defaultRim = 0.16;
    rimPower = 3.4;
    subsurface = 0.055;
  } else if (variant === 'hair') {
    // Deep rich hair shadows + iconic anime glossy angel-ring highlight!
    shadowTint = new THREE.Color('#B5B2E6');
    shadowStrength = 0.50;
    rimColor = col.clone().lerp(new THREE.Color('#FFFFFF'), 0.62);
    defaultRim = 0.30;
    rimPower = 2.8;
    defaultSheen = 0.28;
    sheenColor = col.clone().lerp(new THREE.Color('#FFFFFF'), 0.72);
  } else if (variant === 'accent') {
    // Ribbons, hairpins, gold buttons, shoe uppers — crisp satin pop
    shadowTint = new THREE.Color('#C4BAE8');
    shadowStrength = 0.45;
    rimColor = new THREE.Color('#FFFFFF');
    defaultRim = 0.28;
    rimPower = 2.6;
  }

  const effectiveRim = ghostTint ? 0.35 : (rimStrength ?? defaultRim);
  const effectiveSheen = ghostTint ? 0.12 : (hairSheen ?? defaultSheen);

  const mat = new THREE.MeshToonMaterial({
    color: col,
    gradientMap: getToonGradient(),
    transparent: isTransparent,
    opacity: ghostTint ? opacity * 0.85 : opacity,
    emissive: new THREE.Color(emissiveColor ?? (ghostTint ? ghostTint : '#000000')),
    emissiveIntensity: ghostTint ? 0.28 : emissiveIntensity,
    depthWrite: !isTransparent || opacity > 0.72,
    side,
  });

  mat.customProgramCacheKey = () => 'animora-anime-toon-v2';
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uShadowTint = { value: shadowTint };
    shader.uniforms.uShadowStrength = { value: shadowStrength };
    shader.uniforms.uRimColor = { value: rimColor };
    shader.uniforms.uRimStrength = { value: effectiveRim };
    shader.uniforms.uRimPower = { value: rimPower };
    shader.uniforms.uHairSheen = { value: effectiveSheen };
    shader.uniforms.uHairSheenColor = { value: sheenColor };
    shader.uniforms.uSubsurface = { value: ghostTint ? 0.0 : subsurface };

    shader.vertexShader = 'varying vec3 vAnimeLocalPos;\n' + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      vAnimeLocalPos = position;`
    );

    shader.fragmentShader =
      `varying vec3 vAnimeLocalPos;
      uniform vec3 uShadowTint;
      uniform float uShadowStrength;
      uniform vec3 uRimColor;
      uniform float uRimStrength;
      uniform float uRimPower;
      uniform float uHairSheen;
      uniform vec3 uHairSheenColor;
      uniform float uSubsurface;
      ` + shader.fragmentShader;

    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `{
        vec3 animeV = normalize( vViewPosition );
        vec3 animeN = normalize( normal );
        float animeNdotV = clamp( dot( animeN, animeV ), 0.0, 1.0 );

        float baseLum = max( dot( diffuseColor.rgb, vec3( 0.299, 0.587, 0.114 ) ), 0.001 );
        float litLum = dot( outgoingLight, vec3( 0.299, 0.587, 0.114 ) );
        float lightRatio = litLum / baseLum;
        float shadowMask = clamp( 1.0 - smoothstep( 0.34, 0.90, lightRatio ), 0.0, 1.0 );
        float sceneLightScale = clamp( litLum * 1.45, 0.16, 1.0 );

        // 1. Hue-shifted anime shadow tint (never muddy grey!)
        outgoingLight *= mix( vec3( 1.0 ), uShadowTint, shadowMask * uShadowStrength );

        // 2. Velvety porcelain skin subsurface warmth
        if ( uSubsurface > 0.001 ) {
          float sssBand = pow( clamp( 1.0 - abs( animeNdotV - 0.50 ) * 2.0, 0.0, 1.0 ), 2.2 );
          outgoingLight += vec3( 0.96, 0.56, 0.48 ) * sssBand * uSubsurface * sceneLightScale;
        }

        // 3. Glossy anime hair "angel ring" specular halo with strand breakup
        if ( uHairSheen > 0.001 ) {
          float strandWave = sin( vAnimeLocalPos.x * 19.0 + vAnimeLocalPos.z * 9.0 ) * 0.055;
          float ny = animeN.y + strandWave;
          float angelBand = smoothstep( 0.14, 0.31, ny ) * ( 1.0 - smoothstep( 0.44, 0.64, ny ) );
          float facing = smoothstep( 0.24, 0.70, animeNdotV );
          outgoingLight += uHairSheenColor * angelBand * facing * uHairSheen * sceneLightScale;
        }

        // 4. Studio anime Fresnel rim glow
        if ( uRimStrength > 0.001 ) {
          float rim = pow( 1.0 - animeNdotV, uRimPower );
          float topBias = smoothstep( -0.35, 0.65, animeN.y );
          outgoingLight += uRimColor * rim * topBias * uRimStrength * sceneLightScale;
        }
      }
      #include <opaque_fragment>`
    );
  };

  return mat;
}

/**
 * Cheap radial-gradient contact shadow blob (SRGBColorSpace per threejs-lighting r186).
 */
export function getContactShadowTexture(): THREE.CanvasTexture {
  if (_contactShadowTex) return _contactShadowTex;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(18, 12, 36, 0.52)');
  grad.addColorStop(0.55, 'rgba(18, 12, 36, 0.22)');
  grad.addColorStop(1, 'rgba(18, 12, 36, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  _contactShadowTex = tex;
  return tex;
}

function makeRadialAura(inner: string, mid: string, outer: string): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 10, 128, 128, 126);
  grad.addColorStop(0, inner);
  grad.addColorStop(0.45, mid);
  grad.addColorStop(1, outer);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Soft additive lavender radial glow texture for ethereal character auras (never hard glass bubbles).
 */
export function getSoftAuraTexture(): THREE.CanvasTexture {
  if (!_softAuraTex) {
    _softAuraTex = makeRadialAura(
      'rgba(221, 214, 254, 0.72)',
      'rgba(167, 139, 250, 0.34)',
      'rgba(139, 92, 246, 0)'
    );
  }
  return _softAuraTex;
}

export function getGoldenAuraTexture(): THREE.CanvasTexture {
  if (!_goldenAuraTex) {
    _goldenAuraTex = makeRadialAura(
      'rgba(254, 243, 199, 0.78)',
      'rgba(251, 191, 36, 0.34)',
      'rgba(245, 158, 11, 0)'
    );
  }
  return _goldenAuraTex;
}

export function getBlueAuraTexture(): THREE.CanvasTexture {
  if (!_blueAuraTex) {
    _blueAuraTex = makeRadialAura(
      'rgba(191, 219, 254, 0.68)',
      'rgba(96, 165, 250, 0.30)',
      'rgba(30, 58, 138, 0)'
    );
  }
  return _blueAuraTex;
}

export function getSakuraAuraTexture(): THREE.CanvasTexture {
  if (!_sakuraAuraTex) {
    _sakuraAuraTex = makeRadialAura(
      'rgba(252, 231, 243, 0.76)',
      'rgba(244, 114, 182, 0.32)',
      'rgba(236, 72, 153, 0)'
    );
  }
  return _sakuraAuraTex;
}

/**
 * Repeating warm Japanese school hallway wood plank texture (SRGBColorSpace).
 */
export function getWoodFloorTexture(): THREE.CanvasTexture {
  if (_woodFloorTex) return _woodFloorTex;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#C99E76';
  ctx.fillRect(0, 0, 512, 512);
  const plankH = 64;
  for (let row = 0; row < 8; row++) {
    ctx.fillStyle = row % 2 === 0 ? '#CE9F76' : '#C1926A';
    ctx.fillRect(0, row * plankH, 512, plankH - 2);
    ctx.strokeStyle = 'rgba(110, 68, 38, 0.14)';
    ctx.lineWidth = 2;
    for (let g = 0; g < 3; g++) {
      ctx.beginPath();
      ctx.moveTo(0, row * plankH + 14 + g * 18);
      ctx.bezierCurveTo(
        170,
        row * plankH + 10 + g * 18,
        340,
        row * plankH + 22 + g * 18,
        512,
        row * plankH + 14 + g * 18
      );
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(65, 42, 26, 0.32)';
    ctx.fillRect(0, (row + 1) * plankH - 2, 512, 2);
    const jointX = ((row * 193) % 400) + 56;
    ctx.fillRect(jointX, row * plankH, 2, plankH);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 3);
  tex.needsUpdate = true;
  _woodFloorTex = tex;
  return tex;
}

/**
 * Pastel lavender drafting grid texture for editorial 3D tabletop diagrams.
 */
export function getPastelGridTexture(): THREE.CanvasTexture {
  if (_pastelGridTex) return _pastelGridTex;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#F3EEFF';
  ctx.fillRect(0, 0, 512, 512);
  ctx.strokeStyle = '#DDD6FE';
  ctx.lineWidth = 3;
  for (let i = 0; i <= 512; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  tex.needsUpdate = true;
  _pastelGridTex = tex;
  return tex;
}

/**
 * Custom GLSL Vertical Sky Gradient ShaderMaterial (r186 compliant with tonemapping & colorspace chunks).
 */
export function createSkyGradientMaterial(
  topHex: string,
  midHex: string,
  bottomHex: string
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTop: { value: new THREE.Color(topHex) },
      uMid: { value: new THREE.Color(midHex) },
      uBottom: { value: new THREE.Color(bottomHex) },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = normalize(position);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uTop;
      uniform vec3 uMid;
      uniform vec3 uBottom;
      varying vec3 vWorldPos;
      void main() {
        float h = clamp(vWorldPos.y * 1.15 + 0.25, 0.0, 1.0);
        vec3 col = h < 0.45
          ? mix(uBottom, uMid, smoothstep(0.0, 0.45, h))
          : mix(uMid, uTop, smoothstep(0.45, 1.0, h));
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
}

/**
 * Reusable 3D extruded rounded heart geometry centered on origin.
 */
export function getHeartGeometry(): THREE.ExtrudeGeometry {
  if (_heartGeom) return _heartGeom;
  const s = new THREE.Shape();
  s.moveTo(0, -0.35);
  s.bezierCurveTo(0.05, -0.32, 0.46, -0.02, 0.46, 0.22);
  s.bezierCurveTo(0.46, 0.42, 0.30, 0.54, 0.14, 0.50);
  s.bezierCurveTo(0.05, 0.48, 0.01, 0.40, 0, 0.34);
  s.bezierCurveTo(-0.01, 0.40, -0.05, 0.48, -0.14, 0.50);
  s.bezierCurveTo(-0.30, 0.54, -0.46, 0.42, -0.46, 0.22);
  s.bezierCurveTo(-0.46, -0.02, -0.05, -0.32, 0, -0.35);
  const g = new THREE.ExtrudeGeometry(s, {
    depth: 0.16,
    bevelEnabled: true,
    bevelThickness: 0.07,
    bevelSize: 0.06,
    bevelSegments: 5,
    curveSegments: 24,
  });
  g.center();
  _heartGeom = g;
  return g;
}
