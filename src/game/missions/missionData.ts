import { MissionDef, NPCDef } from '../core/types';
import { getTerrainHeight } from '../core/worldHeight';

function posOnGround(x: number, z: number, offset = 0): [number, number, number] {
  return [x, getTerrainHeight(x, z) + offset, z];
}

export const INITIAL_NPCS: NPCDef[] = [
  {
    id: 'npc_vance',
    name: 'Dr. Aris Vance',
    role: 'Xenotech Lead Scientist',
    zone: 'nova_city',
    position: posOnGround(8, 6),
    color: '#00f5d4',
    dialogues: {
      default: [
        'ไค! สัญญาณจาก Alien Watch ที่ข้อมือเธอมีความเสถียรแล้ว นาฬิกานี้บรรจุ DNA ของเผ่าพันธุ์ต่างดาวทั้ง 10 ร่างเอาไว้',
        'กด [Q] เพื่อเปิดหน้าปัด Alien Watch แล้วทดลองแปลงร่างดูสิ จากนั้นมุ่งหน้าไปยังป่าคริสตัลทางตะวันตกเฉียงเหนือเพื่อตรวจสอบสัญญาณรุกราน!',
      ],
      missionId: 'ch1_discovery',
      missionText: [
        'เราตรวจพบการรบกวนพลังงานนอกโลกทั่ว Nova Frontier! ข้อมือของเธอคือความหวังเดียวในการควบคุมพลังทั้ง 10 ร่าง',
        'กด [Q] เพื่อแปลงร่างและทดสอบระบบการต่อสู้ จากนั้นออกสำรวจสัญญาณแรกได้เลย!',
      ],
    },
  },
  {
    id: 'npc_kira',
    name: 'Commander Kira',
    role: 'Nova Frontier Defense',
    zone: 'nova_city',
    position: posOnGround(-10, -8),
    color: '#38bdf8',
    dialogues: {
      default: [
        'หน่วยลาดตระเวนรายงานว่ามีสิ่งมีชีวิตต่างดาวรุกรานทั้ง 4 เขตนอกเมืองแล้ว',
        'แต่ละร่างใน Alien Watch มีจุดเด่นต่างกัน — ใช้ TITAN ROCK เมื่อรับมือศัตรูหนัก, ใช้ SKY FANG เพื่อบินสำรวจ, และใช้ COSMOR ในศึกตัดสิน!',
      ],
    },
  },
  {
    id: 'npc_lyra',
    name: 'Archivist Lyra',
    role: 'Ancient Ruins Researcher',
    zone: 'alien_ruins',
    position: posOnGround(64, 62),
    color: '#c084fc',
    dialogues: {
      default: [
        'ซากอารยธรรมนี้คือต้นกำเนิดที่แท้จริงของ Alien Watch... ผู้สร้างทั้งสิบได้ผนึกพลังไว้เพื่อปกป้องกาแล็กซีจาก Void Sovereign',
        'จงรวบรวม Energy Core และปราบ Void Sovereign ณ แท่นบูชากลางซากโบราณ เพื่อปลุกพลังแท้จริงของนาฬิกา!',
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
      chapterTitle: 'CHAPTER 1: THE DISCOVERY',
      title: 'ปลุกพลัง Alien Watch',
      description: 'คุยกับ Dr. Vance ที่ Nova City และทดลองแปลงร่างด้วยปุ่ม [Q] เพื่อยืนยันการทำงานของ Alien Watch',
      category: 'main',
      zone: 'nova_city',
      waypoint: posOnGround(8, 6, 2),
      objectives: [
        {
          id: 'obj_talk_vance',
          description: 'พูดคุยกับ Dr. Aris Vance (กด E ใกล้ตัว)',
          type: 'talk',
          targetId: 'npc_vance',
          targetCount: 1,
          currentCount: 0,
        },
        {
          id: 'obj_first_transform',
          description: 'เปิด Alien Watch (กด Q) และแปลงร่างเป็นเอเลี่ยน 1 ครั้ง',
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
      title: 'การเผชิญหน้าครั้งแรก',
      description: 'เดินทางสู่ Crystal Forest และกำจัดหน่วยลาดตระเวนต่างดาวที่รุกราน',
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
      chapterTitle: 'CHAPTER 3: LOST SIGNAL',
      title: 'ต้นกำเนิดของสัญญาณเพลิง',
      description: 'ติดตามสัญญาณความร้อนไปยัง Volcanic Wasteland และโค่นบอส Magma Overlord',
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
      chapterTitle: 'CHAPTER 4: THE AWAKENING',
      title: 'ตื่นรู้ท่ามกลางเหมันต์',
      description: 'มุ่งหน้าสู่ Frozen Peak เพื่อปลดผนึกสัญญาณเยือกแข็งและเอาชนะ Frost Leviathan',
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
      description: 'ค้นพบความจริงที่ Alien Ruins และเอาชนะ Void Sovereign เพื่อปกป้อง Nova Frontier',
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
    // Side & Exploration & Collectible Missions (Active immediately for open-world freedom!)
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
      title: 'รวบรวม Alien Energy Cores',
      description: 'เก็บคริสตัลพลังงานต่างดาวที่กระจายอยู่ทั่วแผนที่เพื่ออัปเกรดนาฬิกา',
      category: 'collectible',
      zone: 'nova_city',
      waypoint: posOnGround(-22, 16, 2),
      objectives: [
        {
          id: 'obj_collect_5',
          description: 'เก็บ Alien Energy Cores (5 ชิ้น)',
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
      title: 'ผู้พิทักษ์แนวหน้า',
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
