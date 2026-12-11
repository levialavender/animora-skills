import React from 'react';
import { ANIMORA_COLORS } from './Overlays';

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
  | 'closedSmile';

export type Pose =
  | 'idle'
  | 'walk'
  | 'sit'
  | 'wave'
  | 'reach'
  | 'handsHip'
  | 'headDown'
  | 'claspChest'
  | 'walkAway';

const INK = ANIMORA_COLORS.ink;

/** Reusable CurioVault-style expressive anime/stickman face engine (10 expressions + natural blink). */
export const renderFace = (
  eyeColor: string,
  expression: Expression,
  frame: number,
  isFemale: boolean
) => {
  const blinkCycle = frame % 115;
  const isBlinking =
    (expression === 'neutral' ||
      expression === 'gentleSmile' ||
      expression === 'thoughtful' ||
      expression === 'serious') &&
    blinkCycle >= 109 &&
    blinkCycle <= 113;

  const tearY = ((frame * 1.4) % 18) + 2;

  const blush = (
    <g opacity={0.78}>
      <ellipse cx={-28} cy={9} rx={11} ry={5.5} fill="#F9A8D4" />
      <ellipse cx={28} cy={9} rx={11} ry={5.5} fill="#F9A8D4" />
      <line x1={-32} y1={11} x2={-28} y2={7} stroke="#EC4899" strokeWidth={1.8} strokeLinecap="round" />
      <line x1={-26} y1={11} x2={-22} y2={7} stroke="#EC4899" strokeWidth={1.8} strokeLinecap="round" />
      <line x1={23} y1={11} x2={27} y2={7} stroke="#EC4899" strokeWidth={1.8} strokeLinecap="round" />
      <line x1={29} y1={11} x2={33} y2={7} stroke="#EC4899" strokeWidth={1.8} strokeLinecap="round" />
    </g>
  );

  const renderOpenEyes = (pupilY = 0, pupilX = 0, radius = isFemale ? 9.5 : 6.2) => {
    if (isBlinking) {
      return (
        <g stroke={INK} strokeWidth={4.2} strokeLinecap="round" fill="none">
          <path d="M -25 -1 Q -17 3 -9 -1" />
          <path d="M 9 -1 Q 17 3 25 -1" />
        </g>
      );
    }
    if (isFemale) {
      return (
        <g>
          {[-18, 18].map((cx) => (
            <g key={cx}>
              <ellipse cx={cx} cy={-1} rx={radius} ry={radius + 1.5} fill={eyeColor} stroke={INK} strokeWidth={3.5} />
              <circle cx={cx + pupilX} cy={pupilY} r={4.4} fill={INK} />
              <circle cx={cx - 3.2} cy={-4.5} r={3.1} fill="#FFFFFF" />
              <circle cx={cx + 3.2} cy={3.5} r={1.6} fill="#FFFFFF" />
              <path
                d={`M ${cx - radius - 2} -6 Q ${cx} ${-radius - 4} ${cx + radius + 2} -6`}
                fill="none"
                stroke={INK}
                strokeWidth={3.8}
                strokeLinecap="round"
              />
            </g>
          ))}
        </g>
      );
    }
    return (
      <g>
        {[-17, 17].map((cx) => (
          <g key={cx}>
            <circle cx={cx} cy={-1} r={radius} fill={INK} />
            <circle cx={cx + pupilX} cy={-0.5 + pupilY} r={radius * 0.52} fill={eyeColor} />
            <circle cx={cx - 2} cy={-3.2} r={2.2} fill="#FFFFFF" />
          </g>
        ))}
      </g>
    );
  };

  switch (expression) {
    case 'happy':
      return (
        <g>
          {blush}
          <path d="M -26 -1 Q -18 -12 -10 -1" fill="none" stroke={INK} strokeWidth={4.5} strokeLinecap="round" />
          <path d="M 10 -1 Q 18 -12 26 -1" fill="none" stroke={INK} strokeWidth={4.5} strokeLinecap="round" />
          <path d="M -11 12 Q 0 23 11 12" fill="none" stroke={INK} strokeWidth={4.2} strokeLinecap="round" />
        </g>
      );
    case 'laugh':
      return (
        <g>
          {blush}
          <path d="M -27 -1 Q -18 -13 -9 -1" fill="none" stroke={INK} strokeWidth={4.5} strokeLinecap="round" />
          <path d="M 9 -1 Q 18 -13 27 -1" fill="none" stroke={INK} strokeWidth={4.5} strokeLinecap="round" />
          <path d="M -14 10 Q 0 29 14 10 Z" fill="#F472B6" stroke={INK} strokeWidth={3.8} strokeLinejoin="round" />
          <path d="M -9 11 L 9 11" stroke="#FFFFFF" strokeWidth={3.2} strokeLinecap="round" />
        </g>
      );
    case 'closedSmile':
      return (
        <g>
          {blush}
          <path d="M -26 -2 Q -18 6 -10 -2" fill="none" stroke={INK} strokeWidth={4.3} strokeLinecap="round" />
          <path d="M 10 -2 Q 18 6 26 -2" fill="none" stroke={INK} strokeWidth={4.3} strokeLinecap="round" />
          <path d="M -10 13 Q 0 22 10 13" fill="none" stroke={INK} strokeWidth={4.2} strokeLinecap="round" />
        </g>
      );
    case 'shocked':
      return (
        <g>
          <path d="M -25 -16 Q -17 -21 -10 -15" fill="none" stroke={INK} strokeWidth={3.6} strokeLinecap="round" />
          <path d="M 10 -15 Q 17 -21 25 -16" fill="none" stroke={INK} strokeWidth={3.6} strokeLinecap="round" />
          <circle cx={-17} cy={-1} r={10} fill="#FFFFFF" stroke={INK} strokeWidth={4} />
          <circle cx={17} cy={-1} r={10} fill="#FFFFFF" stroke={INK} strokeWidth={4} />
          <circle cx={-17} cy={-1} r={3.6} fill={INK} />
          <circle cx={17} cy={-1} r={3.6} fill={INK} />
          <ellipse cx={0} cy={17} rx={7} ry={9.5} fill={INK} />
        </g>
      );
    case 'sad':
      return (
        <g>
          <path d="M -26 -12 Q -18 -15 -10 -18" fill="none" stroke={INK} strokeWidth={3.6} strokeLinecap="round" />
          <path d="M 10 -18 Q 18 -15 26 -12" fill="none" stroke={INK} strokeWidth={3.6} strokeLinecap="round" />
          {renderOpenEyes(2.5, 0)}
          <path d="M -9 18 Q 0 12 9 18" fill="none" stroke={INK} strokeWidth={4} strokeLinecap="round" />
        </g>
      );
    case 'teary':
      return (
        <g>
          <path d="M -27 -11 Q -18 -14 -10 -18" fill="none" stroke={INK} strokeWidth={3.8} strokeLinecap="round" />
          <path d="M 10 -18 Q 18 -14 27 -11" fill="none" stroke={INK} strokeWidth={3.8} strokeLinecap="round" />
          {renderOpenEyes(2, 0)}
          <ellipse cx={-18} cy={7} rx={7} ry={3} fill="#93C5FD" opacity={0.85} />
          <ellipse cx={18} cy={7} rx={7} ry={3} fill="#93C5FD" opacity={0.85} />
          <path
            d={`M -21 ${7 + tearY * 0.4} Q -25 ${16 + tearY * 0.6} -21 ${20 + tearY * 0.6} Q -17 ${16 + tearY * 0.6} -21 ${7 + tearY * 0.4} Z`}
            fill="#60A5FA"
            stroke="#1D4ED8"
            strokeWidth={1.6}
          />
          <path d="M -9 19 Q 0 13 9 19" fill="none" stroke={INK} strokeWidth={4} strokeLinecap="round" />
        </g>
      );
    case 'serious':
      return (
        <g>
          <path d="M -27 -15 L -10 -10" fill="none" stroke={INK} strokeWidth={4} strokeLinecap="round" />
          <path d="M 27 -15 L 10 -10" fill="none" stroke={INK} strokeWidth={4} strokeLinecap="round" />
          {renderOpenEyes(0, 0)}
          <path d="M -9 15 Q 0 13 9 15" fill="none" stroke={INK} strokeWidth={4} strokeLinecap="round" />
        </g>
      );
    case 'thoughtful':
      return (
        <g>
          <path d="M -25 -14 L -11 -14" fill="none" stroke={INK} strokeWidth={3.5} strokeLinecap="round" />
          <path d="M 11 -15 L 25 -13" fill="none" stroke={INK} strokeWidth={3.5} strokeLinecap="round" />
          {renderOpenEyes(-1.5, 2)}
          <path d="M -7 16 L 7 15" fill="none" stroke={INK} strokeWidth={3.8} strokeLinecap="round" />
        </g>
      );
    case 'gentleSmile':
      return (
        <g>
          <ellipse cx={-27} cy={10} rx={9} ry={4.5} fill="#F9A8D4" opacity={0.55} />
          <ellipse cx={27} cy={10} rx={9} ry={4.5} fill="#F9A8D4" opacity={0.55} />
          {renderOpenEyes(0, 0)}
          <path d="M -9 13 Q 0 21 9 13" fill="none" stroke={INK} strokeWidth={4} strokeLinecap="round" />
        </g>
      );
    default:
      return (
        <g>
          {renderOpenEyes(0, 0)}
          <path d="M -8 14 Q 0 18 8 14" fill="none" stroke={INK} strokeWidth={3.8} strokeLinecap="round" />
        </g>
      );
  }
};

