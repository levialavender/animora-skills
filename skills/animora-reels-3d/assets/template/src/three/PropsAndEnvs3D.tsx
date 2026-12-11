import React, { useLayoutEffect, useMemo } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import {
  createSkyGradientMaterial,
  getHeartGeometry,
  getPastelGridTexture,
  getToonGradient,
  getWoodFloorTexture,
} from './materials';

/**
 * Deterministic Remotion Camera Rig â€” updates PerspectiveCamera synchronously
 * before WebGL paints each frame (zero useFrame drift!).
 */
export const CameraRig: React.FC<{
  position: [number, number, number];
  lookAt: [number, number, number];
  fov?: number;
}> = ({ position, lookAt, fov = 42 }) => {
  const camera = useThree((s) => s.camera);

  useLayoutEffect(() => {
    camera.position.set(position[0], position[1], position[2]);
    if (camera instanceof THREE.PerspectiveCamera && camera.fov !== fov) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    camera.lookAt(lookAt[0], lookAt[1], lookAt[2]);
    camera.updateMatrixWorld();
  }, [camera, position[0], position[1], position[2], lookAt[0], lookAt[1], lookAt[2], fov]);

  return null;
};

/**
 * Sets root THREE.Scene background & fog synchronously (fixes <color attach="background"> inside child <group>!).
 */
export const SceneBackdrop: React.FC<{
  color: string;
  fogNear?: number;
  fogFar?: number;
}> = ({ color, fogNear, fogFar }) => {
  const scene = useThree((s) => s.scene);
  useLayoutEffect(() => {
    scene.background = new THREE.Color(color);
    scene.fog = fogNear !== undefined && fogFar !== undefined ? new THREE.Fog(color, fogNear, fogFar) : null;
  }, [scene, color, fogNear, fogFar]);
  return null;
};

/**
 * Studio 3-Point Anime Lighting Rig (Key + Cool Lavender Fill + Purple Rim Backlight).
 */
export const AnimeStudioLights: React.FC<{
  mode: 'nightRoom' | 'sunlitHallway' | 'bokehStage' | 'mirrorRoom' | 'pastelDiagram' | 'dreamscape' | 'twilight';
  tvOn?: boolean;
}> = ({ mode, tvOn = true }) => {
  if (mode === 'nightRoom') {
    return (
      <>
        <hemisphereLight args={['#816EC2', '#1F183B', tvOn ? 0.85 : 0.64]} />
        <directionalLight
          position={[3.5, 6, 4.5]}
          intensity={tvOn ? 1.2 : 0.72}
          color={tvOn ? '#EDE9FE' : '#CBD5E1'}
          castShadow
          shadow-mapSize={[1024, 1024]}
          shadow-bias={-0.0005}
          shadow-normalBias={0.025}
        />
        {/* Cool Moonlight Rim coming through left night window */}
        <directionalLight position={[-4.5, 4.5, 2.5]} intensity={tvOn ? 0.72 : 0.92} color="#93C5FD" />
        {/* Warm Floor Lamp PointLight (candela units per threejs-lighting r186) */}
        {tvOn && <pointLight position={[2.2, 2.35, -0.6]} intensity={22} distance={10} decay={2} color="#FDE68A" />}
        {/* Cool Lavender TV Screen Spill Light onto foreground character */}
        {tvOn && <pointLight position={[0, 1.9, -1.6]} intensity={28} distance={9} decay={2} color="#C4B5FD" />}
      </>
    );
  }

  if (mode === 'sunlitHallway') {
    return (
      <>
        <hemisphereLight args={['#FFF7ED', '#C89F7B', 1.25]} />
        <directionalLight
          position={[-5, 8, 5]}
          intensity={2.15}
          color="#FFF3D6"
          castShadow
          shadow-mapSize={[1024, 1024]}
          shadow-camera-left={-6}
          shadow-camera-right={6}
          shadow-camera-top={6}
          shadow-camera-bottom={-6}
          shadow-bias={-0.0004}
          shadow-normalBias={0.025}
        />
        <directionalLight position={[4, 3, -4]} intensity={0.75} color="#DDD6FE" />
      </>
    );
  }

  if (mode === 'pastelDiagram') {
    return (
      <>
        <hemisphereLight args={['#FFFFFF', '#DDD6FE', 1.35]} />
        <directionalLight
          position={[3, 7, 5]}
          intensity={1.75}
          color="#FFFFFF"
          castShadow
          shadow-mapSize={[1024, 1024]}
          shadow-bias={-0.0004}
          shadow-normalBias={0.025}
        />
        <directionalLight position={[-4, 4, -2]} intensity={0.85} color="#C4B5FD" />
      </>
    );
  }

  if (mode === 'twilight') {
    return (
      <>
        <hemisphereLight args={['#F8C8A6', '#3B2963', 1.15]} />
        <directionalLight
          position={[0, 3.8, -8]}
          intensity={2.2}
          color="#FDBA74"
          castShadow
          shadow-mapSize={[1024, 1024]}
          shadow-bias={-0.0005}
          shadow-normalBias={0.03}
        />
        <directionalLight position={[3, 4, 5]} intensity={1.15} color="#EDE9FE" />
      </>
    );
  }

  // bokehStage, mirrorRoom, dreamscape â€” rich atmospheric Animora purple studio lighting
  return (
    <>
      <hemisphereLight args={['#C4B5FD', '#1D1538', 0.95]} />
      <directionalLight
        position={[3, 6, 5]}
        intensity={1.65}
        color="#FAF5FF"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.025}
      />
      <directionalLight position={[-4, 4, -4]} intensity={1.15} color="#A78BFA" />
      <pointLight position={[0, 2.4, -1.5]} intensity={18} distance={10} decay={2} color="#8B5CF6" />
    </>
  );
};

