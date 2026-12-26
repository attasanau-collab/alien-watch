import { MissionDef, NPCDef } from '../core/types';
import { getTerrainHeight } from '../core/worldHeight';

function posOnGround(x: number, z: number, offset = 0): [number, number, number] {
  return [x, getTerrainHeight(x, z) + offset, z];
}

export const INITIAL_NPCS: NPCDef[] = [
  {
    id: 'npc_vance',
    name: 'Grandpa Max',
    role: 'Plumber Veteran & Mentor',
    zone: 'nova_city',
    position: posOnGround(8, 6),
    color: '#39ff14',
    dialogues: {
      default: [
        'เบ็น! ดูเหมือน Omnitrix บนข้อมือหลานจะมีเอเลี่ยนต้นฉบับครบทั้ง 10 ตัวแล้วนะ — Heatblast, Wildmutt, Diamondhead, XLR8, Grey Matter, Four Arms, Stinkfly, Ripjaws, Upgrade และ Ghostfreak!',
        'กด [Q] เพื่อหมุนหน้าปัด Classic Omnitrix แปลงร่าง หรือกด [M] เพื่อเปิด Developer Asset Manager ตรวจสอบไฟล์โมเดล 3D GLB ที่ใส่ไว้ในโฟลเดอร์ได้เลย!',
      ],
      missionId: 'ch1_discovery',
      missionText: [
        'ได้เวลาแสดงฝีมือแล้วเบ็น! กด [Q] เปิด Omnitrix แปลงร่างเป็นเอเลี่ยน Classic แล้วมุ่งหน้าไปยัง Crystal Forest เลย!',
      ],
    },
  },
  {
    id: 'npc_kira',
    name: 'Gwen Tennyson',
    role: 'Tactical Support & Intel',
    zone: 'nova_city',
    position: posOnGround(-10, -8),
    color: '#38bdf8',
    dialogues: {
      default: [
        'ใช้ความสามารถของแต่ละร่างให้ถูกสถานการณ์นะเบ็น! ลองใช้ Ripjaws ว่ายน้ำในบึงทางตะวันตก, ใช้ Grey Matter หรือ Upgrade แฮ็กคอนโซลเทคโนโลยี, ใช้ XLR8 เปิด Slow-Motion และใช้ Stinkfly บินสำรวจ!',
        'ถ้าเจอศัตรูร่างยักษ์ก็แปลงเป็น Four Arms หรือ Diamondhead ได้เลย!',
      ],
    },
  },
  {
    id: 'npc_lyra',
    name: 'Azmuth Hologram',
    role: 'Creator of the Omnitrix',
    zone: 'alien_ruins',
    position: posOnGround(64, 62),
    color: '#c084fc',
    dialogues: {
      default: [
        'Omnitrix คือผลงานระดับสูงสุดแห่ง Galvan Prime ที่บรรจุ DNA ทั้ง 10 เผ่าพันธุ์ไว้เพื่อความเข้าใจและสันติภาพ',
        'จงใช้พลังของทั้ง 10 ร่างอย่างชาญฉลาดเพื่อโค่น Void Sovereign และปกป้องจักรวาล!',
      ],
    },
  },
];

export interface CollectibleCoreDef {
  id: string;
  zone: MissionDef['zone'];
  position: [number, number, number];
}

export const COLLECTIBLE_CORES: CollectibleCoreDef[] = [
  { id: 'core_city_1', zone: 'nova_city', position: posOnGround(-22, 16, 1.4) },
  { id: 'core_city_2', zone: 'nova_city', position: posOnGround(24, -18, 1.4) },
  { id: 'core_forest_1', zone: 'crystal_forest', position: posOnGround(-68, -42, 1.4) },
  { id: 'core_forest_2', zone: 'crystal_forest', position: posOnGround(-96, -68, 1.4) },
  { id: 'core_volc_1', zone: 'volcanic_wasteland', position: posOnGround(72, -38, 1.4) },
  { id: 'core_volc_2', zone: 'volcanic_wasteland', position: posOnGround(98, -68, 1.4) },
  { id: 'core_frozen_1', zone: 'frozen_peak', position: posOnGround(-66, 62, 1.4) },
  { id: 'core_frozen_2', zone: 'frozen_peak', position: posOnGround(-94, 86, 1.4) },
  { id: 'core_ruins_1', zone: 'alien_ruins', position: posOnGround(68, 84, 1.4) },
  { id: 'core_ruins_2', zone: 'alien_ruins', position: posOnGround(96, 66, 1.4) },
];

