import * as THREE from 'three';
import type { InteractableItem } from '../game/types';
import {
  COAST_CENTER,
  ENCHANTED_FOREST_CENTER,
  HOME_CENTER,
  VILLAGE_CENTER,
  walkableHeightAt,
} from '../game/terrain';
import { DINOSAUR_ISLAND_CENTER } from '../game/dinosaurIsland';
import { STATIONS } from '../game/railway';
import { WILDLIFE_ISLAND_CENTER } from '../game/wildlifeIsland';
import { SAKURA_CANAL_WORLD_TRAIN_STATION_APPROX } from '../game/japaneseCanalDistrict';

type NpcActivity =
  | 'stroll'
  | 'sitting_bench'
  | 'reading'
  | 'cafe_dining'
  | 'fishing'
  | 'jogging'
  | 'photographing';

type SeatKind = 'wood_bench' | 'stone_bench' | 'cafe_chair' | 'pier_edge' | 'gazebo_bench';

interface NpcSpec {
  id: string;
  name: string;
  tamilRole: string;
  x: number;
  z: number;
  patrolRadius: number;
  patrolSpeed: number;
  shirtHex: number;
  pantsHex: number;
  hairHex: number;
  skinHex: number;
  hasCap?: boolean;
  capHex?: number;
  seated?: boolean;
  facingAngle?: number;
  seatKind?: SeatKind;
  activity?: NpcActivity;
  greeting: string;
  locationId: string;
}

interface NpcInstance {
  spec: NpcSpec;
  root: THREE.Group;
  bodyRoot: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  head: THREE.Group;
  phase: number;
  waveTimer: number;
  prompt: InteractableItem;
}

export interface WorldPeopleSystem {
  group: THREE.Group;
  interactables: InteractableItem[];
  update: (elapsed: number, dt: number, playerX: number, playerZ: number) => void;
  greetNpc: (npcId: string) => { name: string; line: string } | null;
  dispose: () => void;
}

/**
 * Populates DREAMLINE with 58 friendly animated 3D people living everyday life everywhere:
 * - Seated readers, cafe diners, lakeside anglers, photographers, joggers & strolling neighbors
 * - Main Station Plaza, En Illam neighborhood, Nila Gramam market & Filter Kaapi cafe
 * - Neelam Lake piers & campsite, Kadalkarai Beach promenade, Pachai Meadow & Snow Summit
 * - Sakura Horikawa Canal transfer plaza
 * - Dinosaur Island West Front Plaza & River Viewing Decks
 * - Vana Wildlife Sanctuary Island Basecamp & Overlooks
 */
