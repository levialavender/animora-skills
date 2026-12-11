import React, { useMemo } from 'react';
import * as THREE from 'three';
import { ANIMORA_COLORS } from '../components/Overlays';
import { Expression, getFaceTexture } from './faceTextures';
import {
  AnimeMaterialVariant,
  createAnimeToonMaterial,
  getBlueAuraTexture,
  getContactShadowTexture,
  getGoldenAuraTexture,
  getSakuraAuraTexture,
  getSoftAuraTexture,
} from './materials';
import {
  getChibiNoseGeometry,
  getCurvedOpenJacketGeometry,
  getPleatedSkirtGeometry,
  getSailorCollarDrapeGeometry,
  getSculptedChibiHeadGeometry,
  getSculptedFaceCapGeometry,
  getSculptedHandGeometry,
  getSculptedNecktieGeometry,
  getSculptedShoeSoleGeometry,
  getSculptedShoeUpperGeometry,
  getSculptedTorsoGeometry,
  getTaperedLimbGeometry,
} from './chibiGeometry';
import { CurvedHairStrand3D, SculptedRibbonBow3D } from './HairSculpt3D';

export type { Expression };
export type Pose =
  | 'idle'
  | 'walk'
  | 'sit'
  | 'wave'
  | 'reach'
  | 'handsHip'
  | 'headDown'
  | 'claspChest'
  | 'walkAway'
  | 'playJump';

export type ShoeStyle = 'loafer' | 'maryJane' | 'sneaker';

// Warm creamy anime porcelain peach (reads luminous & warm under ACESFilmic 1.06 instead of chalk-white!)
const DEFAULT_SKIN_COLOR = '#FFD8C2';
const EAR_INNER_COLOR = '#F2AF98';
const INK = ANIMORA_COLORS.ink;

/**
 * Studio Anime Cel-Toon Material Hook (v2.0).
 * Backwards-compatible signature + optional `variant` ('cloth' | 'skin' | 'hair' | 'accent')
 * enabling hue-shifted anime shadows, crisp studio Fresnel rim light, and glossy hair angel-rings!
 */
export function useToonMat(
  baseColor: string,
  ghostTint?: string,
  opacity = 1,
  emissiveColor?: string,
  emissiveIntensity = 0,
  variant: AnimeMaterialVariant = 'cloth',
  side: THREE.Side = THREE.FrontSide
): THREE.MeshToonMaterial {
  return useMemo(
    () =>
      createAnimeToonMaterial({
        color: baseColor,
        ghostTint,
        opacity,
        emissiveColor,
        emissiveIntensity,
        variant,
        side,
      }),
    [baseColor, ghostTint, opacity, emissiveColor, emissiveIntensity, variant, side]
  );
}

/**
 * Legacy-compatible HairSpike wrapper upgraded to a smooth sculpted tapered lock.
 * For new character hair, prefer `SculptedHairBase3D` + `LayeredBangs3D` + `LayeredBackHair3D` + `CurvedHairStrand3D`.
 */
export const HairSpike: React.FC<{
  pos: [number, number, number];
  rot?: [number, number, number];
  radius: number;
  height: number;
  flatZ?: number;
  mat: THREE.Material;
  castShadow?: boolean;
}> = ({ pos, rot = [0, 0, 0], radius, height, flatZ = 0.52, mat, castShadow = false }) => (
  <CurvedHairStrand3D
    position={pos}
    rotation={rot}
    points={[
      [0, -height * 0.5, 0],
      [0, -height * 0.1, radius * 0.14],
      [0, height * 0.25, radius * 0.08],
      [0, height * 0.5, -radius * 0.06],
    ]}
    width={radius}
    thick={radius * flatZ}
    taperRoot={0.92}
    peakAt={0.18}
    tipSharpness={1.25}
    segments={12}
    refCenter={[0, 0, -1]}
    mat={mat}
    castShadow={castShadow}
  />
);

// ============================================================================
// BIOMECHANICAL ANIME WALK CYCLE SOLVER (100% deterministic from Remotion frame!)
// ============================================================================
interface LegKinematics {
  hipX: number;
  kneeX: number;
  ankleX: number;
}

interface ArmKinematics {
  shoulder: [number, number, number];
  elbowX: number;
  elbowZ: number;
}

interface WalkKinematics {
  hipY: number;
  hipX: number;
  hipRollZ: number;
  spineRotX: number;
  spineRotY: number;
  spineRotZ: number;
  headBobX: number;
  headYawY: number;
  lLeg: LegKinematics;
  rLeg: LegKinematics;
  lArm: ArmKinematics;
  rArm: ArmKinematics;
}

function solveWalkLeg(phase: number): LegKinematics {
  // phase=0: heel contact | phase=PI/2: mid-stance | phase=PI: toe push-off | phase=3PI/2: mid-swing
  const hipX = -Math.cos(phase) * 0.45 + 0.04;
  // Double-peaked human knee flexion: gentle contact shock absorb + deep graceful swing clearance!
  const swingKnee = Math.pow(Math.max(0, -Math.sin(phase - 0.22)), 1.35) * 0.80;
  const contactKnee = Math.pow(Math.max(0, Math.sin(phase + 0.28)), 2.2) * 0.15;
  const kneeX = 0.05 + swingKnee + contactKnee;
  // Natural heel-strike (toes up <0) -> flat stance (~0) -> toe push-off (>0) -> relaxed swing
  const ankleX = -Math.cos(phase - 0.18) * 0.25 + Math.sin(2 * phase) * 0.055 + 0.04;
  return { hipX, kneeX, ankleX };
}

