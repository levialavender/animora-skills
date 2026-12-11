import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';

export const ANIMORA_COLORS = {
  ink: '#1E1B24',
  white: '#FFFFFF',
  purple: '#8B5CF6',
  purpleLight: '#A78BFA',
  purpleSoft: '#DDD6FE',
  lavender: '#EDE9FE',
  pinkGlow: '#F472B6',
  darkBg: '#171326',
  darkDeep: '#0D0A14',
} as const;

export interface CaptionChunk {
  start: number;
  end: number;
  words: { text: string; highlight?: boolean }[];
}

export const DynamicCaption: React.FC<{ captions: CaptionChunk[] }> = ({ captions }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const timeSec = frame / fps;

  const active = captions.find((c) => timeSec >= c.start && timeSec < c.end);
  if (!active) return null;

  const localFrame = Math.max(0, Math.round((timeSec - active.start) * fps));
  const pop = spring({
    frame: localFrame,
    fps,
    config: { damping: 14, stiffness: 260, mass: 0.55 },
  });
  const scale = interpolate(pop, [0, 1], [0.84, 1]);

  return (
    <div
      style={{
        position: 'absolute',
        left: 56,
        right: 56,
        bottom: 245,
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        pointerEvents: 'none',
        zIndex: 50,
      }}
    >
      <div
        style={{
          transform: `scale(${scale})`,
          fontFamily: "'Fredoka', 'Nunito', 'Segoe UI', sans-serif",
          fontWeight: 700,
          fontSize: 64,
          lineHeight: 1.18,
          textAlign: 'center',
          letterSpacing: '0.01em',
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'center',
          gap: '0 16px',
          filter: 'drop-shadow(0 6px 10px rgba(15, 10, 30, 0.55))',
        }}
      >
        {active.words.map((w, i) => (
          <span
            key={i}
            style={{
              color: w.highlight ? '#C4B5FD' : '#FFFFFF',
              WebkitTextStroke: '11px #1E1B24',
              paintOrder: 'stroke fill',
              textShadow: w.highlight ? '0 0 24px rgba(139, 92, 246, 0.65)' : 'none',
            }}
          >
            {w.text}
          </span>
        ))}
      </div>
    </div>
  );
};

interface ScreenTitleProps {
  text: string;
  subBadge?: string;
  startFrame?: number;
  variant?: 'top' | 'card';
}

export const ScreenTitle: React.FC<ScreenTitleProps> = ({
  text,
  subBadge,
  startFrame = 4,
  variant = 'top',
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  if (frame < startFrame) return null;
  const f = frame - startFrame;
  const enter = spring({
    frame: f,
    fps,
    config: { damping: 14, stiffness: 180, mass: 0.7 },
  });
  const translateY = interpolate(enter, [0, 1], [-36, 0]);
  const opacity = interpolate(enter, [0, 0.5], [0, 1], { extrapolateRight: 'clamp' });

  if (variant === 'card') {
    return (
      <div
        style={{
          position: 'absolute',
          top: 230,
          left: 72,
          right: 72,
          display: 'flex',
          justifyContent: 'center',
          opacity,
          transform: `translateY(${translateY}px) scale(${interpolate(enter, [0, 1], [0.9, 1])})`,
          zIndex: 40,
        }}
      >
        <div
          style={{
            position: 'relative',
            background: 'rgba(30, 22, 56, 0.92)',
            border: '5px solid #EDE9FE',
            borderRadius: 28,
            padding: '34px 48px',
            boxShadow: '0 18px 45px rgba(139, 92, 246, 0.35)',
            textAlign: 'center',
          }}
        >
          <svg
            width={34}
            height={30}
            viewBox="0 0 34 30"
            style={{ position: 'absolute', top: -17, left: '50%', transform: 'translateX(-50%)' }}
          >
            <path
              d="M 17 27 C 17 27 3 18 3 9.5 C 3 5 6.5 2 10.5 2 C 13.5 2 15.8 3.8 17 6.2 C 18.2 3.8 20.5 2 23.5 2 C 27.5 2 31 5 31 9.5 C 31 18 17 27 17 27 Z"
              fill={ANIMORA_COLORS.purpleLight}
              stroke={ANIMORA_COLORS.ink}
              strokeWidth={3}
            />
          </svg>
          <div
            style={{
              fontFamily: "'Fredoka', 'Plus Jakarta Sans', sans-serif",
              fontWeight: 700,
              fontSize: 54,
              lineHeight: 1.2,
              whiteSpace: 'pre-line',
              color: '#FFFFFF',
              letterSpacing: '0.03em',
            }}
          >
            {text}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      style={{
        position: 'absolute',
        top: 155,
        left: 56,
        right: 56,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 16,
        opacity,
        transform: `translateY(${translateY}px)`,
        zIndex: 40,
      }}
    >
      <div
        style={{
          fontFamily: "'Fredoka', 'Plus Jakarta Sans', sans-serif",
          fontWeight: 700,
          fontSize: 60,
          lineHeight: 1.15,
          textAlign: 'center',
          whiteSpace: 'pre-line',
          color: '#EDE9FE',
          WebkitTextStroke: '11px #1E1B24',
          paintOrder: 'stroke fill',
          letterSpacing: '0.03em',
          filter: 'drop-shadow(0 8px 16px rgba(20, 12, 42, 0.45))',
        }}
      >
        {text}
      </div>
      {subBadge && (
        <div
          style={{
            background: ANIMORA_COLORS.purple,
            border: '4px solid #1E1B24',
            borderRadius: 999,
            padding: '10px 30px',
            fontFamily: "'Plus Jakarta Sans', 'Fredoka', sans-serif",
            fontWeight: 800,
            fontSize: 28,
            color: '#FFFFFF',
            letterSpacing: '0.06em',
            boxShadow: '0 6px 0 #1E1B24',
          }}
        >
          {subBadge}
        </div>
      )}
    </div>
  );
};

interface WhipWrapperProps {
  children: React.ReactNode;
  durationInFrames: number;
  whipIn?: boolean;
  whipOut?: boolean;
  fadeIn?: boolean;
  fadeOut?: boolean;
}

export const WhipWrapper: React.FC<WhipWrapperProps> = ({
  children,
  durationInFrames,
  whipIn = false,
  whipOut = false,
  fadeIn = false,
  fadeOut = false,
}) => {
  const frame = useCurrentFrame();
  const whipFrames = 6;

  let tx = 0;
  let blurX = 0;
  let opacity = 1;

  if (whipIn && frame < whipFrames) {
    const p = frame / whipFrames;
    const ease = 1 - Math.pow(1 - p, 3);
    tx = (1 - ease) * 520;
    blurX = (1 - ease) * 32;
    opacity = interpolate(p, [0, 0.35], [0.35, 1], { extrapolateRight: 'clamp' });
  }
  if (whipOut && frame > durationInFrames - whipFrames) {
    const p = (frame - (durationInFrames - whipFrames)) / whipFrames;
    const ease = p * p * p;
    tx = -ease * 520;
    blurX = ease * 32;
    opacity = interpolate(p, [0.55, 1], [1, 0.3], { extrapolateLeft: 'clamp' });
  }
  if (fadeIn && frame < 10) {
    opacity *= interpolate(frame, [0, 10], [0, 1]);
  }
  if (fadeOut && frame > durationInFrames - 12) {
    opacity *= interpolate(frame, [durationInFrames - 12, durationInFrames], [1, 0]);
  }

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        overflow: 'hidden',
        opacity,
        transform: tx !== 0 ? `translateX(${tx}px) scaleX(${1 + blurX * 0.004})` : undefined,
        filter: blurX > 0.5 ? `blur(${blurX * 0.45}px)` : undefined,
      }}
    >
      {children}
    </div>
  );
};