export function buildWorldPeople(isSoftwareGl: boolean): WorldPeopleSystem {
  const group = new THREE.Group();
  const interactables: InteractableItem[] = [];
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const lakeSt = STATIONS.find((s) => s.id === 'aomizu_lakeside');
  const pachaiSt = STATIONS.find((s) => s.id === 'pachai_meadow_halt');
  const kazeSt = STATIONS.find((s) => s.id === 'kaze_no_oka');
  const iceSt = STATIONS.find((s) => s.id === 'iceland_gateway');

  const specs: NpcSpec[] = [
    // =========================================================================
    // 1. ஷவீஷ் ஜெஷுருன் சா MAIN STATION & PLAZA (8 People — seated & strolling)
    // =========================================================================
    {
      id: 'npc_station_master',
      name: 'Station Master Selvam',
      tamilRole: 'நிலைய அதிகாரி செல்வம்',
      x: -5.2,
      z: 14.3,
      patrolRadius: 1.4,
      patrolSpeed: 0.32,
      shirtHex: 0x243b66,
      pantsHex: 0x1c2436,
      hairHex: 0x262228,
      skinHex: 0xe6b898,
      hasCap: true,
      capHex: 0x1d3258,
      greeting: 'Vanakkam! Dreamline Scenic Express (DL-402) now connects all 10 stations including Sakura Horikawa Canal!',
      locationId: 'sakuragawa_station',
    },
    {
      id: 'npc_passenger_meera',
      name: 'Meera (Traveller)',
      tamilRole: 'பயணி மீரா',
      x: 4.5,
      z: 14.4,
      patrolRadius: 0,
      patrolSpeed: 0,
      seated: true,
      facingAngle: Math.PI,
      seatKind: 'wood_bench',
      activity: 'reading',
      shirtHex: 0xd96b96,
      pantsHex: 0x5c365c,
      hairHex: 0x1d1820,
      skinHex: 0xecc2a4,
      greeting: 'I love sitting on the platform bench with a good novel while waiting for the express train!',
      locationId: 'sakuragawa_station',
    },
    {
      id: 'npc_passenger_karthik',
      name: 'Karthik (Student)',
      tamilRole: 'மாணவன் கார்த்திக்',
      x: -1.4,
      z: 19.6,
      patrolRadius: 2.2,
      patrolSpeed: 0.35,
      shirtHex: 0x3b8c7c,
      pantsHex: 0x2f3848,
      hairHex: 0x221d24,
      skinHex: 0xdca884,
      greeting: 'The organized World Bus route stops right outside and goes all the way to Sakura Horikawa Canal and Kadalkarai Beach!',
      locationId: 'sakuragawa_station',
    },
    {
      id: 'npc_passenger_ananya',
      name: 'Ananya (Painter)',
      tamilRole: 'ஓவியர் அனன்யா',
      x: 8.2,
      z: 14.2,
      patrolRadius: 0,
      patrolSpeed: 0,
      seated: true,
      facingAngle: Math.PI * 0.92,
      seatKind: 'wood_bench',
      activity: 'sitting_bench',
      shirtHex: 0xe8a84c,
      pantsHex: 0x4b425c,
      hairHex: 0x241d26,
      skinHex: 0xf0c9ad,
      greeting: 'Sketching the sunlit blossoms from this bench is my favorite morning ritual.',
      locationId: 'sakuragawa_station',
    },
    {
      id: 'npc_plaza_elder_rajan',
      name: 'Grandpa Rajan',
      tamilRole: 'தாத்தா ராஜன்',
      x: -9.8,
      z: 21.5,
      patrolRadius: 0,
      patrolSpeed: 0,
      seated: true,
      facingAngle: 0.45,
      seatKind: 'stone_bench',
      activity: 'reading',
      shirtHex: 0xe2e8f0,
      pantsHex: 0x475569,
      hairHex: 0xd1d5db,
      skinHex: 0xd9a480,
      greeting: 'Good day! Reading the morning paper under the cherry trees keeps the heart young.',
      locationId: 'sakuragawa_station',
    },
    {
      id: 'npc_plaza_coffee_sara',
      name: 'Sara (Architect)',
      tamilRole: 'கட்டிடக் கலைஞர் சாரா',
      x: 9.8,
      z: 22.8,
      patrolRadius: 0,
      patrolSpeed: 0,
      seated: true,
      facingAngle: -0.6,
      seatKind: 'cafe_chair',
      activity: 'cafe_dining',
      shirtHex: 0x6366f1,
      pantsHex: 0x1e293b,
      hairHex: 0x2c1d18,
      skinHex: 0xf1c7aa,
      greeting: 'Have you driven through the redesigned Subterranean Boulevard yet? The vaulted skylights and botanical alcoves are breathtaking!',
      locationId: 'sakuragawa_station',
    },
    {
      id: 'npc_plaza_jogger_dev',
      name: 'Dev (Morning Runner)',
      tamilRole: 'ஓட்டப்பயிற்சியாளர் தேவ்',
      x: -14.5,
      z: 18.2,
      patrolRadius: 5.5,
      patrolSpeed: 0.62,
      activity: 'jogging',
      shirtHex: 0x10b981,
      pantsHex: 0x1f2937,
      hairHex: 0x18181b,
      skinHex: 0xd7a07d,
      hasCap: true,
      capHex: 0x065f46,
      greeting: 'Nothing beats an early jog around Blossom Valley before the afternoon train arrives!',
      locationId: 'sakuragawa_station',
    },
    {
      id: 'npc_plaza_photo_nina',
      name: 'Nina (Street Photographer)',
      tamilRole: 'புகைப்படக்காரர் நீனா',
      x: 15.2,
      z: 18.4,
      patrolRadius: 1.6,
      patrolSpeed: 0.24,
      activity: 'photographing',
      shirtHex: 0xf59e0b,
      pantsHex: 0x292524,
      hairHex: 0x3b2316,
      skinHex: 0xeac0a1,
      greeting: 'I just captured the Express train gliding past the station canopy — what a view!',
      locationId: 'sakuragawa_station',
    },

    // =========================================================================
    // 2. EN ILLAM HOME & NILA GRAMAM VILLAGE (11 People — everyday neighborhood life!)
    // =========================================================================
    {
      id: 'npc_neighbor_arun',
      name: 'Neighbor Arun',
      tamilRole: 'அண்டைவீட்டார் அருண்',
      x: HOME_CENTER.x + 7.4,
      z: HOME_CENTER.z + 10.5,
      patrolRadius: 2.4,
      patrolSpeed: 0.34,
      shirtHex: 0x4f78b8,
      pantsHex: 0x4e483f,
      hairHex: 0x1f1c22,
      skinHex: 0xdba986,
      greeting: 'Hello neighbor! Your En Illam home looks so warm with the balcony fairy lights glowing tonight.',
      locationId: 'my_home',
    },
    {
      id: 'npc_home_bench_sita',
      name: 'Auntie Sita',
      tamilRole: 'அத்தை சீதா',
      x: HOME_CENTER.x - 8.2,
      z: HOME_CENTER.z + 11.4,
      patrolRadius: 0,
      patrolSpeed: 0,
      seated: true,
      facingAngle: 0.35,
      seatKind: 'wood_bench',
      activity: 'sitting_bench',
      shirtHex: 0xec4899,
      pantsHex: 0x831843,
      hairHex: 0x262126,
      skinHex: 0xe5b796,
      greeting: 'Sitting out in the cool breeze watching the neighborhood go by — come sit whenever you want to rest!',
      locationId: 'my_home',
    },
    {
      id: 'npc_home_reader_harish',
      name: 'Harish (Writer)',
      tamilRole: 'எழுத்தாளர் ஹரிஷ்',
      x: HOME_CENTER.x + 12.6,
      z: HOME_CENTER.z - 6.4,
      patrolRadius: 0,
      patrolSpeed: 0,
      seated: true,
      facingAngle: -1.1,
      seatKind: 'stone_bench',
      activity: 'reading',
      shirtHex: 0x0d9488,
      pantsHex: 0x334155,
      hairHex: 0x1e1b22,
      skinHex: 0xdba884,
      greeting: 'I am drafting a travel book about the bridge connecting Dinosaur Island to Vana Wildlife Sanctuary!',
      locationId: 'my_home',
    },
    {
      id: 'npc_home_walker_pooja',
      name: 'Pooja (Florist)',
      tamilRole: 'மலர் விற்பனையாளர் பூஜா',
      x: HOME_CENTER.x - 13.4,
      z: HOME_CENTER.z - 2.5,
      patrolRadius: 3.1,
      patrolSpeed: 0.34,
      shirtHex: 0xf472b6,
      pantsHex: 0x4c1d95,
      hairHex: 0x201822,
      skinHex: 0xedc3a6,
      greeting: 'Fresh jasmine and sakura blooms just opened along En Illam lane today!',
      locationId: 'my_home',
    },
    {
      id: 'npc_village_kavya',
      name: 'Kavya (Baker)',
      tamilRole: 'கிராமவாசி காவியா',
      x: VILLAGE_CENTER.x + 2.5,
      z: VILLAGE_CENTER.z - 2.0,
      patrolRadius: 2.8,
      patrolSpeed: 0.38,
      shirtHex: 0xc95a6e,
      pantsHex: 0x3b445e,
      hairHex: 0x211b21,
      skinHex: 0xe9bfa1,
      greeting: 'Fresh filter kaapi and warm snacks are ready in Nila Gramam! Everyone gathers around the cafe chairs!',
      locationId: 'japanese_village',
    },
    {
      id: 'npc_village_ravi',
      name: 'Ravi (Cyclist)',
      tamilRole: 'கிராமவாசி ரவி',
      x: VILLAGE_CENTER.x - 5.5,
      z: VILLAGE_CENTER.z + 4.8,
      patrolRadius: 2.6,
      patrolSpeed: 0.4,
      shirtHex: 0x528f5c,
      pantsHex: 0x313640,
      hairHex: 0x262126,
      skinHex: 0xd9a682,
      hasCap: true,
      capHex: 0x355c42,
      greeting: 'Cycling across the Grand Sky Adventure Bridge works smoothly now — you can ride bikes and cars all the way across!',
      locationId: 'japanese_village',
    },
    {
      id: 'npc_village_cafe_mohan',
      name: 'Mohan (Kaapi Lover)',
      tamilRole: 'காபி பிரியர் மோகன்',
      x: VILLAGE_CENTER.x + 6.4,
      z: VILLAGE_CENTER.z + 5.2,
      patrolRadius: 0,
      patrolSpeed: 0,
      seated: true,
      facingAngle: -0.7,
      seatKind: 'cafe_chair',
      activity: 'cafe_dining',
      shirtHex: 0xd97706,
      pantsHex: 0x3f3f46,
      hairHex: 0x272024,
      skinHex: 0xd59f7a,
      greeting: 'Pull up a chair! The hot filter kaapi at Nila Gramam square tastes extra good in cool weather.',
      locationId: 'japanese_village',
    },
    {
      id: 'npc_village_cafe_leela',
      name: 'Leela (Teacher)',
      tamilRole: 'ஆசிரியை லீலா',
      x: VILLAGE_CENTER.x + 8.6,
      z: VILLAGE_CENTER.z + 5.8,
      patrolRadius: 0,
      patrolSpeed: 0,
      seated: true,
      facingAngle: 2.35,
      seatKind: 'cafe_chair',
      activity: 'cafe_dining',
      shirtHex: 0x7c3aed,
      pantsHex: 0x1f2937,
      hairHex: 0x1e1920,
      skinHex: 0xeac0a0,
      greeting: 'We just brought our class to watch the seasonal wildlife migration between the sanctuaries!',
      locationId: 'japanese_village',
    },
    {
      id: 'npc_village_bench_kiran',
      name: 'Kiran (Guitarist)',
      tamilRole: 'இசைக்கலைஞர் கிரண்',
      x: VILLAGE_CENTER.x - 10.2,
      z: VILLAGE_CENTER.z - 5.4,
      patrolRadius: 0,
      patrolSpeed: 0,
      seated: true,
      facingAngle: 0.8,
      seatKind: 'wood_bench',
      activity: 'sitting_bench',
      shirtHex: 0x2563eb,
      pantsHex: 0x1e293b,
      hairHex: 0x241d1c,
      skinHex: 0xdfb08c,
      greeting: 'Just resting on the shady village bench and humming a tune for passing travelers.',
      locationId: 'japanese_village',
    },
    {
      id: 'npc_village_shopper_revathi',
      name: 'Revathi (Market Shopper)',
      tamilRole: 'சந்தை வாடிக்கையாளர் ரேவதி',
      x: VILLAGE_CENTER.x - 1.5,
      z: VILLAGE_CENTER.z - 8.2,
      patrolRadius: 3.4,
      patrolSpeed: 0.32,
      shirtHex: 0x14b8a6,
      pantsHex: 0x374151,
      hairHex: 0x1b171f,
      skinHex: 0xe8bc9e,
      greeting: 'Nila Gramam market is so lively today — fresh fruit, tea, and friendly faces everywhere!',
      locationId: 'japanese_village',
    },
    {
      id: 'npc_village_bench_balaji',
      name: 'Balaji (Chess Player)',
      tamilRole: 'சதுரங்க வீரர் பாலாஜி',
      x: VILLAGE_CENTER.x + 12.2,
      z: VILLAGE_CENTER.z - 4.8,
      patrolRadius: 0,
      patrolSpeed: 0,
      seated: true,
      facingAngle: -1.4,
      seatKind: 'stone_bench',
      activity: 'reading',
      shirtHex: 0x64748b,
      pantsHex: 0x1e293b,
      hairHex: 0x9ca3af,
      skinHex: 0xdca984,
      greeting: 'Studying classic chess openings under the trees — peaceful everyday life at its finest!',
      locationId: 'japanese_village',
    },

    // =========================================================================
    // 3. OTHER RAILWAY STATIONS, NEELAM LAKE & PACHAI MEADOW (11 People)
    // =========================================================================
    {
      id: 'npc_lake_passenger',
      name: 'Deepa (Camper)',
      tamilRole: 'முகாம் பயணி தீபா',
      x: (lakeSt?.platformX ?? 52) - 1.2,
      z: (lakeSt?.platformZ ?? -4) + 0.5,
      patrolRadius: 1.2,
      patrolSpeed: 0.25,
      shirtHex: 0x6c88c4,
      pantsHex: 0x3a3f4c,
      hairHex: 0x1e1922,
      skinHex: 0xe8bc9e,
      greeting: 'Neelam Lake is so calm today — you can swim straight into the mirror water or take the wooden rowboat!',
      locationId: 'aomizu_lakeside',
    },
    {
      id: 'npc_lake_angler_suresh',
      name: 'Suresh (Lakeside Angler)',
      tamilRole: 'மீன்பிடிப்பவர் சுரேஷ்',
      x: 42.5,
      z: -16.8,
      patrolRadius: 0,
      patrolSpeed: 0,
      seated: true,
      facingAngle: 2.7,
      seatKind: 'pier_edge',
      activity: 'fishing',
      shirtHex: 0x0284c7,
      pantsHex: 0x4b5563,
      hairHex: 0x262124,
      skinHex: 0xd7a17c,
      hasCap: true,
      capHex: 0x0369a1,
      greeting: 'Sitting quietly by Neelam Lake with a fishing line — the reflections on the water are pure peace.',
      locationId: 'aomizu_lakeside',
    },
    {
      id: 'npc_lake_reader_shreya',
      name: 'Shreya (Bookworm)',
      tamilRole: 'புத்தகப் பிரியர் ஷ்ரேயா',
      x: 50.8,
      z: -24.2,
      patrolRadius: 0,
      patrolSpeed: 0,
      seated: true,
      facingAngle: -2.2,
      seatKind: 'wood_bench',
      activity: 'reading',
      shirtHex: 0xa855f7,
      pantsHex: 0x312e81,
      hairHex: 0x1c1720,
      skinHex: 0xefc6aa,
      greeting: 'This lakeside bench has the best sunset breeze in all of Dreamline.',
      locationId: 'aomizu_lakeside',
    },
    {
      id: 'npc_lake_camper_vijay',
      name: 'Vijay (Backpacker)',
      tamilRole: 'முகாம் பயணி விஜய்',
      x: 61.2,
      z: -17.5,
      patrolRadius: 0,
      patrolSpeed: 0,
      seated: true,
      facingAngle: -1.8,
      seatKind: 'wood_bench',
      activity: 'cafe_dining',
      shirtHex: 0xea580c,
      pantsHex: 0x3f3f46,
      hairHex: 0x201b1e,
      skinHex: 0xdca782,
      greeting: 'Warm chai at the lakeside camp before hopping on the scenic express!',
      locationId: 'aomizu_lakeside',
    },
    {
      id: 'npc_pachai_farmer',
      name: 'Murugan (Meadow Keeper)',
      tamilRole: 'வயல் காவலர் முருகன்',
      x: (pachaiSt?.platformX ?? 35.5) + 1.4,
      z: (pachaiSt?.platformZ ?? 16.0) - 0.6,
      patrolRadius: 1.4,
      patrolSpeed: 0.28,
      shirtHex: 0x8ea855,
      pantsHex: 0x544a3a,
      hairHex: 0x2c262a,
      skinHex: 0xd29c76,
      greeting: 'Listen to the wind across Pachai Meadow! Switch seasons to watch the wildlife herds migrate across the sanctuary!',
      locationId: 'open_countryside',
    },
    {
      id: 'npc_pachai_picnic_radha',
      name: 'Radha (Picnicker)',
      tamilRole: 'சுற்றுலா பயணி ராதா',
      x: 28.4,
      z: 22.8,
      patrolRadius: 0,
      patrolSpeed: 0,
      seated: true,
      facingAngle: 0.5,
      seatKind: 'wood_bench',
      activity: 'sitting_bench',
      shirtHex: 0xec4899,
      pantsHex: 0x4b5563,
      hairHex: 0x1e1820,
      skinHex: 0xe8bc9e,
      greeting: 'Just enjoying a quiet afternoon sitting in the golden meadow grass.',
      locationId: 'open_countryside',
    },
    {
      id: 'npc_pachai_jogger_akil',
      name: 'Akil (Trail Runner)',
      tamilRole: 'பாதை ஓட்டப்பயிற்சியாளர் அகில்',
      x: 42.0,
      z: 24.5,
      patrolRadius: 4.5,
      patrolSpeed: 0.56,
      activity: 'jogging',
      shirtHex: 0x0ea5e9,
      pantsHex: 0x1e293b,
      hairHex: 0x1f1c20,
      skinHex: 0xdaa784,
      greeting: 'Running through Pachai Meadow is pure freedom!',
      locationId: 'open_countryside',
    },
    {
      id: 'npc_kaze_hiker',
      name: 'Nikhil (Hiker)',
      tamilRole: 'மலைப்பயணி நிகில்',
      x: (kazeSt?.platformX ?? -18) + 1.5,
      z: (kazeSt?.platformZ ?? -60) + 0.3,
      patrolRadius: 1.2,
      patrolSpeed: 0.26,
      shirtHex: 0xc97646,
      pantsHex: 0x353c4a,
      hairHex: 0x201c22,
      skinHex: 0xe3b494,
      greeting: 'Thendral Malai breeze is so refreshing. Next stop along the tracks is the Iceland Glacier Gateway!',
      locationId: 'kaze_no_oka',
    },
    {
      id: 'npc_kaze_bench_asha',
      name: 'Asha (Mountain Sketcher)',
      tamilRole: 'மலை ஓவியர் ஆஷா',
      x: -23.5,
      z: -52.4,
      patrolRadius: 0,
      patrolSpeed: 0,
      seated: true,
      facingAngle: 0.4,
      seatKind: 'stone_bench',
      activity: 'reading',
      shirtHex: 0xf43f5e,
      pantsHex: 0x334155,
      hairHex: 0x201a22,
      skinHex: 0xebc1a3,
      greeting: 'Resting on the foothill stone bench watching the trains glide out of the tunnel.',
      locationId: 'kaze_no_oka',
    },
    {
      id: 'npc_iceland_guide',
      name: 'Priya (Glacier Guide)',
      tamilRole: 'பனிமலை வழிகாட்டி பிரியா',
      x: (iceSt?.platformX ?? -50.5) + 0.8,
      z: (iceSt?.platformZ ?? -24.0) - 1.2,
      patrolRadius: 1.1,
      patrolSpeed: 0.24,
      shirtHex: 0x3f8ec4,
      pantsHex: 0x233044,
      hairHex: 0x231d26,
      skinHex: 0xeec4a7,
      hasCap: true,
      capHex: 0x8ecdf5,
      greeting: 'Inside Panimalai Iceland you can toggle between Giant (23.5m) and Small (1.68m) right beside the 18m Giant Igloo Man!',
      locationId: 'iceland_gateway',
    },
    {
      id: 'npc_iceland_bench_omar',
      name: 'Omar (Polar Photographer)',
      tamilRole: 'பனிப் புகைப்படக்காரர் ஓமர்',
      x: -56.4,
      z: -28.5,
      patrolRadius: 0,
      patrolSpeed: 0,
      seated: true,
      facingAngle: -0.9,
      seatKind: 'wood_bench',
      activity: 'photographing',
      shirtHex: 0x0284c7,
      pantsHex: 0x1e293b,
      hairHex: 0x18181b,
      skinHex: 0xd9a582,
      hasCap: true,
      capHex: 0xbae6fd,
      greeting: 'Sitting by the glacier gateway waiting for the northern light shimmer!',
      locationId: 'iceland_gateway',
    },

    // =========================================================================
    // 4. KADALKARAI COAST & BEACH PROMENADE (6 People)
    // =========================================================================
    {
      id: 'npc_coast_fisher',
      name: 'Senthil (Boatman)',
      tamilRole: 'படகோட்டி செந்தில்',
      x: COAST_CENTER.x + 2.5,
      z: COAST_CENTER.z - 2.0,
      patrolRadius: 2.2,
      patrolSpeed: 0.32,
      shirtHex: 0x368ba8,
      pantsHex: 0x6e6252,
      hairHex: 0x221d20,
      skinHex: 0xd09a75,
      hasCap: true,
      capHex: 0xf0e4c8,
      greeting: 'Our Kadalkarai Harbour Boat is moored right at the pier — or dive beneath the ocean in the AETHERIA V-01 Submarine!',
      locationId: 'coastal_town',
    },
    {
      id: 'npc_coast_tourist',
      name: 'Divya (Seaside Walker)',
      tamilRole: 'கடற்கரை பயணி திவ்யா',
      x: COAST_CENTER.x - 4.5,
      z: COAST_CENTER.z + 6.5,
      patrolRadius: 2.6,
      patrolSpeed: 0.35,
      shirtHex: 0xf29bb8,
      pantsHex: 0x4d5d82,
      hairHex: 0x1e1820,
      skinHex: 0xedc2a4,
      greeting: 'The turquoise waves and lighthouse glow look magical every evening!',
      locationId: 'coastal_town',
    },
    {
      id: 'npc_coast_bench_arjun',
      name: 'Arjun (Sea Gazer)',
      tamilRole: 'கடல் பார்வையாளர் அர்ஜுன்',
      x: COAST_CENTER.x - 10.2,
      z: COAST_CENTER.z + 10.4,
      patrolRadius: 0,
      patrolSpeed: 0,
      seated: true,
      facingAngle: 1.45,
      seatKind: 'wood_bench',
      activity: 'sitting_bench',
      shirtHex: 0x06b6d4,
      pantsHex: 0x334155,
      hairHex: 0x1f1b20,
      skinHex: 0xdda986,
      greeting: 'Sitting by the beach promenade listening to the ocean swell — pure bliss.',
      locationId: 'coastal_town',
    },
    {
      id: 'npc_coast_cafe_maya',
      name: 'Maya (Seaside Artist)',
      tamilRole: 'கடற்கரை கலைஞர் மாயா',
      x: COAST_CENTER.x - 7.4,
      z: COAST_CENTER.z - 5.2,
      patrolRadius: 0,
      patrolSpeed: 0,
      seated: true,
      facingAngle: 1.1,
      seatKind: 'cafe_chair',
      activity: 'cafe_dining',
      shirtHex: 0xf97316,
      pantsHex: 0x431407,
      hairHex: 0x261a18,
      skinHex: 0xf0c7ab,
      greeting: 'Watching the sailcraft and AETHERIA V-01 hydro-skimming across the bay from this seaside table!',
      locationId: 'coastal_town',
    },
    {
      id: 'npc_coast_angler_mani',
      name: 'Mani (Pier Angler)',
      tamilRole: 'பால மீனவர் மணி',
      x: COAST_CENTER.x + 7.2,
      z: COAST_CENTER.z + 4.8,
      patrolRadius: 0,
      patrolSpeed: 0,
      seated: true,
      facingAngle: 1.6,
      seatKind: 'pier_edge',
      activity: 'fishing',
      shirtHex: 0x22c55e,
      pantsHex: 0x374151,
      hairHex: 0x262124,
      skinHex: 0xd19a74,
      hasCap: true,
      capHex: 0xfef3c7,
      greeting: 'The sea breeze is gentle today — watch out for submarine bubbles surfacing out in the deep bay!',
      locationId: 'coastal_town',
    },
    {
      id: 'npc_coast_jogger_tara',
      name: 'Tara (Beach Runner)',
      tamilRole: 'கடற்கரை ஓட்டப்பயிற்சியாளர் தாரா',
      x: COAST_CENTER.x - 2.0,
      z: COAST_CENTER.z + 15.0,
      patrolRadius: 5.0,
      patrolSpeed: 0.58,
      activity: 'jogging',
      shirtHex: 0xe11d48,
      pantsHex: 0x1e293b,
      hairHex: 0x231b1f,
      skinHex: 0xeac0a2,
      greeting: 'Jogging along Kadalkarai Coast is my favorite part of the day!',
      locationId: 'coastal_town',
    },

    // =========================================================================
    // 5. PANIMALAI SNOW SUMMIT & MAYAVANAM ENCHANTED FOREST (6 People)
    // =========================================================================
    {
      id: 'npc_snow_explorer',
      name: 'Vikram (Snow Explorer)',
      tamilRole: 'பனி ஆராய்ச்சியாளர் விக்ரம்',
      x: -82.0,
      z: -74.0,
      patrolRadius: 2.0,
      patrolSpeed: 0.3,
      shirtHex: 0xb84248,
      pantsHex: 0x202838,
      hairHex: 0x1f1c24,
      skinHex: 0xe3b496,
      hasCap: true,
      capHex: 0xe8ecf5,
      greeting: 'Look up at the colossal 18m Giant Igloo Man! Try shrinking to Small mode or growing Giant right here in the snow!',
      locationId: 'snow_mountains',
    },
    {
      id: 'npc_snow_bench_elena',
      name: 'Elena (Alpine Resting)',
      tamilRole: 'பனிப்பயணி எலெனா',
      x: -88.5,
      z: -80.2,
      patrolRadius: 0,
      patrolSpeed: 0,
      seated: true,
      facingAngle: 0.7,
      seatKind: 'wood_bench',
      activity: 'cafe_dining',
      shirtHex: 0x0ea5e9,
      pantsHex: 0x1e293b,
      hairHex: 0x5c3a21,
      skinHex: 0xf4cfb6,
      hasCap: true,
      capHex: 0xfef2f2,
      greeting: 'Warm hot chocolate on a snowy bench with a mountain panorama!',
      locationId: 'snow_mountains',
    },
    {
      id: 'npc_snow_walker_rohan',
      name: 'Rohan (Mountaineer)',
      tamilRole: 'மலையேறி ரோஹன்',
      x: -95.0,
      z: -118.0,
      patrolRadius: 2.8,
      patrolSpeed: 0.32,
      shirtHex: 0xf59e0b,
      pantsHex: 0x1e293b,
      hairHex: 0x1f1b20,
      skinHex: 0xdda884,
      hasCap: true,
      capHex: 0x1e3a8a,
      greeting: 'The Panimalai Snow Summit train station brings travelers right up into the alpine peaks!',
      locationId: 'snow_mountains',
    },
    {
      id: 'npc_enchanted_keeper',
      name: 'Lakshmi (Forest Camper)',
      tamilRole: 'மாயவன முகாம் தோழி லக்ஷ்மி',
      x: ENCHANTED_FOREST_CENTER.x - 1.5,
      z: ENCHANTED_FOREST_CENTER.z + 3.8,
      patrolRadius: 1.5,
      patrolSpeed: 0.25,
      shirtHex: 0xb688d9,
      pantsHex: 0x5c4678,
      hairHex: 0x3b2640,
      skinHex: 0xf3cab2,
      hasCap: true,
      capHex: 0xf5c8e3,
      greeting: 'Welcome to Mayavanam! Olga the Pastel Pink Camper Van is all warmed up and ready to drive across the Sky Bridge!',
      locationId: 'enchanted_forest',
    },
    {
      id: 'npc_enchanted_reader_nia',
      name: 'Nia (Botanist)',
      tamilRole: 'தாவரவியலாளர் நியா',
      x: ENCHANTED_FOREST_CENTER.x + 6.4,
      z: ENCHANTED_FOREST_CENTER.z - 4.2,
      patrolRadius: 0,
      patrolSpeed: 0,
      seated: true,
      facingAngle: -1.3,
      seatKind: 'wood_bench',
      activity: 'reading',
      shirtHex: 0x22c55e,
      pantsHex: 0x365314,
      hairHex: 0x241a24,
      skinHex: 0xeac0a2,
      greeting: 'Cataloging glowing forest orchids from this quiet timber bench.',
      locationId: 'enchanted_forest',
    },
    {
      id: 'npc_enchanted_bench_sam',
      name: 'Sam (Stargazer)',
      tamilRole: 'நட்சத்திர பார்வையாளர் சாம்',
      x: ENCHANTED_FOREST_CENTER.x - 8.2,
      z: ENCHANTED_FOREST_CENTER.z - 6.5,
      patrolRadius: 0,
      patrolSpeed: 0,
      seated: true,
      facingAngle: 0.95,
      seatKind: 'stone_bench',
      activity: 'sitting_bench',
      shirtHex: 0x6366f1,
      pantsHex: 0x1e1b4b,
      hairHex: 0x261f26,
      skinHex: 0xdfb190,
      greeting: 'The fireflies here at twilight are unforgettable — sit and watch them drift!',
      locationId: 'enchanted_forest',
    },

    // =========================================================================
    // 6. SAKURA HORIKAWA CANAL TRANSFER PLAZA (4 People)
    // =========================================================================
    {
      id: 'npc_canal_station_kenji',
      name: 'Kenji (Canal Station Guide)',
      tamilRole: 'கால்வாய் வழிகாட்டி கெஞ்சி',
      x: SAKURA_CANAL_WORLD_TRAIN_STATION_APPROX.x + 3.2,
      z: SAKURA_CANAL_WORLD_TRAIN_STATION_APPROX.z - 3.5,
      patrolRadius: 1.8,
      patrolSpeed: 0.28,
      shirtHex: 0x1d4ed8,
      pantsHex: 0x1e293b,
      hairHex: 0x18181b,
      skinHex: 0xf3cbb0,
      hasCap: true,
      capHex: 0x1e3a8a,
      greeting: 'Welcome to Sakura Horikawa Canal Station! Both the World Train and Rural Bus now connect directly to the blossom canal!',
      locationId: 'sakura_canal',
    },
    {
      id: 'npc_canal_bench_hana',
      name: 'Hana (Tea Lover)',
      tamilRole: 'தேநீர் பிரியர் ஹனா',
      x: SAKURA_CANAL_WORLD_TRAIN_STATION_APPROX.x - 6.8,
      z: SAKURA_CANAL_WORLD_TRAIN_STATION_APPROX.z + 5.2,
      patrolRadius: 0,
      patrolSpeed: 0,
      seated: true,
      facingAngle: -1.45,
      seatKind: 'wood_bench',
      activity: 'cafe_dining',
      shirtHex: 0xf472b6,
      pantsHex: 0x500724,
      hairHex: 0x1a151c,
      skinHex: 0xf5d0b8,
      greeting: 'Sipping warm matcha while watching the sightseeing boats glide under the vermilion bridges and Torii water gate!',
      locationId: 'sakura_canal',
    },
    {
      id: 'npc_canal_bench_yuki',
      name: 'Yuki (Poet)',
      tamilRole: 'கவிஞர் யூகி',
      x: SAKURA_CANAL_WORLD_TRAIN_STATION_APPROX.x - 7.5,
      z: SAKURA_CANAL_WORLD_TRAIN_STATION_APPROX.z - 14.0,
      patrolRadius: 0,
      patrolSpeed: 0,
      seated: true,
      facingAngle: -1.55,
      seatKind: 'stone_bench',
      activity: 'reading',
      shirtHex: 0x8b5cf6,
      pantsHex: 0x2e1065,
      hairHex: 0x1c1820,
      skinHex: 0xf2cab0,
      greeting: 'Cherry petals drifting on the canal water inspire a new poem every afternoon.',
      locationId: 'sakura_canal',
    },
    {
      id: 'npc_canal_photo_ren',
      name: 'Ren (Travel Vlogger)',
      tamilRole: 'பயண பதிவர் ரென்',
      x: SAKURA_CANAL_WORLD_TRAIN_STATION_APPROX.x - 11.2,
      z: SAKURA_CANAL_WORLD_TRAIN_STATION_APPROX.z + 18.0,
      patrolRadius: 2.2,
      patrolSpeed: 0.3,
      activity: 'photographing',
      shirtHex: 0x14b8a6,
      pantsHex: 0x1f2937,
      hairHex: 0x1d191e,
      skinHex: 0xeec4a8,
      greeting: 'The expanded Sakura Horikawa Canal is packed with lanterns, teahouses, boats, and smiling visitors!',
      locationId: 'sakura_canal',
    },

    // =========================================================================
    // 7. DINOSAUR ISLAND WEST FRONT PLAZA & VIEWING DECKS (7 People)
    // =========================================================================
    {
      id: 'npc_dino_plaza_dr_asha',
      name: 'Dr. Asha (Paleontologist)',
      tamilRole: 'தொல்லுயிரியல் நிபுணர் ஆஷா',
      x: DINOSAUR_ISLAND_CENTER.x - 156,
      z: DINOSAUR_ISLAND_CENTER.z + 6,
      patrolRadius: 2.0,
      patrolSpeed: 0.28,
      shirtHex: 0xd97706,
      pantsHex: 0x44403c,
      hairHex: 0x201a1e,
      skinHex: 0xe5b898,
      hasCap: true,
      capHex: 0x92400e,
      greeting: 'Dinosaur Island is now 100% pure prehistoric species! Try "Riding and Exploring the Dinosaur Island" for a slow scenic tour of every river and paddock!',
      locationId: 'dinosaur_island',
    },
    {
      id: 'npc_dino_bench_kabir',
      name: 'Kabir (Dino Fan)',
      tamilRole: 'டைனோசர் ஆர்வலர் கபீர்',
      x: DINOSAUR_ISLAND_CENTER.x - 166,
      z: DINOSAUR_ISLAND_CENTER.z - 12,
      patrolRadius: 0,
      patrolSpeed: 0,
      seated: true,
      facingAngle: 1.35,
      seatKind: 'stone_bench',
      activity: 'sitting_bench',
      shirtHex: 0x16a34a,
      pantsHex: 0x1f2937,
      hairHex: 0x1b171c,
      skinHex: 0xdda885,
      greeting: 'Sitting by the West Front fountain watching the Brachiosaurus herd graze past the river bridge!',
      locationId: 'dinosaur_island',
    },
    {
      id: 'npc_dino_bench_zoya',
      name: 'Zoya (Sketch Artist)',
      tamilRole: 'ஓவியர் சோயா',
      x: DINOSAUR_ISLAND_CENTER.x - 164,
      z: DINOSAUR_ISLAND_CENTER.z + 18,
      patrolRadius: 0,
      patrolSpeed: 0,
      seated: true,
      facingAngle: 1.2,
      seatKind: 'gazebo_bench',
      activity: 'reading',
      shirtHex: 0xe11d48,
      pantsHex: 0x334155,
      hairHex: 0x241920,
      skinHex: 0xefc6aa,
      greeting: 'Watch how realistically the T-Rex and Velociraptors stalk and turn now — pure nature!',
      locationId: 'dinosaur_island',
    },
    {
      id: 'npc_dino_photo_leo',
      name: 'Leo (Expedition Photographer)',
      tamilRole: 'புகைப்படக்காரர் லியோ',
      x: DINOSAUR_ISLAND_CENTER.x - 95,
      z: DINOSAUR_ISLAND_CENTER.z - 32,
      patrolRadius: 1.6,
      patrolSpeed: 0.24,
      activity: 'photographing',
      shirtHex: 0x0284c7,
      pantsHex: 0x3f3f46,
      hairHex: 0x3b2618,
      skinHex: 0xf1c8ae,
      hasCap: true,
      capHex: 0x1e293b,
      greeting: 'Wait until you see the new Amber Fossil Pavilion and Geothermal Geyser Springs inside the sanctuary!',
      locationId: 'dinosaur_island',
    },
    {
      id: 'npc_dino_bench_meena',
      name: 'Meena (River Watcher)',
      tamilRole: 'நதி பார்வையாளர் மீனா',
      x: DINOSAUR_ISLAND_CENTER.x - 14,
      z: DINOSAUR_ISLAND_CENTER.z + 24,
      patrolRadius: 0,
      patrolSpeed: 0,
      seated: true,
      facingAngle: -0.5,
      seatKind: 'wood_bench',
      activity: 'sitting_bench',
      shirtHex: 0x9333ea,
      pantsHex: 0x1f2937,
      hairHex: 0x1c1720,
      skinHex: 0xe7bb9c,
      greeting: 'The dinosaurs migrate between cages when the season or weather shifts — I love watching them cross the valley!',
      locationId: 'dinosaur_island',
    },
    {
      id: 'npc_dino_bridge_guide_samir',
      name: 'Samir (Bridge Ranger)',
      tamilRole: 'பால காவலர் சமீர்',
      x: DINOSAUR_ISLAND_CENTER.x + 82,
      z: DINOSAUR_ISLAND_CENTER.z - 168,
      patrolRadius: 1.8,
      patrolSpeed: 0.28,
      shirtHex: 0x15803d,
      pantsHex: 0x3f3a32,
      hairHex: 0x1e1a20,
      skinHex: 0xdca884,
      hasCap: true,
      capHex: 0x14532d,
      greeting: 'Walk or drive right across this suspension bridge to visit Vana Wildlife Sanctuary Island — home exclusively to real-world wildlife!',
      locationId: 'dinosaur_island',
    },
    {
      id: 'npc_dino_visitor_chloe',
      name: 'Chloe (Tourist)',
      tamilRole: 'சுற்றுலா பயணி குளோயி',
      x: DINOSAUR_ISLAND_CENTER.x - 148,
      z: DINOSAUR_ISLAND_CENTER.z - 22,
      patrolRadius: 2.5,
      patrolSpeed: 0.34,
      shirtHex: 0xec4899,
      pantsHex: 0x3b445e,
      hairHex: 0x6b4423,
      skinHex: 0xf4cfb6,
      greeting: 'The West Front Promenade with fountains, bridges, and dinosaurs roaming free is incredible!',
      locationId: 'dinosaur_island',
    },

    // =========================================================================
    // 8. VANA WILDLIFE SANCTUARY ISLAND BASECAMP & OVERLOOKS (5 People)
    // =========================================================================
    {
      id: 'npc_wildlife_ranger_kavin',
      name: 'Ranger Kavin',
      tamilRole: 'வனச்சரகர் கவின்',
      x: WILDLIFE_ISLAND_CENTER.x - 42,
      z: WILDLIFE_ISLAND_CENTER.z + 66,
      patrolRadius: 2.2,
      patrolSpeed: 0.3,
      shirtHex: 0x4d7c0f,
      pantsHex: 0x44403c,
      hairHex: 0x1d191e,
      skinHex: 0xd8a37e,
      hasCap: true,
      capHex: 0x365314,
      greeting: 'Welcome to Vana Wildlife Sanctuary! Only real-world wildlife live here — lions, elephants, deer, giraffes, zebras & eagles migrating with every season!',
      locationId: 'wildlife_island',
    },
    {
      id: 'npc_wildlife_bench_nisha',
      name: 'Nisha (Safari Watcher)',
      tamilRole: 'வனவிலங்கு பார்வையாளர் நிஷா',
      x: WILDLIFE_ISLAND_CENTER.x - 24,
      z: WILDLIFE_ISLAND_CENTER.z + 44,
      patrolRadius: 0,
      patrolSpeed: 0,
      seated: true,
      facingAngle: 2.4,
      seatKind: 'wood_bench',
      activity: 'photographing',
      shirtHex: 0xf59e0b,
      pantsHex: 0x3f3f46,
      hairHex: 0x1f1820,
      skinHex: 0xeac0a1,
      greeting: 'Sitting quietly on the timber deck watching elephants and giraffes gather around the sanctuary pond!',
      locationId: 'wildlife_island',
    },
    {
      id: 'npc_wildlife_bench_david',
      name: 'David (Naturalist)',
      tamilRole: 'இயற்கை ஆராய்ச்சியாளர் டேவிட்',
      x: WILDLIFE_ISLAND_CENTER.x + 14,
      z: WILDLIFE_ISLAND_CENTER.z + 28,
      patrolRadius: 0,
      patrolSpeed: 0,
      seated: true,
      facingAngle: -2.2,
      seatKind: 'stone_bench',
      activity: 'reading',
      shirtHex: 0x0f766e,
      pantsHex: 0x374151,
      hairHex: 0x4a3525,
      skinHex: 0xf2ccb2,
      greeting: 'Tracking the seasonal migration routes across the river valley, alpine ridge, and savanna watering holes.',
      locationId: 'wildlife_island',
    },
    {
      id: 'npc_wildlife_cafe_anitha',
      name: 'Anitha (Camp Host)',
      tamilRole: 'முகாம் வரவேற்பாளர் அனிதா',
      x: WILDLIFE_ISLAND_CENTER.x - 12,
      z: WILDLIFE_ISLAND_CENTER.z - 22,
      patrolRadius: 0,
      patrolSpeed: 0,
      seated: true,
      facingAngle: 0.6,
      seatKind: 'cafe_chair',
      activity: 'cafe_dining',
      shirtHex: 0xe11d48,
      pantsHex: 0x312e81,
      hairHex: 0x1e1820,
      skinHex: 0xe7bb9e,
      greeting: 'Take a break at basecamp with warm tea after crossing the connecting bridge from Dinosaur Island!',
      locationId: 'wildlife_island',
    },
    {
      id: 'npc_wildlife_walker_prakash',
      name: 'Prakash (Birdwatcher)',
      tamilRole: 'பறவை பார்வையாளர் பிரகாஷ்',
      x: WILDLIFE_ISLAND_CENTER.x + 28,
      z: WILDLIFE_ISLAND_CENTER.z - 14,
      patrolRadius: 3.0,
      patrolSpeed: 0.28,
      activity: 'photographing',
      shirtHex: 0x0284c7,
      pantsHex: 0x475569,
      hairHex: 0x262126,
      skinHex: 0xd9a480,
      hasCap: true,
      capHex: 0x0c4a6e,
      greeting: 'Watch the savanna herds move together — zero sideways sliding, real natural stalking and grazing!',
      locationId: 'wildlife_island',
    },
  ];

  // Shared lightweight geometries for human bodies, props, and seats
  const torsoGeo = track(new THREE.BoxGeometry(0.42, 0.54, 0.24));
  const headGeo = track(new THREE.SphereGeometry(0.162, 12, 10));
  const hairGeo = track(new THREE.SphereGeometry(0.172, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.62));
  const limbGeo = track(new THREE.CylinderGeometry(0.06, 0.052, 0.52, 8));
  const legGeo = track(new THREE.CylinderGeometry(0.072, 0.062, 0.62, 8));
  const thighGeo = track(new THREE.CylinderGeometry(0.072, 0.066, 0.34, 8));
  const shinGeo = track(new THREE.CylinderGeometry(0.062, 0.054, 0.34, 8));
  const capGeo = track(new THREE.CylinderGeometry(0.168, 0.188, 0.105, 10));

  // Shared seat & everyday-life prop geometries + materials
  const benchPlankGeo = track(new THREE.BoxGeometry(1.45, 0.08, 0.48));
  const benchBackGeo = track(new THREE.BoxGeometry(1.45, 0.42, 0.07));
  const benchLegGeo = track(new THREE.BoxGeometry(0.1, 0.44, 0.44));
  const stoneBenchTopGeo = track(new THREE.BoxGeometry(1.48, 0.12, 0.52));
  const stoneBenchPedGeo = track(new THREE.BoxGeometry(0.24, 0.42, 0.44));
  const chairSeatGeo = track(new THREE.BoxGeometry(0.56, 0.07, 0.52));
  const chairBackGeo = track(new THREE.BoxGeometry(0.56, 0.46, 0.06));
  const chairLegGeo = track(new THREE.CylinderGeometry(0.03, 0.03, 0.44, 6));
  const cafeTableTopGeo = track(new THREE.CylinderGeometry(0.36, 0.36, 0.05, 12));
  const cafeTableLegGeo = track(new THREE.CylinderGeometry(0.045, 0.08, 0.72, 8));
  const bookGeo = track(new THREE.BoxGeometry(0.24, 0.04, 0.18));
  const cupGeo = track(new THREE.CylinderGeometry(0.045, 0.035, 0.11, 8));
  const cameraGeo = track(new THREE.BoxGeometry(0.16, 0.11, 0.1));
  const rodGeo = track(new THREE.CylinderGeometry(0.014, 0.022, 1.85, 6));

  const warmWoodMat = track(new THREE.MeshStandardMaterial({ color: 0x7c4d2b, roughness: 0.78 }));
  const darkIronMat = track(new THREE.MeshStandardMaterial({ color: 0x2a313c, roughness: 0.55, metalness: 0.5 }));
  const carvedStoneMat = track(new THREE.MeshStandardMaterial({ color: 0xd6d3cb, roughness: 0.82 }));
  const cafeWoodMat = track(new THREE.MeshStandardMaterial({ color: 0x9a6b3e, roughness: 0.68 }));
  const bookMat = track(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.8 }));
  const cupMat = track(new THREE.MeshStandardMaterial({ color: 0xfffbeb, roughness: 0.35 }));
  const cameraMat = track(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.45 }));
  const rodMat = track(new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.65 }));

  const buildSeatForNpc = (kind: SeatKind): THREE.Group => {
    const seat = new THREE.Group();
    if (kind === 'wood_bench' || kind === 'gazebo_bench') {
      const plank = new THREE.Mesh(benchPlankGeo, warmWoodMat);
      plank.position.set(0, 0.45, -0.02);
      const back = new THREE.Mesh(benchBackGeo, warmWoodMat);
      back.position.set(0, 0.72, -0.23);
      back.rotation.x = -0.14;
      const legL = new THREE.Mesh(benchLegGeo, darkIronMat);
      legL.position.set(-0.56, 0.22, -0.02);
      const legR = new THREE.Mesh(benchLegGeo, darkIronMat);
      legR.position.set(0.56, 0.22, -0.02);
      seat.add(plank, back, legL, legR);
    } else if (kind === 'stone_bench') {
      const top = new THREE.Mesh(stoneBenchTopGeo, carvedStoneMat);
      top.position.set(0, 0.44, -0.02);
      const pedL = new THREE.Mesh(stoneBenchPedGeo, carvedStoneMat);
      pedL.position.set(-0.48, 0.21, -0.02);
      const pedR = new THREE.Mesh(stoneBenchPedGeo, carvedStoneMat);
      pedR.position.set(0.48, 0.21, -0.02);
      seat.add(top, pedL, pedR);
    } else if (kind === 'cafe_chair') {
      const cSeat = new THREE.Mesh(chairSeatGeo, cafeWoodMat);
      cSeat.position.set(0, 0.44, -0.02);
      const cBack = new THREE.Mesh(chairBackGeo, cafeWoodMat);
      cBack.position.set(0, 0.7, -0.25);
      for (const lx of [-0.22, 0.22]) {
        for (const lz of [-0.22, 0.18]) {
          const cLeg = new THREE.Mesh(chairLegGeo, darkIronMat);
          cLeg.position.set(lx, 0.22, lz);
          seat.add(cLeg);
        }
      }
      // Small bistro coffee table directly in front of the seated diner
      const tTop = new THREE.Mesh(cafeTableTopGeo, cafeWoodMat);
      tTop.position.set(0, 0.74, 0.64);
      const tLeg = new THREE.Mesh(cafeTableLegGeo, darkIronMat);
      tLeg.position.set(0, 0.36, 0.64);
      const tCup = new THREE.Mesh(cupGeo, cupMat);
      tCup.position.set(0.08, 0.82, 0.56);
      seat.add(cSeat, cBack, tTop, tLeg, tCup);
    } else {
      // Pier edge wooden crate / bollard seat
      const pierSeat = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.68, 0.44, 0.56)),
        warmWoodMat
      );
      pierSeat.position.set(0, 0.22, -0.02);
      seat.add(pierSeat);
    }
    return seat;
  };

  const npcs: NpcInstance[] = [];

  specs.forEach((spec, idx) => {
    const root = new THREE.Group();
    const baseY = walkableHeightAt(spec.x, spec.z);
    root.position.set(spec.x, baseY, spec.z);

    if (spec.seated) {
      root.rotation.y = spec.facingAngle ?? 0;
      const seatGroup = buildSeatForNpc(spec.seatKind ?? 'wood_bench');
      root.add(seatGroup);
    }

    const bodyRoot = new THREE.Group();
    root.add(bodyRoot);

    const shirtMat = track(new THREE.MeshStandardMaterial({ color: spec.shirtHex, roughness: 0.72 }));
    const pantsMat = track(new THREE.MeshStandardMaterial({ color: spec.pantsHex, roughness: 0.78 }));
    const hairMat = track(new THREE.MeshStandardMaterial({ color: spec.hairHex, roughness: 0.68 }));
    const skinMat = track(new THREE.MeshStandardMaterial({ color: spec.skinHex, roughness: 0.62 }));

    const torsoY = spec.seated ? 0.77 : 1.02;
    const headY = spec.seated ? 1.2 : 1.46;
    const shoulderY = spec.seated ? 0.99 : 1.24;
    const hipY = spec.seated ? 0.52 : 0.68;

    const torso = new THREE.Mesh(torsoGeo, shirtMat);
    torso.position.y = torsoY;
    torso.castShadow = !isSoftwareGl;
    bodyRoot.add(torso);

    const head = new THREE.Group();
    head.position.set(0, headY, 0);
    const headMesh = new THREE.Mesh(headGeo, skinMat);
    headMesh.castShadow = !isSoftwareGl;
    const hairMesh = new THREE.Mesh(hairGeo, hairMat);
    hairMesh.position.set(0, 0.02, -0.015);
    hairMesh.rotation.x = -0.22;
    head.add(headMesh, hairMesh);

    if (spec.hasCap) {
      const capMat = track(
        new THREE.MeshStandardMaterial({
          color: spec.capHex ?? 0x243b66,
          roughness: 0.65,
        })
      );
      const cap = new THREE.Mesh(capGeo, capMat);
      cap.position.set(0, 0.14, 0.01);
      head.add(cap);
    }
    bodyRoot.add(head);

    const leftArm = new THREE.Group();
    leftArm.position.set(0.27, shoulderY, 0);
    const lArmMesh = new THREE.Mesh(limbGeo, shirtMat);
    lArmMesh.position.y = -0.23;
    leftArm.add(lArmMesh);
    bodyRoot.add(leftArm);

    const rightArm = new THREE.Group();
    rightArm.position.set(-0.27, shoulderY, 0);
    const rArmMesh = new THREE.Mesh(limbGeo, shirtMat);
    rArmMesh.position.y = -0.23;
    rightArm.add(rArmMesh);
    bodyRoot.add(rightArm);

    // Add everyday activity props to hands
    if (spec.activity === 'reading') {
      const book = new THREE.Mesh(bookGeo, bookMat);
      book.position.set(-0.18, -0.42, 0.16);
      book.rotation.x = 0.38;
      leftArm.add(book);
    } else if (spec.activity === 'cafe_dining') {
      const cup = new THREE.Mesh(cupGeo, cupMat);
      cup.position.set(0, -0.44, 0.08);
      rightArm.add(cup);
    } else if (spec.activity === 'photographing') {
      const cam = new THREE.Mesh(cameraGeo, cameraMat);
      cam.position.set(0.14, -0.36, 0.16);
      rightArm.add(cam);
    } else if (spec.activity === 'fishing') {
      const rod = new THREE.Mesh(rodGeo, rodMat);
      rod.position.set(0, -0.28, 0.78);
      rod.rotation.x = Math.PI * 0.36;
      rightArm.add(rod);
    }

    const leftLeg = new THREE.Group();
    leftLeg.position.set(0.11, hipY, 0);
    const rightLeg = new THREE.Group();
    rightLeg.position.set(-0.11, hipY, 0);

    if (spec.seated) {
      // Genuine bent seated leg posture (horizontal thighs + vertical shins resting down)
      const lThigh = new THREE.Mesh(thighGeo, pantsMat);
      lThigh.rotation.x = Math.PI * 0.5;
      lThigh.position.set(0, -0.02, 0.17);
      const lShin = new THREE.Mesh(shinGeo, pantsMat);
      lShin.position.set(0, -0.22, 0.32);
      leftLeg.add(lThigh, lShin);

      const rThigh = new THREE.Mesh(thighGeo, pantsMat);
      rThigh.rotation.x = Math.PI * 0.5;
      rThigh.position.set(0, -0.02, 0.17);
      const rShin = new THREE.Mesh(shinGeo, pantsMat);
      rShin.position.set(0, -0.22, 0.32);
      rightLeg.add(rThigh, rShin);
    } else {
      const lLegMesh = new THREE.Mesh(legGeo, pantsMat);
      lLegMesh.position.y = -0.31;
      leftLeg.add(lLegMesh);

      const rLegMesh = new THREE.Mesh(legGeo, pantsMat);
      rLegMesh.position.y = -0.31;
      rightLeg.add(rLegMesh);
    }
    bodyRoot.add(leftLeg, rightLeg);

    group.add(root);

    const prompt: InteractableItem = {
      id: spec.id,
      kind: 'npc_talk',
      label: `Greet ${spec.name}`,
      sublabel: spec.tamilRole,
      x: spec.x,
      y: baseY + 0.5,
      z: spec.z,
      radius: 3.1,
      locationId: spec.locationId,
      metaId: spec.id,
    };
    interactables.push(prompt);

    npcs.push({
      spec,
      root,
      bodyRoot,
      leftArm,
      rightArm,
      leftLeg,
      rightLeg,
      head,
      phase: idx * 1.37,
      waveTimer: 0,
      prompt,
    });
  });

  const update = (elapsed: number, dt: number, playerX: number, playerZ: number) => {
    for (let i = 0; i < npcs.length; i++) {
      const npc = npcs[i];
      const distToPlayer = Math.hypot(playerX - npc.root.position.x, playerZ - npc.root.position.z);

      if (npc.waveTimer > 0) {
        npc.waveTimer = Math.max(0, npc.waveTimer - dt);
      }

      if (npc.spec.seated) {
        // Seated people stay comfortably on their bench/chair, looking around, reading, sipping, fishing, or waving!
        const breathe = Math.sin(elapsed * 1.7 + npc.phase) * 0.012;
        npc.bodyRoot.position.y = breathe;

        if (distToPlayer < 4.8) {
          // Turn head toward the player & wave warmly while remaining seated!
          const toPlayer = Math.atan2(playerX - npc.root.position.x, playerZ - npc.root.position.z);
          let headDiff = toPlayer - npc.root.rotation.y;
          while (headDiff > Math.PI) headDiff -= Math.PI * 2;
          while (headDiff < -Math.PI) headDiff += Math.PI * 2;
          npc.head.rotation.y = Math.max(-0.95, Math.min(0.95, headDiff));
          npc.head.rotation.x = -0.05;

          const waveBoost = npc.waveTimer > 0 ? 1.0 : 0.62;
          npc.rightArm.rotation.z = -2.35 * waveBoost + Math.sin(elapsed * 7.2 + npc.phase) * 0.28;
          npc.rightArm.rotation.x = -0.3;
          npc.leftArm.rotation.x = -0.45;
        } else {
          npc.rightArm.rotation.z *= 0.85;
          if (npc.spec.activity === 'reading') {
            npc.head.rotation.x = 0.28 + Math.sin(elapsed * 0.8 + npc.phase) * 0.04;
            npc.head.rotation.y = Math.sin(elapsed * 0.55 + npc.phase) * 0.1;
            npc.leftArm.rotation.x = -0.85;
            npc.rightArm.rotation.x = -0.78;
          } else if (npc.spec.activity === 'cafe_dining') {
            const sip = Math.max(0, Math.sin(elapsed * 0.65 + npc.phase));
            npc.rightArm.rotation.x = -0.65 - sip * 0.52;
            npc.leftArm.rotation.x = -0.45;
            npc.head.rotation.x = -sip * 0.1;
            npc.head.rotation.y = Math.sin(elapsed * 0.7 + npc.phase) * 0.22;
          } else if (npc.spec.activity === 'fishing') {
            npc.rightArm.rotation.x = -0.68 + Math.sin(elapsed * 1.1 + npc.phase) * 0.08;
            npc.leftArm.rotation.x = -0.52;
            npc.head.rotation.x = 0.08;
            npc.head.rotation.y = Math.sin(elapsed * 0.5 + npc.phase) * 0.16;
          } else if (npc.spec.activity === 'photographing') {
            npc.rightArm.rotation.x = -1.12;
            npc.leftArm.rotation.x = -1.04;
            npc.head.rotation.x = -0.05;
            npc.head.rotation.y = Math.sin(elapsed * 0.75 + npc.phase) * 0.34;
          } else {
            // Relaxed bench sitting
            npc.leftArm.rotation.x = -0.42;
            npc.rightArm.rotation.x = -0.38;
            npc.head.rotation.x = Math.sin(elapsed * 0.6 + npc.phase) * 0.06;
            npc.head.rotation.y = Math.sin(elapsed * 0.75 + npc.phase) * 0.28;
          }
        }
        continue;
      }

      if (distToPlayer < 4.8) {
        // Pause politely, face the player, and wave gently!
        const desiredYaw = Math.atan2(playerX - npc.root.position.x, playerZ - npc.root.position.z);
        let diff = desiredYaw - npc.root.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        npc.root.rotation.y += diff * Math.min(1, dt * 6);

        npc.leftLeg.rotation.x *= 0.85;
        npc.rightLeg.rotation.x *= 0.85;
        npc.leftArm.rotation.x *= 0.85;
        const waveBoost = npc.waveTimer > 0 ? 1.0 : 0.65;
        npc.rightArm.rotation.z = -2.45 * waveBoost + Math.sin(elapsed * 7.5 + npc.phase) * 0.32;
        npc.rightArm.rotation.x = -0.25;
        npc.head.rotation.y = Math.sin(elapsed * 1.4 + npc.phase) * 0.08;
      } else {
        // Gentle strolling or brisk jogging loop near home spot
        npc.phase += dt * npc.spec.patrolSpeed;
        const nx = npc.spec.x + Math.cos(npc.phase) * npc.spec.patrolRadius;
        const nz = npc.spec.z + Math.sin(npc.phase * 0.8) * npc.spec.patrolRadius * 0.6;
        const dx = nx - npc.root.position.x;
        const dz = nz - npc.root.position.z;
        const ny = walkableHeightAt(nx, nz);

        npc.root.position.set(nx, ny, nz);
        if (Math.hypot(dx, dz) > 0.002) {
          npc.root.rotation.y = Math.atan2(dx, dz);
        }

        const isJogger = npc.spec.activity === 'jogging';
        const strideFreq = isJogger ? 7.6 : 4.2;
        const strideAmp = isJogger ? 0.56 : 0.34;
        const stride = Math.sin(elapsed * strideFreq + i) * strideAmp;
        npc.leftLeg.rotation.x = stride;
        npc.rightLeg.rotation.x = -stride;

        if (npc.spec.activity === 'photographing') {
          npc.rightArm.rotation.x = -1.08;
          npc.leftArm.rotation.x = -0.96;
        } else {
          npc.leftArm.rotation.x = -stride * (isJogger ? 0.95 : 0.7);
          npc.rightArm.rotation.x = stride * (isJogger ? 0.95 : 0.7);
        }
        npc.rightArm.rotation.z *= 0.85;
        npc.head.rotation.y = Math.sin(elapsed * 0.9 + i) * 0.14;
      }

      // Sync interactable coordinates with moving NPC
      npc.prompt.x = npc.root.position.x;
      npc.prompt.y = npc.root.position.y + 0.5;
      npc.prompt.z = npc.root.position.z;
    }
  };

  const greetNpc = (npcId: string) => {
    const found = npcs.find((n) => n.spec.id === npcId);
    if (!found) return null;
    found.waveTimer = 3.5;
    return { name: found.spec.name, line: found.spec.greeting };
  };

  return {
    group,
    interactables,
    update,
    greetNpc,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