export function createInitialMissions(): MissionDef[] {
  return [
    {
      id: 'ch1_discovery',
      chapter: 1,
      chapterTitle: 'CHAPTER 1: IT’S HERO TIME!',
      title: 'ปลุกพลัง Classic Omnitrix',
      description: 'พูดคุยกับ Grandpa Max ที่ Nova City และกด [Q] เปิด Omnitrix แปลงร่างเป็นเอเลี่ยน Classic 1 ครั้ง',
      category: 'main',
      zone: 'nova_city',
      waypoint: posOnGround(8, 6, 2),
      objectives: [
        {
          id: 'obj_talk_vance',
          description: 'พูดคุยกับ Grandpa Max (กด E ใกล้ตัว)',
          type: 'talk',
          targetId: 'npc_vance',
          targetCount: 1,
          currentCount: 0,
        },
        {
          id: 'obj_first_transform',
          description: 'เปิด Classic Omnitrix (กด Q) และแปลงร่าง 1 ครั้ง',
          type: 'transform',
          targetCount: 1,
          currentCount: 0,
        },
      ],
      xpReward: 150,
      coreReward: 2,
      status: 'active',
    },
    {
      id: 'ch2_first_contact',
      chapter: 2,
      chapterTitle: 'CHAPTER 2: FIRST CONTACT',
      title: 'การเผชิญหน้าในป่าคริสตัล',
      description: 'เดินทางสู่ Crystal Forest และกำจัดศัตรูต่างดาวที่รุกราน',
      category: 'main',
      zone: 'crystal_forest',
      waypoint: posOnGround(-82, -55, 2),
      objectives: [
        {
          id: 'obj_visit_forest',
          description: 'เดินทางเข้าสู่เขต Crystal Forest',
          type: 'visit',
          targetId: 'crystal_forest',
          targetCount: 1,
          currentCount: 0,
        },
        {
          id: 'obj_kill_forest',
          description: 'กำจัดศัตรูใน Crystal Forest (3 ตัว)',
          type: 'kill_zone',
          targetId: 'crystal_forest',
          targetCount: 3,
          currentCount: 0,
        },
      ],
      xpReward: 250,
      coreReward: 3,
      prerequisiteId: 'ch1_discovery',
      status: 'locked',
    },
    {
      id: 'ch3_lost_signal',
      chapter: 3,
      chapterTitle: 'CHAPTER 3: PYROS SIGNAL',
      title: 'ศึกเพลิงแห่งภูเขาไฟ',
      description: 'มุ่งหน้าสู่ Volcanic Wasteland และโค่นบอส Magma Overlord',
      category: 'main',
      zone: 'volcanic_wasteland',
      waypoint: posOnGround(86, -54, 2),
      objectives: [
        {
          id: 'obj_visit_volc',
          description: 'สำรวจ Volcanic Wasteland',
          type: 'visit',
          targetId: 'volcanic_wasteland',
          targetCount: 1,
          currentCount: 0,
        },
        {
          id: 'obj_boss_magma',
          description: 'เอาชนะบอส MAGMA OVERLORD',
          type: 'boss',
          targetId: 'magma_overlord',
          targetCount: 1,
          currentCount: 0,
        },
      ],
      xpReward: 420,
      coreReward: 5,
      prerequisiteId: 'ch2_first_contact',
      status: 'locked',
    },
    {
      id: 'ch4_awakening',
      chapter: 4,
      chapterTitle: 'CHAPTER 4: SUB-ZERO',
      title: 'พิชิตยอดเขาน้ำแข็ง',
      description: 'บุกยอดเขา Frozen Peak เพื่อเอาชนะ Frost Leviathan',
      category: 'main',
      zone: 'frozen_peak',
      waypoint: posOnGround(-82, 74, 2),
      objectives: [
        {
          id: 'obj_visit_frozen',
          description: 'พิชิตยอดเขา Frozen Peak',
          type: 'visit',
          targetId: 'frozen_peak',
          targetCount: 1,
          currentCount: 0,
        },
        {
          id: 'obj_boss_frost',
          description: 'เอาชนะบอส FROST LEVIATHAN',
          type: 'boss',
          targetId: 'frost_leviathan',
          targetCount: 1,
          currentCount: 0,
        },
      ],
      xpReward: 550,
      coreReward: 6,
      prerequisiteId: 'ch3_lost_signal',
      status: 'locked',
    },
    {
      id: 'ch5_final_conflict',
      chapter: 5,
      chapterTitle: 'CHAPTER 5: FINAL CONFLICT',
      title: 'ศึกตัดสินแห่งซากอารยธรรม',
      description: 'ค้นพบความจริงที่ Alien Ruins และเอาชนะ Void Sovereign ด้วยพลังทั้ง 10 ร่าง',
      category: 'boss',
      zone: 'alien_ruins',
      waypoint: posOnGround(82, 76, 2),
      objectives: [
        {
          id: 'obj_visit_ruins',
          description: 'เข้าสู่เขต Alien Ruins',
          type: 'visit',
          targetId: 'alien_ruins',
          targetCount: 1,
          currentCount: 0,
        },
        {
          id: 'obj_boss_void',
          description: 'เอาชนะบอสสูงสุด VOID SOVEREIGN',
          type: 'boss',
          targetId: 'void_sovereign',
          targetCount: 1,
          currentCount: 0,
        },
      ],
      xpReward: 1000,
      coreReward: 10,
      prerequisiteId: 'ch4_awakening',
      status: 'locked',
    },
    {
      id: 'side_explore_frontier',
      title: 'นักสำรวจแห่ง Nova Frontier',
      description: 'ออกเดินทางสำรวจเขตทั้ง 5 แห่งในโลก Nova Frontier',
      category: 'exploration',
      zone: 'nova_city',
      waypoint: posOnGround(-82, -55, 2),
      objectives: [
        {
          id: 'obj_visit_all',
          description: 'ค้นพบพื้นที่ทั้งหมด 5 เขต',
          type: 'visit',
          targetId: 'any',
          targetCount: 5,
          currentCount: 1,
        },
      ],
      xpReward: 400,
      coreReward: 5,
      status: 'active',
    },
    {
      id: 'side_collect_cores',
      title: 'รวบรวม Omnitrix Energy Cores',
      description: 'เก็บคริสตัลพลังงานที่กระจายอยู่ทั่วแผนที่เพื่ออัปเกรด Omnitrix',
      category: 'collectible',
      zone: 'nova_city',
      waypoint: posOnGround(-22, 16, 2),
      objectives: [
        {
          id: 'obj_collect_5',
          description: 'เก็บ Omnitrix Energy Cores (5 ชิ้น)',
          type: 'collect',
          targetCount: 5,
          currentCount: 0,
        },
      ],
      xpReward: 320,
      coreReward: 4,
      status: 'active',
    },
    {
      id: 'side_hunter',
      title: 'ผู้พิทักษ์ Omnitrix',
      description: 'ปราบศัตรูต่างดาวที่คุกคามความปลอดภัยของ Nova Frontier',
      category: 'side',
      zone: 'crystal_forest',
      waypoint: posOnGround(-65, -45, 2),
      objectives: [
        {
          id: 'obj_kill_10',
          description: 'กำจัดศัตรูต่างดาว 10 ตัว',
          type: 'kill',
          targetCount: 10,
          currentCount: 0,
        },
      ],
      xpReward: 380,
      coreReward: 4,
      status: 'active',
    },
  ];
}