function computeWalkKinematics(frame: number, speed = 0.24): WalkKinematics {
  const theta = frame * speed;
  const lLeg = solveWalkLeg(theta);
  const rLeg = solveWalkLeg(theta + Math.PI);

  // Lowest at double-support contact (cos(2*theta)=+1), highest at single-leg passing (cos(2*theta)=-1)!
  // Baseline +0.006 keeps contact heel & push-off toe kissing y=0.00 cleanly with zero floor sinking!
  const hipY = 0.006 - Math.cos(2 * theta) * 0.020;
  // Gentle lateral weight shift toward planted stance foot + cute contrapposto hip roll
  const hipX = -Math.sin(theta) * 0.022;
  const hipRollZ = -Math.sin(theta) * 0.042;

  // Natural forward momentum lean + upper-body counter-twist opposite legs + level-head counter-tilt
  const spineRotX = 0.072 + Math.cos(2 * theta) * 0.018;
  const spineRotY = -Math.cos(theta) * 0.135;
  const spineRotZ = Math.sin(theta) * 0.036;

  // Delayed head follow-through bob + subtle counter-yaw keeping gaze gracefully steady
  const headBobX = Math.cos(2 * theta - 0.65) * 0.028;
  const headYawY = Math.cos(theta) * 0.055;

  // Natural opposite-phase arm swing with delayed forward elbow flexion
  const lShoulderX = Math.cos(theta) * 0.44;
  const rShoulderX = -Math.cos(theta) * 0.44;
  const lElbowX = -0.22 - Math.max(0, -Math.cos(theta - 0.35)) * 0.38;
  const rElbowX = -0.22 - Math.max(0, Math.cos(theta - 0.35)) * 0.38;

  return {
    hipY,
    hipX,
    hipRollZ,
    spineRotX,
    spineRotY,
    spineRotZ,
    headBobX,
    headYawY,
    lLeg,
    rLeg,
    lArm: {
      shoulder: [lShoulderX, 0.04, -0.15],
      elbowX: lElbowX,
      elbowZ: 0.06,
    },
    rArm: {
      shoulder: [rShoulderX, -0.04, 0.15],
      elbowX: rElbowX,
      elbowZ: -0.06,
    },
  };
}

// ============================================================================
// SCULPTED 3D ANIME SHOE COMPONENT (Outsole + Upper + Mary Jane Strap / Loafer Saddle)
// ============================================================================
const ChibiShoe3D: React.FC<{
  shoeMat: THREE.Material;
  soleMat: THREE.Material;
  accentMat: THREE.Material;
  style: ShoeStyle;
  castShadow: boolean;
}> = ({ shoeMat, soleMat, accentMat, style, castShadow }) => {
  const upperGeom = useMemo(() => getSculptedShoeUpperGeometry(), []);
  const soleGeom = useMemo(() => getSculptedShoeSoleGeometry(), []);

  return (
    <group position={[0, -0.014, 0]}>
      {/* Plump rounded Nendoroid shoe upper */}
      <mesh geometry={upperGeom} material={shoeMat} castShadow={castShadow} />
      {/* Flat dark rubber outsole resting cleanly at y = 0.00 */}
      <mesh
        geometry={soleGeom}
        position={[0, -0.044, 0]}
        material={soleMat}
        castShadow={castShadow}
      />
      {/* Style detail: Mary Jane strap (female), Loafer saddle bar (male), or Sneaker toe cap */}
      {style === 'maryJane' && (
        <group>
          <mesh position={[0, 0.022, 0.036]} rotation={[0.25, 0, 0]} material={shoeMat}>
            <torusGeometry args={[0.072, 0.011, 8, 18, Math.PI]} />
          </mesh>
          <mesh position={[0.068, 0.018, 0.036]} material={accentMat}>
            <boxGeometry args={[0.018, 0.022, 0.022]} />
          </mesh>
        </group>
      )}
      {style === 'loafer' && (
        <mesh position={[0, 0.030, 0.052]} rotation={[0.22, 0, 0]} material={soleMat}>
          <boxGeometry args={[0.132, 0.020, 0.040]} />
        </mesh>
      )}
      {style === 'sneaker' && (
        <mesh position={[0, -0.018, 0.128]} scale={[0.92, 0.56, 0.72]} material={accentMat}>
          <sphereGeometry args={[0.068, 14, 10]} />
        </mesh>
      )}
    </group>
  );
};

// ============================================================================
// MAIN ARTICULATED NENDOROID / TOY-TOON 3D CHIBI SHELL (v2.0)
// ============================================================================
export interface ChibiShell3DProps {
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
  pose?: Pose;
  expression?: Expression;
  frame?: number;
  isFemale?: boolean;
  skinColor?: string;
  eyeColor: string;
  /** Optional character hair hex so eyebrows tint harmoniously instead of stark black! */
  browColor?: string;
  customFaceTex?: THREE.CanvasTexture;
  sleeveColor: string;
  cuffColor?: string;
  pantsColor?: string;
  shoeColor?: string;
  shoeStyle?: ShoeStyle;
  whiteSocks?: boolean;
  sockColor?: string;
  aura?: boolean;
  auraVariant?: 'lavender' | 'golden' | 'blue' | 'sakura';
  ghostTint?: string;
  opacity?: number;
  showExclamation?: boolean;
  castShadow?: boolean;
  headLookX?: number;
  headLookY?: number;
  headLookZ?: number;
  eyeLookX?: number;
  eyeLookY?: number;
  lArmOverride?: [number, number, number];
  rArmOverride?: [number, number, number];
  lElbowOverride?: [number, number, number];
  rElbowOverride?: [number, number, number];
  rightHandProp?: React.ReactNode;
  leftHandProp?: React.ReactNode;
  backAccessory?: React.ReactNode;
  /** Uniform torso meshes centered around local origin (y=0.72 world) */
  torso: React.ReactNode;
  /** Canonical sculpted 3D anime hair group anchored at head center (y=1.43 world) */
  hair: React.ReactNode;
}

