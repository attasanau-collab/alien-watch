import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { RigidBody } from '@react-three/rapier';
import { Stars } from '@react-three/drei';
import * as THREE from 'three';
import { GRAPHICS_PRESETS, WORLD_RADIUS, ZONES } from '../core/constants';
import { getTerrainColor, getTerrainHeight } from '../core/worldHeight';
import { useGameStore } from '../../stores/useGameStore';
import { TECH_TERMINALS } from '../combat/CombatSystem';

// Deterministic pseudo-random helper so world layout is identical across reloads & saves
function seededRandom(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export const NovaFrontierWorld: React.FC = () => {
  const currentZone = useGameStore((s) => s.currentZone);
  const hackedTerminalIds = useGameStore((s) => s.hackedTerminalIds);
  const graphicsQuality = useGameStore((s) => s.settings.graphicsQuality);
  const preset = GRAPHICS_PRESETS[graphicsQuality];
  const { scene } = useThree();

  const ambientRef = useRef<THREE.AmbientLight>(null);
  const sunRef = useRef<THREE.DirectionalLight>(null);
  const hoverCarGroupRef = useRef<THREE.Group>(null);
  const ruinsRingRef = useRef<THREE.Mesh>(null);
  const monumentCoreRef = useRef<THREE.Mesh>(null);

  // Build vertex-colored procedural terrain geometry for NOVA FRONTIER
  const terrainGeometry = useMemo(() => {
    const size = WORLD_RADIUS * 2.15;
    const segments = 110;
    const geo = new THREE.PlaneGeometry(size, size, segments, segments);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const y = getTerrainHeight(x, z);
      pos.setY(i, y);

      const [r, g, b] = getTerrainColor(x, z);
      colors[i * 3] = r;
      colors[i * 3 + 1] = g;
      colors[i * 3 + 2] = b;
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    return geo;
  }, []);

  // Precompute all instanced props across the 5 zones
  const propData = useMemo(() => {
    const rand = seededRandom(20261227);

    // 1. Nova City Buildings (arranged in a sleek futuristic perimeter ring leaving roads open)
    const buildings: { pos: [number, number, number]; scale: [number, number, number]; rot: number; color: string }[] = [];
    const cityColors = ['#0f233f', '#132a4a', '#0c1c36', '#163257'];
    for (let i = 0; i < 36; i++) {
      const angle = (i / 36) * Math.PI * 2;
      // Leave clear corridors for the 4 diagonal roads
      const deg = ((angle * 180) / Math.PI) % 90;
      if (deg > 28 && deg < 62) continue;

      const radius = 24 + (i % 3) * 9.5 + (rand() - 0.5) * 3;
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;
      const h = 8 + rand() * 20;
      const w = 3.8 + rand() * 3.4;
      const y = getTerrainHeight(x, z);
      buildings.push({
        pos: [x, y + h / 2, z],
        scale: [w, h, w],
        rot: angle,
        color: cityColors[i % cityColors.length],
      });
    }

    // 2. Crystal Forest — Glowing Energy Crystals & Alien Trees
    const crystals: { pos: [number, number, number]; scale: [number, number, number]; rot: [number, number, number]; color: string }[] = [];
    const trees: { pos: [number, number, number]; scale: number }[] = [];
    for (let i = 0; i < 42; i++) {
      const a = rand() * Math.PI * 2;
      const r = 10 + rand() * 44;
      const x = -82 + Math.cos(a) * r;
      const z = -55 + Math.sin(a) * r;
      const y = getTerrainHeight(x, z);
      const h = 2.6 + rand() * 6.5;
      crystals.push({
        pos: [x, y + h * 0.45, z],
        scale: [0.6 + rand() * 0.9, h, 0.6 + rand() * 0.9],
        rot: [(rand() - 0.5) * 0.3, rand() * Math.PI, (rand() - 0.5) * 0.3],
        color: i % 2 === 0 ? '#00ff88' : '#00e5ff',
      });
    }
    for (let i = 0; i < 34; i++) {
      const a = rand() * Math.PI * 2;
      const r = 8 + rand() * 46;
      const x = -82 + Math.cos(a) * r;
      const z = -55 + Math.sin(a) * r;
      const y = getTerrainHeight(x, z);
      trees.push({ pos: [x, y, z], scale: 0.9 + rand() * 1.1 });
    }

    // 3. Volcanic Wasteland — Basalt Spires & Glowing Magma Rocks
    const basaltPillars: { pos: [number, number, number]; scale: [number, number, number]; rot: number }[] = [];
    for (let i = 0; i < 38; i++) {
      const a = rand() * Math.PI * 2;
      const r = 18 + rand() * 38;
      const x = 86 + Math.cos(a) * r;
      const z = -54 + Math.sin(a) * r;
      const y = getTerrainHeight(x, z);
      const h = 3.5 + rand() * 10;
      basaltPillars.push({
        pos: [x, y + h / 2 - 0.5, z],
        scale: [1.5 + rand() * 2.2, h, 1.5 + rand() * 2.2],
        rot: rand() * Math.PI,
      });
    }

    // 4. Frozen Peak — Glacial Ice Spires
    const iceSpires: { pos: [number, number, number]; scale: [number, number, number]; rot: [number, number, number] }[] = [];
    for (let i = 0; i < 42; i++) {
      const a = rand() * Math.PI * 2;
      const r = 16 + rand() * 40;
      const x = -82 + Math.cos(a) * r;
      const z = 74 + Math.sin(a) * r;
      const y = getTerrainHeight(x, z);
      const h = 3.2 + rand() * 9.5;
      iceSpires.push({
        pos: [x, y + h * 0.45, z],
        scale: [1.1 + rand() * 1.4, h, 1.1 + rand() * 1.4],
        rot: [(rand() - 0.5) * 0.25, rand() * Math.PI, (rand() - 0.5) * 0.25],
      });
    }

    // 5. Alien Ruins — Ancient Obelisks circling the Sanctuary
    const obelisks: { pos: [number, number, number]; height: number; rot: number }[] = [];
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const r = 24;
      const x = 82 + Math.cos(a) * r;
      const z = 76 + Math.sin(a) * r;
      const y = getTerrainHeight(x, z);
      obelisks.push({ pos: [x, y, z], height: 9 + (i % 3) * 3, rot: -a });
    }

    return { buildings, crystals, trees, basaltPillars, iceSpires, obelisks };
  }, []);

  // Instanced Mesh Refs
  const buildingInstRef = useRef<THREE.InstancedMesh>(null);
  const crystalInstRef = useRef<THREE.InstancedMesh>(null);
  const treeTrunkInstRef = useRef<THREE.InstancedMesh>(null);
  const treeCrownInstRef = useRef<THREE.InstancedMesh>(null);
  const basaltInstRef = useRef<THREE.InstancedMesh>(null);
  const iceInstRef = useRef<THREE.InstancedMesh>(null);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();

    if (buildingInstRef.current) {
      propData.buildings.forEach((b, i) => {
        dummy.position.set(...b.pos);
        dummy.scale.set(...b.scale);
        dummy.rotation.set(0, b.rot, 0);
        dummy.updateMatrix();
        buildingInstRef.current!.setMatrixAt(i, dummy.matrix);
        buildingInstRef.current!.setColorAt(i, color.set(b.color));
      });
      buildingInstRef.current.instanceMatrix.needsUpdate = true;
      if (buildingInstRef.current.instanceColor) buildingInstRef.current.instanceColor.needsUpdate = true;
    }

    if (crystalInstRef.current) {
      propData.crystals.forEach((c, i) => {
        dummy.position.set(...c.pos);
        dummy.scale.set(...c.scale);
        dummy.rotation.set(...c.rot);
        dummy.updateMatrix();
        crystalInstRef.current!.setMatrixAt(i, dummy.matrix);
        crystalInstRef.current!.setColorAt(i, color.set(c.color));
      });
      crystalInstRef.current.instanceMatrix.needsUpdate = true;
      if (crystalInstRef.current.instanceColor) crystalInstRef.current.instanceColor.needsUpdate = true;
    }

    if (treeTrunkInstRef.current && treeCrownInstRef.current) {
      propData.trees.forEach((t, i) => {
        dummy.position.set(t.pos[0], t.pos[1] + 2.1 * t.scale, t.pos[2]);
        dummy.scale.set(t.scale, t.scale, t.scale);
        dummy.rotation.set(0, i * 1.1, 0);
        dummy.updateMatrix();
        treeTrunkInstRef.current!.setMatrixAt(i, dummy.matrix);

        dummy.position.set(t.pos[0], t.pos[1] + 4.4 * t.scale, t.pos[2]);
        dummy.scale.set(t.scale * 1.35, t.scale * 1.1, t.scale * 1.35);
        dummy.updateMatrix();
        treeCrownInstRef.current!.setMatrixAt(i, dummy.matrix);
      });
      treeTrunkInstRef.current.instanceMatrix.needsUpdate = true;
      treeCrownInstRef.current.instanceMatrix.needsUpdate = true;
    }

    if (basaltInstRef.current) {
      propData.basaltPillars.forEach((p, i) => {
        dummy.position.set(...p.pos);
        dummy.scale.set(...p.scale);
        dummy.rotation.set(0, p.rot, 0);
        dummy.updateMatrix();
        basaltInstRef.current!.setMatrixAt(i, dummy.matrix);
      });
      basaltInstRef.current.instanceMatrix.needsUpdate = true;
    }

    if (iceInstRef.current) {
      propData.iceSpires.forEach((s, i) => {
        dummy.position.set(...s.pos);
        dummy.scale.set(...s.scale);
        dummy.rotation.set(...s.rot);
        dummy.updateMatrix();
        iceInstRef.current!.setMatrixAt(i, dummy.matrix);
      });
      iceInstRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [propData]);

  // Smoothly interpolate zone atmosphere (fog, sky background, ambient & directional light)
  const targetFogColor = useMemo(() => new THREE.Color(), []);
  const targetAmbientColor = useMemo(() => new THREE.Color(), []);
  const targetSunColor = useMemo(() => new THREE.Color(), []);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const t = performance.now() * 0.001;
    const zoneMeta = ZONES[currentZone];

    targetFogColor.set(zoneMeta.fogColor);
    targetAmbientColor.set(zoneMeta.ambientColor);
    targetSunColor.set(zoneMeta.sunColor);

    if (scene.fog instanceof THREE.Fog) {
      scene.fog.color.lerp(targetFogColor, dt * 1.8);
      scene.fog.far = THREE.MathUtils.lerp(scene.fog.far, preset.fogFar, dt * 2);
    }
    if (scene.background instanceof THREE.Color) {
      scene.background.lerp(targetFogColor, dt * 1.8);
    }
    if (ambientRef.current) {
      ambientRef.current.color.lerp(targetAmbientColor, dt * 2);
      ambientRef.current.intensity = THREE.MathUtils.lerp(
        ambientRef.current.intensity,
        zoneMeta.ambientIntensity,
        dt * 2
      );
    }
    if (sunRef.current) {
      sunRef.current.color.lerp(targetSunColor, dt * 2);
    }

    // Animate hover traffic over Nova City
    if (hoverCarGroupRef.current) {
      hoverCarGroupRef.current.rotation.y += dt * 0.28;
    }
    // Animate Alien Ruins sanctuary halo
    if (ruinsRingRef.current) {
      ruinsRingRef.current.rotation.z += dt * 0.5;
      ruinsRingRef.current.rotation.x = Math.sin(t * 0.6) * 0.25;
    }
    // Animate Nova City central Alien Watch holographic monument
    if (monumentCoreRef.current) {
      monumentCoreRef.current.rotation.y += dt * 0.9;
      monumentCoreRef.current.position.y = 4.6 + Math.sin(t * 2) * 0.35;
    }
  });

  const volcY = getTerrainHeight(86, -54);
  const ruinsY = getTerrainHeight(82, 76);

  return (
    <group>
      {/* Dynamic Atmosphere */}
      <color attach="background" args={[ZONES.nova_city.fogColor]} />
      <fog attach="fog" args={[ZONES.nova_city.fogColor, 26, preset.fogFar]} />

      <ambientLight ref={ambientRef} intensity={0.75} color="#4c79c9" />
      <hemisphereLight args={['#6ecbff', '#0c162b', 0.6]} />
      <directionalLight
        ref={sunRef}
        position={[60, 95, 45]}
        intensity={1.55}
        color="#a8e6ff"
        castShadow={preset.shadows}
        shadow-mapSize-width={preset.shadowMapSize}
        shadow-mapSize-height={preset.shadowMapSize}
        shadow-camera-left={-95}
        shadow-camera-right={95}
        shadow-camera-top={95}
        shadow-camera-bottom={-95}
        shadow-camera-near={10}
        shadow-camera-far={240}
        shadow-bias={-0.0005}
      />

      {/* Sci-Fi Starfield Sky */}
      <Stars radius={210} depth={70} count={graphicsQuality === 'LOW' ? 900 : 2200} factor={4} saturation={0.35} fade speed={0.5} />

      {/* Distant Glowing Planet / Moon in Sky */}
      <mesh position={[-110, 105, -145]}>
        <sphereGeometry args={[22, 24, 24]} />
        <meshBasicMaterial color="#1d4ed8" />
      </mesh>
      <mesh position={[-110, 105, -145]} rotation={[1.25, 0.3, 0]}>
        <torusGeometry args={[34, 1.4, 8, 48]} />
        <meshBasicMaterial color="#00f5d4" transparent opacity={0.45} />
      </mesh>

      {/* Main Terrain with Exact Rapier Trimesh Collider */}
      <RigidBody type="fixed" colliders="trimesh" friction={1.1}>
        <mesh geometry={terrainGeometry} receiveShadow>
          <meshStandardMaterial vertexColors roughness={0.82} metalness={0.14} />
        </mesh>
      </RigidBody>

      {/* ==================== ZONE 1: NOVA CITY ==================== */}
      {/* Futuristic Plaza Energy Ring */}
      <mesh position={[0, 0.08, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[12.5, 13.4, 48]} />
        <meshBasicMaterial color="#00ff88" side={THREE.DoubleSide} toneMapped={false} />
      </mesh>
      <mesh position={[0, 0.08, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[21, 21.45, 48]} />
        <meshBasicMaterial color="#00f5d4" transparent opacity={0.5} side={THREE.DoubleSide} />
      </mesh>

      {/* Central Alien Watch Discovery Monument */}
      <RigidBody type="fixed" colliders="hull">
        <mesh position={[0, 1.4, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[2.8, 3.6, 2.8, 8]} />
          <meshStandardMaterial color="#0f1e36" metalness={0.7} roughness={0.3} />
        </mesh>
      </RigidBody>
      <mesh ref={monumentCoreRef} position={[0, 4.6, 0]}>
        <octahedronGeometry args={[1.15, 0]} />
        <meshStandardMaterial color="#00ff88" emissive="#00ff88" emissiveIntensity={2.5} toneMapped={false} />
      </mesh>
      <pointLight position={[0, 5.2, 0]} color="#00ff88" intensity={18} distance={28} />

      {/* Instanced Skyscrapers */}
      <instancedMesh
        ref={buildingInstRef}
        args={[undefined, undefined, propData.buildings.length]}
        castShadow={preset.shadows}
        receiveShadow
      >
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial metalness={0.55} roughness={0.35} />
      </instancedMesh>

      {/* Animated Hover Vehicles orbiting Nova City */}
      <group ref={hoverCarGroupRef} position={[0, 12, 0]}>
        {[0, 1, 2, 3, 4, 5].map((i) => {
          const a = (i / 6) * Math.PI * 2;
          const r = 18 + (i % 2) * 14;
          return (
            <group key={i} position={[Math.cos(a) * r, (i % 3) * 3, Math.sin(a) * r]} rotation={[0, -a, 0]}>
              <mesh>
                <boxGeometry args={[1.2, 0.45, 2.6]} />
                <meshStandardMaterial color="#1e293b" metalness={0.8} roughness={0.2} />
              </mesh>
              <mesh position={[0, 0, 1.35]}>
                <boxGeometry args={[0.9, 0.2, 0.12]} />
                <meshBasicMaterial color="#00f5d4" toneMapped={false} />
              </mesh>
            </group>
          );
        })}
      </group>

      {/* ==================== ZONE 2: CRYSTAL FOREST ==================== */}
      <instancedMesh ref={crystalInstRef} args={[undefined, undefined, propData.crystals.length]}>
        <octahedronGeometry args={[1, 0]} />
        <meshStandardMaterial
          color="#00ffaa"
          emissive="#00ff88"
          emissiveIntensity={1.1}
          roughness={0.18}
          metalness={0.2}
          toneMapped={false}
        />
      </instancedMesh>
      <instancedMesh ref={treeTrunkInstRef} args={[undefined, undefined, propData.trees.length]} castShadow={preset.shadows}>
        <cylinderGeometry args={[0.25, 0.42, 4.2, 7]} />
        <meshStandardMaterial color="#142d2a" roughness={0.85} />
      </instancedMesh>
      <instancedMesh ref={treeCrownInstRef} args={[undefined, undefined, propData.trees.length]}>
        <dodecahedronGeometry args={[1.55, 0]} />
        <meshStandardMaterial color="#0c5c4b" emissive="#04382c" emissiveIntensity={0.6} roughness={0.65} />
      </instancedMesh>
      <pointLight position={[-82, 12, -55]} color="#00ff88" intensity={24} distance={55} />

      {/* ==================== ZONE 3: VOLCANIC WASTELAND ==================== */}
      <instancedMesh ref={basaltInstRef} args={[undefined, undefined, propData.basaltPillars.length]} castShadow={preset.shadows}>
        <cylinderGeometry args={[0.7, 1.0, 1, 6]} />
        <meshStandardMaterial color="#231312" roughness={0.9} metalness={0.15} />
      </instancedMesh>
      {/* Glowing Magma Crater Core */}
      <mesh position={[86, volcY + 0.12, -54]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[14, 32]} />
        <meshBasicMaterial color="#ff4500" toneMapped={false} />
      </mesh>
      <pointLight position={[86, volcY + 10, -54]} color="#ff5500" intensity={34} distance={62} />

      {/* ==================== ZONE 4: FROZEN PEAK ==================== */}
      <instancedMesh ref={iceInstRef} args={[undefined, undefined, propData.iceSpires.length]}>
        <coneGeometry args={[1, 1, 5]} />
        <meshStandardMaterial color="#7dd3fc" emissive="#1d4ed8" emissiveIntensity={0.35} roughness={0.2} metalness={0.3} />
      </instancedMesh>
      <pointLight position={[-82, 18, 74]} color="#5ce1ff" intensity={24} distance={55} />

      {/* ==================== ZONE 5: ALIEN RUINS ==================== */}
      <group position={[82, ruinsY, 76]}>
        {/* Stepped Sanctuary Altar */}
        <mesh position={[0, 0.4, 0]} receiveShadow>
          <cylinderGeometry args={[14, 16, 0.8, 12]} />
          <meshStandardMaterial color="#1f1638" metalness={0.5} roughness={0.45} />
        </mesh>
        <mesh position={[0, 0.85, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[11, 11.7, 36]} />
          <meshBasicMaterial color="#a855f7" side={THREE.DoubleSide} toneMapped={false} />
        </mesh>
        {/* Floating Ancient Portal Ring */}
        <mesh ref={ruinsRingRef} position={[0, 11, 0]}>
          <torusGeometry args={[7.2, 0.45, 10, 36]} />
          <meshStandardMaterial color="#c084fc" emissive="#a855f7" emissiveIntensity={2.2} toneMapped={false} />
        </mesh>
        <pointLight position={[0, 11, 0]} color="#a855f7" intensity={34} distance={65} />
      </group>

      {/* Ancient Obelisk Ring */}
      {propData.obelisks.map((ob, idx) => (
        <group key={idx} position={ob.pos} rotation={[0, ob.rot, 0]}>
          <mesh position={[0, ob.height / 2, 0]} castShadow={preset.shadows}>
            <boxGeometry args={[1.8, ob.height, 1.8]} />
            <meshStandardMaterial color="#1b1333" metalness={0.55} roughness={0.4} />
          </mesh>
          <mesh position={[0, ob.height * 0.72, 0.94]}>
            <boxGeometry args={[0.36, ob.height * 0.45, 0.08]} />
            <meshBasicMaterial color="#c084fc" toneMapped={false} />
          </mesh>
        </group>
      ))}

      {/* ==================== RIPJAWS AQUATIC LAGOON ==================== */}
      <group position={[-36, getTerrainHeight(-36, -14) + 0.16, -14]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[16.5, 36]} />
          <meshStandardMaterial
            color="#06b6d4"
            emissive="#0891b2"
            emissiveIntensity={0.45}
            transparent
            opacity={0.78}
            roughness={0.12}
            metalness={0.25}
          />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 0]}>
          <ringGeometry args={[16.2, 16.9, 36]} />
          <meshBasicMaterial color="#22d3ee" side={THREE.DoubleSide} toneMapped={false} />
        </mesh>
      </group>

      {/* ==================== GREY MATTER MICRO CONDUIT ARCH ==================== */}
      <RigidBody type="fixed" colliders="cuboid">
        <mesh position={[-15, 1.75, 16]} castShadow receiveShadow>
          <boxGeometry args={[4.4, 1.5, 2.2]} />
          <meshStandardMaterial color="#1e293b" metalness={0.65} roughness={0.3} />
        </mesh>
      </RigidBody>
      <mesh position={[-15, 1.0, 16]}>
        <boxGeometry args={[4.5, 0.12, 2.3]} />
        <meshBasicMaterial color="#84cc16" toneMapped={false} />
      </mesh>

      {/* ==================== HACKABLE TECH TERMINALS (GREY MATTER & UPGRADE) ==================== */}
      {TECH_TERMINALS.map((term) => {
        const hacked = hackedTerminalIds.includes(term.id);
        const y = getTerrainHeight(term.position[0], term.position[2]);
        return (
          <group key={term.id} position={[term.position[0], y, term.position[2]]}>
            <mesh position={[0, 1.1, 0]} castShadow>
              <boxGeometry args={[1.2, 2.2, 0.8]} />
              <meshStandardMaterial color="#0f172a" metalness={0.75} roughness={0.25} />
            </mesh>
            <mesh position={[0, 1.45, 0.43]}>
              <boxGeometry args={[0.9, 0.65, 0.06]} />
              <meshBasicMaterial color={hacked ? '#39ff14' : '#f59e0b'} toneMapped={false} />
            </mesh>
            <mesh position={[0, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[1.1, 1.35, 20]} />
              <meshBasicMaterial color={hacked ? '#39ff14' : '#f59e0b'} side={THREE.DoubleSide} toneMapped={false} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
};