/**
 * Scene 01 & Scene 02 Dark Living Room 3D Environment
 * Purple night walls, framed moonlit window, standing warm lamp, rug, and plush lavender sofa.
 */
export const DarkLivingRoom3D: React.FC<{ lampOn?: boolean; showSofa?: boolean }> = ({
  lampOn = true,
  showSofa = true,
}) => {
  const grad = useMemo(() => getToonGradient(), []);
  return (
    <group>
      {/* Floor */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[18, 18]} />
        <meshStandardMaterial color="#271F3A" roughness={0.85} />
      </mesh>
      {/* Cozy Oval Purple Rug */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.004, 0.35]} scale={[1.35, 0.9, 1]} receiveShadow>
        <circleGeometry args={[2.1, 36]} />
        <meshStandardMaterial color="#3F366B" roughness={0.92} />
      </mesh>
      {/* Back Wall */}
      <mesh position={[0, 4.5, -3.6]} receiveShadow>
        <planeGeometry args={[18, 10]} />
        <meshStandardMaterial color="#2A2249" roughness={0.9} />
      </mesh>
      {/* Baseboard trim */}
      <mesh position={[0, 0.14, -3.54]}>
        <boxGeometry args={[18, 0.28, 0.1]} />
        <meshStandardMaterial color="#3D315C" roughness={0.7} />
      </mesh>

      {/* Framed Moonlit Window (Left Back Wall) */}
      <group position={[-1.95, 3.15, -3.5]}>
        <mesh>
          <boxGeometry args={[1.45, 1.85, 0.12]} />
          <meshStandardMaterial color="#18122E" roughness={0.6} />
        </mesh>
        <mesh position={[0, 0, 0.07]}>
          <planeGeometry args={[1.25, 1.65]} />
          <meshBasicMaterial color="#120E28" />
        </mesh>
        {/* Glowing Crescent Moon & Stars */}
        <mesh position={[0.25, 0.36, 0.08]}>
          <circleGeometry args={[0.17, 24]} />
          <meshBasicMaterial color="#FEF3C7" />
        </mesh>
        <mesh position={[0.32, 0.40, 0.085]}>
          <circleGeometry args={[0.15, 24]} />
          <meshBasicMaterial color="#120E28" />
        </mesh>
        {[[-0.3, 0.45], [-0.15, 0.12], [0.22, -0.25]].map(([sx, sy], i) => (
          <mesh key={i} position={[sx, sy, 0.08]}>
            <circleGeometry args={[0.025, 8]} />
            <meshBasicMaterial color="#EDE9FE" />
          </mesh>
        ))}
        {/* Window Cross Mullions */}
        <mesh position={[0, 0, 0.095]}>
          <boxGeometry args={[0.06, 1.65, 0.04]} />
          <meshStandardMaterial color="#1E1B24" />
        </mesh>
        <mesh position={[0, 0, 0.095]}>
          <boxGeometry args={[1.25, 0.06, 0.04]} />
          <meshStandardMaterial color="#1E1B24" />
        </mesh>
        {/* Purple Curtains */}
        {([-0.74, 0.74] as const).map((cx, i) => (
          <mesh key={i} position={[cx, -0.04, 0.11]} castShadow>
            <boxGeometry args={[0.32, 2.02, 0.09]} />
            <meshToonMaterial color="#4C3B78" gradientMap={grad} />
          </mesh>
        ))}
      </group>

      {/* Standing Warm Floor Lamp (Right Side) */}
      <group position={[2.05, 0, -1.65]}>
        <mesh position={[0, 0.04, 0]} receiveShadow castShadow>
          <cylinderGeometry args={[0.3, 0.34, 0.08, 24]} />
          <meshStandardMaterial color="#B7923E" roughness={0.4} metalness={0.5} />
        </mesh>
        <mesh position={[0, 1.25, 0]} castShadow>
          <cylinderGeometry args={[0.045, 0.055, 2.45, 14]} />
          <meshStandardMaterial color="#D9B45B" roughness={0.35} metalness={0.55} />
        </mesh>
        <mesh position={[0, 2.45, 0]} castShadow>
          <cylinderGeometry args={[0.24, 0.44, 0.56, 24, 1, true]} />
          <meshStandardMaterial
            color={lampOn ? '#FEF9C3' : '#64748B'}
            emissive={lampOn ? '#FDE68A' : '#000000'}
            emissiveIntensity={lampOn ? 0.95 : 0}
            roughness={0.6}
            side={THREE.DoubleSide}
          />
        </mesh>
      </group>

      {/* Plush 3D Lavender Sofa (positioned behind seated viewer) */}
      {showSofa && (
        <group position={[0, 0, 0.72]}>
          {/* Sofa Seat Cushion */}
          <mesh position={[0, 0.34, 0]} castShadow receiveShadow>
            <boxGeometry args={[2.55, 0.38, 1.05]} />
            <meshToonMaterial color="#6F54A3" gradientMap={grad} />
          </mesh>
          {/* Backrest */}
          <mesh position={[0, 0.88, -0.42]} castShadow receiveShadow>
            <boxGeometry args={[2.55, 0.92, 0.32]} />
            <meshToonMaterial color="#5B4485" gradientMap={grad} />
          </mesh>
          {/* Left & Right Rounded Armrests */}
          {([-1.28, 1.28] as const).map((ax, i) => (
            <mesh key={i} position={[ax, 0.62, 0.04]} castShadow receiveShadow>
              <boxGeometry args={[0.34, 0.72, 1.12]} />
              <meshToonMaterial color="#4A3570" gradientMap={grad} />
            </mesh>
          ))}
          {/* Short wooden sofa feet */}
          {[[-1.15, -0.4], [1.15, -0.4], [-1.15, 0.4], [1.15, 0.4]].map(([fx, fz], i) => (
            <mesh key={i} position={[fx, 0.08, fz]}>
              <cylinderGeometry args={[0.06, 0.05, 0.16, 12]} />
              <meshStandardMaterial color="#3B2A22" roughness={0.7} />
            </mesh>
          ))}
        </group>
      )}
    </group>
  );
};