export const ChibiShell3D: React.FC<ChibiShell3DProps> = ({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 1,
  pose = 'idle',
  expression = 'neutral',
  frame = 0,
  isFemale = false,
  skinColor = DEFAULT_SKIN_COLOR,
  eyeColor,
  browColor,
  customFaceTex,
  sleeveColor,
  cuffColor = '#3B3654',
  pantsColor = '#363047',
  shoeColor = '#2D263B',
  shoeStyle,
  whiteSocks = isFemale,
  sockColor = '#FAFAFA',
  aura = false,
  auraVariant = 'lavender',
  ghostTint,
  opacity = 1,
  showExclamation = false,
  castShadow = true,
  headLookX = 0,
  headLookY = 0,
  headLookZ = 0,
  eyeLookX = 0,
  eyeLookY = 0,
  lArmOverride,
  rArmOverride,
  lElbowOverride,
  rElbowOverride,
  rightHandProp,
  leftHandProp,
  backAccessory,
  torso,
  hair,
}) => {
  const isWalking = pose === 'walk' || pose === 'walkAway';
  const isBackPose = pose === 'walkAway';
  const effectiveCastShadow = castShadow && !ghostTint && opacity > 0.6;
  const resolvedShoeStyle: ShoeStyle = shoeStyle ?? (isFemale ? 'maryJane' : 'loafer');

  // Cached sculpted geometries (exact tangent-matched radii -> 100% silky seamless sleeves & legs!)
  const headGeom = useMemo(() => getSculptedChibiHeadGeometry(), []);
  const faceCapGeom = useMemo(() => getSculptedFaceCapGeometry(), []);
  const noseGeom = useMemo(() => getChibiNoseGeometry(), []);
  const thighGeom = useMemo(() => getTaperedLimbGeometry(0.058, 0.050, 0.168), []);
  const calfGeom = useMemo(() => getTaperedLimbGeometry(0.050, 0.044, 0.174), []);
  const upperArmGeom = useMemo(() => getTaperedLimbGeometry(0.062, 0.053, 0.145), []);
  const forearmGeom = useMemo(() => getTaperedLimbGeometry(0.053, 0.047, 0.138), []);
  const leftHandGeom = useMemo(() => getSculptedHandGeometry(-1), []);
  const rightHandGeom = useMemo(() => getSculptedHandGeometry(1), []);

  // Materials (v2 hue-shifted cel-toon with warm porcelain skin & crisp Fresnel studio rim!)
  const skinMat = useToonMat(skinColor, ghostTint, opacity, undefined, 0, 'skin');
  const earInnerMat = useToonMat(EAR_INNER_COLOR, ghostTint, opacity, undefined, 0, 'skin');
  const inkMat = useToonMat(INK, ghostTint, opacity);
  const whiteMat = useToonMat('#FFFFFF', ghostTint, opacity);
  const sockMat = useToonMat(sockColor, ghostTint, opacity);
  const sleeveMat = useToonMat(sleeveColor, ghostTint, opacity);
  const cuffMat = useToonMat(cuffColor, ghostTint, opacity, undefined, 0, 'accent');
  const pantsMat = useToonMat(pantsColor, ghostTint, opacity);
  const shoeMat = useToonMat(shoeColor, ghostTint, opacity, undefined, 0, 'accent');
  const soleMat = useToonMat('#1D1827', ghostTint, opacity);
  const buckleMat = useToonMat('#F5C451', ghostTint, opacity, undefined, 0, 'accent');

  // Natural 5-frame anime blink (half-closed -> closed -> half-open -> open)
  const blinkMod = frame % 128;
  const blinkLevel: 0 | 1 | 2 =
    blinkMod === 120 || blinkMod === 124
      ? 1
      : blinkMod >= 121 && blinkMod <= 123
      ? 2
      : 0;
  const tearStep = Math.floor((frame * 0.30) % 6);

  const defaultFaceTex = useMemo(
    () =>
      getFaceTexture(
        eyeColor,
        isFemale,
        expression,
        blinkLevel,
        tearStep,
        browColor,
        eyeLookX,
        eyeLookY
      ),
    [eyeColor, isFemale, expression, blinkLevel, tearStep, browColor, eyeLookX, eyeLookY]
  );
  const faceTex = customFaceTex ?? defaultFaceTex;

  const contactShadowTex = useMemo(() => getContactShadowTexture(), []);
  const auraTex = useMemo(() => {
    if (auraVariant === 'golden') return getGoldenAuraTexture();
    if (auraVariant === 'blue') return getBlueAuraTexture();
    if (auraVariant === 'sakura') return getSakuraAuraTexture();
    return getSoftAuraTexture();
  }, [auraVariant]);
  const auraRingColor =
    auraVariant === 'golden'
      ? '#FDE68A'
      : auraVariant === 'blue'
      ? '#93C5FD'
      : auraVariant === 'sakura'
      ? '#FBCFE8'
      : '#DDD6FE';

  // ============================================================================
  // POSE & FULL 2-SEGMENT ARTICULATION KINEMATICS
  // ============================================================================
  const breath = Math.sin(frame * 0.075);
  let hipX = 0;
  let hipY = breath * 0.008;
  let hipRollZ = 0;
  let bodyDropY = 0;

  let spineRotX = breath * 0.015;
  let spineRotY = 0;
  let spineRotZ = Math.sin(frame * 0.045) * 0.014;

  let lLeg: LegKinematics = { hipX: 0, kneeX: 0.02, ankleX: -0.02 };
  let rLeg: LegKinematics = { hipX: 0, kneeX: 0.02, ankleX: -0.02 };

  let lArm: ArmKinematics = {
    shoulder: [0.04 + breath * 0.015, 0.02, -0.18],
    elbowX: -0.18,
    elbowZ: 0.06,
  };
  let rArm: ArmKinematics = {
    shoulder: [0.04 + breath * 0.015, -0.02, 0.18],
    elbowX: -0.18,
    elbowZ: -0.06,
  };

  let extraHeadX = 0;
  let extraHeadY = 0;
  let extraHeadZ =
    expression === 'thoughtful'
      ? 0.065
      : expression === 'happy' || expression === 'laugh'
      ? Math.sin(frame * 0.16) * 0.042
      : Math.sin(frame * 0.055) * 0.016;

  if (isWalking) {
    const wk = computeWalkKinematics(frame, 0.24);
    hipX = wk.hipX;
    hipY = wk.hipY;
    hipRollZ = wk.hipRollZ;
    spineRotX = wk.spineRotX;
    spineRotY = wk.spineRotY;
    spineRotZ = wk.spineRotZ;
    lLeg = wk.lLeg;
    rLeg = wk.rLeg;
    lArm = wk.lArm;
    rArm = wk.rArm;
    extraHeadX = wk.headBobX;
    extraHeadY = wk.headYawY;
  } else if (pose === 'sit') {
    // True seated posture with 90-degree bent knees hanging cleanly off chair edge!
    bodyDropY = -0.145;
    hipY = breath * 0.006;
    spineRotX = 0.05 + breath * 0.012;
    lLeg = { hipX: -1.36, kneeX: 1.38, ankleX: 0.06 };
    rLeg = { hipX: -1.36, kneeX: 1.38, ankleX: 0.06 };
    lArm = { shoulder: [-0.36, 0.14, -0.16], elbowX: -0.46, elbowZ: 0.12 };
    rArm = { shoulder: [-0.36, -0.14, 0.16], elbowX: -0.46, elbowZ: -0.12 };
  } else if (pose === 'wave') {
    spineRotZ = -0.035;
    lArm = { shoulder: [0.04, 0, -0.22], elbowX: -0.20, elbowZ: 0.08 };
    // Raised upper arm + cheerful oscillating bent forearm wave!
    const waveOsc = Math.sin(frame * 0.34);
    rArm = {
      shoulder: [-0.14, 0.08, 2.15 + waveOsc * 0.12],
      elbowX: -0.22,
      elbowZ: 0.28 + waveOsc * 0.28,
    };
  } else if (pose === 'playJump') {
    const hopSin = Math.sin(frame * 0.24);
    const hop = Math.abs(hopSin);
    hipY = hop * 0.18;
    spineRotX = -0.04 + hop * 0.08;
    lLeg = { hipX: -hop * 0.56, kneeX: 0.12 + hop * 0.88, ankleX: hop * 0.25 };
    rLeg = { hipX: hop * 0.32, kneeX: 0.10 + hop * 0.72, ankleX: hop * 0.28 };
    lArm = {
      shoulder: [-0.22, 0.06, -1.78 - hop * 0.36],
      elbowX: -0.34,
      elbowZ: 0.14,
    };
    rArm = {
      shoulder: [-0.22, -0.06, 1.78 + hop * 0.36],
      elbowX: -0.34,
      elbowZ: -0.14,
    };
  } else if (pose === 'reach') {
    spineRotX = 0.08;
    spineRotY = -0.12;
    lArm = { shoulder: [0.08, 0, -0.20], elbowX: -0.22, elbowZ: 0.08 };
    rArm = {
      shoulder: [-1.08 + Math.sin(frame * 0.10) * 0.05, -0.12, 0.26],
      elbowX: -0.28,
      elbowZ: -0.08,
    };
  } else if (pose === 'handsHip') {
    // True confident hands-on-hips with outward elbows folding hands snugly onto waist!
    spineRotX = -0.03;
    lArm = { shoulder: [-0.12, 0.12, -0.68], elbowX: -0.32, elbowZ: 0.96 };
    rArm = { shoulder: [-0.12, -0.12, 0.68], elbowX: -0.32, elbowZ: -0.96 };
  } else if (pose === 'headDown') {
    spineRotX = 0.14;
    extraHeadX = 0.26;
    lArm = { shoulder: [0.14, 0, -0.14], elbowX: -0.16, elbowZ: 0.06 };
    rArm = { shoulder: [0.14, 0, 0.14], elbowX: -0.16, elbowZ: -0.06 };
  } else if (pose === 'claspChest') {
    // Tender hands gently folded across chest with natural bent elbows!
    spineRotX = 0.04;
    lArm = { shoulder: [-0.46, -0.22, -0.34], elbowX: -0.78, elbowZ: 0.68 };
    rArm = { shoulder: [-0.46, 0.22, 0.34], elbowX: -0.78, elbowZ: -0.68 };
  }

  // Respect explicit arm overrides cleanly (e.g. Tomoya & Ushio holding hands in Scene05!)
  const lShoulderRot = lArmOverride ?? lArm.shoulder;
  const rShoulderRot = rArmOverride ?? rArm.shoulder;
  const lElbowRot: [number, number, number] =
    lElbowOverride ??
    (lArmOverride ? [-0.12, 0, 0.04] : [lArm.elbowX, 0, lArm.elbowZ]);
  const rElbowRot: [number, number, number] =
    rElbowOverride ??
    (rArmOverride ? [-0.12, 0, -0.04] : [rArm.elbowX, 0, rArm.elbowZ]);

  const headTiltX =
    headLookX + extraHeadX + (expression === 'thoughtful' ? -0.04 : 0);
  const headTiltY = headLookY + extraHeadY;
  const headTiltZ = headLookZ + extraHeadZ;

  // Dynamic shadow squash when hopping/walking
  const shadowScale = Math.max(0.72, 1 - Math.max(0, hipY) * 1.15);
  const rootRotY = rotation[1] + (isBackPose ? Math.PI : 0);

  return (
    <group
      position={position}
      rotation={[rotation[0], rootRotY, rotation[2]]}
      scale={[scale, scale, scale]}
    >
      {/* Ground Contact Shadow */}
      {!ghostTint && opacity > 0.3 && (
        <mesh
          rotation-x={-Math.PI / 2}
          position={[hipX * 0.6, 0.008, 0]}
          scale={[shadowScale, shadowScale, 1]}
        >
          <planeGeometry args={[0.92, 0.92]} />
          <meshBasicMaterial
            map={contactShadowTex}
            transparent
            opacity={opacity * 0.80 * shadowScale}
            depthWrite={false}
          />
        </mesh>
      )}

      {/* Soft Backlit Radial Aura Glow */}
      {aura && (
        <group>
          <mesh
            position={[0, 1.14, -0.46]}
            scale={[1 + Math.sin(frame * 0.09) * 0.05, 1.16, 1]}
          >
            <planeGeometry args={[2.15, 2.55]} />
            <meshBasicMaterial
              map={auraTex}
              transparent
              opacity={0.72 * opacity}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
              side={THREE.DoubleSide}
            />
          </mesh>
          <mesh rotation-x={-Math.PI / 2} position={[0, 0.015, 0]}>
            <ringGeometry args={[0.42, 0.50, 36]} />
            <meshBasicMaterial
              color={auraRingColor}
              transparent
              opacity={0.42 * opacity}
              depthWrite={false}
            />
          </mesh>
        </group>
      )}

      {/* PELVIS ROOT (Vertical bounce, lateral weight shift, hip roll) */}
      <group position={[hipX, hipY + bodyDropY, 0]} rotation={[0, 0, hipRollZ]}>
        {/* ARTICULATED 2-SEGMENT LEGS (tucked cleanly under blazer/coat/skirt hem, feet planted at y=0.000!) */}
        {([-1, 1] as const).map((side) => {
          const leg = side === -1 ? lLeg : rLeg;
          const thighMat = isFemale ? skinMat : pantsMat;
          const calfBaseMat = isFemale ? (whiteSocks ? sockMat : skinMat) : pantsMat;

          return (
            <group
              key={`leg-${side}`}
              position={[side * 0.102, 0.427, -0.012]}
              rotation={[leg.hipX, 0, side * 0.016]}
            >
              {/* Seamless hip joint matching exact thigh topRadius (0.058) */}
              <mesh material={thighMat} castShadow={effectiveCastShadow}>
                <sphereGeometry args={[0.058, 14, 12]} />
              </mesh>
              {/* Seamless Tapered Thigh (0.058 -> 0.050, L=0.168) */}
              <mesh
                geometry={thighGeom}
                material={thighMat}
                castShadow={effectiveCastShadow}
              />

              {/* KNEE JOINT (exact radius 0.050 matches thigh bottom & calf top -> ZERO bumps!) */}
              <group position={[0, -0.168, 0]} rotation={[leg.kneeX, 0, 0]}>
                <mesh material={thighMat} castShadow={effectiveCastShadow}>
                  <sphereGeometry args={[0.050, 14, 12]} />
                </mesh>
                {/* Seamless Tapered Calf / Shin (0.050 -> 0.044, L=0.174) */}
                <mesh
                  geometry={calfGeom}
                  material={calfBaseMat}
                  castShadow={effectiveCastShadow}
                />
                {/* Cute 3D Rolled Sock Cuff Rim on female/socked legs */}
                {whiteSocks && (
                  <group position={[0, -0.018, 0]}>
                    <mesh rotation={[Math.PI / 2, 0, 0]} material={sockMat}>
                      <torusGeometry args={[0.050, 0.009, 8, 18]} />
                    </mesh>
                  </group>
                )}

                {/* ANKLE JOINT (y = 0.427 - 0.168 - 0.174 = 0.085; shoe sole bottom = 0.085 - 0.085 = 0.000!) */}
                <group position={[0, -0.174, 0]} rotation={[leg.ankleX, 0, 0]}>
                  <ChibiShoe3D
                    shoeMat={shoeMat}
                    soleMat={soleMat}
                    accentMat={resolvedShoeStyle === 'sneaker' ? whiteMat : buckleMat}
                    style={resolvedShoeStyle}
                    castShadow={effectiveCastShadow}
                  />
                </group>
              </group>
            </group>
          );
        })}

        {/* UPPER BODY SPINE GROUP (Counter-twist, walking lean, breathing, torso, arms, head) */}
        <group
          position={[0, 0.48, 0]}
          rotation={[spineRotX, spineRotY, spineRotZ]}
        >
          {/* Torso Slot centered at y=0.24 local (0.72 world — 100% compatible with existing characters!) */}
          <group position={[0, 0.24, 0]}>
            {torso}
            {backAccessory}
          </group>

          {/* Sculpted Tapered Neck */}
          <mesh position={[0, 0.56, 0]} material={skinMat}>
            <cylinderGeometry args={[0.068, 0.082, 0.14, 16]} />
          </mesh>

          {/* ARTICULATED 2-SEGMENT ARMS (Shoulder -> Upper Arm -> Elbow -> Forearm -> Cuff -> Sculpted Hand) */}
          {([-1, 1] as const).map((side) => {
            const shoulderRot = side === -1 ? lShoulderRot : rShoulderRot;
            const elbowRot = side === -1 ? lElbowRot : rElbowRot;
            const handGeom = side === -1 ? leftHandGeom : rightHandGeom;

            return (
              <group
                key={`arm-${side}`}
                position={[side * 0.214, 0.47, 0]}
                rotation={shoulderRot}
              >
                {/* Seamless Rounded Deltoid Shoulder Cap matching exact upperArm topRadius (0.062) */}
                <mesh material={sleeveMat} castShadow={effectiveCastShadow}>
                  <sphereGeometry args={[0.062, 14, 12]} />
                </mesh>
                {/* Seamless Tapered Upper Sleeve (0.062 -> 0.053, L=0.145) */}
                <mesh
                  geometry={upperArmGeom}
                  material={sleeveMat}
                  castShadow={effectiveCastShadow}
                />

                {/* ELBOW JOINT (exact radius 0.053 matches upper & lower sleeve -> ZERO Michelin bumps!) */}
                <group position={[0, -0.145, 0]} rotation={elbowRot}>
                  <mesh material={sleeveMat} castShadow={effectiveCastShadow}>
                    <sphereGeometry args={[0.053, 14, 12]} />
                  </mesh>
                  {/* Seamless Tapered Forearm Sleeve (0.053 -> 0.047, L=0.138) */}
                  <mesh
                    geometry={forearmGeom}
                    material={sleeveMat}
                    castShadow={effectiveCastShadow}
                  />
                  {/* Crisp Sculpted Sleeve Cuff Rim */}
                  <mesh position={[0, -0.124, 0]} material={cuffMat}>
                    <cylinderGeometry args={[0.051, 0.053, 0.032, 16]} />
                  </mesh>
                  <mesh
                    position={[0, -0.140, 0]}
                    rotation={[Math.PI / 2, 0, 0]}
                    material={cuffMat}
                  >
                    <torusGeometry args={[0.049, 0.007, 8, 16]} />
                  </mesh>

                  {/* SCULPTED NENDOROID CHIBI HAND WITH THUMB */}
                  <mesh
                    geometry={handGeom}
                    position={[0, -0.168, 0.004]}
                    material={skinMat}
                    castShadow={effectiveCastShadow}
                  />

                  {/* Hand Props */}
                  {side === 1 && rightHandProp && (
                    <group position={[0, -0.195, 0.03]}>{rightHandProp}</group>
                  )}
                  {side === -1 && leftHandProp && (
                    <group position={[0, -0.195, 0.03]}>{leftHandProp}</group>
                  )}
                </group>
              </group>
            );
          })}

          {/* SCULPTED NENDOROID HEAD + 3D EARS + SUBTLE 3D NOSE + 1024PX FACE CAP + SCULPTED HAIR */}
          <group
            position={[
              0,
              pose === 'headDown' ? 0.91 : 0.955,
              pose === 'headDown' ? 0.055 : 0,
            ]}
            rotation={[headTiltX, headTiltY, headTiltZ]}
          >
            {/* Sculpted Cheeks & Tapered Chin Head */}
            <mesh
              geometry={headGeom}
              material={skinMat}
              castShadow={effectiveCastShadow}
            />

            {/* Sculpted Cute 3D Anime Ears with Subtle Inner Concha Warmth */}
            {([-1, 1] as const).map((s) => (
              <group
                key={`ear-${s}`}
                position={[s * 0.448, -0.055, -0.032]}
                rotation={[0, s * -0.18, s * -0.10]}
              >
                <mesh
                  scale={[0.42, 0.78, 0.56]}
                  material={skinMat}
                  castShadow={effectiveCastShadow}
                >
                  <sphereGeometry args={[0.102, 14, 12]} />
                </mesh>
                <mesh
                  position={[s * 0.014, -0.005, 0.024]}
                  scale={[0.30, 0.50, 0.36]}
                  material={earInnerMat}
                >
                  <sphereGeometry args={[0.088, 10, 8]} />
                </mesh>
              </group>
            ))}

            {/* Subtle 3D Sculpted Nendoroid Nose Relief */}
            <mesh
              geometry={noseGeom}
              position={[0, -0.056, 0.422]}
              material={skinMat}
            />

            {/* 1024px Conforming Jewel-Eye Anime Face Cap */}
            <mesh geometry={faceCapGeom}>
              <meshBasicMaterial
                map={faceTex}
                transparent
                opacity={ghostTint ? opacity * 0.92 : opacity}
                alphaTest={0.015}
                depthWrite={false}
              />
            </mesh>

            {/* Canonical Sculpted 3D Hair */}
            {hair}
          </group>

          {/* Shock Exclamation (!) */}
          {showExclamation && (
            <group position={[0, 1.80, 0.15]}>
              <mesh position={[0, 0.16, 0]} material={whiteMat} castShadow>
                <capsuleGeometry args={[0.058, 0.22, 8, 12]} />
              </mesh>
              <mesh position={[0, -0.08, 0]} material={whiteMat} castShadow>
                <sphereGeometry args={[0.062, 12, 10]} />
              </mesh>
              <mesh position={[0, 0.16, -0.025]} material={inkMat}>
                <capsuleGeometry args={[0.072, 0.24, 8, 12]} />
              </mesh>
              <mesh position={[0, -0.08, -0.025]} material={inkMat}>
                <sphereGeometry args={[0.076, 12, 10]} />
              </mesh>
            </group>
          )}
        </group>
      </group>
    </group>
  );
};