export const renderStickArms = (pose: Pose, frame: number, walkPhase: number) => {
  const hand = (hx: number, hy: number) => (
    <circle cx={hx} cy={hy} r={8.5} fill="#FFFFFF" stroke={INK} strokeWidth={4} />
  );
  if (pose === 'handsHip') {
    return (
      <g>
        <path d="M -30 -138 Q -58 -114 -32 -90" fill="none" stroke={INK} strokeWidth={10.5} strokeLinecap="round" />
        <path d="M 30 -138 Q 58 -114 32 -90" fill="none" stroke={INK} strokeWidth={10.5} strokeLinecap="round" />
        {hand(-32, -90)}
        {hand(32, -90)}
      </g>
    );
  }
  if (pose === 'wave') {
    const waveAngle = Math.sin(frame * 0.45) * 14;
    return (
      <g>
        <path d="M -30 -138 Q -48 -108 -42 -82" fill="none" stroke={INK} strokeWidth={10.5} strokeLinecap="round" />
        {hand(-42, -82)}
        <path
          d={`M 30 -138 Q 56 -160 ${62 + waveAngle * 0.6} ${-196 + Math.abs(waveAngle) * 0.3}`}
          fill="none"
          stroke={INK}
          strokeWidth={10.5}
          strokeLinecap="round"
        />
        {hand(62 + waveAngle * 0.6, -196 + Math.abs(waveAngle) * 0.3)}
      </g>
    );
  }
  if (pose === 'reach') {
    return (
      <g>
        <path d="M -30 -138 Q -44 -108 -38 -82" fill="none" stroke={INK} strokeWidth={10.5} strokeLinecap="round" />
        {hand(-38, -82)}
        <path d="M 30 -138 Q 66 -152 104 -168" fill="none" stroke={INK} strokeWidth={10.5} strokeLinecap="round" />
        {hand(104, -168)}
      </g>
    );
  }
  if (pose === 'claspChest') {
    return (
      <g>
        <path d="M -30 -138 Q -46 -112 -8 -108" fill="none" stroke={INK} strokeWidth={10.5} strokeLinecap="round" />
        <path d="M 30 -138 Q 46 -112 8 -108" fill="none" stroke={INK} strokeWidth={10.5} strokeLinecap="round" />
        {hand(-6, -108)}
        {hand(6, -108)}
      </g>
    );
  }
  if (pose === 'headDown') {
    return (
      <g>
        <path d="M -30 -134 Q -42 -100 -24 -76" fill="none" stroke={INK} strokeWidth={10.5} strokeLinecap="round" />
        <path d="M 30 -134 Q 42 -100 24 -76" fill="none" stroke={INK} strokeWidth={10.5} strokeLinecap="round" />
        {hand(-24, -76)}
        {hand(24, -76)}
      </g>
    );
  }
  if (pose === 'sit') {
    return (
      <g>
        <path d="M -30 -136 Q -48 -104 -26 -82" fill="none" stroke={INK} strokeWidth={10.5} strokeLinecap="round" />
        <path d="M 30 -136 Q 48 -104 26 -82" fill="none" stroke={INK} strokeWidth={10.5} strokeLinecap="round" />
        {hand(-26, -82)}
        {hand(26, -82)}
      </g>
    );
  }
  const swing = walkPhase * 18;
  return (
    <g>
      <path d={`M -30 -138 Q ${-44 - swing * 0.3} -108 ${-42 - swing} -80`} fill="none" stroke={INK} strokeWidth={10.5} strokeLinecap="round" />
      <path d={`M 30 -138 Q ${44 + swing * 0.3} -108 ${42 + swing} -80`} fill="none" stroke={INK} strokeWidth={10.5} strokeLinecap="round" />
      {hand(-42 - swing, -80)}
      {hand(42 + swing, -80)}
    </g>
  );
};