interface AnimoraOutroProps {
  startFrame: number;
  durationInFrames: number;
  ctaLine1?: string;
  ctaLine2?: string;
}

/** Signature Animora lowercase serif outro ('animora' in Cormorant Garamond + balanced 2-line Follow CTA) */
export const AnimoraOutro: React.FC<AnimoraOutroProps> = ({
  startFrame,
  durationInFrames,
  ctaLine1 = 'Follow untuk cerita anime',
  ctaLine2 = '& sisi psikologi lainnya',
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  if (frame < startFrame) return null;
  const logoPop = spring({
    frame: Math.max(0, frame - (startFrame + 4)),
    fps,
    config: { damping: 15, stiffness: 110 },
  });
  const ctaPop = spring({
    frame: Math.max(0, frame - (startFrame + 16)),
    fps,
    config: { damping: 16, stiffness: 100 },
  });
  const logoOut = interpolate(frame, [durationInFrames - 22, durationInFrames], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        opacity: logoPop * logoOut,
        transform: `translateY(${interpolate(logoPop, [0, 1], [18, 0])}px)`,
        zIndex: 60,
      }}
    >
      <div
        style={{
          position: 'absolute',
          width: 620,
          height: 280,
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(139,92,246,0.28) 0%, rgba(139,92,246,0) 72%)',
        }}
      />
      <div
        style={{
          fontFamily: "'Cormorant Garamond', Georgia, serif",
          fontWeight: 600,
          fontSize: 142,
          lineHeight: 1.0,
          letterSpacing: '0.07em',
          color: '#FAF8FF',
          display: 'flex',
          alignItems: 'baseline',
          paddingLeft: '0.07em',
          textShadow: '0 6px 32px rgba(139, 92, 246, 0.35)',
        }}
      >
        animor
        <span style={{ color: '#C4B5FD', fontStyle: 'italic' }}>a</span>
      </div>
      <div
        style={{
          marginTop: 22,
          width: interpolate(logoPop, [0, 1], [0, 260]),
          height: 2,
          borderRadius: 999,
          background: 'linear-gradient(90deg, rgba(139,92,246,0) 0%, #A78BFA 50%, rgba(139,92,246,0) 100%)',
          boxShadow: '0 0 16px rgba(167, 139, 250, 0.7)',
        }}
      />
      <div
        style={{
          marginTop: 34,
          opacity: ctaPop * logoOut,
          transform: `translateY(${interpolate(ctaPop, [0, 1], [14, 0])}px)`,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 14,
        }}
      >
        <div
          style={{
            fontFamily: "'Plus Jakarta Sans', sans-serif",
            fontWeight: 500,
            fontSize: 30,
            lineHeight: 1.45,
            color: '#DDD6FE',
            letterSpacing: '0.02em',
            textAlign: 'center',
          }}
        >
          {ctaLine1}
          <br />
          {ctaLine2}
        </div>
        <div
          style={{
            padding: '8px 26px',
            borderRadius: 999,
            border: '1.5px solid rgba(196, 181, 253, 0.45)',
            background: 'rgba(139, 92, 246, 0.14)',
            fontFamily: "'Plus Jakarta Sans', sans-serif",
            fontWeight: 700,
            fontSize: 22,
            letterSpacing: '0.12em',
            color: '#EDE9FE',
          }}
        >
          + FOLLOW
        </div>
      </div>
    </div>
  );
};

