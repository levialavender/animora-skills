import * as THREE from 'three';

export type Expression =
  | 'neutral'
  | 'happy'
  | 'laugh'
  | 'shocked'
  | 'sad'
  | 'teary'
  | 'serious'
  | 'thoughtful'
  | 'gentleSmile'
  | 'closedSmile'
  | 'smirk'
  | 'determined';

const faceCache = new Map<string, THREE.CanvasTexture>();
const LINE_INK = '#23192D';

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0');
  const num = parseInt(full.slice(0, 6), 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function mixHex(hexA: string, hexB: string, t: number): string {
  const [r1, g1, b1] = hexToRgb(hexA);
  const [r2, g2, b2] = hexToRgb(hexB);
  const r = Math.round(r1 + (r2 - r1) * t);
  const g = Math.round(g1 + (g2 - g1) * t);
  const b = Math.round(b1 + (b2 - b1) * t);
  return `rgb(${r}, ${g}, ${b})`;
}

function rgbaHex(hex: string, alpha: number): string {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/**
 * Generates & caches an ultra-crisp 1024x1024 Kyoto-Animation / Nendoroid jewel-eye anime face
 * CanvasTexture (SRGBColorSpace) with clipped almond sclera, multi-layered radiant jewel irises,
 * sculpted tapered eyelashes, double-eyelid creases, hair-matched eyebrows, airbrushed cheek blush,
 * smooth half-blink transitions, and 12 expressions.
 */
export function getFaceTexture(
  eyeColor: string,
  isFemale: boolean,
  expression: Expression,
  blink: boolean | 0 | 1 | 2,
  tearStep: number,
  browColor?: string,
  eyeLookX = 0,
  eyeLookY = 0
): THREE.CanvasTexture {
  const blinkLevel: 0 | 1 | 2 =
    typeof blink === 'boolean' ? (blink ? 2 : 0) : blink;

  const canBlink =
    expression === 'neutral' ||
    expression === 'gentleSmile' ||
    expression === 'thoughtful' ||
    expression === 'serious' ||
    expression === 'smirk' ||
    expression === 'determined';

  const effectiveBlink: 0 | 1 | 2 = canBlink ? blinkLevel : 0;
  const effectiveTear = expression === 'teary' ? tearStep : 0;
  const resolvedBrow = browColor
    ? mixHex(browColor, '#1D1426', 0.32)
    : '#35273F';

  const lx = Math.round(eyeLookX * 10);
  const ly = Math.round(eyeLookY * 10);

  const key = `v2|${eyeColor}|${isFemale ? 'F' : 'M'}|${expression}|${effectiveBlink}|${effectiveTear}|${resolvedBrow}|${lx}|${ly}`;
  const cached = faceCache.get(key);
  if (cached) return cached;

  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  // Subtle translucent forehead hair-cast shadow at top of face cap
  const topShadow = ctx.createLinearGradient(0, 120, 0, 390);
  topShadow.addColorStop(0, 'rgba(92, 68, 120, 0.16)');
  topShadow.addColorStop(0.55, 'rgba(92, 68, 120, 0.05)');
  topShadow.addColorStop(1, 'rgba(92, 68, 120, 0)');
  ctx.fillStyle = topShadow;
  ctx.fillRect(0, 120, size, 270);

  ctx.save();
  // Golden Nendoroid chibi facial proportion: large expressive eyes centered nicely on lower-mid face!
  ctx.translate(512, 586);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const eyeDark = mixHex(eyeColor, '#160E24', 0.62);
  const eyeDeep = mixHex(eyeColor, '#1E1533', 0.34);
  const eyeGlow = mixHex(eyeColor, '#FFF8E8', 0.56);
  const eyeBright = mixHex(eyeColor, '#FFFFFF', 0.78);
  const lashInk = isFemale ? '#24182E' : '#1E1628';

  const EYE_X = isFemale ? 196 : 190;
  const EYE_Y = -6;

  // ============================================================================
  // SOFT AIRBRUSHED ANIME CHEEK BLUSH + PORCELAIN SHINE
  // ============================================================================
  const drawBlush = (alpha = 0.72, showShine = true) => {
    ctx.save();
    ctx.globalAlpha = alpha;
    for (const side of [-1, 1] as const) {
      const bx = side * 246;
      const by = 114;

      // Wide warm peach-rose cheek airbrush
      ctx.save();
      ctx.translate(bx, by);
      ctx.scale(1.38, 0.72);
      const grad = ctx.createRadialGradient(0, 0, 8, 0, 0, 96);
      grad.addColorStop(0, 'rgba(249, 132, 162, 0.64)');
      grad.addColorStop(0.55, 'rgba(251, 152, 174, 0.28)');
      grad.addColorStop(1, 'rgba(251, 152, 174, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, 96, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Ultra-delicate anime cheek blush strokes (subtle pastel rose, never harsh neon)
      ctx.strokeStyle = 'rgba(236, 98, 138, 0.34)';
      ctx.lineWidth = 6.5;
      for (const dx of [-28, 0, 28]) {
        ctx.beginPath();
        ctx.moveTo(bx + dx - 11, by + 15);
        ctx.lineTo(bx + dx + 11, by - 13);
        ctx.stroke();
      }

      // Tiny glossy Nendoroid porcelain highlight dot on upper cheek
      if (showShine) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.52)';
        ctx.beginPath();
        ctx.ellipse(bx + side * 24, by - 18, 12, 6.5, side * -0.25, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  };

  // ============================================================================
  // DELICATE NOSE UNDERSIDE SHADOW (pairs with subtle 3D sculpted nose relief!)
  // ============================================================================
  const drawNoseAccent = () => {
    ctx.fillStyle = 'rgba(182, 108, 88, 0.36)';
    ctx.beginPath();
    ctx.ellipse(0, 82, 9, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Subtle tiny highlight pinpoint on nose tip
    ctx.fillStyle = 'rgba(255, 255, 255, 0.48)';
    ctx.beginPath();
    ctx.ellipse(-2, 74, 5, 3.5, -0.2, 0, Math.PI * 2);
    ctx.fill();
  };

  // ============================================================================
  // TAPERED HAIR-MATCHED ANIME EYEBROWS
  // ============================================================================
  const drawBrows = (
    style: 'gentle' | 'happy' | 'sad' | 'serious' | 'shocked' | 'thoughtful' | 'determined'
  ) => {
    ctx.save();
    ctx.fillStyle = resolvedBrow;
    ctx.strokeStyle = resolvedBrow;

    for (const side of [-1, 1] as const) {
      ctx.save();
      ctx.scale(side, 1); // Mirror cleanly so +X is outer side, 0 is nose bridge!

      let x0 = 96;
      let y0 = -168;
      let cx = 188;
      let cy = -194;
      let x1 = 278;
      let y1 = -162;
      let thickness = isFemale ? 11 : 16;

      if (style === 'happy') {
        y0 = -182;
        cy = -212;
        y1 = -176;
      } else if (style === 'sad') {
        x0 = 98;
        y0 = -196;
        cx = 188;
        cy = -174;
        x1 = 282;
        y1 = -142;
        thickness = isFemale ? 10 : 14;
      } else if (style === 'serious') {
        x0 = 96;
        y0 = -140;
        cx = 186;
        cy = -162;
        x1 = 282;
        y1 = -188;
        thickness = isFemale ? 12 : 17;
      } else if (style === 'determined') {
        x0 = 92;
        y0 = -132;
        cx = 184;
        cy = -166;
        x1 = 284;
        y1 = -196;
        thickness = isFemale ? 13 : 18;
      } else if (style === 'shocked') {
        x0 = 104;
        y0 = -196;
        cx = 188;
        cy = -242;
        x1 = 274;
        y1 = -192;
      } else if (style === 'thoughtful') {
        y0 = side === -1 ? -168 : -184;
        cy = side === -1 ? -194 : -204;
        y1 = side === -1 ? -160 : -174;
      }

      // Tapered calligraphic eyebrow shape (fuller inner-mid, crisp tapered outer tail)
      ctx.beginPath();
      ctx.moveTo(x0, y0 - thickness * 0.48);
      ctx.quadraticCurveTo(cx, cy - thickness * 0.62, x1, y1);
      ctx.quadraticCurveTo(cx, cy + thickness * 0.45, x0, y0 + thickness * 0.48);
      ctx.quadraticCurveTo(x0 - 10, y0, x0, y0 - thickness * 0.48);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  };

  // ============================================================================
  // KYOTO-ANIMATION / NENDOROID RADIANT JEWEL EYES
  // ============================================================================
  const drawOpenEyes = (
    offsetX = 0,
    offsetY = 0,
    options?: {
      halfClosed?: boolean;
      watery?: boolean;
      narrowed?: boolean;
      sparkleBoost?: boolean;
    }
  ) => {
    const px = offsetX + eyeLookX * 22;
    const py = offsetY + eyeLookY * 18;

    // Closed blink state
    if (effectiveBlink === 2) {
      for (const side of [-1, 1] as const) {
        ctx.save();
        ctx.translate(side * EYE_X, EYE_Y + 26);
        ctx.scale(side, 1);
        ctx.strokeStyle = lashInk;
        ctx.lineWidth = isFemale ? 18 : 15;
        ctx.beginPath();
        ctx.moveTo(-98, -14);
        ctx.quadraticCurveTo(0, 28, 102, -16);
        ctx.stroke();
        if (isFemale) {
          // Cute outer downward-swept closed lash wing
          ctx.lineWidth = 10;
          ctx.beginPath();
          ctx.moveTo(88, -10);
          ctx.quadraticCurveTo(114, -4, 122, -20);
          ctx.stroke();
        }
        ctx.restore();
      }
      return;
    }

    const isHalf = effectiveBlink === 1 || options?.halfClosed;
    const eyeW = isFemale ? 128 : 116;
    const eyeH = isFemale
      ? isHalf
        ? 64
        : 144
      : isHalf
      ? 56
      : options?.narrowed
      ? 106
      : 124;

    for (const side of [-1, 1] as const) {
      ctx.save();
      ctx.translate(side * EYE_X, EYE_Y);

      // Build sculpted anime almond eye opening contour in mirrored local coords
      // Note: +X is outer temple, -X is inner nose corner when mirrored via `dir = side`
      const dir = side;
      const buildEyePath = () => {
        ctx.beginPath();
        ctx.moveTo(-dir * (eyeW * 0.96), eyeH * 0.06);
        // Sweeping upper lid arch (higher outer-mid arch for expressive anime charm)
        ctx.bezierCurveTo(
          -dir * (eyeW * 0.65),
          -eyeH * 0.96,
          dir * (eyeW * 0.52),
          -eyeH * 1.04,
          dir * (eyeW * 1.0),
          -eyeH * 0.08
        );
        // Gentle lower lid contour
        ctx.bezierCurveTo(
          dir * (eyeW * 0.72),
          eyeH * 0.88,
          -dir * (eyeW * 0.56),
          eyeH * 0.86,
          -dir * (eyeW * 0.96),
          eyeH * 0.06
        );
        ctx.closePath();
      };

      // 1. Clipped eyeball interior (sclera + eyelid cast shadow + jewel iris + catchlights)
      ctx.save();
      buildEyePath();
      ctx.clip();

      // Warm luminous ivory sclera
      ctx.fillStyle = '#FFFDFD';
      ctx.fillRect(-eyeW * 1.3, -eyeH * 1.3, eyeW * 2.6, eyeH * 2.6);

      // Soft upper sclera shadow cast by upper lashes
      const scleraShadow = ctx.createLinearGradient(0, -eyeH, 0, -eyeH * 0.15);
      scleraShadow.addColorStop(0, 'rgba(104, 90, 144, 0.34)');
      scleraShadow.addColorStop(0.65, 'rgba(128, 114, 168, 0.14)');
      scleraShadow.addColorStop(1, 'rgba(128, 114, 168, 0)');
      ctx.fillStyle = scleraShadow;
      ctx.fillRect(-eyeW * 1.3, -eyeH * 1.2, eyeW * 2.6, eyeH * 1.2);

      // Iris dimensions & position (lush big Nendoroid jewel irises!)
      const irisRx = isFemale ? 92 : 82;
      const irisRy = isFemale ? 116 : 98;
      const ix = px;
      const iy = py + (isHalf ? 8 : 6);

      // Base jewel iris vertical gradient (deep dark upper -> vibrant core -> warm glowing lower)
      const irisGrad = ctx.createLinearGradient(ix, iy - irisRy, ix, iy + irisRy);
      irisGrad.addColorStop(0.0, eyeDark);
      irisGrad.addColorStop(0.28, eyeDeep);
      irisGrad.addColorStop(0.56, eyeColor);
      irisGrad.addColorStop(0.84, eyeGlow);
      irisGrad.addColorStop(1.0, eyeBright);

      ctx.fillStyle = irisGrad;
      ctx.beginPath();
      ctx.ellipse(ix, iy, irisRx, irisRy, 0, 0, Math.PI * 2);
      ctx.fill();

      // Subtle inner radial iris shimmer rays
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(ix, iy, irisRx - 4, irisRy - 4, 0, 0, Math.PI * 2);
      ctx.clip();

      // Luminous glowing lower U-crescent bounce light (iconic KyoAni / Genshin jewel-eye shine!)
      const crescentGrad = ctx.createRadialGradient(
        ix,
        iy + irisRy * 0.46,
        8,
        ix,
        iy + irisRy * 0.42,
        irisRx * 0.86
      );
      crescentGrad.addColorStop(0, rgbaHex(eyeBright, 0.92));
      crescentGrad.addColorStop(0.58, rgbaHex(eyeGlow, 0.62));
      crescentGrad.addColorStop(1, rgbaHex(eyeColor, 0));
      ctx.fillStyle = crescentGrad;
      ctx.beginPath();
      ctx.ellipse(ix, iy + irisRy * 0.46, irisRx * 0.78, irisRy * 0.46, 0, 0, Math.PI * 2);
      ctx.fill();

      // Delicate upper iris depth shadow arc
      const upperIrisShadow = ctx.createLinearGradient(ix, iy - irisRy, ix, iy - irisRy * 0.12);
      upperIrisShadow.addColorStop(0, 'rgba(18, 12, 34, 0.68)');
      upperIrisShadow.addColorStop(0.65, 'rgba(18, 12, 34, 0.24)');
      upperIrisShadow.addColorStop(1, 'rgba(18, 12, 34, 0)');
      ctx.fillStyle = upperIrisShadow;
      ctx.fillRect(ix - irisRx - 6, iy - irisRy - 6, irisRx * 2 + 12, irisRy * 1.1);

      // Subtle radial sparkle facets around the iris ring
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
      ctx.lineWidth = 4;
      for (let a = 0; a < 12; a++) {
        const ang = (a / 12) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(ix + Math.cos(ang) * irisRx * 0.42, iy + Math.sin(ang) * irisRy * 0.42);
        ctx.lineTo(ix + Math.cos(ang) * irisRx * 0.86, iy + Math.sin(ang) * irisRy * 0.86);
        ctx.stroke();
      }

      // Rich deep pupil with soft colored inner ring
      ctx.fillStyle = eyeDark;
      ctx.beginPath();
      ctx.ellipse(ix, iy - 4, irisRx * 0.46, irisRy * 0.45, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#181024';
      ctx.beginPath();
      ctx.ellipse(ix, iy - 5, irisRx * 0.34, irisRy * 0.34, 0, 0, Math.PI * 2);
      ctx.fill();

      // Tiny inner glowing reflection crescent right under pupil
      ctx.strokeStyle = rgbaHex(eyeBright, 0.72);
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(ix, iy + 6, irisRx * 0.46, 0.28 * Math.PI, 0.72 * Math.PI);
      ctx.stroke();

      ctx.restore(); // End iris clip

      // Crisp dark-tinted iris outer rim
      ctx.strokeStyle = eyeDark;
      ctx.lineWidth = isFemale ? 8 : 7;
      ctx.beginPath();
      ctx.ellipse(ix, iy, irisRx, irisRy, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Watery shimmering tear pool along lower rim (for teary / emotional eyes)
      if (options?.watery) {
        const tearGrad = ctx.createLinearGradient(0, eyeH * 0.25, 0, eyeH * 0.95);
        tearGrad.addColorStop(0, 'rgba(186, 230, 253, 0.15)');
        tearGrad.addColorStop(0.55, 'rgba(147, 197, 253, 0.76)');
        tearGrad.addColorStop(1, 'rgba(224, 242, 254, 0.95)');
        ctx.fillStyle = tearGrad;
        ctx.beginPath();
        ctx.ellipse(0, eyeH * 0.68, eyeW * 0.92, eyeH * 0.36, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // TRIPLE CRISP SPECULAR CATCHLIGHTS (always keep light direction consistent top-left!)
      ctx.fillStyle = '#FFFFFF';
      // 1. Primary glossy top-left catchlight
      ctx.beginPath();
      ctx.ellipse(
        ix - irisRx * 0.42,
        iy - irisRy * 0.42,
        isFemale ? 27 : 22,
        isFemale ? 31 : 24,
        -0.32,
        0,
        Math.PI * 2
      );
      ctx.fill();

      // 2. Secondary glowing catchlight dot at lower-right
      ctx.beginPath();
      ctx.arc(
        ix + irisRx * 0.38,
        iy + irisRy * 0.36,
        isFemale ? 14 : 11,
        0,
        Math.PI * 2
      );
      ctx.fill();

      // 3. Micro upper-right sparkle pinprick
      ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
      ctx.beginPath();
      ctx.arc(
        ix + irisRx * 0.46,
        iy - irisRy * 0.22,
        options?.sparkleBoost ? 10 : 7,
        0,
        Math.PI * 2
      );
      ctx.fill();

      ctx.restore(); // End eyeball clip

      // 2. SCULPTED TAPERED UPPER EYELASH RIBBON (drawn cleanly outside clip!)
      const lashThick = isFemale ? 26 : 19;
      ctx.fillStyle = lashInk;
      ctx.beginPath();
      ctx.moveTo(-dir * (eyeW * 0.99), eyeH * 0.08);
      ctx.bezierCurveTo(
        -dir * (eyeW * 0.68),
        -eyeH * 1.06 - lashThick,
        dir * (eyeW * 0.56),
        -eyeH * 1.14 - lashThick * 1.08,
        dir * (eyeW * 1.14),
        -eyeH * 0.18
      );
      // Graceful outer eyelash flick wing
      ctx.quadraticCurveTo(
        dir * (eyeW * 1.04),
        -eyeH * 0.02,
        dir * (eyeW * 0.96),
        eyeH * 0.05
      );
      ctx.bezierCurveTo(
        dir * (eyeW * 0.50),
        -eyeH * 0.90,
        -dir * (eyeW * 0.60),
        -eyeH * 0.84,
        -dir * (eyeW * 0.94),
        eyeH * 0.14
      );
      ctx.closePath();
      ctx.fill();

      // Delicate upper-lash warm color accent line (female signature anime polish!)
      if (isFemale) {
        ctx.strokeStyle = mixHex(eyeColor, '#F472B6', 0.38);
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(-dir * (eyeW * 0.42), -eyeH * 0.78);
        ctx.quadraticCurveTo(dir * (eyeW * 0.10), -eyeH * 0.98, dir * (eyeW * 0.70), -eyeH * 0.56);
        ctx.stroke();

        // Two petite outer corner eyelash flicks
        ctx.strokeStyle = lashInk;
        ctx.lineWidth = 8.5;
        ctx.beginPath();
        ctx.moveTo(dir * (eyeW * 0.94), -eyeH * 0.26);
        ctx.quadraticCurveTo(dir * (eyeW * 1.18), -eyeH * 0.34, dir * (eyeW * 1.24), -eyeH * 0.48);
        ctx.stroke();

        ctx.lineWidth = 6.5;
        ctx.beginPath();
        ctx.moveTo(dir * (eyeW * 0.96), -eyeH * 0.04);
        ctx.quadraticCurveTo(dir * (eyeW * 1.14), -eyeH * 0.06, dir * (eyeW * 1.19), -eyeH * 0.18);
        ctx.stroke();
      }

      // Delicate lower eyelid rim stroke (subtle soft corner, never heavy black raccoon ring!)
      ctx.strokeStyle = rgbaHex(lashInk, isFemale ? 0.58 : 0.68);
      ctx.lineWidth = isFemale ? 7 : 6.5;
      ctx.beginPath();
      ctx.moveTo(-dir * (eyeW * 0.46), eyeH * 0.68);
      ctx.quadraticCurveTo(dir * (eyeW * 0.12), eyeH * 0.84, dir * (eyeW * 0.74), eyeH * 0.46);
      ctx.stroke();

      // Subtle double-eyelid crease line floating gracefully above upper lash
      ctx.strokeStyle = 'rgba(138, 92, 86, 0.42)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(-dir * (eyeW * 0.64), -eyeH * 0.96);
      ctx.quadraticCurveTo(
        dir * (eyeW * 0.08),
        -eyeH * 1.28 - (isFemale ? 18 : 12),
        dir * (eyeW * 0.78),
        -eyeH * 0.84
      );
      ctx.stroke();

      ctx.restore();
    }
  };

  // ============================================================================
  // EXPRESSIVE ANIME MOUTHS
  // ============================================================================
  const drawCuteSmile = (width = 58, depth = 34, yPos = 160) => {
    ctx.strokeStyle = LINE_INK;
    ctx.lineWidth = 11.5;
    ctx.beginPath();
    ctx.moveTo(-width, yPos);
    ctx.quadraticCurveTo(0, yPos + depth, width, yPos);
    ctx.stroke();
    // Tiny soft lower-lip shadow tint underneath smile
    ctx.fillStyle = 'rgba(226, 128, 122, 0.28)';
    ctx.beginPath();
    ctx.ellipse(0, yPos + depth * 0.74, width * 0.36, 7, 0, 0, Math.PI * 2);
    ctx.fill();
  };

  const drawOpenLaughMouth = (yPos = 154) => {
    const traceMouth = () => {
      ctx.beginPath();
      ctx.moveTo(-78, yPos);
      ctx.quadraticCurveTo(0, yPos + 14, 78, yPos);
      ctx.bezierCurveTo(72, yPos + 110, -72, yPos + 110, -78, yPos);
      ctx.closePath();
    };

    ctx.save();
    traceMouth();

    // Rich warm coral-crimson mouth interior
    const mouthGrad = ctx.createLinearGradient(0, yPos, 0, yPos + 104);
    mouthGrad.addColorStop(0, '#9E2A48');
    mouthGrad.addColorStop(0.55, '#CF4A68');
    mouthGrad.addColorStop(1, '#F27D95');
    ctx.fillStyle = mouthGrad;
    ctx.fill();

    // Clip interior for crisp upper teeth + cute curved pink tongue
    ctx.save();
    ctx.clip();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(-74, yPos - 2);
    ctx.lineTo(74, yPos - 2);
    ctx.quadraticCurveTo(0, yPos + 26, -74, yPos - 2);
    ctx.fill();

    ctx.fillStyle = '#FB8EA6';
    ctx.beginPath();
    ctx.ellipse(0, yPos + 92, 60, 44, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Re-trace mouth contour cleanly so stroke hugs ONLY the outer mouth (never the tongue!)
    traceMouth();
    ctx.strokeStyle = LINE_INK;
    ctx.lineWidth = 11;
    ctx.stroke();
    ctx.restore();
  };

  const drawSadMouth = (yPos = 178, tremble = false) => {
    ctx.strokeStyle = LINE_INK;
    ctx.lineWidth = 11;
    ctx.beginPath();
    if (tremble) {
      ctx.moveTo(-50, yPos + 10);
      ctx.bezierCurveTo(-22, yPos - 22, 22, yPos - 22, 50, yPos + 10);
    } else {
      ctx.moveTo(-48, yPos + 6);
      ctx.quadraticCurveTo(0, yPos - 24, 48, yPos + 6);
    }
    ctx.stroke();
  };

  // ============================================================================
  // EXPRESSION COMPOSITOR (12 EXPRESSIONS)
  // ============================================================================
  switch (expression) {
    case 'happy':
      drawBlush(0.84, true);
      drawBrows('happy');
      for (const side of [-1, 1] as const) {
        ctx.save();
        ctx.translate(side * EYE_X, EYE_Y + 26);
        ctx.scale(side, 1);
        ctx.strokeStyle = lashInk;
        ctx.lineWidth = isFemale ? 22 : 18;
        ctx.beginPath();
        ctx.moveTo(-98, 6);
        ctx.quadraticCurveTo(0, -106, 102, 8);
        ctx.stroke();
        if (isFemale) {
          ctx.lineWidth = 10;
          ctx.beginPath();
          ctx.moveTo(88, -6);
          ctx.quadraticCurveTo(116, -24, 122, -40);
          ctx.stroke();
        }
        ctx.restore();
      }
      drawNoseAccent();
      drawCuteSmile(66, 52, 152);
      break;

    case 'laugh':
      drawBlush(0.92, true);
      drawBrows('happy');
      for (const side of [-1, 1] as const) {
        ctx.save();
        ctx.translate(side * EYE_X, EYE_Y + 26);
        ctx.scale(side, 1);
        ctx.strokeStyle = lashInk;
        ctx.lineWidth = isFemale ? 22 : 18;
        ctx.beginPath();
        ctx.moveTo(-100, 10);
        ctx.quadraticCurveTo(0, -110, 104, 10);
        ctx.stroke();
        if (isFemale) {
          ctx.lineWidth = 10;
          ctx.beginPath();
          ctx.moveTo(90, -4);
          ctx.quadraticCurveTo(118, -24, 124, -40);
          ctx.stroke();
        }
        ctx.restore();
      }
      drawNoseAccent();
      drawOpenLaughMouth(146);
      break;

    case 'closedSmile':
      drawBlush(0.78, true);
      drawBrows('gentle');
      for (const side of [-1, 1] as const) {
        ctx.save();
        ctx.translate(side * EYE_X, EYE_Y + 22);
        ctx.scale(side, 1);
        ctx.strokeStyle = lashInk;
        ctx.lineWidth = isFemale ? 20 : 17;
        ctx.beginPath();
        ctx.moveTo(-96, -16);
        ctx.quadraticCurveTo(0, 52, 100, -18);
        ctx.stroke();
        if (isFemale) {
          ctx.lineWidth = 9;
          ctx.beginPath();
          ctx.moveTo(88, -10);
          ctx.quadraticCurveTo(114, -4, 120, -20);
          ctx.stroke();
        }
        ctx.restore();
      }
      drawNoseAccent();
      drawCuteSmile(58, 42, 156);
      break;

    case 'shocked':
      drawBrows('shocked');
      for (const side of [-1, 1] as const) {
        const cx = side * EYE_X;
        const cy = EYE_Y;
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = lashInk;
        ctx.lineWidth = 16;
        ctx.beginPath();
        ctx.ellipse(cx, cy, 94, 104, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Shrunk glowing stunned iris ring + pinpoint pupil
        ctx.fillStyle = eyeColor;
        ctx.beginPath();
        ctx.arc(cx, cy + 4, 34, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = LINE_INK;
        ctx.beginPath();
        ctx.arc(cx, cy + 4, 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(cx - 12, cy - 10, 10, 0, Math.PI * 2);
        ctx.fill();
      }
      drawNoseAccent();
      // Open stunned oval mouth with coral interior
      ctx.fillStyle = '#B83956';
      ctx.strokeStyle = LINE_INK;
      ctx.lineWidth = 11;
      ctx.beginPath();
      ctx.ellipse(0, 178, 36, 48, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;

    case 'sad':
      drawBlush(0.32, false);
      drawBrows('sad');
      drawOpenEyes(0, 14, { watery: false });
      drawNoseAccent();
      drawSadMouth(176, false);
      break;

    case 'teary': {
      drawBlush(0.56, false);
      drawBrows('sad');
      drawOpenEyes(0, 10, { watery: true, sparkleBoost: true });

      // Glossy animated rolling teardrops on cheek with crisp white catchlights
      const ty = 88 + effectiveTear * 22;
      const drawDrop = (dx: number, dy: number, s: number) => {
        ctx.save();
        ctx.translate(dx, dy);
        ctx.scale(s, s);
        const dropGrad = ctx.createRadialGradient(-4, 28, 4, 0, 34, 38);
        dropGrad.addColorStop(0, 'rgba(224, 242, 254, 0.96)');
        dropGrad.addColorStop(0.55, 'rgba(96, 165, 250, 0.88)');
        dropGrad.addColorStop(1, 'rgba(59, 130, 246, 0.80)');
        ctx.fillStyle = dropGrad;
        ctx.strokeStyle = 'rgba(37, 99, 235, 0.55)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(-24, 34, -26, 58, 0, 62);
        ctx.bezierCurveTo(26, 58, 24, 34, 0, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Glossy specular catchlight inside teardrop
        ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
        ctx.beginPath();
        ctx.ellipse(-6, 36, 5.5, 11, -0.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      };
      drawDrop(-224, ty, 1.0);
      drawDrop(228, 72 + ((effectiveTear + 3) % 6) * 20, 0.78);

      drawNoseAccent();
      drawSadMouth(178, true);
      break;
    }

    case 'serious':
      drawBrows('serious');
      drawOpenEyes(0, 0, { narrowed: true });
      drawNoseAccent();
      ctx.strokeStyle = LINE_INK;
      ctx.lineWidth = 11;
      ctx.beginPath();
      ctx.moveTo(-48, 174);
      ctx.quadraticCurveTo(0, 168, 48, 170);
      ctx.stroke();
      break;

    case 'determined':
      drawBrows('determined');
      drawOpenEyes(0, 0, { narrowed: true, sparkleBoost: true });
      drawNoseAccent();
      ctx.strokeStyle = LINE_INK;
      ctx.lineWidth = 11.5;
      ctx.beginPath();
      ctx.moveTo(-54, 176);
      ctx.quadraticCurveTo(6, 158, 56, 170);
      ctx.stroke();
      break;

    case 'smirk':
      drawBlush(0.24, false);
      drawBrows('serious');
      drawOpenEyes(8, 0, { narrowed: true });
      drawNoseAccent();
      ctx.strokeStyle = LINE_INK;
      ctx.lineWidth = 11.5;
      ctx.beginPath();
      ctx.moveTo(-46, 176);
      ctx.quadraticCurveTo(14, 176, 62, 150);
      ctx.stroke();
      break;

    case 'thoughtful':
      drawBlush(0.32, true);
      drawBrows('thoughtful');
      drawOpenEyes(14, -8);
      drawNoseAccent();
      ctx.strokeStyle = LINE_INK;
      ctx.lineWidth = 11;
      ctx.beginPath();
      ctx.moveTo(-40, 172);
      ctx.quadraticCurveTo(4, 164, 46, 174);
      ctx.stroke();
      break;

    case 'gentleSmile':
      drawBlush(0.68, true);
      drawBrows('gentle');
      drawOpenEyes(0, 0, { sparkleBoost: true });
      drawNoseAccent();
      drawCuteSmile(58, 38, 158);
      break;

    case 'neutral':
    default:
      drawBlush(0.46, true);
      drawBrows('gentle');
      drawOpenEyes(0, 0);
      drawNoseAccent();
      drawCuteSmile(44, 18, 166);
      break;
  }

  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  faceCache.set(key, tex);
  return tex;
}