/**
 * Scene 02 Sunlit Japanese School Hallway 3D Environment
 * Repeating windowed corridor with warm slanted sunbeams & wood plank floor.
 * When compactInsideFrame=true, trims width cleanly so it never overflows the TV monitor bezel during zoom-out!
 */
export const SchoolHallway3D: React.FC<{ scrollOffset: number; compactInsideFrame?: boolean }> = ({
  scrollOffset,
  compactInsideFrame = false,
}) => {
  const woodTex = useMemo(() => getWoodFloorTexture(), []);
  const grad = useMemo(() => getToonGradient(), []);
  const repeatX = compactInsideFrame ? 0 : -(scrollOffset % 3.2);
  const floorW = compactInsideFrame ? 4.55 : 26;
  const floorD = compactInsideFrame ? 3.2 : 10;
  const bays = compactInsideFrame ? [0] : [-3, -2, -1, 0, 1, 2, 3];

  return (
    <group>
      {/* Warm wooden plank floor */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0, compactInsideFrame ? -0.4 : 0]} receiveShadow>
        <planeGeometry args={[floorW, floorD]} />
        <meshStandardMaterial map={woodTex} roughness={0.68} />
      </mesh>
      {/* Ceiling */}
      <mesh rotation-x={Math.PI / 2} position={[0, 4.1, compactInsideFrame ? -0.4 : 0]}>
        <planeGeometry args={[floorW, floorD]} />
        <meshStandardMaterial color="#F5F0FF" roughness={0.9} />
      </mesh>

      {/* Scrolling repeating hallway bays */}
      <group position={[repeatX, 0, -2.0]}>
        {bays.map((bay) => {
          const bayW = compactInsideFrame ? 4.55 : 3.2;
          return (
            <group key={bay} position={[bay * 3.2, 0, 0]}>
              <mesh position={[0, 0.9, 0]} receiveShadow>
                <boxGeometry args={[bayW, 1.8, 0.18]} />
                <meshToonMaterial color="#DDD0EE" gradientMap={grad} />
              </mesh>
              <mesh position={[0, 3.85, 0]}>
                <boxGeometry args={[bayW, 0.75, 0.18]} />
                <meshToonMaterial color="#EDE4FA" gradientMap={grad} />
              </mesh>
              {!compactInsideFrame && (
                <mesh position={[-1.45, 2.5, 0.05]} castShadow>
                  <boxGeometry args={[0.32, 4.4, 0.28]} />
                  <meshToonMaterial color="#E9D5FF" gradientMap={grad} />
                </mesh>
              )}
              <mesh position={[0.1, 2.65, -0.25]}>
                <planeGeometry args={[compactInsideFrame ? 4.1 : 2.55, 1.9]} />
                <meshBasicMaterial color="#DCEBFF" />
              </mesh>
              <mesh position={[-0.45, 2.05, -0.2]}>
                <circleGeometry args={[0.58, 20]} />
                <meshBasicMaterial color="#86EFAC" />
              </mesh>
              <mesh position={[0.55, 1.98, -0.18]}>
                <circleGeometry args={[0.52, 20]} />
                <meshBasicMaterial color="#4ADE80" />
              </mesh>
              <mesh position={[0.1, 2.65, 0.02]}>
                <boxGeometry args={[0.07, 1.9, 0.08]} />
                <meshStandardMaterial color="#3B3154" />
              </mesh>
              <mesh position={[0.1, 2.65, 0.02]}>
                <boxGeometry args={[compactInsideFrame ? 4.1 : 2.55, 0.07, 0.08]} />
                <meshStandardMaterial color="#3B3154" />
              </mesh>
              <mesh position={[0.1, 1.3, 1.15]} rotation={[0.62, 0, -0.12]}>
                <planeGeometry args={[1.95, 3.4]} />
                <meshBasicMaterial
                  color="#FEF9C3"
                  transparent
                  opacity={0.14}
                  depthWrite={false}
                  side={THREE.DoubleSide}
                  blending={THREE.AdditiveBlending}
                />
              </mesh>
            </group>
          );
        })}
      </group>
    </group>
  );
};

