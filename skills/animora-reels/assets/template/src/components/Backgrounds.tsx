import React from 'react';
import { ANIMORA_COLORS } from './Overlays';

const INK = ANIMORA_COLORS.ink;
const WIDTH = 1080;
const HEIGHT = 1920;

export const SharedDefs: React.FC = () => (
  <defs>
    <radialGradient id="characterAuraGrad" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#DDD6FE" stopOpacity="0.9" />
      <stop offset="55%" stopColor="#8B5CF6" stopOpacity="0.35" />
      <stop offset="100%" stopColor="#8B5CF6" stopOpacity="0" />
    </radialGradient>
    <radialGradient id="warmLampGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#FEF08A" stopOpacity="0.85" />
      <stop offset="45%" stopColor="#FDE68A" stopOpacity="0.28" />
      <stop offset="100%" stopColor="#FDE68A" stopOpacity="0" />
    </radialGradient>
    <radialGradient id="tvGlow" cx="50%" cy="50%" r="55%">
      <stop offset="0%" stopColor="#C4B5FD" stopOpacity="0.55" />
      <stop offset="60%" stopColor="#8B5CF6" stopOpacity="0.18" />
      <stop offset="100%" stopColor="#8B5CF6" stopOpacity="0" />
    </radialGradient>
    <radialGradient id="heartGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#F9A8D4" stopOpacity="1" />
      <stop offset="40%" stopColor="#8B5CF6" stopOpacity="0.65" />
      <stop offset="100%" stopColor="#8B5CF6" stopOpacity="0" />
    </radialGradient>
    <linearGradient id="darkRoomWall" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#261F42" />
      <stop offset="70%" stopColor="#352B59" />
      <stop offset="100%" stopColor="#1E1836" />
    </linearGradient>
    <linearGradient id="hallwayWall" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#F5F0FF" />
      <stop offset="62%" stopColor="#EDE4FA" />
      <stop offset="100%" stopColor="#D8C9EC" />
    </linearGradient>
    <linearGradient id="twilightSky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#2E2252" />
      <stop offset="35%" stopColor="#6D4C9E" />
      <stop offset="68%" stopColor="#C489B8" />
      <stop offset="100%" stopColor="#F8C8A6" />
    </linearGradient>
    <linearGradient id="bokehBg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#2B224B" />
      <stop offset="50%" stopColor="#3F2E6E" />
      <stop offset="100%" stopColor="#231A3E" />
    </linearGradient>
    <linearGradient id="mirrorRoomBg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#241C40" />
      <stop offset="60%" stopColor="#3C2E66" />
      <stop offset="100%" stopColor="#22193B" />
    </linearGradient>
  </defs>
);

export const DarkLivingRoomBg: React.FC<{ lampOn?: boolean }> = ({ lampOn = true }) => (
  <g>
    <rect x={0} y={0} width={WIDTH} height={HEIGHT} fill="url(#darkRoomWall)" />
    <g transform="translate(80, 290)">
      <rect x={0} y={0} width={220} height={310} rx={8} fill="#141029" stroke={INK} strokeWidth={6} />
      <line x1={110} y1={0} x2={110} y2={310} stroke={INK} strokeWidth={5} />
      <line x1={0} y1={155} x2={220} y2={155} stroke={INK} strokeWidth={5} />
      <circle cx={162} cy={72} r={22} fill="#FEF3C7" />
      <circle cx={170} cy={66} r={20} fill="#141029" />
      <circle cx={48} cy={56} r={3.5} fill="#DDD6FE" />
      <circle cx={78} cy={112} r={2.8} fill="#EDE9FE" />
      <path d="M -18 -8 L 36 -8 Q 16 140 28 320 L -18 320 Z" fill="#4C3B78" stroke={INK} strokeWidth={5} />
      <path d="M 238 -8 L 184 -8 Q 204 140 192 320 L 238 320 Z" fill="#4C3B78" stroke={INK} strokeWidth={5} />
    </g>
    <g transform="translate(915, 680)">
      {lampOn && <circle cx={0} cy={70} r={270} fill="url(#warmLampGlow)" />}
      <line x1={0} y1={130} x2={0} y2={620} stroke="#D9B45B" strokeWidth={11} strokeLinecap="round" />
      <ellipse cx={0} cy={622} rx={48} ry={12} fill="#B7923E" stroke={INK} strokeWidth={4.5} />
      <path d="M -52 130 L -34 15 L 34 15 L 52 130 Z" fill={lampOn ? '#FEF9C3' : '#94A3B8'} stroke={INK} strokeWidth={5.5} strokeLinejoin="round" />
    </g>
    <rect x={0} y={1290} width={WIDTH} height={630} fill="#2A2238" stroke={INK} strokeWidth={6} />
    <rect x={0} y={1276} width={WIDTH} height={24} fill="#3E3254" stroke={INK} strokeWidth={4.5} />
    <ellipse cx={540} cy={1460} rx={420} ry={95} fill="#3B3466" stroke={INK} strokeWidth={5.5} />
  </g>
);

