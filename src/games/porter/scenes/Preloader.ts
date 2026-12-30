import Phaser from 'phaser';
import { registerSharedPropTextures } from '../../../shared/assets';

/**
 * Generates cozy, crisp 48x48 2D top-down neighborhood textures for Porter.
 */
export class PorterPreloader extends Phaser.Scene {
  constructor() {
    super('PorterPreloader');
  }

  create() {
    const s = 48;

    // Register shared portals/stairwells/chests in 2D orthographic style
    registerSharedPropTextures(this, 'orthographic');

    // 1. Park Lawn & Sidewalk
    this.makeTile('pt_lawn', s, s, g => {
      g.fillStyle(0x2f5d3a, 1);
      g.fillRect(0, 0, s, s);
      g.fillStyle(0x3a7046, 0.8);
      g.fillRect(6, 10, 5, 3);
      g.fillRect(28, 22, 6, 3);
      g.fillRect(14, 36, 4, 3);
    });

    this.makeTile('pt_sidewalk', s, s, g => {
      g.fillStyle(0xb8b5ad, 1);
      g.fillRect(0, 0, s, s);
      g.fillStyle(0xc6c3ba, 1);
      g.fillRect(2, 2, 20, 20);
      g.fillRect(25, 2, 21, 20);
      g.fillRect(2, 25, 20, 21);
      g.fillRect(25, 25, 21, 21);
      g.lineStyle(1, 0x949188, 0.7);
      g.strokeRect(0.5, 0.5, s - 1, s - 1);
    });

    // 2. Asphalt Roads & Crosswalks
    this.makeTile('pt_asphalt', s, s, g => {
      g.fillStyle(0x272c36, 1);
      g.fillRect(0, 0, s, s);
      g.fillStyle(0x313744, 0.55);
      g.fillRect(8, 12, 3, 3);
      g.fillRect(34, 28, 3, 3);
      g.fillRect(18, 38, 2, 2);
    });

    this.makeTile('pt_intersection', s, s, g => {
      g.fillStyle(0x232831, 1);
      g.fillRect(0, 0, s, s);
      g.lineStyle(1, 0x333a47, 0.35);
      g.strokeRect(0.5, 0.5, s - 1, s - 1);
    });

    // North-South pedestrian crosswalk across E-W streets (horizontal zebra stripes)
    this.makeTile('pt_crosswalk_ns', s, s, g => {
      g.fillStyle(0x272c36, 1);
      g.fillRect(0, 0, s, s);
      g.fillStyle(0xe2e8f0, 0.88);
      for (let x = 5; x < s - 6; x += 11) {
        g.fillRoundedRect(x, 4, 6, s - 8, 1);
      }
    });

    // East-West pedestrian crosswalk across Maple Ave (vertical-stacked horizontal stripes)
    this.makeTile('pt_crosswalk_ew', s, s, g => {
      g.fillStyle(0x272c36, 1);
      g.fillRect(0, 0, s, s);
      g.fillStyle(0xe2e8f0, 0.88);
      for (let y = 5; y < s - 6; y += 11) {
        g.fillRoundedRect(4, y, s - 8, 6, 1);
      }
    });

    // Pedestrian delivery-zone limit road stripe (vehicles pass over cleanly; blocks player from walking off-map)
    this.makeTile('pt_zone_asphalt', s, s, g => {
      g.fillStyle(0x272c36, 1);
      g.fillRect(0, 0, s, s);
      g.lineStyle(2, 0xf59e0b, 0.45);
      g.strokeRect(4, 4, s - 8, s - 8);
      g.fillStyle(0xf59e0b, 0.14);
      g.fillRect(4, 4, s - 8, s - 8);
    });

    // 3. Trees, Benches, Flowers, Signals, Cones
    this.makeTile('pt_tree', s, s, g => {
      g.fillStyle(0x000000, 0.25);
      g.fillCircle(26, 29, 18);
      g.fillStyle(0x1f6f3c, 1);
      g.fillCircle(24, 24, 18);
      g.fillStyle(0x2e8b4e, 1);
      g.fillCircle(21, 20, 13);
      g.fillStyle(0x4ade80, 0.65);
      g.fillCircle(19, 17, 7);
    });

    this.makeTile('pt_bench', s, s, g => {
      g.fillStyle(0x000000, 0.25);
      g.fillRoundedRect(9, 19, 30, 14, 3);
      g.fillStyle(0x78350f, 1);
      g.fillRoundedRect(9, 16, 30, 12, 3);
      g.fillStyle(0x92400e, 1);
      g.fillRect(11, 18, 26, 3);
      g.fillRect(11, 23, 26, 3);
      g.fillStyle(0x334155, 1);
      g.fillRect(12, 16, 3, 12);
      g.fillRect(33, 16, 3, 12);
    });

    this.makeTile('pt_flowers', s, s, g => {
      g.fillStyle(0x1e4620, 1);
      g.fillRoundedRect(6, 10, 36, 28, 8);
      const colors = [0xf43f5e, 0xfbbf24, 0xfb923c, 0xe879f9, 0x38bdf8];
      const pts = [
        [14, 18], [24, 16], [34, 20],
        [16, 28], [26, 30], [34, 30], [22, 23]
      ];
      pts.forEach(([x, y], i) => {
        g.fillStyle(colors[i % colors.length], 1);
        g.fillCircle(x, y, 3.5);
        g.fillStyle(0xfef08a, 1);
        g.fillCircle(x, y, 1.3);
      });
    });

    this.makeTile('pt_signal_post', s, s, g => {
      g.fillStyle(0x334155, 1);
      g.fillCircle(24, 24, 8);
      g.fillStyle(0x94a3b8, 1);
      g.fillCircle(24, 24, 4);
    });

    // Sidewalk barricade sawhorse & traffic cones
    this.makeTile('pt_cone', s, s, g => {
      g.fillStyle(0x000000, 0.28);
      g.fillRoundedRect(6, 26, 36, 10, 3);
      // Wooden/metal sawhorse legs
      g.fillStyle(0x475569, 1);
      g.fillRect(9, 16, 4, 18);
      g.fillRect(35, 16, 4, 18);
      // Orange & white striped barricade rail
      g.fillStyle(0xf97316, 1);
      g.fillRoundedRect(5, 14, 38, 11, 2);
      g.fillStyle(0xf8fafc, 0.95);
      g.fillRect(11, 14, 6, 11);
      g.fillRect(23, 14, 6, 11);
      g.fillRect(35, 14, 5, 11);
      g.lineStyle(1.5, 0x9a3412, 0.9);
      g.strokeRoundedRect(5, 14, 38, 11, 2);
    });

    // 4. Buildings (Floors, Walls, Doors, Roofs)
    this.makeTile('pt_lobby_floor', s, s, g => {
      g.fillStyle(0xd6c7b2, 1);
      g.fillRect(0, 0, s, s);
      g.fillStyle(0xc8b79f, 0.65);
      g.fillRect(0, 0, 24, 24);
      g.fillRect(24, 24, 24, 24);
      g.lineStyle(1, 0xa89882, 0.4);
      g.strokeRect(0.5, 0.5, s - 1, s - 1);
    });

    this.makeTile('pt_studio_floor', s, s, g => {
      g.fillStyle(0xcbd5e1, 1);
      g.fillRect(0, 0, s, s);
      g.fillStyle(0x94a3b8, 0.35);
      g.fillRect(0, 0, 24, 24);
      g.fillRect(24, 24, 24, 24);
      g.lineStyle(1, 0x64748b, 0.35);
      g.strokeRect(0.5, 0.5, s - 1, s - 1);
    });

    this.makeTile('pt_bakery_floor', s, s, g => {
      g.fillStyle(0xfef3c7, 1);
      g.fillRect(0, 0, s, s);
      g.fillStyle(0xfde68a, 0.6);
      g.fillRect(0, 0, 24, 24);
      g.fillRect(24, 24, 24, 24);
      g.lineStyle(1, 0xd97706, 0.25);
      g.strokeRect(0.5, 0.5, s - 1, s - 1);
    });

    this.makeTile('pt_florist_floor', s, s, g => {
      g.fillStyle(0xd1fae5, 1);
      g.fillRect(0, 0, s, s);
      g.fillStyle(0xa7f3d0, 0.55);
      g.fillRect(0, 0, 24, 24);
      g.fillRect(24, 24, 24, 24);
      g.lineStyle(1, 0x059669, 0.28);
      g.strokeRect(0.5, 0.5, s - 1, s - 1);
    });

    // Classic black-and-cream retro diner checkered tile floor
    this.makeTile('pt_diner_floor', s, s, g => {
      g.fillStyle(0xfef2f2, 1);
      g.fillRect(0, 0, s, s);
      g.fillStyle(0x1e293b, 0.85);
      g.fillRect(0, 0, 16, 16);
      g.fillRect(32, 0, 16, 16);
      g.fillRect(16, 16, 16, 16);
      g.fillRect(0, 32, 16, 16);
      g.fillRect(32, 32, 16, 16);
      g.lineStyle(1, 0x94a3b8, 0.25);
      g.strokeRect(0.5, 0.5, s - 1, s - 1);
    });

    // Cedar Street Bus Depot terrazzo tile floor
    this.makeTile('pt_depot_floor', s, s, g => {
      g.fillStyle(0xe9d5ff, 1);
      g.fillRect(0, 0, s, s);
      g.fillStyle(0xd8b4fe, 0.55);
      g.fillRect(0, 0, 24, 24);
      g.fillRect(24, 24, 24, 24);
      g.lineStyle(1, 0x9333ea, 0.22);
      g.strokeRect(0.5, 0.5, s - 1, s - 1);
    });

    // Chapter 2: Port Mercer Gritty Terrain & Cracked Sidewalks
    this.makeTile('pt_pm_lawn', s, s, g => {
      g.fillStyle(0x283529, 1);
      g.fillRect(0, 0, s, s);
      g.fillStyle(0x3a4236, 0.7);
      g.fillRect(4, 14, 7, 4);
      g.fillRect(28, 8, 9, 5);
      g.fillStyle(0x52525b, 0.45);
      g.fillRect(16, 32, 6, 4);
    });

    this.makeTile('pt_pm_sidewalk', s, s, g => {
      g.fillStyle(0x8e8d87, 1);
      g.fillRect(0, 0, s, s);
      g.fillStyle(0x9a9992, 1);
      g.fillRect(2, 2, 20, 20);
      g.fillRect(25, 2, 21, 20);
      g.fillRect(2, 25, 20, 21);
      g.fillRect(25, 25, 21, 21);
      g.lineStyle(1, 0x67665f, 0.8);
      g.strokeRect(0.5, 0.5, s - 1, s - 1);
    });

    // Cracked/broken sidewalk (-cr): visibly jagged fissures & rubble chunks (drains extra stamina!)
    this.makeTile('pt_pm_sidewalk_cracked', s, s, g => {
      g.fillStyle(0x76756f, 1);
      g.fillRect(0, 0, s, s);
      g.fillStyle(0x888780, 1);
      g.fillRect(2, 2, 19, 18);
      g.fillRect(26, 4, 19, 18);
      g.fillRect(4, 26, 18, 19);
      g.fillRect(25, 26, 20, 19);
      // Deep dark jagged cracks & sunken dirt pit
      g.fillStyle(0x27272a, 0.9);
      g.fillRect(16, 18, 14, 11);
      g.lineStyle(2, 0x18181b, 0.95);
      g.lineBetween(4, 8, 18, 22);
      g.lineBetween(18, 22, 34, 10);
      g.lineBetween(24, 24, 42, 42);
      g.lineBetween(16, 26, 6, 44);
      // Orange-amber gravel / hazard dust flecks so players read rough footing at a glance
      g.fillStyle(0xd97706, 0.55);
      g.fillRect(19, 21, 4, 3);
      g.fillRect(28, 30, 3, 3);
      g.lineStyle(1, 0x3f3f46, 0.9);
      g.strokeRect(0.5, 0.5, s - 1, s - 1);
    });

    this.makeTile('pt_pm_asphalt', s, s, g => {
      g.fillStyle(0x1f232b, 1);
      g.fillRect(0, 0, s, s);
      g.fillStyle(0x2a303b, 0.65);
      g.fillRect(6, 10, 5, 4);
      g.fillRect(30, 28, 6, 4);
      g.lineStyle(1, 0x111827, 0.5);
      g.lineBetween(8, 38, 22, 42);
    });

    // Toby's Rundown Walk-Up, Sal's Pet Food & Liquor, Manny's Pawn Floors & Walls
    this.makeTile('pt_walkup_floor', s, s, g => {
      g.fillStyle(0x78624d, 1);
      g.fillRect(0, 0, s, s);
      g.fillStyle(0x695440, 0.85);
      for (let y = 0; y < s; y += 12) {
        g.fillRect(0, y, s, 5);
      }
      g.lineStyle(1, 0x443629, 0.65);
      g.lineBetween(22, 0, 22, s);
      g.strokeRect(0.5, 0.5, s - 1, s - 1);
    });

    this.makeTile('pt_walkup_wall', s, s, g => {
      g.fillStyle(0x27272a, 1);
      g.fillRect(0, 0, s, s);
      g.fillStyle(0x3f3f46, 1);
      g.fillRect(3, 3, s - 6, s - 6);
      g.lineStyle(1, 0x18181b, 0.9);
      g.strokeRect(2, 2, s - 4, s - 4);
    });

    this.makeTile('pt_liquor_floor', s, s, g => {
      g.fillStyle(0xd9f99d, 1);
      g.fillRect(0, 0, s, s);
      g.fillStyle(0xbef264, 0.55);
      g.fillRect(0, 0, 24, 24);
      g.fillRect(24, 24, 24, 24);
      g.lineStyle(1, 0x4d7c0f, 0.28);
      g.strokeRect(0.5, 0.5, s - 1, s - 1);
    });

    this.makeTile('pt_pawn_floor', s, s, g => {
      g.fillStyle(0xe5e7eb, 1);
      g.fillRect(0, 0, s, s);
      g.fillStyle(0xd1d5db, 0.65);
      g.fillRect(0, 0, 24, 24);
      g.fillRect(24, 24, 24, 24);
      g.lineStyle(1, 0x6b7280, 0.3);
      g.strokeRect(0.5, 0.5, s - 1, s - 1);
    });

    // Metro Commerce Tower modern office carpet & interior partition wall
    this.makeTile('pt_office_floor', s, s, g => {
      g.fillStyle(0xdbeafe, 1);
      g.fillRect(0, 0, s, s);
      g.fillStyle(0xbfdbfe, 0.6);
      g.fillRect(0, 0, 24, 24);
      g.fillRect(24, 24, 24, 24);
      g.lineStyle(1, 0x93c5fd, 0.35);
      g.strokeRect(0.5, 0.5, s - 1, s - 1);
    });

    this.makeTile('pt_office_wall', s, s, g => {
      g.fillStyle(0x1e293b, 1);
      g.fillRect(0, 0, s, s);
      g.fillStyle(0x334155, 1);
      g.fillRect(3, 3, s - 6, s - 6);
      g.lineStyle(1.5, 0x60a5fa, 0.35);
      g.strokeRect(4, 4, s - 8, s - 8);
    });

    this.makeTile('pt_wall_footing', s, s, g => {
      g.fillStyle(0x2c2623, 1);
      g.fillRect(0, 0, s, s);
      g.fillStyle(0x3f3733, 1);
      g.fillRect(3, 3, s - 6, s - 6);
      g.lineStyle(1, 0x1a1614, 0.9);
      g.strokeRect(0.5, 0.5, s - 1, s - 1);
    });

    this.makeTile('pt_brick_wall', s, s, g => {
      g.fillStyle(0x5c2b22, 1);
      g.fillRect(0, 0, s, s);
      g.fillStyle(0x7c3a2d, 1);
      g.fillRect(2, 2, s - 4, s - 8);
      g.lineStyle(1, 0x3b1a14, 0.85);
      g.lineBetween(2, 16, s - 2, 16);
      g.lineBetween(2, 28, s - 2, 28);
      g.lineBetween(24, 2, 24, 16);
      g.lineBetween(12, 16, 12, 28);
      g.lineBetween(36, 16, 36, 28);
    });

    this.makeTile('pt_slate_wall', s, s, g => {
      g.fillStyle(0x1e3a4c, 1);
      g.fillRect(0, 0, s, s);
      g.fillStyle(0x2c536b, 1);
      g.fillRect(2, 2, s - 4, s - 8);
      g.lineStyle(1, 0x102330, 0.85);
      g.strokeRect(2, 2, s - 4, s - 8);
    });

    this.makeTile('pt_glass_door', s, s, g => {
      g.fillStyle(0x38bdf8, 0.4);
      g.fillRoundedRect(6, 10, 36, 28, 4);
      g.lineStyle(2.5, 0xf8fafc, 0.9);
      g.strokeRoundedRect(6, 10, 36, 28, 4);
      g.lineStyle(2, 0xfbbf24, 0.95);
      g.lineBetween(24, 10, 24, 38);
    });

    // Roofs (interior roof vs darker exterior facade edge)
    this.makeRoof('pt_roof_terracotta', 0xb45309, 0xc2610c, 0x78350f);
    this.makeRoof('pt_roof_terracotta_edge', 0x7c2d12, 0x9a3412, 0x431407);
    this.makeRoof('pt_roof_slate', 0x0f766e, 0x14b8a6, 0x134e4a);
    this.makeRoof('pt_roof_slate_edge', 0x115e59, 0x0d9488, 0x042f2e);
    this.makeRoof('pt_roof_brownstone', 0x57534e, 0x6b655f, 0x292524);
    this.makeRoof('pt_roof_brownstone_edge', 0x3b3733, 0x4a4540, 0x1c1917);
    this.makeRoof('pt_roof_bakery', 0xd97706, 0xf59e0b, 0x92400e);
    this.makeRoof('pt_roof_bakery_edge', 0x92400e, 0xb45309, 0x451a03);
    this.makeRoof('pt_roof_florist', 0x9d174d, 0xdb2777, 0x500724);
    this.makeRoof('pt_roof_florist_edge', 0x701a3c, 0x9d174d, 0x3b0719);
    this.makeRoof('pt_roof_diner', 0xb91c1c, 0xef4444, 0x7f1d1d);
    this.makeRoof('pt_roof_diner_edge', 0x7f1d1d, 0x991b1b, 0x450a0a);
    this.makeRoof('pt_roof_depot', 0x6d28d9, 0x8b5cf6, 0x4c1d95);
    this.makeRoof('pt_roof_depot_edge', 0x4c1d95, 0x5b21b6, 0x2e1065);
    this.makeRoof('pt_roof_walkup', 0x713f12, 0x854d0e, 0x422006);
    this.makeRoof('pt_roof_walkup_edge', 0x422006, 0x713f12, 0x271203);
    this.makeRoof('pt_roof_liquor', 0x15803d, 0x22c55e, 0x14532d);
    this.makeRoof('pt_roof_liquor_edge', 0x14532d, 0x166534, 0x052e16);
    this.makeRoof('pt_roof_pawn', 0x9a3412, 0xc2410c, 0x431407);
    this.makeRoof('pt_roof_pawn_edge', 0x431407, 0x7c2d12, 0x270c04);
    this.makeRoof('pt_roof_office', 0x1d4ed8, 0x3b82f6, 0x1e3a8a);
    this.makeRoof('pt_roof_office_edge', 0x1e3a8a, 0x2563eb, 0x172554);

    // 5. Slow-Moving Neighborhood Cars (drawn facing East, 44x26) & High-Speed Grand Blvd Flyers (52x24)
    this.makeCar('pt_car_blue', 0x2563eb, 0x60a5fa);
    this.makeCar('pt_car_cream', 0xd6d3d1, 0xf5f5f4);
    this.makeCar('pt_car_sage', 0x15803d, 0x4ade80);
    this.makeCar('pt_car_coral', 0xe11d48, 0xfb7185);
    this.makeSportsCar('pt_car_speedster_red', 0xdc2626, 0xfef08a);
    this.makeSportsCar('pt_car_speedster_yellow', 0xeab308, 0x0f172a);

    // 6. Courier, Lobby NPCs, Office Workers, Pedestrians & Dogs
    this.makePerson('pt_courier', 0xf59e0b, 0xfef3c7, true);
    this.makePerson('pt_npc_mina', 0xec4899, 0xfce7f3, false);
    this.makePerson('pt_npc_arthur', 0x0ea5e9, 0xe0f2fe, false);
    this.makePerson('pt_npc_clara', 0xf97316, 0xffedd5, false);
    this.makePerson('pt_npc_benny', 0xd97706, 0xfef3c7, false);
    this.makePerson('pt_npc_leo', 0x22c55e, 0xdcfce7, false);
    this.makePerson('pt_npc_gus', 0xdc2626, 0xfef2f2, false);
    this.makePerson('pt_npc_wanda', 0x7c3aed, 0xf3e8ff, false);
    this.makePerson('pt_npc_hector', 0x6d28d9, 0xede9fe, false);
    this.makePerson('pt_npc_sal', 0x16a34a, 0xdcfce7, false);
    this.makePerson('pt_npc_manny', 0xb45309, 0xfef3c7, false);
    this.makePerson('pt_npc_rusty', 0x9a3412, 0xffedd5, false);
    this.makePerson('pt_npc_vince', 0x475569, 0xfef08a, false);
    this.makePerson('pt_npc_elena', 0x1d4ed8, 0xdbeafe, false);
    this.makePerson('pt_npc_nadia', 0xbe123c, 0xffe4e6, false);
    this.makePerson('pt_npc_hollis', 0x1e293b, 0xfef08a, false);
    this.makePerson('pt_npc_claire', 0x0369a1, 0xe0f2fe, false);
    this.makePerson('pt_npc_victor', 0x334155, 0xe2e8f0, false);
    this.makePerson('pt_npc_sora', 0x7e22ce, 0xf3e8ff, false);
    this.makePerson('pt_npc_tessa', 0x0f766e, 0xccfbf1, false);
    this.makePerson('pt_npc_kenji', 0xb45309, 0xfef3c7, false);
    this.makePerson('pt_npc_maya', 0x0284c7, 0xe0f2fe, false);
    this.makePerson('pt_npc_julian', 0x9333ea, 0xf3e8ff, false);
    this.makePerson('pt_thug', 0x18181b, 0xef4444, false);
    this.makePerson('pt_npc_diane', 0x6366f1, 0xe0e7ff, false);
    this.makePerson('pt_npc_devon', 0x14b8a6, 0xccfbf1, false);
    this.makePerson('pt_npc_priya', 0xa855f7, 0xf3e8ff, false);
    this.makePerson('pt_npc_marcus', 0x334155, 0xf1f5f9, false);
    this.makePerson('pt_npc_sam', 0x0284c7, 0xe0f2fe, false);
    this.makePerson('pt_ped_1', 0x8b5cf6, 0xede9fe, false);
    this.makePerson('pt_ped_2', 0x10b981, 0xd1fae5, false);

    this.makeDog('pt_dog_gold', 0xd97706);
    this.makeDog('pt_dog_brown', 0x78350f);
    this.makeDog('pt_dog_white', 0xe2e8f0);

    // Meaner Port Mercer guard dog (dark coat + bright red spiked collar)
    this.makeTile('pt_dog_mean', 20, 20, g => {
      g.fillStyle(0x000000, 0.35);
      g.fillEllipse(10, 12, 14, 9);
      g.fillStyle(0x1f2937, 1);
      g.fillRoundedRect(3, 5, 12, 9, 3);
      g.fillStyle(0xef4444, 1);
      g.fillRect(11, 6, 2.5, 7);
      g.fillStyle(0x111827, 1);
      g.fillCircle(15, 9, 4);
      g.fillStyle(0xfef08a, 1);
      g.fillCircle(16.5, 8, 1.1);
    });

    // Cousin Toby's Exotic Pet Terrarium (3rd-floor walk-up apartment!)
    this.makeTile('pt_terrarium', 44, 38, g => {
      g.fillStyle(0x000000, 0.35);
      g.fillRoundedRect(3, 5, 38, 30, 5);
      g.fillStyle(0x14532d, 1);
      g.fillRoundedRect(3, 3, 38, 28, 4);
      g.fillStyle(0x22c55e, 0.35);
      g.fillRect(6, 6, 32, 22);
      // Warm heat-lamp glow + curled exotic iguana/python silhouettes
      g.fillStyle(0xfef08a, 0.3);
      g.fillCircle(14, 14, 8);
      g.fillStyle(0x4ade80, 1);
      g.fillRoundedRect(10, 12, 12, 6, 3);
      g.fillStyle(0xf59e0b, 1);
      g.fillCircle(28, 18, 5);
      g.fillStyle(0x78350f, 1);
      g.fillCircle(28, 18, 2);
      g.lineStyle(2, 0x94a3b8, 0.95);
      g.strokeRoundedRect(3, 3, 38, 28, 4);
    });

    // Interactive Maple Dispatch Hiring Poster (bulletin board inside Cedar Street Bus Depot)
    this.makeTile('pt_poster_jobs', 36, 36, g => {
      // Wooden bulletin frame
      g.fillStyle(0x78350f, 1);
      g.fillRoundedRect(2, 2, 32, 32, 4);
      // Cork interior
      g.fillStyle(0xb45309, 1);
      g.fillRoundedRect(5, 5, 26, 26, 2);
      // Bright yellow hiring flyer pinned to board
      g.fillStyle(0xfef08a, 1);
      g.fillRect(8, 7, 20, 22);
      // Red pushpin
      g.fillStyle(0xef4444, 1);
      g.fillCircle(18, 9, 2.2);
      // Bold header bar + text lines
      g.fillStyle(0xd97706, 1);
      g.fillRect(10, 12, 16, 3);
      g.fillStyle(0x1e293b, 0.85);
      g.fillRect(10, 17, 16, 2);
      g.fillRect(10, 21, 13, 2);
      g.fillRect(10, 25, 15, 2);
    });

    // Chapter 2 West Junkyards & East Smoggy Factories textures
    this.makeTile('pt_junk_pile', 48, 48, g => {
      g.fillStyle(0x272a25, 1);
      g.fillRect(0, 0, 48, 48);
      // Crushed rusty car chassis + scrap tires
      g.fillStyle(0x000000, 0.35);
      g.fillRoundedRect(6, 10, 38, 30, 6);
      g.fillStyle(0x7c2d12, 1);
      g.fillRoundedRect(5, 8, 36, 28, 5);
      g.fillStyle(0x9a3412, 1);
      g.fillRoundedRect(10, 12, 24, 16, 3);
      g.fillStyle(0x475569, 1);
      g.fillRect(13, 15, 9, 10);
      g.fillStyle(0x1e293b, 1);
      g.fillCircle(12, 34, 5);
      g.fillCircle(34, 34, 5);
      g.lineStyle(1.5, 0xfb923c, 0.55);
      g.strokeRoundedRect(6, 9, 34, 26, 4);
    });

    this.makeTile('pt_chain_fence', 48, 48, g => {
      g.fillStyle(0x272a25, 1);
      g.fillRect(0, 0, 48, 48);
      // Diagonal galvanized wire mesh
      g.lineStyle(1.2, 0x94a3b8, 0.55);
      for (let i = -36; i <= 48; i += 8) {
        g.lineBetween(i, 12, i + 24, 36);
        g.lineBetween(i + 24, 12, i, 36);
      }
      // Top & bottom steel rails + posts
      g.fillStyle(0x64748b, 1);
      g.fillRect(0, 12, 48, 3);
      g.fillRect(0, 34, 48, 3);
      g.fillStyle(0x475569, 1);
      g.fillRect(3, 8, 4, 32);
      g.fillRect(41, 8, 4, 32);
    });

    this.makeTile('pt_smokestack', 48, 48, g => {
      g.fillStyle(0x272a25, 1);
      g.fillRect(0, 0, 48, 48);
      // Concrete pad
      g.fillStyle(0x334155, 1);
      g.fillRoundedRect(4, 4, 40, 40, 4);
      // Industrial steel smokestack mouth
      g.fillStyle(0x1e293b, 1);
      g.fillCircle(24, 24, 17);
      g.lineStyle(3, 0x64748b, 1);
      g.strokeCircle(24, 24, 16);
      // Toxic green-amber exhaust vent glow
      g.fillStyle(0x0f172a, 1);
      g.fillCircle(24, 24, 11);
      g.fillStyle(0x84cc16, 0.42);
      g.fillCircle(24, 24, 7.5);
      g.lineStyle(1.5, 0xfacc15, 0.8);
      g.strokeCircle(24, 24, 12);
    });

    this.makeTile('pt_junkyard_floor', 48, 48, g => {
      g.fillStyle(0x44403c, 1);
      g.fillRect(0, 0, 48, 48);
      g.fillStyle(0x57534e, 0.5);
      g.fillRect(2, 2, 20, 20);
      g.fillRect(26, 26, 20, 20);
      g.lineStyle(1, 0x292524, 0.7);
      g.strokeRect(0.5, 0.5, 47, 47);
    });
    this.makeRoof('pt_roof_junkyard', 0x7c2d12, 0x9a3412, 0x431407);
    this.makeRoof('pt_roof_junkyard_edge', 0x5c1d0c, 0x7c2d12, 0x3b1206);

    this.makeTile('pt_factory_floor', 48, 48, g => {
      g.fillStyle(0x334155, 1);
      g.fillRect(0, 0, 48, 48);
      g.fillStyle(0x1e293b, 0.6);
      g.fillRect(0, 22, 48, 4);
      g.fillStyle(0xeab308, 0.35);
      g.fillRect(2, 2, 44, 3);
      g.lineStyle(1, 0x0f172a, 0.7);
      g.strokeRect(0.5, 0.5, 47, 47);
    });
    this.makeRoof('pt_roof_factory', 0x334155, 0x475569, 0x1e293b);
    this.makeRoof('pt_roof_factory_edge', 0x1e293b, 0x334155, 0x0f172a);

    // Margo's Traveling Street Food Cart (bright teal + warm golden-striped awning!)
    this.makeTile('pt_food_cart', 44, 34, g => {
      // Soft shadow
      g.fillStyle(0x000000, 0.38);
      g.fillRoundedRect(3, 5, 38, 26, 6);
      // Cart chassis
      g.fillStyle(0x0f766e, 1);
      g.fillRoundedRect(4, 4, 36, 24, 5);
      // Striped warm golden-coral awning top
      g.fillStyle(0xf59e0b, 1);
      g.fillRoundedRect(6, 6, 32, 18, 4);
      g.fillStyle(0xfef3c7, 0.92);
      g.fillRect(10, 6, 5, 18);
      g.fillRect(20, 6, 5, 18);
      g.fillRect(30, 6, 5, 18);
      // Glowing warm serving counter rim & wheels
      g.lineStyle(2, 0x14b8a6, 0.95);
      g.strokeRoundedRect(4, 4, 36, 24, 5);
      g.fillStyle(0x0f172a, 1);
      g.fillCircle(12, 29, 3.5);
      g.fillCircle(32, 29, 3.5);
    });

    // Chapter 3: Metro Midtown Downtown Skyscrapers & Underground Subway Concourse
    this.makeTile('pt_mt_plaza', 48, 48, g => {
      g.fillStyle(0x94a3b8, 1);
      g.fillRect(0, 0, 48, 48);
      g.fillStyle(0xa8b5c6, 0.65);
      g.fillRect(2, 2, 20, 20);
      g.fillRect(26, 26, 20, 20);
      g.lineStyle(1, 0x64748b, 0.6);
      g.strokeRect(0.5, 0.5, 47, 47);
    });
    this.makeTile('pt_mt_asphalt', 48, 48, g => {
      g.fillStyle(0x18202c, 1);
      g.fillRect(0, 0, 48, 48);
      g.fillStyle(0x334155, 0.45);
      g.fillRect(6, 10, 4, 2);
      g.fillRect(32, 34, 4, 2);
    });
    this.makeTile('pt_mt_glass_wall', 48, 48, g => {
      g.fillStyle(0x1e293b, 1);
      g.fillRect(0, 0, 48, 48);
      g.fillStyle(0x38bdf8, 0.35);
      g.fillRect(4, 4, 40, 40);
      g.lineStyle(2, 0x7dd3fc, 0.7);
      g.strokeRect(3, 3, 42, 42);
    });
    this.makeTile('pt_mt_lobby_floor', 48, 48, g => {
      g.fillStyle(0xdbeafe, 1);
      g.fillRect(0, 0, 48, 48);
      g.fillStyle(0xbfdbfe, 0.55);
      g.fillRect(0, 0, 24, 24);
      g.fillRect(24, 24, 24, 24);
      g.lineStyle(1, 0x93c5fd, 0.55);
      g.strokeRect(0.5, 0.5, 47, 47);
    });
    this.makeTile('pt_mt_marble_floor', 48, 48, g => {
      g.fillStyle(0xe2e8f0, 1);
      g.fillRect(0, 0, 48, 48);
      g.fillStyle(0xcbd5e1, 0.5);
      g.fillRect(0, 24, 24, 24);
      g.fillRect(24, 0, 24, 24);
      g.lineStyle(1, 0x94a3b8, 0.45);
      g.strokeRect(0.5, 0.5, 47, 47);
    });
    this.makeTile('pt_mt_subway_floor', 48, 48, g => {
      g.fillStyle(0x334155, 1);
      g.fillRect(0, 0, 48, 48);
      g.fillStyle(0x475569, 0.55);
      g.fillRect(2, 2, 20, 20);
      g.fillRect(26, 26, 20, 20);
      g.fillStyle(0xfacc15, 0.25);
      g.fillRect(0, 44, 48, 2);
      g.lineStyle(1, 0x1e293b, 0.7);
      g.strokeRect(0.5, 0.5, 47, 47);
    });
    this.makeTile('pt_mt_subway_wall', 48, 48, g => {
      g.fillStyle(0x0f172a, 1);
      g.fillRect(0, 0, 48, 48);
      g.fillStyle(0x1e293b, 1);
      g.fillRect(2, 2, 44, 44);
      g.fillStyle(0x38bdf8, 0.35);
      g.fillRect(2, 20, 44, 5);
    });

    this.makeRoof('pt_roof_pinnacle', 0x0c4a6e, 0x0284c7, 0x38bdf8);
    this.makeRoof('pt_roof_pinnacle_edge', 0x082f49, 0x0369a1, 0x0ea5e9);
    this.makeRoof('pt_roof_vanguard', 0x1e1b4b, 0x4338ca, 0x818cf8);
    this.makeRoof('pt_roof_vanguard_edge', 0x0f172a, 0x312e81, 0x6366f1);
    this.makeRoof('pt_roof_skyline', 0x1e293b, 0x334155, 0x64748b);
    this.makeRoof('pt_roof_skyline_edge', 0x0f172a, 0x1e293b, 0x475569);
    this.makeRoof('pt_roof_galleria', 0x581c87, 0x7e22ce, 0xc084fc);
    this.makeRoof('pt_roof_galleria_edge', 0x3b0764, 0x6b21a8, 0xa855f7);
    this.makeRoof('pt_roof_rail', 0x1e3a8a, 0x2563eb, 0x60a5fa);
    this.makeRoof('pt_roof_rail_edge', 0x172554, 0x1d4ed8, 0x3b82f6);
    this.makeRoof('pt_roof_deli', 0x9f1239, 0xe11d48, 0xfda4af);
    this.makeRoof('pt_roof_deli_edge', 0x881337, 0xbe123c, 0xfb7185);

    // Chapter 2 Underground Sewer Maze textures
    this.makeTile('pt_sewer_floor', 48, 48, g => {
      g.fillStyle(0x2d3436, 1);
      g.fillRect(0, 0, 48, 48);
      g.fillStyle(0x3b4446, 0.6);
      g.fillRect(2, 2, 20, 20);
      g.fillRect(26, 26, 20, 20);
      g.fillStyle(0x365314, 0.28);
      g.fillRect(6, 32, 10, 5);
      g.fillRect(30, 8, 9, 4);
      g.lineStyle(1, 0x1c2123, 0.8);
      g.strokeRect(0.5, 0.5, 47, 47);
    });
    this.makeTile('pt_sewer_wall', 48, 48, g => {
      g.fillStyle(0x141819, 1);
      g.fillRect(0, 0, 48, 48);
      g.fillStyle(0x272d2f, 1);
      g.fillRect(2, 2, 20, 12);
      g.fillRect(26, 2, 20, 12);
      g.fillRect(10, 18, 28, 12);
      g.fillRect(2, 34, 20, 12);
      g.fillRect(26, 34, 20, 12);
      g.lineStyle(1, 0x365314, 0.35);
      g.strokeRect(1.5, 1.5, 45, 45);
    });
    this.makeTile('pt_sewer_water', 48, 48, g => {
      g.fillStyle(0x0f3d33, 1);
      g.fillRect(0, 0, 48, 48);
      g.fillStyle(0x115e59, 0.75);
      g.fillRect(0, 6, 48, 8);
      g.fillRect(0, 28, 48, 8);
      g.fillStyle(0x65a30d, 0.38);
      g.fillRoundedRect(8, 12, 14, 4, 2);
      g.fillRoundedRect(26, 32, 15, 4, 2);
    });

    // Chapter 4: Hawthorne Botanical Estate & Underground Prep Kitchen textures
    this.makeTile('pt_estate_lawn', s, s, g => {
      g.fillStyle(0x1f5c3a, 1);
      g.fillRect(0, 0, s, s);
      // Striped manicured estate turf
      g.fillStyle(0x276e47, 0.55);
      g.fillRect(0, 0, s, 24);
      g.fillStyle(0x34d399, 0.14);
      g.fillRect(8, 8, 6, 3);
      g.fillRect(30, 32, 7, 3);
    });

    this.makeTile('pt_estate_path', s, s, g => {
      // Warm cream flagstone garden walkway
      g.fillStyle(0xd6d0c0, 1);
      g.fillRect(0, 0, s, s);
      g.fillStyle(0xe7e2d3, 0.85);
      g.fillRoundedRect(2, 2, 20, 20, 3);
      g.fillRoundedRect(25, 2, 21, 18, 3);
      g.fillRoundedRect(2, 25, 22, 21, 3);
      g.fillRoundedRect(26, 23, 20, 23, 3);
      g.lineStyle(1, 0xa8a29e, 0.55);
      g.strokeRect(0.5, 0.5, s - 1, s - 1);
    });

    this.makeTile('pt_estate_carriage', s, s, g => {
      // Cobblestone estate carriage & golf-cart lane
      g.fillStyle(0x475569, 1);
      g.fillRect(0, 0, s, s);
      g.fillStyle(0x64748b, 0.55);
      for (let row = 0; row < 4; row++) {
        const offset = (row % 2) * 8;
        for (let col = -1; col < 4; col++) {
          g.fillRoundedRect(col * 14 + offset + 1, row * 12 + 1, 12, 10, 2);
        }
      }
      g.lineStyle(1, 0x334155, 0.4);
      g.strokeRect(0.5, 0.5, s - 1, s - 1);
    });

    this.makeTile('pt_estate_hedge', s, s, g => {
      // Trimmed sculptural boxwood hedge maze wall
      g.fillStyle(0x14532d, 1);
      g.fillRect(0, 0, s, s);
      g.fillStyle(0x166534, 1);
      g.fillRoundedRect(2, 2, 44, 44, 6);
      g.fillStyle(0x22c55e, 0.42);
      g.fillCircle(14, 14, 9);
      g.fillCircle(32, 16, 8);
      g.fillCircle(20, 32, 9);
      g.fillCircle(34, 33, 8);
      // Tiny white/pink garden blossoms on hedges
      g.fillStyle(0xfef08a, 0.85);
      g.fillCircle(15, 13, 2);
      g.fillStyle(0xf9a8d4, 0.85);
      g.fillCircle(33, 31, 2);
      g.lineStyle(1.5, 0x052e16, 0.85);
      g.strokeRoundedRect(2, 2, 44, 44, 6);
    });

    this.makeTile('pt_estate_fountain', s, s, g => {
      g.fillStyle(0x1f5c3a, 1);
      g.fillRect(0, 0, s, s);
      // Marble octagonal basin
      g.fillStyle(0xe2e8f0, 1);
      g.fillCircle(24, 24, 21);
      g.lineStyle(2, 0x94a3b8, 1);
      g.strokeCircle(24, 24, 20);
      // Sparkling turquoise water & center tiered spout
      g.fillStyle(0x0ea5e9, 0.9);
      g.fillCircle(24, 24, 15);
      g.fillStyle(0x7dd3fc, 0.65);
      g.fillCircle(24, 24, 10);
      g.fillStyle(0xf8fafc, 1);
      g.fillCircle(24, 24, 4.5);
    });

    this.makeTile('pt_estate_marble', s, s, g => {
      g.fillStyle(0xeceff4, 1);
      g.fillRect(0, 0, s, s);
      g.fillStyle(0xdbeafe, 0.42);
      g.fillRect(0, 0, 24, 24);
      g.fillRect(24, 24, 24, 24);
      g.lineStyle(1, 0x94a3b8, 0.35);
      g.strokeRect(0.5, 0.5, s - 1, s - 1);
    });

    this.makeRoof('pt_roof_conservatory', 0x0f766e, 0x5eead4, 0x115e59);
    this.makeRoof('pt_roof_conservatory_edge', 0x115e59, 0x2dd4bf, 0x042f2e);
    this.makeRoof('pt_roof_wedding', 0xfef3c7, 0xfde68a, 0xd97706);
    this.makeRoof('pt_roof_wedding_edge', 0xfde68a, 0xf59e0b, 0xb45309);

    // Underground Catering Prep Kitchen tiles
    this.makeTile('pt_kitchen_floor', s, s, g => {
      g.fillStyle(0xe7e5e4, 1);
      g.fillRect(0, 0, s, s);
      g.fillStyle(0xd6d3d1, 0.7);
      g.fillRect(0, 0, 24, 24);
      g.fillRect(24, 24, 24, 24);
      g.lineStyle(1, 0xa8a29e, 0.45);
      g.strokeRect(0.5, 0.5, s - 1, s - 1);
    });

    this.makeTile('pt_kitchen_counter', s, s, g => {
      // Brushed stainless steel prep island & kitchen divider
      g.fillStyle(0x475569, 1);
      g.fillRect(0, 0, s, s);
      g.fillStyle(0x94a3b8, 1);
      g.fillRoundedRect(3, 3, 42, 42, 4);
      g.fillStyle(0xcbd5e1, 0.6);
      g.fillRect(6, 6, 36, 12);
      g.lineStyle(2, 0x334155, 0.9);
      g.strokeRoundedRect(3, 3, 42, 42, 4);
    });

    // Estate Golf Carts & Catering Shuttles (zippy open-top canopy carts!)
    this.makeGolfCart('pt_golf_cart', 0xecfdf5, 0x10b981);
    this.makeGolfCart('pt_golf_cart_cream', 0xfefce8, 0xd97706);
    this.makeCar('pt_estate_shuttle', 0xf8fafc, 0x0f766e);

    // Chapter 4 Vendor Parking Lot asphalt tile & Toby's full-size Catering Food Truck (4x2 tiles)
    this.makeTile('pt_vendor_lot', s, s, g => {
      g.fillStyle(0x334155, 1);
      g.fillRect(0, 0, s, s);
      // Subtle asphalt aggregate speckles
      g.fillStyle(0x475569, 0.55);
      g.fillRect(6, 10, 4, 3);
      g.fillRect(28, 22, 5, 3);
      g.fillRect(14, 36, 4, 3);
      g.fillStyle(0x1e293b, 0.4);
      g.fillRect(34, 8, 3, 3);
      g.fillRect(8, 28, 3, 3);
      g.lineStyle(1, 0x1e293b, 0.25);
      g.strokeRect(0.5, 0.5, s - 1, s - 1);
    });

    // Overhead 4x2 tile Catering Food Truck (196x112): cab on West, serving window + striped awning on North!
    this.makeTile('pt_toby_food_truck', 196, 112, g => {
      // Ground drop shadow
      g.fillStyle(0x000000, 0.42);
      g.fillRoundedRect(6, 22, 186, 86, 12);

      // Four dark rubber tires peeking slightly past the wheel wells
      g.fillStyle(0x0f172a, 1);
      g.fillRoundedRect(24, 15, 22, 8, 3);
      g.fillRoundedRect(136, 15, 24, 8, 3);
      g.fillRoundedRect(24, 98, 22, 8, 3);
      g.fillRoundedRect(136, 98, 24, 8, 3);

      // Chrome front & rear bumpers
      g.fillStyle(0xcbd5e1, 1);
      g.fillRoundedRect(2, 27, 8, 66, 3);
      g.fillRoundedRect(186, 23, 7, 74, 3);

      // Truck Cab (West / left end) — warm cream & crimson
      g.fillStyle(0xfef2f2, 1);
      g.fillRoundedRect(8, 22, 46, 76, 10);
      g.lineStyle(2, 0xb91c1c, 0.95);
      g.strokeRoundedRect(8, 22, 46, 76, 10);
      // Hood contour & racing stripes
      g.fillStyle(0xdc2626, 0.9);
      g.fillRect(10, 52, 20, 5);
      g.fillRect(10, 61, 20, 5);
      // Tinted curved windshield (facing West)
      g.fillStyle(0x0f172a, 0.92);
      g.fillRoundedRect(26, 28, 16, 64, 5);
      g.fillStyle(0x38bdf8, 0.32);
      g.fillRoundedRect(28, 31, 6, 58, 3);
      // Side mirrors & bright headlights
      g.fillStyle(0x94a3b8, 1);
      g.fillRect(28, 17, 6, 5);
      g.fillRect(28, 98, 6, 5);
      g.fillStyle(0xfef08a, 1);
      g.fillRect(7, 29, 3, 10);
      g.fillRect(7, 81, 3, 10);

      // Main Kitchen Box Body (East / right 3 tiles)
      g.fillStyle(0xf8fafc, 1);
      g.fillRoundedRect(48, 19, 140, 82, 8);
      // Bold crimson catering trim stripe along sides
      g.fillStyle(0xdc2626, 1);
      g.fillRect(50, 21, 136, 7);
      g.fillRect(50, 92, 136, 7);
      g.lineStyle(2, 0x991b1b, 0.95);
      g.strokeRoundedRect(48, 19, 140, 82, 8);

      // Stainless-steel roof vents, AC shroud & subtle seam lines
      g.fillStyle(0xe2e8f0, 1);
      g.fillRoundedRect(56, 32, 124, 56, 5);
      g.lineStyle(1, 0x94a3b8, 0.65);
      g.lineBetween(98, 32, 98, 88);
      g.lineBetween(140, 32, 140, 88);
      // Roof AC unit (rear-west)
      g.fillStyle(0xcbd5e1, 1);
      g.fillRoundedRect(62, 42, 28, 36, 4);
      g.lineStyle(1.5, 0x64748b, 0.9);
      g.strokeRoundedRect(62, 42, 28, 36, 4);
      g.fillStyle(0x475569, 0.7);
      g.fillRect(67, 48, 18, 4);
      g.fillRect(67, 56, 18, 4);
      g.fillRect(67, 64, 18, 4);
      // Kitchen exhaust hood fan (east)
      g.fillStyle(0x94a3b8, 1);
      g.fillRoundedRect(148, 46, 24, 28, 4);
      g.fillStyle(0x334155, 0.85);
      g.fillCircle(160, 60, 8);
      g.lineStyle(1.5, 0xe2e8f0, 0.9);
      g.strokeCircle(160, 60, 8);
      // Rear red taillights
      g.fillStyle(0xef4444, 1);
      g.fillRect(186, 28, 3, 10);
      g.fillRect(186, 82, 3, 10);

      // NORTH SERVING WINDOW & RED-AND-CREAM STRIPED AWNING (centered over x = 25..26 -> px 76..158)
      // Warm glowing interior kitchen window opening
      g.fillStyle(0x451a03, 1);
      g.fillRoundedRect(82, 14, 76, 18, 3);
      g.fillStyle(0xfef3c7, 0.95);
      g.fillRoundedRect(85, 16, 70, 12, 2);
      // Stainless flip-out serving counter ledge on the very north edge
      g.fillStyle(0xe2e8f0, 1);
      g.fillRoundedRect(80, 10, 80, 6, 2);
      g.lineStyle(1, 0x64748b, 0.9);
      g.strokeRoundedRect(80, 10, 80, 6, 2);
      // Little food tray + condiment dots on the counter shelf
      g.fillStyle(0xf59e0b, 1);
      g.fillRoundedRect(92, 11, 12, 4, 1);
      g.fillStyle(0xef4444, 1);
      g.fillCircle(144, 13, 1.8);
      g.fillStyle(0xfacc15, 1);
      g.fillCircle(149, 13, 1.8);

      // Scalloped red-and-cream pop-out awning overhanging the north serving window
      g.fillStyle(0xef4444, 1);
      g.fillRoundedRect(76, 1, 88, 11, 3);
      g.fillStyle(0xfef2f2, 0.96);
      for (let ax = 82; ax < 158; ax += 14) {
        g.fillRect(ax, 1, 7, 11);
      }
      g.lineStyle(1.5, 0x991b1b, 0.95);
      g.strokeRoundedRect(76, 1, 88, 11, 3);
    });

    // Chapter 3 Bank Teller & Chapter 4 Touring Circuit NPCs
    this.makePerson('pt_npc_nora', 0x059669, 0xfef3c7, false);
    this.makePerson('pt_npc_toby', 0xef4444, 0xfef08a, false);
    this.makePerson('pt_npc_gwen', 0x14b8a6, 0xfde68a, false);
    this.makePerson('pt_npc_hannah', 0x16a34a, 0xfef08a, false);
    this.makePerson('pt_npc_marco', 0xd97706, 0xfde68a, false);
    this.makePerson('pt_npc_camille', 0xf472b6, 0xfef3c7, false);
    this.makePerson('pt_npc_miles', 0x6366f1, 0xfdba74, false);
    this.makePerson('pt_npc_beatrice', 0x10b981, 0xf1f5f9, false);
    this.makePerson('pt_npc_henri', 0xf8fafc, 0xfde68a, false);
    this.makePerson('pt_prep_chef', 0xf1f5f9, 0xfde68a, false);
    this.makePerson('pt_sous_chef', 0xf97316, 0xfef3c7, false);

    this.scene.start('PorterGameScene');
  }

