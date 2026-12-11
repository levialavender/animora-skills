import React, { useMemo } from 'react';
import * as THREE from 'three';
import {
  createSculptedHairLockGeometry,
  getBackHairCurtainGeometry,
  getSculptedBowTailGeometry,
  getSculptedBowWingGeometry,
  getSculptedHairBackShellGeometry,
  getSculptedHairCrownGeometry,
} from './chibiGeometry';

export interface CurvedHairStrandProps {
  /** 3D control points from scalp root to pointed anime tip (in head-local space) */
  points: [number, number, number][];
  width: number;
  thick?: number;
  taperRoot?: number;
  peakAt?: number;
  tipSharpness?: number;
  segments?: number;
  refCenter?: [number, number, number];
  mat: THREE.Material;
  castShadow?: boolean;
  position?: [number, number, number];
  rotation?: [number, number, number];
}

/**
 * Single sculpted curved 3D anime hair lock with almond cel-shading ridge and tapered point tip.
 * Replaces stiff raw ConeGeometry bangs & side locks!
 */
export const CurvedHairStrand3D: React.FC<CurvedHairStrandProps> = ({
  points,
  width,
  thick = width * 0.46,
  taperRoot = 0.56,
  peakAt = 0.30,
  tipSharpness = 1.25,
  segments = 18,
  refCenter = [0, 0.04, 0],
  mat,
  castShadow = false,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
}) => {
  const geom = useMemo(
    () =>
      createSculptedHairLockGeometry(points, width, thick, {
        taperRoot,
        peakAt,
        tipSharpness,
        segments,
        refCenter,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [JSON.stringify(points), width, thick, taperRoot, peakAt, tipSharpness, segments]
  );

  return (
    <mesh
      geometry={geom}
      material={mat}
      position={position}
      rotation={rotation}
      castShadow={castShadow}
    />
  );
};

/**
 * Organic sculpted anime hair crown + seamless back nape shell (zero flat bowl-cut shelf!).
 */
export const SculptedHairBase3D: React.FC<{
  hairMat: THREE.Material;
  castShadow?: boolean;
  scale?: [number, number, number];
}> = ({ hairMat, castShadow = true, scale = [1, 1, 1] }) => {
  const crownGeom = useMemo(() => getSculptedHairCrownGeometry(), []);
  const backShellGeom = useMemo(() => getSculptedHairBackShellGeometry(), []);

  return (
    <group scale={scale}>
      <mesh geometry={crownGeom} material={hairMat} castShadow={castShadow} />
      <mesh geometry={backShellGeom} material={hairMat} castShadow={false} />
    </group>
  );
};

export type BangStyle =
  | 'spikyMessy'
  | 'softParted'
  | 'fluffyChild'
  | 'sweptSide'
  | 'himeStraight';

/**
 * Multi-layered curved forehead bangs & cheek-hugging side locks!
 * Varied organic lengths frame eyebrows gracefully while keeping large jewel anime eyes 100% open!
 */
export const LayeredBangs3D: React.FC<{
  style: BangStyle;
  hairMat: THREE.Material;
  hairShadeMat?: THREE.Material;
  sideLockLength?: 'short' | 'cheek' | 'shoulder' | 'long';
  frame?: number;
  swayAmp?: number;
  castShadow?: boolean;
}> = ({
  style,
  hairMat,
  hairShadeMat,
  sideLockLength = 'cheek',
  frame = 0,
  swayAmp = 0.025,
  castShadow = false,
}) => {
  const shade = hairShadeMat ?? hairMat;
  const sideSway = Math.sin(frame * 0.14) * swayAmp;

  const frontLocks = useMemo(() => {
    if (style === 'spikyMessy') {
      // Dynamic asymmetrical shonen/male bangs curving naturally down to brow line
      return [
        {
          pts: [
            [-0.24, 0.39, 0.24],
            [-0.36, 0.23, 0.37],
            [-0.41, 0.05, 0.36],
            [-0.38, -0.07, 0.32],
          ],
          w: 0.098,
          th: 0.048,
        },
        {
          pts: [
            [-0.14, 0.425, 0.26],
            [-0.22, 0.26, 0.448],
            [-0.26, 0.11, 0.470],
            [-0.20, 0.015, 0.448],
          ],
          w: 0.096,
          th: 0.046,
        },
        {
          pts: [
            [-0.04, 0.435, 0.27],
            [-0.08, 0.27, 0.472],
            [-0.09, 0.13, 0.490],
            [-0.02, 0.035, 0.464],
          ],
          w: 0.092,
          th: 0.046,
        },
        {
          pts: [
            [0.05, 0.435, 0.27],
            [0.09, 0.27, 0.470],
            [0.11, 0.14, 0.486],
            [0.06, 0.055, 0.464],
          ],
          w: 0.082,
          th: 0.042,
        },
        {
          pts: [
            [0.15, 0.415, 0.25],
            [0.24, 0.25, 0.442],
            [0.29, 0.10, 0.456],
            [0.24, 0.01, 0.434],
          ],
          w: 0.098,
          th: 0.046,
        },
        {
          pts: [
            [0.25, 0.38, 0.23],
            [0.37, 0.22, 0.36],
            [0.42, 0.04, 0.35],
            [0.39, -0.08, 0.315],
          ],
          w: 0.098,
          th: 0.048,
        },
        // Overlapping top wispy layer
        {
          pts: [
            [-0.09, 0.44, 0.24],
            [-0.14, 0.30, 0.465],
            [-0.16, 0.18, 0.496],
            [-0.11, 0.09, 0.484],
          ],
          w: 0.066,
          th: 0.036,
        },
        {
          pts: [
            [0.11, 0.44, 0.24],
            [0.18, 0.30, 0.460],
            [0.21, 0.18, 0.488],
            [0.16, 0.09, 0.474],
          ],
          w: 0.066,
          th: 0.036,
        },
      ];
    }

    if (style === 'fluffyChild') {
      // Soft rounded adorable child bangs (Ushio!) framing brow softly
      return [
        {
          pts: [
            [-0.22, 0.395, 0.25],
            [-0.34, 0.23, 0.398],
            [-0.37, 0.08, 0.412],
            [-0.34, -0.01, 0.392],
          ],
          w: 0.096,
          th: 0.046,
        },
        {
          pts: [
            [-0.12, 0.425, 0.27],
            [-0.19, 0.26, 0.458],
            [-0.21, 0.13, 0.478],
            [-0.18, 0.055, 0.462],
          ],
          w: 0.094,
          th: 0.045,
        },
        {
          pts: [
            [-0.02, 0.435, 0.28],
            [-0.04, 0.27, 0.476],
            [-0.04, 0.15, 0.494],
            [-0.02, 0.075, 0.476],
          ],
          w: 0.090,
          th: 0.044,
        },
        {
          pts: [
            [0.08, 0.43, 0.275],
            [0.12, 0.265, 0.466],
            [0.14, 0.14, 0.484],
            [0.11, 0.065, 0.466],
          ],
          w: 0.092,
          th: 0.044,
        },
        {
          pts: [
            [0.19, 0.40, 0.255],
            [0.30, 0.24, 0.415],
            [0.33, 0.09, 0.430],
            [0.30, 0.0, 0.408],
          ],
          w: 0.096,
          th: 0.046,
        },
        {
          pts: [
            [0.02, 0.44, 0.26],
            [0.04, 0.30, 0.478],
            [0.05, 0.19, 0.502],
            [0.04, 0.11, 0.488],
          ],
          w: 0.060,
          th: 0.034,
        },
      ];
    }

    if (style === 'sweptSide') {
      return [
        {
          pts: [
            [-0.20, 0.40, 0.25],
            [-0.31, 0.23, 0.39],
            [-0.35, 0.08, 0.40],
            [-0.30, -0.02, 0.375],
          ],
          w: 0.096,
          th: 0.045,
        },
        {
          pts: [
            [-0.12, 0.43, 0.27],
            [-0.14, 0.27, 0.462],
            [-0.10, 0.14, 0.484],
            [-0.01, 0.06, 0.464],
          ],
          w: 0.100,
          th: 0.046,
        },
        {
          pts: [
            [-0.04, 0.43, 0.27],
            [0.06, 0.28, 0.472],
            [0.16, 0.15, 0.478],
            [0.24, 0.05, 0.442],
          ],
          w: 0.098,
          th: 0.046,
        },
        {
          pts: [
            [0.14, 0.41, 0.25],
            [0.26, 0.25, 0.425],
            [0.34, 0.10, 0.415],
            [0.36, -0.02, 0.372],
          ],
          w: 0.096,
          th: 0.046,
        },
      ];
    }

    // 'softParted' / 'himeStraight' — classic KyoAni soft-parted layered bangs (Nagisa!)
    const hime = style === 'himeStraight';
    return [
      {
        pts: [
          [-0.24, 0.395, 0.24],
          [-0.35, 0.23, 0.380],
          [-0.39, 0.075, 0.390],
          [-0.36, hime ? -0.01 : -0.035, 0.365],
        ],
        w: 0.098,
        th: 0.046,
      },
      {
        pts: [
          [-0.14, 0.425, 0.265],
          [-0.22, 0.265, 0.452],
          [-0.25, 0.125, 0.474],
          [-0.22, hime ? 0.055 : 0.035, 0.454],
        ],
        w: 0.096,
        th: 0.045,
      },
      {
        pts: [
          [-0.04, 0.435, 0.275],
          [-0.08, 0.275, 0.474],
          [-0.09, 0.145, 0.494],
          [-0.04, hime ? 0.075 : 0.058, 0.474],
        ],
        w: 0.088,
        th: 0.044,
      },
      {
        pts: [
          [0.05, 0.435, 0.275],
          [0.09, 0.275, 0.474],
          [0.11, 0.145, 0.492],
          [0.07, hime ? 0.075 : 0.055, 0.472],
        ],
        w: 0.088,
        th: 0.044,
      },
      {
        pts: [
          [0.15, 0.42, 0.26],
          [0.24, 0.26, 0.446],
          [0.27, 0.12, 0.466],
          [0.24, hime ? 0.055 : 0.03, 0.446],
        ],
        w: 0.096,
        th: 0.045,
      },
      {
        pts: [
          [0.25, 0.39, 0.235],
          [0.36, 0.225, 0.375],
          [0.40, 0.07, 0.384],
          [0.37, hime ? -0.01 : -0.035, 0.360],
        ],
        w: 0.098,
        th: 0.046,
      },
      // Delicate overlapping surface wisps
      {
        pts: [
          [-0.10, 0.44, 0.25],
          [-0.15, 0.30, 0.468],
          [-0.17, 0.18, 0.498],
          [-0.13, 0.10, 0.484],
        ],
        w: 0.062,
        th: 0.034,
      },
      {
        pts: [
          [0.11, 0.44, 0.25],
          [0.16, 0.30, 0.468],
          [0.18, 0.18, 0.498],
          [0.15, 0.10, 0.484],
        ],
        w: 0.062,
        th: 0.034,
      },
    ];
  }, [style]);

  const sideLocks = useMemo(() => {
    const buildSide = (s: -1 | 1) => {
      if (sideLockLength === 'short') {
        return [
          {
            pts: [
              [s * 0.36, 0.32, 0.14],
              [s * 0.488, 0.11, 0.18],
              [s * 0.495, -0.08, 0.16],
              [s * 0.448, -0.23, 0.15],
            ],
            w: 0.090,
            th: 0.048,
          },
          {
            pts: [
              [s * 0.39, 0.25, 0.02],
              [s * 0.508, 0.05, 0.04],
              [s * 0.502, -0.14, 0.02],
              [s * 0.458, -0.27, 0.04],
            ],
            w: 0.088,
            th: 0.048,
          },
        ];
      }
      if (sideLockLength === 'shoulder') {
        return [
          {
            pts: [
              [s * 0.36, 0.33, 0.15],
              [s * 0.495, 0.11, 0.19],
              [s * 0.505, -0.12, 0.18],
              [s * 0.455, -0.32, 0.16],
              [s * 0.495, -0.47, 0.14],
            ],
            w: 0.102,
            th: 0.052,
          },
          {
            pts: [
              [s * 0.39, 0.28, 0.02],
              [s * 0.52, 0.05, 0.04],
              [s * 0.525, -0.18, 0.01],
              [s * 0.50, -0.37, -0.02],
              [s * 0.54, -0.50, -0.04],
            ],
            w: 0.106,
            th: 0.054,
          },
        ];
      }
      if (sideLockLength === 'long') {
        return [
          {
            pts: [
              [s * 0.36, 0.33, 0.15],
              [s * 0.495, 0.10, 0.19],
              [s * 0.505, -0.18, 0.17],
              [s * 0.465, -0.46, 0.15],
              [s * 0.485, -0.72, 0.12],
            ],
            w: 0.104,
            th: 0.052,
          },
          {
            pts: [
              [s * 0.39, 0.27, 0.02],
              [s * 0.525, 0.04, 0.03],
              [s * 0.525, -0.24, 0.0],
              [s * 0.505, -0.52, -0.04],
              [s * 0.525, -0.76, -0.06],
            ],
            w: 0.108,
            th: 0.054,
          },
        ];
      }
      // 'cheek' — adorable soft rounded cheek-hugging bob locks (Ushio!)
      return [
        {
          pts: [
            [s * 0.36, 0.33, 0.15],
            [s * 0.492, 0.11, 0.185],
            [s * 0.498, -0.10, 0.175],
            [s * 0.445, -0.28, 0.165],
            [s * 0.395, -0.37, 0.155],
          ],
          w: 0.098,
          th: 0.050,
        },
        {
          pts: [
            [s * 0.39, 0.27, 0.02],
            [s * 0.515, 0.05, 0.04],
            [s * 0.515, -0.15, 0.02],
            [s * 0.475, -0.33, 0.00],
          ],
          w: 0.102,
          th: 0.052,
        },
      ];
    };
    return { left: buildSide(-1), right: buildSide(1) };
  }, [sideLockLength]);

  return (
    <group>
      {frontLocks.map((lock, idx) => (
        <CurvedHairStrand3D
          key={`bang-${idx}`}
          points={lock.pts as [number, number, number][]}
          width={lock.w}
          thick={lock.th}
          taperRoot={0.68}
          peakAt={0.28}
          tipSharpness={1.20}
          mat={hairMat}
          castShadow={false}
        />
      ))}

      <group rotation={[0, 0, sideSway]}>
        {sideLocks.left.map((lock, idx) => (
          <CurvedHairStrand3D
            key={`lside-${idx}`}
            points={lock.pts as [number, number, number][]}
            width={lock.w}
            thick={lock.th}
            taperRoot={0.64}
            peakAt={0.32}
            tipSharpness={1.18}
            mat={idx === 0 ? hairMat : shade}
            castShadow={castShadow}
          />
        ))}
      </group>
      <group rotation={[0, 0, -sideSway]}>
        {sideLocks.right.map((lock, idx) => (
          <CurvedHairStrand3D
            key={`rside-${idx}`}
            points={lock.pts as [number, number, number][]}
            width={lock.w}
            thick={lock.th}
            taperRoot={0.64}
            peakAt={0.32}
            tipSharpness={1.18}
            mat={idx === 0 ? hairMat : shade}
            castShadow={castShadow}
          />
        ))}
      </group>
    </group>
  );
};

export type BackHairStyle = 'shortSpiky' | 'bobInward' | 'shoulderWavy' | 'longFlowing';

/**
 * Cohesive continuous sculpted back-hair curtain + soft layered accent locks!
 * Eliminates separated jagged tentacle gaps and zebra striping in rear-view shots!
 */
export const LayeredBackHair3D: React.FC<{
  style: BackHairStyle;
  hairMat: THREE.Material;
  hairShadeMat?: THREE.Material;
  frame?: number;
  swayAmp?: number;
}> = ({ style, hairMat, frame = 0, swayAmp = 0.028 }) => {
  const swayX = Math.sin(frame * 0.16) * swayAmp;
  const swayZ = Math.cos(frame * 0.13) * swayAmp * 0.65;

  const curtainGeom = useMemo(() => getBackHairCurtainGeometry(style), [style]);
  // Clone material with DoubleSide for the thin curtain hem so low/rear angles never cull!
  const curtainMat = useMemo(() => {
    const cloned = hairMat.clone();
    cloned.side = THREE.DoubleSide;
    return cloned;
  }, [hairMat]);

  // Subtle cohesive sculpted accent tips layered cleanly along the lower back hem (zero mid-back lumps!)
  const accentTips = useMemo(() => {
    if (style === 'shortSpiky') {
      return [-0.72, -0.26, 0.22, 0.68].map((ang) => {
        const sx = Math.sin(ang);
        const cz = -Math.cos(ang);
        return {
          pts: [
            [sx * 0.42, -0.04, cz * 0.40],
            [sx * 0.49, -0.18, cz * 0.47],
            [sx * 0.55, -0.35, cz * 0.54],
          ],
          w: 0.092,
          th: 0.038,
        };
      });
    }
    if (style === 'shoulderWavy') {
      return [-0.68, -0.22, 0.22, 0.68].map((ang) => {
        const sx = Math.sin(ang);
        const cz = -Math.cos(ang);
        return {
          pts: [
            [sx * 0.44, -0.16, cz * 0.42],
            [sx * 0.50, -0.34, cz * 0.48],
            [sx * 0.58, -0.54, cz * 0.56],
          ],
          w: 0.095,
          th: 0.040,
        };
      });
    }
    return [];
  }, [style]);

  return (
    <group position={[0, 0.04, 0]} rotation={[swayX, 0, swayZ]}>
      <group position={[0, -0.04, 0]}>
        <mesh geometry={curtainGeom} material={curtainMat} castShadow={false} />
        {accentTips.map((st, i) => (
          <CurvedHairStrand3D
            key={`back-accent-${i}`}
            points={st.pts as [number, number, number][]}
            width={st.w}
            thick={st.th}
            taperRoot={0.78}
            peakAt={0.36}
            tipSharpness={1.12}
            mat={hairMat}
            castShadow={false}
          />
        ))}
      </group>
    </group>
  );
};

/**
 * Plump cute sculpted anime Ahoge (single playful flick OR Nagisa's iconic soft curved double "M" ahoge!)
 */
export const CurvedAhoge3D: React.FC<{
  variant?: 'single' | 'doubleM';
  mat: THREE.Material;
  frame?: number;
}> = ({ variant = 'single', mat, frame = 0 }) => {
  const bounce = Math.sin(frame * 0.22) * 0.04;

  if (variant === 'doubleM') {
    return (
      <group position={[0, 0.455, 0.02]} rotation={[bounce * 0.5, 0, bounce * 0.35]}>
        {([-1, 1] as const).map((s) => (
          <CurvedHairStrand3D
            key={s}
            points={[
              [s * 0.015, -0.04, 0.02],
              [s * 0.095, 0.14, 0.025],
              [s * 0.205, 0.165, 0.015],
              [s * 0.265, 0.065, 0.0],
            ]}
            width={0.056}
            thick={0.042}
            taperRoot={0.82}
            peakAt={0.38}
            tipSharpness={1.08}
            segments={20}
            refCenter={[0, -0.1, -0.2]}
            mat={mat}
            castShadow={false}
          />
        ))}
      </group>
    );
  }

  return (
    <group position={[0, 0.455, 0.0]} rotation={[bounce * 0.5, 0, bounce * 0.6]}>
      <CurvedHairStrand3D
        points={[
          [0.0, -0.04, 0.01],
          [0.045, 0.12, 0.02],
          [0.14, 0.18, 0.0],
          [0.23, 0.12, -0.02],
        ]}
        width={0.052}
        thick={0.038}
        taperRoot={0.80}
        peakAt={0.32}
        tipSharpness={1.15}
        segments={18}
        refCenter={[0, -0.1, -0.2]}
        mat={mat}
        castShadow={false}
      />
    </group>
  );
};

/**
 * Sculpted puffy 3D anime ribbon bow (pinched waist knot, plump pillowy wings, flared swallowtail tails).
 */
export const SculptedRibbonBow3D: React.FC<{
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
  mat: THREE.Material;
  tailMat?: THREE.Material;
  castShadow?: boolean;
}> = ({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 1,
  mat,
  tailMat,
  castShadow = false,
}) => {
  const wingGeom = useMemo(() => getSculptedBowWingGeometry(), []);
  const tailGeom = useMemo(() => getSculptedBowTailGeometry(), []);
  const tMat = tailMat ?? mat;

  return (
    <group position={position} rotation={rotation} scale={[scale, scale, scale]}>
      <mesh scale={[0.92, 1.05, 0.78]} material={mat} castShadow={castShadow}>
        <sphereGeometry args={[0.048, 14, 12]} />
      </mesh>
      <mesh
        geometry={wingGeom}
        position={[0.015, 0.01, -0.005]}
        rotation={[0.06, -0.18, 0.18]}
        material={mat}
        castShadow={castShadow}
      />
      <mesh
        geometry={wingGeom}
        position={[-0.015, 0.01, -0.005]}
        rotation={[0.06, 0.18, -0.18]}
        scale={[-1, 1, 1]}
        material={mat}
        castShadow={castShadow}
      />
      <mesh
        geometry={tailGeom}
        position={[-0.022, -0.025, 0.0]}
        rotation={[0.10, 0.05, -0.24]}
        material={tMat}
        castShadow={false}
      />
      <mesh
        geometry={tailGeom}
        position={[0.022, -0.025, 0.0]}
        rotation={[0.10, -0.05, 0.24]}
        material={tMat}
        castShadow={false}
      />
    </group>
  );
};