// ============================================================================
// SCULPTED 3D UNIFORM & OUTFIT PRESETS (Zero Boxy Primitive Slop!)
// ============================================================================

/** Preset 1: Japanese Sailor Uniform — sculpted blouse, draped V-collar, puffy 3D bow, TRUE 3D PLEATED SKIRT! */
export const SailorUniform3D: React.FC<{
  blouseColor?: string;
  collarColor?: string;
  collarStripeColor?: string;
  ribbonColor?: string;
  skirtColor?: string;
  ghostTint?: string;
  opacity?: number;
  castShadow?: boolean;
}> = ({
  blouseColor = '#F3EFE6',
  collarColor = '#3B3654',
  collarStripeColor = '#FFFFFF',
  ribbonColor = '#DC2626',
  skirtColor = '#36314A',
  ghostTint,
  opacity = 1,
  castShadow = true,
}) => {
  const blouseMat = useToonMat(blouseColor, ghostTint, opacity);
  const collarMat = useToonMat(collarColor, ghostTint, opacity);
  const stripeMat = useToonMat(collarStripeColor, ghostTint, opacity, undefined, 0, 'accent');
  const ribbonMat = useToonMat(ribbonColor, ghostTint, opacity, undefined, 0, 'accent');
  const skirtMat = useToonMat(skirtColor, ghostTint, opacity, undefined, 0, 'cloth', THREE.DoubleSide);

  const blouseGeom = useMemo(() => getSculptedTorsoGeometry('femaleBlouse'), []);
  const collarDrapeGeom = useMemo(() => getSailorCollarDrapeGeometry(), []);
  const pleatedSkirtGeom = useMemo(() => getPleatedSkirtGeometry(0.188, 0.355, 0.34, 16), []);

  return (
    <group>
      {/* Sculpted fitted sailor blouse */}
      <mesh geometry={blouseGeom} position={[0, 0.01, 0]} material={blouseMat} castShadow={castShadow} />

      {/* Sculpted curved V-dip sailor shoulder collar */}
      <mesh
        geometry={collarDrapeGeom}
        position={[0, 0.225, -0.008]}
        material={collarMat}
        castShadow={castShadow}
      />

      {/* Crisp curved back sailor collar flap with double anime stripe */}
      <mesh position={[0, 0.145, -0.175]} rotation={[0.14, 0, 0]} material={collarMat} castShadow={castShadow}>
        <boxGeometry args={[0.31, 0.21, 0.036]} />
      </mesh>
      <mesh position={[0, 0.068, -0.194]} rotation={[0.14, 0, 0]} material={stripeMat}>
        <boxGeometry args={[0.285, 0.020, 0.016]} />
      </mesh>
      <mesh position={[0, 0.098, -0.191]} rotation={[0.14, 0, 0]} material={stripeMat}>
        <boxGeometry args={[0.285, 0.012, 0.015]} />
      </mesh>

      {/* Sculpted puffy 3D sailor ribbon bow on front chest */}
      <SculptedRibbonBow3D
        position={[0, 0.142, 0.188]}
        rotation={[0.08, 0, 0]}
        scale={0.78}
        mat={ribbonMat}
        castShadow={castShadow}
      />

      {/* Snug sculpted waistband */}
      <mesh position={[0, -0.058, 0]} scale={[1, 1, 0.89]} material={collarMat}>
        <cylinderGeometry args={[0.192, 0.198, 0.050, 24]} />
      </mesh>

      {/* TRUE 3D ACCORDION-PLEATED ANIME SKIRT! */}
      <mesh
        geometry={pleatedSkirtGeom}
        position={[0, -0.225, 0]}
        material={skirtMat}
        castShadow={castShadow}
      />
    </group>
  );
};