  private makeGolfCart(key: string, canopyColor: number, trimColor: number) {
    this.makeTile(key, 38, 24, g => {
      // Soft shadow
      g.fillStyle(0x000000, 0.3);
      g.fillRoundedRect(2, 3, 34, 20, 5);
      // Trim chassis
      g.fillStyle(trimColor, 1);
      g.fillRoundedRect(2, 2, 33, 18, 5);
      // Crisp white/cream sun canopy roof
      g.fillStyle(canopyColor, 1);
      g.fillRoundedRect(6, 4, 22, 14, 3);
      g.lineStyle(1.5, trimColor, 0.85);
      g.strokeRoundedRect(6, 4, 22, 14, 3);
      // Front bumper & headlights (right = front)
      g.fillStyle(0xfef08a, 1);
      g.fillRect(33, 4, 2, 4);
      g.fillRect(33, 14, 2, 4);
    });
  }

  private makeTile(key: string, w: number, h: number, draw: (g: Phaser.GameObjects.Graphics) => void) {
    if (this.textures.exists(key)) return;
    const g = this.add.graphics();
    draw(g);
    g.generateTexture(key, w, h);
    g.destroy();
  }

  private makeRoof(key: string, base: number, stripe: number, border: number) {
    const s = 48;
    this.makeTile(key, s, s, g => {
      g.fillStyle(base, 1);
      g.fillRect(0, 0, s, s);
      g.fillStyle(stripe, 0.55);
      for (let y = 2; y < s; y += 12) {
        g.fillRect(2, y, s - 4, 6);
      }
      g.lineStyle(1, border, 0.9);
      g.strokeRect(0.5, 0.5, s - 1, s - 1);
    });
  }