export const renderStickLegs = (
  pose: Pose,
  walkPhase: number,
  isFemale: boolean,
  shoeColor: string = INK,
  whiteSocks = false
) => {
  const legTop = isFemale ? -56 : -72;
  if (pose === 'sit') {
    return (
      <g>
        <line x1={-16} y1={legTop} x2={-18} y2={-8} stroke={INK} strokeWidth={11} strokeLinecap="round" />
        <line x1={16} y1={legTop} x2={18} y2={-8} stroke={INK} strokeWidth={11} strokeLinecap="round" />
        <ellipse cx={-20} cy={-4} rx={12} ry={6} fill={shoeColor} />
        <ellipse cx={20} cy={-4} rx={12} ry={6} fill={shoeColor} />
      </g>
    );
  }
  const stride = walkPhase * 22;
  const liftL = Math.max(0, walkPhase) * 10;
  const liftR = Math.max(0, -walkPhase) * 10;
  return (
    <g>
      <line x1={-15} y1={legTop} x2={-16 - stride} y2={-6 - liftL} stroke={INK} strokeWidth={11} strokeLinecap="round" />
      <line x1={15} y1={legTop} x2={16 + stride} y2={-6 - liftR} stroke={INK} strokeWidth={11} strokeLinecap="round" />
      {whiteSocks && (
        <>
          <line x1={-15.4} y1={-34} x2={-16 - stride * 0.85} y2={-10 - liftL} stroke="#FFFFFF" strokeWidth={6} strokeLinecap="round" />
          <line x1={15.4} y1={-34} x2={16 + stride * 0.85} y2={-10 - liftR} stroke="#FFFFFF" strokeWidth={6} strokeLinecap="round" />
        </>
      )}
      <ellipse cx={-18 - stride} cy={-4 - liftL} rx={12} ry={6} fill={shoeColor} />
      <ellipse cx={18 + stride} cy={-4 - liftR} rx={12} ry={6} fill={shoeColor} />
    </g>
  );
};