/** Preset 2: Sculpted Tailored School Blazer with V-Shirt, Curved Lapels, Beveled 3D Necktie & Crest */
export const BlazerUniform3D: React.FC<{
  coatColor?: string;
  trimColor?: string;
  shirtColor?: string;
  tieColor?: string;
  crestColor?: string;
  buttonColor?: string;
  ghostTint?: string;
  opacity?: number;
  castShadow?: boolean;
}> = ({
  coatColor = '#E7D9C0',
  trimColor = '#C6B497',
  shirtColor = '#FAF8F5',
  tieColor = '#B91C1C',
  crestColor = '#2563EB',
  buttonColor = '#6B5239',
  ghostTint,
  opacity = 1,
  castShadow = true,
}) => {
  const coatMat = useToonMat(coatColor, ghostTint, opacity);
  const trimMat = useToonMat(trimColor, ghostTint, opacity);
  const shirtMat = useToonMat(shirtColor, ghostTint, opacity);
  const tieMat = useToonMat(tieColor, ghostTint, opacity, undefined, 0, 'accent');
  const crestMat = useToonMat(crestColor, ghostTint, opacity, undefined, 0, 'accent');
  const btnMat = useToonMat(buttonColor, ghostTint, opacity, undefined, 0, 'accent');

  const blazerGeom = useMemo(() => getSculptedTorsoGeometry('maleBlazer'), []);
  const tieGeom = useMemo(() => getSculptedNecktieGeometry(), []);

  return (
    <group>
      {/* Sculpted contoured school blazer torso */}
      <mesh geometry={blazerGeom} material={coatMat} castShadow={castShadow} />

      {/* Crisp V-opening dress shirt proud of blazer chest */}
      <mesh position={[0, 0.175, 0.148]} rotation={[0.14, 0, 0]} material={shirtMat}>
        <boxGeometry args={[0.138, 0.215, 0.095]} />
      </mesh>
      {/* Folded white dress-shirt collar wings */}
      {([-1, 1] as const).map((s) => (
        <mesh
          key={`collar-wing-${s}`}
          position={[s * 0.058, 0.268, 0.164]}
          rotation={[0.20, s * -0.35, s * 0.36]}
          material={shirtMat}
        >
          <boxGeometry args={[0.078, 0.058, 0.024]} />
        </mesh>
      ))}

      {/* Sculpted angled blazer lapels */}
      {([-1, 1] as const).map((s) => (
        <mesh
          key={`lapel-${s}`}
          position={[s * 0.086, 0.165, 0.184]}
          rotation={[0.10, s * -0.26, s * 0.26]}
          material={trimMat}
        >
          <boxGeometry args={[0.054, 0.240, 0.032]} />
        </mesh>
      ))}

      {/* Blazer neck collar wrap */}
      <mesh position={[0, 0.275, -0.015]} scale={[1, 1, 0.90]} material={coatMat}>
        <cylinderGeometry args={[0.155, 0.186, 0.065, 22]} />
      </mesh>

      {/* Sculpted 3D Necktie: diamond knot + beveled tapered blade cleanly visible over V-shirt */}
      <mesh position={[0, 0.244, 0.205]} scale={[0.95, 1.05, 0.72]} material={tieMat}>
        <octahedronGeometry args={[0.034, 1]} />
      </mesh>
      <mesh
        geometry={tieGeom}
        position={[0, 0.240, 0.198]}
        rotation={[0.05, 0, 0]}
        material={tieMat}
      />

      {/* Embroidered chest pocket + crest patch */}
      <mesh position={[0.112, 0.115, 0.184]} rotation={[0, 0.38, 0]} material={trimMat}>
        <boxGeometry args={[0.068, 0.016, 0.016]} />
      </mesh>
      <mesh position={[0.112, 0.086, 0.182]} rotation={[0, 0.38, 0]} material={crestMat}>
        <boxGeometry args={[0.044, 0.052, 0.014]} />
      </mesh>

      {/* Side flap pockets */}
      {([-1, 1] as const).map((s) => (
        <mesh
          key={`pkt-${s}`}
          position={[s * 0.140, -0.145, 0.184]}
          rotation={[0, s * 0.48, 0]}
          material={trimMat}
        >
          <boxGeometry args={[0.086, 0.022, 0.018]} />
        </mesh>
      ))}

      {/* Sculpted Blazer Buttons */}
      {[-0.012, -0.128].map((by, i) => (
        <mesh key={i} position={[0.012, by, 0.214 + i * 0.008]} scale={[1, 1, 0.55]} material={btnMat}>
          <sphereGeometry args={[0.021, 12, 10]} />
        </mesh>
      ))}

      {/* Subtle tailored bottom hem trim */}
      <mesh position={[0, -0.278, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 0.91, 1]} material={trimMat}>
        <torusGeometry args={[0.246, 0.012, 8, 28]} />
      </mesh>
    </group>
  );
};