export const SchoolHallwayBg: React.FC<{ scrollX?: number }> = ({ scrollX = 0 }) => {
  const offset = -(scrollX % 360);
  return (
    <g>
      <rect x={0} y={0} width={WIDTH} height={HEIGHT} fill="url(#hallwayWall)" />
      <g transform={`translate(${offset}, 0)`}>
        {[0, 1, 2, 3, 4].map((i) => (
          <g key={i} transform={`translate(${i * 360 - 120}, 240)`}>
            <rect x={30} y={0} width={270} height={540} rx={6} fill="#DCEBFF" stroke={INK} strokeWidth={6} />
            <rect x={33} y={3} width={264} height={240} fill="#E0E7FF" />
            <circle cx={105} cy={430} r={90} fill="#86EFAC" stroke={INK} strokeWidth={4} />
            <circle cx={215} cy={455} r={80} fill="#4ADE80" stroke={INK} strokeWidth={4} />
            <rect x={33} y={470} width={264} height={67} fill="#A7F3D0" />
            <line x1={165} y1={0} x2={165} y2={540} stroke={INK} strokeWidth={5} />
            <line x1={30} y1={270} x2={300} y2={270} stroke={INK} strokeWidth={5} />
            <polygon points="30,540 300,540 160,1150 -110,1150" fill="#FEF9C3" opacity={0.22} />
            <rect x={315} y={140} width={30} height={650} fill="#E9D5FF" stroke={INK} strokeWidth={4} />
          </g>
        ))}
      </g>
      <rect x={0} y={840} width={WIDTH} height={380} fill="#DDD0EE" stroke={INK} strokeWidth={6} />
      <rect x={0} y={1220} width={WIDTH} height={700} fill="#C89F7B" stroke={INK} strokeWidth={6} />
      <g transform={`translate(${offset}, 0)`} opacity={0.35}>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <line key={i} x1={i * 260 - 100} y1={1220} x2={i * 260 - 260} y2={1920} stroke={INK} strokeWidth={4} />
        ))}
      </g>
    </g>
  );
};

export const SoftBokehBg: React.FC<{ frame: number }> = ({ frame }) => {
  const circles = [
    { x: 160, y: 310, r: 95, c: '#A78BFA' },
    { x: 880, y: 260, r: 120, c: '#C4B5FD' },
    { x: 240, y: 840, r: 75, c: '#F472B6' },
    { x: 920, y: 740, r: 110, c: '#8B5CF6' },
    { x: 540, y: 460, r: 160, c: '#DDD6FE' },
    { x: 150, y: 1460, r: 130, c: '#8B5CF6' },
    { x: 860, y: 1520, r: 100, c: '#F9A8D4' },
  ];
  return (
    <g>
      <rect x={0} y={0} width={WIDTH} height={HEIGHT} fill="url(#bokehBg)" />
      {circles.map((b, i) => (
        <circle
          key={i}
          cx={b.x + Math.sin(frame * 0.025 + i) * 20}
          cy={b.y + Math.cos(frame * 0.02 + i * 1.4) * 18}
          r={b.r}
          fill={b.c}
          opacity={0.14}
        />
      ))}
    </g>
  );
};

export const TwilightSchoolFieldBg: React.FC<{ frame: number }> = ({ frame }) => (
  <g>
    <rect x={0} y={0} width={WIDTH} height={HEIGHT} fill="url(#twilightSky)" />
    <circle cx={540} cy={920} r={340} fill="#FDE68A" opacity={0.28} />
    <circle cx={540} cy={920} r={160} fill="#FEF3C7" opacity={0.38} />
    {[0, 1, 2].map((b) => {
      const bx = 250 + b * 170 + frame * 0.25;
      const by = 430 + (b % 2) * 55 + Math.sin(frame * 0.08 + b) * 6;
      return (
        <path
          key={b}
          d={`M ${bx - 16} ${by + 4} Q ${bx - 8} ${by - 7} ${bx} ${by} Q ${bx + 8} ${by - 7} ${bx + 16} ${by + 4}`}
          fill="none"
          stroke="#3B2963"
          strokeWidth={3.5}
          strokeLinecap="round"
        />
      );
    })}
    <g transform="translate(0, 690)">
      <rect x={60} y={70} width={340} height={240} fill="#46336B" stroke={INK} strokeWidth={4.5} />
      <rect x={390} y={20} width={300} height={290} fill="#3A285B" stroke={INK} strokeWidth={4.5} />
      <rect x={680} y={85} width={340} height={225} fill="#46336B" stroke={INK} strokeWidth={4.5} />
      {[0, 1, 2, 3, 4].map((row) =>
        [0, 1, 2, 3, 4, 5, 6, 7].map((col) => {
          const wx = 95 + col * 115;
          const wy = 105 + row * 42;
          if (row === 0 && (col < 3 || col > 4)) return null;
          const lit = (row + col) % 3 !== 0;
          return <rect key={`${row}-${col}`} x={wx} y={wy} width={46} height={22} rx={3} fill={lit ? '#FDE68A' : '#2A1D45'} opacity={lit ? 0.65 : 0.7} />;
        })
      )}
    </g>
    <rect x={0} y={1025} width={WIDTH} height={895} fill="#6E7C64" stroke={INK} strokeWidth={6} />
    <polygon points="0,1240 1080,1240 1080,1510 0,1510" fill="#B59384" opacity={0.55} />
  </g>
);