/**
 * Scene 03 Soft Bokeh Floating Stage + Floating 3D Bokeh Orbs
 */
export const SoftBokehStage3D: React.FC<{ frame: number }> = ({ frame }) => {
  const grad = useMemo(() => getToonGradient(), []);
  const skyMat = useMemo(() => createSkyGradientMaterial('#1E153B', '#3A2866', '#1B1333'), []);
  const orbs = [
    { pos: [-2.4, 3.6, -3.5], r: 0.45, c: '#A78BFA' },
    { pos: [2.5, 4.1, -4.2], r: 0.58, c: '#C4B5FD' },
    { pos: [-1.8, 1.8, -3.0], r: 0.34, c: '#F472B6' },
    { pos: [2.2, 2.2, -3.2], r: 0.42, c: '#8B5CF6' },
    { pos: [0.0, 4.4, -4.8], r: 0.72, c: '#DDD6FE' },
    { pos: [-2.6, 0.9, -2.5], r: 0.38, c: '#8B5CF6' },
    { pos: [2.6, 1.1, -2.6], r: 0.36, c: '#F9A8D4' },
  ];

  return (
    <group>
      <mesh material={skyMat}>
        <sphereGeometry args={[24, 24, 18]} />
      </mesh>
      {/* Stylized floating circular stage pedestal */}
      <mesh position={[0, -0.18, 0]} receiveShadow>
        <cylinderGeometry args={[3.35, 3.65, 0.36, 48]} />
        <meshToonMaterial color="#3B2B63" gradientMap={grad} />
      </mesh>
      <mesh position={[0, 0.01, 0]} rotation-x={-Math.PI / 2}>
        <ringGeometry args={[3.15, 3.32, 48]} />
        <meshBasicMaterial color="#A78BFA" transparent opacity={0.55} />
      </mesh>

      {/* Drifting luminous 3D bokeh orbs */}
      {orbs.map((o, i) => (
        <mesh
          key={i}
          position={[
            o.pos[0] + Math.sin(frame * 0.025 + i) * 0.28,
            o.pos[1] + Math.cos(frame * 0.02 + i * 1.4) * 0.24,
            o.pos[2],
          ]}
        >
          <sphereGeometry args={[o.r, 18, 14]} />
          <meshBasicMaterial color={o.c} transparent opacity={0.22} depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
};

/**
 * Scene 05 Pastel Lavender Tabletop Diorama Floor
 */
export const PastelDioramaFloor3D: React.FC = () => {
  const gridTex = useMemo(() => getPastelGridTexture(), []);
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[18, 18]} />
        <meshStandardMaterial map={gridTex} roughness={0.85} />
      </mesh>
      {/* Soft rounded white diorama stage pad */}
      <mesh position={[0, 0.03, 0]} receiveShadow>
        <cylinderGeometry args={[3.6, 3.7, 0.06, 48]} />
        <meshStandardMaterial color="#FFFFFF" roughness={0.72} />
      </mesh>
    </group>
  );
};

/**
 * Scene 07 Twilight Anime School Athletic Field 3D
 */
export const TwilightSchoolField3D: React.FC<{ frame: number }> = ({ frame }) => {
  const skyMat = useMemo(() => createSkyGradientMaterial('#2A1E4E', '#A86FA8', '#F8C8A6'), []);
  const grad = useMemo(() => getToonGradient(), []);

  return (
    <group>
      {/* Sweeping twilight gradient sky dome */}
      <mesh material={skyMat}>
        <sphereGeometry args={[38, 32, 24]} />
      </mesh>

      {/* Warm Sunset Glow Disk on Horizon */}
      <mesh position={[0, 2.8, -22]}>
        <circleGeometry args={[4.2, 36]} />
        <meshBasicMaterial color="#FEF3C7" transparent opacity={0.42} depthWrite={false} />
      </mesh>
      <mesh position={[0, 2.8, -22.2]}>
        <circleGeometry args={[7.5, 36]} />
        <meshBasicMaterial color="#FDE68A" transparent opacity={0.22} depthWrite={false} />
      </mesh>

      {/* Grassy Athletic Field */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0, -4]} receiveShadow>
        <planeGeometry args={[48, 38]} />
        <meshToonMaterial color="#67775E" gradientMap={grad} />
      </mesh>
      {/* Dirt running track strip across mid-field */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.01, -2.5]} receiveShadow>
        <planeGeometry args={[42, 4.4]} />
        <meshToonMaterial color="#AE8E7F" gradientMap={grad} />
      </mesh>

      {/* Anime 3D School Building Silhouette along far horizon */}
      <group position={[0, 0, -13.5]}>
        <mesh position={[-5.2, 1.8, 0]}>
          <boxGeometry args={[5.8, 3.6, 1.8]} />
          <meshToonMaterial color="#46336B" gradientMap={grad} />
        </mesh>
        <mesh position={[0, 2.4, -0.2]}>
          <boxGeometry args={[5.2, 4.8, 2.1]} />
          <meshToonMaterial color="#3A285B" gradientMap={grad} />
        </mesh>
        <mesh position={[5.2, 1.7, 0]}>
          <boxGeometry args={[5.8, 3.4, 1.8]} />
          <meshToonMaterial color="#46336B" gradientMap={grad} />
        </mesh>
        {/* Warm glowing classroom windows */}
        {[-6.8, -5.2, -3.6, -1.6, 0, 1.6, 3.6, 5.2, 6.8].map((wx, c) =>
          [0.9, 1.8, 2.7].map((wy, r) => {
            const lit = (r + c) % 3 !== 0;
            return (
              <mesh key={`${c}-${r}`} position={[wx, wy, 0.96]}>
                <planeGeometry args={[0.85, 0.42]} />
                <meshBasicMaterial color={lit ? '#FDE68A' : '#261A40'} />
              </mesh>
            );
          })
        )}
      </group>

      {/* Distant birds gliding gently across twilight sky */}
      {[0, 1, 2].map((b) => {
        const bx = -2.8 + b * 2.2 + frame * 0.008;
        const by = 4.6 + (b % 2) * 0.5 + Math.sin(frame * 0.08 + b) * 0.08;
        return (
          <group key={b} position={[bx, by, -11]}>
            <mesh position={[-0.12, 0, 0]} rotation={[0, 0, 0.3 + Math.sin(frame * 0.25 + b) * 0.25]}>
              <boxGeometry args={[0.26, 0.03, 0.06]} />
              <meshBasicMaterial color="#3B2963" />
            </mesh>
            <mesh position={[0.12, 0, 0]} rotation={[0, 0, -0.3 - Math.sin(frame * 0.25 + b) * 0.25]}>
              <boxGeometry args={[0.26, 0.03, 0.06]} />
              <meshBasicMaterial color="#3B2963" />
            </mesh>
          </group>
        );
      })}
    </group>
  );
};

/**
 * Reusable 3D Extruded Glowing Heart Prop (Scene 03, Scene 05, Scene 06)
 */
export const GlowingHeart3D: React.FC<{
  position?: [number, number, number];
  scale?: number;
  color?: string;
  emissive?: string;
  emissiveIntensity?: number;
  rotation?: [number, number, number];
}> = ({
  position = [0, 0, 0],
  scale = 1,
  color = '#F472B6',
  emissive = '#EC4899',
  emissiveIntensity = 0.65,
  rotation = [0, 0, 0],
}) => {
  const geom = useMemo(() => getHeartGeometry(), []);
  return (
    <mesh position={position} rotation={rotation} scale={[scale, scale, scale]} geometry={geom} castShadow>
      <meshStandardMaterial
        color={color}
        emissive={emissive}
        emissiveIntensity={emissiveIntensity}
        roughness={0.28}
        metalness={0.08}
      />
    </mesh>
  );
};