  private makeCar(key: string, bodyColor: number, roofColor: number) {
    this.makeTile(key, 44, 26, g => {
      // Shadow
      g.fillStyle(0x000000, 0.35);
      g.fillRoundedRect(2, 3, 40, 22, 6);
      // Body
      g.fillStyle(bodyColor, 1);
      g.fillRoundedRect(2, 2, 38, 20, 6);
      // Windshield (front = right side)
      g.fillStyle(0x0f172a, 0.85);
      g.fillRoundedRect(24, 5, 8, 14, 2);
      g.fillRoundedRect(8, 5, 5, 14, 2);
      // Roof
      g.fillStyle(roofColor, 1);
      g.fillRoundedRect(13, 5, 12, 14, 3);
      // Headlights & Taillights
      g.fillStyle(0xfef08a, 1);
      g.fillRect(38, 4, 2, 4);
      g.fillRect(38, 16, 2, 4);
      g.fillStyle(0xef4444, 1);
      g.fillRect(2, 4, 2, 4);
      g.fillRect(2, 16, 2, 4);
    });
  }

  private makeSportsCar(key: string, bodyColor: number, stripeColor: number) {
    this.makeTile(key, 52, 24, g => {
      // Subtle high-beam headlight glow cone (front = right side)
      g.fillStyle(0xfef08a, 0.24);
      g.fillTriangle(42, 4, 52, 0, 52, 10);
      g.fillTriangle(42, 20, 52, 14, 52, 24);
      // Shadow
      g.fillStyle(0x000000, 0.4);
      g.fillRoundedRect(2, 3, 42, 20, 7);
      // Sleek tapered coupe body
      g.fillStyle(bodyColor, 1);
      g.fillRoundedRect(2, 2, 41, 18, 7);
      // Twin racing stripes
      g.fillStyle(stripeColor, 0.92);
      g.fillRect(4, 8, 37, 2);
      g.fillRect(4, 12, 37, 2);
      // Rear spoiler
      g.fillStyle(0x0f172a, 0.95);
      g.fillRect(2, 3, 4, 16);
      // Low-slung tinted cockpit
      g.fillStyle(0x0f172a, 0.9);
      g.fillRoundedRect(14, 5, 16, 12, 4);
      g.fillStyle(0x38bdf8, 0.35);
      g.fillRoundedRect(22, 6, 7, 10, 2);
      // Bright headlights & neon taillights
      g.fillStyle(0xffffff, 1);
      g.fillRect(41, 4, 2, 4);
      g.fillRect(41, 14, 2, 4);
      g.fillStyle(0xf43f5e, 1);
      g.fillRect(2, 4, 2, 4);
      g.fillRect(2, 14, 2, 4);
    });
  }

  private makePerson(key: string, coatColor: number, headColor: number, isCourier: boolean) {
    this.makeTile(key, 32, 32, g => {
      g.fillStyle(0x000000, 0.35);
      g.fillCircle(16, 19, 10);
      g.fillStyle(coatColor, 1);
      g.fillCircle(16, 16, 10);
      g.lineStyle(2, 0xffffff, isCourier ? 0.95 : 0.7);
      g.strokeCircle(16, 16, 10);
      g.fillStyle(headColor, 1);
      g.fillCircle(16, 14, 5);
      if (isCourier) {
        // Courier cap / satchel accent
        g.fillStyle(0x0f172a, 1);
        g.fillRect(11, 8, 10, 4);
      }
    });
  }

  private makeDog(key: string, furColor: number) {
    this.makeTile(key, 18, 18, g => {
      g.fillStyle(0x000000, 0.25);
      g.fillEllipse(9, 11, 12, 8);
      g.fillStyle(furColor, 1);
      g.fillRoundedRect(4, 5, 10, 8, 3);
      g.fillCircle(13, 8, 3.5);
      g.fillStyle(0x1f2937, 1);
      g.fillCircle(15, 7, 1);
    });
  }
}