/** Preset 3: Smooth Curved Open Casual Jacket Shell over Sculpted Inner Shirt (ZERO boxy blocks!) */
export const OpenJacketUniform3D: React.FC<{
  jacketColor?: string;
  trimColor?: string;
  shirtColor?: string;
  ghostTint?: string;
  opacity?: number;
  castShadow?: boolean;
}> = ({
  jacketColor = '#4B5B76',
  trimColor = '#344157',
  shirtColor = '#EDE8DD',
  ghostTint,
  opacity = 1,
  castShadow = true,
}) => {
  const coatMat = useToonMat(jacketColor, ghostTint, opacity);
  const trimMat = useToonMat(trimColor, ghostTint, opacity);
  const shirtMat = useToonMat(shirtColor, ghostTint, opacity);

  const innerShirtGeom = useMemo(() => getSculptedTorsoGeometry('innerShirt'), []);
  const jacketWrapGeom = useMemo(() => getCurvedOpenJacketGeometry(0.42, 0.57), []);

  return (
    <group>
      {/* Sculpted fitted inner shirt */}
      <mesh geometry={innerShirtGeom} position={[0, 0.005, 0.005]} material={shirtMat} castShadow={castShadow} />

      {/* Smooth curved open-jacket wrap with real thickness (no colliding side boxes!) */}
      <mesh geometry={jacketWrapGeom} position={[0, 0, 0]} material={coatMat} castShadow={castShadow} />

      {/* Crisp jacket collar rim */}
      <mesh position={[0, 0.272, -0.012]} scale={[1, 1, 0.88]} material={trimMat}>
        <cylinderGeometry args={[0.168, 0.194, 0.068, 22]} />
      </mesh>

      {/* Subtle sculpted hip pockets */}
      {([-1, 1] as const).map((s) => (
        <mesh
          key={`jpkt-${s}`}
          position={[s * 0.165, -0.145, 0.125]}
          rotation={[0, s * 0.65, 0]}
          material={trimMat}
        >
          <boxGeometry args={[0.075, 0.022, 0.022]} />
        </mesh>
      ))}
    </group>
  );
};