export interface ThumbnailSegment {
  text: string;
  color?: string;
  glow?: string;
}

export interface ThumbnailOverlayProps {
  /** Balanced title lines (pure video title ONLY — never include episode numbers like "Episode 04"). */
  lines: ThumbnailSegment[][];
  /** Show subtle lowercase serif 'animora' watermark at bottom (default: true). */
  showWatermark?: boolean;
  /** Title font size in px (default: 68). */
  fontSize?: number;
  /** Top offset for title block in px (default: 102). */
  topOffset?: number;
  /** Accent gradient for the divider line below the title. */
  accentGradient?: string;
}

/**
 * Dedicated Frame 0 Thumbnail Cover 2D Overlay (pure video title + optional subtle 'animora' watermark).
 * Render ONLY when global frame === 0, with zero DynamicCaption and zero ScreenTitle.
 */
export const ThumbnailOverlay: React.FC<ThumbnailOverlayProps> = ({
  lines,
  showWatermark = true,
  fontSize = 68,
  topOffset = 102,
  accentGradient = 'linear-gradient(90deg, rgba(139,92,246,0) 0%, #A78BFA 50%, rgba(139,92,246,0) 100%)',
}) => (
  <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 70 }}>
    {/* Top & bottom cinematic readability scrims */}
    <div
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        height: 620,
        background:
          'linear-gradient(180deg, rgba(11, 7, 22, 0.90) 0%, rgba(16, 11, 30, 0.62) 64%, rgba(16, 11, 30, 0) 100%)',
      }}
    />
    <div
      style={{
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        height: 320,
        background:
          'linear-gradient(0deg, rgba(10, 7, 20, 0.92) 0%, rgba(13, 10, 22, 0.52) 52%, rgba(13, 10, 22, 0) 100%)',
      }}
    />

    {/* Subtle Animora vignette frame */}
    <div
      style={{
        position: 'absolute',
        inset: 34,
        borderRadius: 34,
        border: '2px solid rgba(196, 181, 253, 0.22)',
        boxShadow: 'inset 0 0 60px rgba(139, 92, 246, 0.14)',
      }}
    />

    {/* Bold Editorial Video Title */}
    <div
      style={{
        position: 'absolute',
        top: topOffset,
        left: 56,
        right: 56,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        textAlign: 'center',
      }}
    >
      <div
        style={{
          fontFamily: "'Fredoka', 'Plus Jakarta Sans', sans-serif",
          fontWeight: 700,
          fontSize,
          lineHeight: 1.12,
          letterSpacing: '0.01em',
          color: '#FFFFFF',
          WebkitTextStroke: '13px #161122',
          paintOrder: 'stroke fill',
          filter: 'drop-shadow(0 10px 24px rgba(10, 6, 22, 0.85))',
        }}
      >
        {lines.map((line, li) => (
          <div key={li}>
            {line.map((seg, si) => (
              <span
                key={si}
                style={{
                  color: seg.color ?? '#FFFFFF',
                  textShadow: seg.glow ?? 'none',
                }}
              >
                {seg.text}
              </span>
            ))}
          </div>
        ))}
      </div>

      <div
        style={{
          marginTop: 22,
          width: 340,
          height: 5,
          borderRadius: 999,
          background: accentGradient,
          boxShadow: '0 0 22px rgba(168, 85, 247, 0.72)',
        }}
      />
    </div>

    {/* Optional Subtle Lowercase Serif Animora Watermark */}
    {showWatermark && (
      <div
        style={{
          position: 'absolute',
          bottom: 94,
          left: 0,
          right: 0,
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'baseline',
        }}
      >
        <div
          style={{
            fontFamily: "'Cormorant Garamond', Georgia, serif",
            fontWeight: 600,
            fontSize: 64,
            lineHeight: 1,
            letterSpacing: '0.08em',
            color: 'rgba(250, 248, 255, 0.88)',
            paddingLeft: '0.08em',
            textShadow: '0 4px 22px rgba(139, 92, 246, 0.55)',
          }}
        >
          animor
          <span style={{ color: '#C4B5FD', fontStyle: 'italic' }}>a</span>
        </div>
      </div>
    )}
  </div>
);