interface CharacterShellProps {
  x?: number;
  y?: number;
  scale?: number;
  flipX?: boolean;
  pose?: Pose;
  expression?: Expression;
  frame?: number;
  isFemale?: boolean;
  eyeColor: string;
  shoeColor?: string;
  whiteSocks?: boolean;
  aura?: boolean;
  ghostTint?: string;
  opacity?: number;
  showExclamation?: boolean;
  /** Rendered STRICTLY BEHIND legs, arms, and torso so long hair never covers uniforms */
  hairBack?: React.ReactNode;
  torsoFront: React.ReactNode;
  torsoBack: React.ReactNode;
  hairFront: React.ReactNode;
  headBack: React.ReactNode;
}

/** Structural shell enforcing exact CurioVault SVG layer order across every episode character. */
export const CharacterShell: React.FC<CharacterShellProps> = ({
  x = 0,
  y = 0,
  scale = 1,
  flipX = false,
  pose = 'idle',
  expression = 'neutral',
  frame = 0,
  isFemale = false,
  eyeColor,
  shoeColor = INK,
  whiteSocks = false,
  aura = false,
  ghostTint,
  opacity = 1,
  showExclamation = false,
  hairBack,
  torsoFront,
  torsoBack,
  hairFront,
  headBack,
}) => {
  const walkPhase = pose === 'walk' || pose === 'walkAway' ? Math.sin(frame * 0.34) : 0;
  const idleBob =
    pose === 'walk' || pose === 'walkAway'
      ? Math.abs(Math.sin(frame * 0.34)) * -8
      : Math.sin(frame * 0.1) * 2.5;
  const headTilt =
    pose === 'headDown' ? 14 : expression === 'thoughtful' ? -5 : Math.sin(frame * 0.08) * 1.5;
  const headY = pose === 'headDown' ? -194 : -204;
  const isBackView = pose === 'walkAway';
  const frontArms = pose === 'claspChest' || pose === 'reach';

  return (
    <g transform={`translate(${x}, ${y}) scale(${flipX ? -scale : scale}, ${scale})`} opacity={opacity}>
      {!ghostTint && <ellipse cx={0} cy={2} rx={42} ry={10} fill="rgba(20, 14, 38, 0.22)" />}
      {aura && (
        <g opacity={0.45 + Math.sin(frame * 0.14) * 0.12}>
          <ellipse cx={0} cy={-150} rx={98} ry={145} fill="url(#characterAuraGrad)" />
        </g>
      )}
      <g transform={`translate(0, ${idleBob})`}>
        {!isBackView && hairBack && <g transform={`translate(0, ${headY})`}>{hairBack}</g>}
        {renderStickLegs(pose, walkPhase, isFemale, shoeColor, whiteSocks)}
        {!frontArms && renderStickArms(pose, frame, walkPhase)}
        {isBackView ? torsoBack : torsoFront}
        {frontArms && renderStickArms(pose, frame, walkPhase)}
        <g transform={`translate(0, ${headY}) rotate(${headTilt})`}>
          {isBackView ? (
            headBack
          ) : (
            <g>
              <circle cx={0} cy={0} r={53} fill={ghostTint ?? '#FFFFFF'} stroke={INK} strokeWidth={5.5} />
              <g opacity={ghostTint ? 0.85 : 1}>{renderFace(eyeColor, expression, frame, isFemale)}</g>
              {hairFront}
            </g>
          )}
        </g>
        {showExclamation && (
          <g transform="translate(0, -296)">
            <rect x={-7} y={-34} width={14} height={36} rx={7} fill="#FFFFFF" stroke={INK} strokeWidth={4.5} />
            <circle cx={0} cy={14} r={7.5} fill="#FFFFFF" stroke={INK} strokeWidth={4.5} />
          </g>
        )}
      </g>
    </g>
  );
};