/** Preset 4: Sculpted A-Line Winter Coat + Cozy Knit Scarf with Draped Tail & Tassels */
export const WinterCoat3D: React.FC<{
  coatColor?: string;
  trimColor?: string;
  scarfColor?: string;
  scarfStripeColor?: string;
  buttonColor?: string;
  ghostTint?: string;
  opacity?: number;
  castShadow?: boolean;
}> = ({
  coatColor = '#2E3C56',
  trimColor = '#1F2A3F',
  scarfColor = '#D5DFEC',
  scarfStripeColor = '#94A3B8',
  buttonColor = '#CBD5E1',
  ghostTint,
  opacity = 1,
  castShadow = true,
}) => {
  const coatMat = useToonMat(coatColor, ghostTint, opacity);
  const trimMat = useToonMat(trimColor, ghostTint, opacity);
  const scarfMat = useToonMat(scarfColor, ghostTint, opacity);
  const stripeMat = useToonMat(scarfStripeColor, ghostTint, opacity);
  const btnMat = useToonMat(buttonColor, ghostTint, opacity, undefined, 0, 'accent');

  const coatGeom = useMemo(() => getSculptedTorsoGeometry('winterCoat'), []);
  const scarfTailGeom = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.068, 0.22, 0.175),
      new THREE.Vector3(0.078, 0.11, 0.218),
      new THREE.Vector3(0.088, -0.03, 0.232),
      new THREE.Vector3(0.095, -0.14, 0.238),
    ]);
    return new THREE.TubeGeometry(curve, 16, 0.042, 10, false);
  }, []);

  return (
    <group>
      {/* Sculpted gently flared A-line winter coat */}
      <mesh geometry={coatGeom} material={coatMat} castShadow={castShadow} />

      {/* Tailored front placket seam */}
      <mesh position={[0, -0.05, 0.205]} rotation={[-0.08, 0, 0]} material={trimMat}>
        <boxGeometry args={[0.040, 0.48, 0.026]} />
      </mesh>

      {/* Coat buttons */}
      {[0.08, -0.06, -0.20].map((by, i) => (
        <mesh key={i} position={[0, by, 0.222 + i * 0.012]} scale={[1, 1, 0.55]} material={btnMat}>
          <sphereGeometry args={[0.021, 12, 10]} />
        </mesh>
      ))}

      {/* Cozy coat side pockets */}
      {([-1, 1] as const).map((s) => (
        <mesh
          key={`cpkt-${s}`}
          position={[s * 0.155, -0.16, 0.168]}
          rotation={[0, s * 0.55, 0]}
          material={trimMat}
        >
          <boxGeometry args={[0.092, 0.024, 0.020]} />
        </mesh>
      ))}

      {/* Plush wrapped winter knit scarf around neck */}
      <mesh
        position={[0, 0.258, 0.008]}
        rotation={[Math.PI / 2, 0, 0]}
        scale={[1, 0.90, 1]}
        material={scarfMat}
        castShadow={castShadow}
      >
        <torusGeometry args={[0.185, 0.064, 14, 28]} />
      </mesh>
      {/* Soft knitted scarf accent ring */}
      <mesh
        position={[0, 0.242, 0.012]}
        rotation={[Math.PI / 2, 0, 0]}
        scale={[1, 0.90, 1]}
        material={stripeMat}
      >
        <torusGeometry args={[0.194, 0.018, 8, 28]} />
      </mesh>

      {/* Draped curved scarf tail flattened softly like fabric */}
      <mesh
        geometry={scarfTailGeom}
        scale={[1.25, 1, 0.62]}
        position={[-0.018, 0, 0.090]}
        material={scarfMat}
        castShadow={castShadow}
      />
      {/* Cute scarf stripe & fringe tassels at end of draped tail */}
      <mesh position={[0.095, -0.09, 0.236]} rotation={[-0.06, 0, -0.06]} material={stripeMat}>
        <boxGeometry args={[0.098, 0.028, 0.044]} />
      </mesh>
      {[-0.032, -0.01, 0.012, 0.034].map((fx, i) => (
        <mesh key={`fringe-${i}`} position={[0.098 + fx, -0.168, 0.238]} material={scarfMat}>
          <capsuleGeometry args={[0.007, 0.034, 4, 6]} />
        </mesh>
      ))}
    </group>
  );
};

/** Preset 5: Cozy Sculpted Home Casual Knit Sweater (with optional pleated skirt or shirt collar) */
export const CasualSweater3D: React.FC<{
  sweaterColor?: string;
  collarColor?: string;
  hemColor?: string;
  skirtColor?: string;
  ghostTint?: string;
  opacity?: number;
  castShadow?: boolean;
}> = ({
  sweaterColor = '#52647D',
  collarColor = '#F8FAFC',
  hemColor = '#3D4D63',
  skirtColor,
  ghostTint,
  opacity = 1,
  castShadow = true,
}) => {
  const sweaterMat = useToonMat(sweaterColor, ghostTint, opacity);
  const collarMat = useToonMat(collarColor, ghostTint, opacity);
  const hemMat = useToonMat(hemColor, ghostTint, opacity);
  const skirtMat = useToonMat(
    skirtColor ?? '#B97870',
    ghostTint,
    opacity,
    undefined,
    0,
    'cloth',
    THREE.DoubleSide
  );

  const sweaterGeom = useMemo(
    () => getSculptedTorsoGeometry(skirtColor ? 'femaleBlouse' : 'homeSweater'),
    [skirtColor]
  );
  const pleatedSkirtGeom = useMemo(() => getPleatedSkirtGeometry(0.192, 0.365, 0.36, 16), []);

  return (
    <group>
      <mesh
        geometry={sweaterGeom}
        position={[0, skirtColor ? 0.01 : 0, 0]}
        material={sweaterMat}
        castShadow={castShadow}
      />
      {/* Soft rounded Peter-Pan / collared shirt neckline */}
      <mesh position={[0, 0.268, 0.004]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 0.88, 1]} material={collarMat}>
        <torusGeometry args={[0.145, 0.034, 12, 24]} />
      </mesh>
      {!skirtColor && (
        <>
          {/* Neat V-shirt peek at collar */}
          {([-1, 1] as const).map((s) => (
            <mesh
              key={`sw-col-${s}`}
              position={[s * 0.052, 0.258, 0.142]}
              rotation={[0.20, s * -0.30, s * 0.34]}
              material={collarMat}
            >
              <boxGeometry args={[0.072, 0.052, 0.022]} />
            </mesh>
          ))}
          {/* Ribbed knit bottom sweater hem */}
          <mesh position={[0, -0.265, 0]} scale={[1, 1, 0.86]} material={hemMat}>
            <cylinderGeometry args={[0.222, 0.214, 0.056, 24]} />
          </mesh>
        </>
      )}
      {skirtColor && (
        <>
          <mesh position={[0, -0.058, 0]} scale={[1, 1, 0.89]} material={hemMat}>
            <cylinderGeometry args={[0.195, 0.202, 0.044, 24]} />
          </mesh>
          <mesh
            geometry={pleatedSkirtGeom}
            position={[0, -0.225, 0]}
            material={skirtMat}
            castShadow={castShadow}
          />
        </>
      )}
    </group>
  );
};
