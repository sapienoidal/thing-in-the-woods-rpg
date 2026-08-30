import Phaser from 'phaser';
import { IsometricMap } from './IsometricMap';

export interface CharacterConfig {
  key: string;
  name: string;
  origin: { x: number; y: number };
  targetHeight: number;
  isHd: boolean;
}

export interface FrameCropData {
  boxShiftX?: number;
  boxShiftY?: number;
  top?: number;
  bottom?: number;
  left?: number;
  right?: number;
  nudgeX?: number;
  nudgeY?: number;
}

export class Character {
  public static readonly DEFAULT_CHARACTER_CONFIGS: Record<string, CharacterConfig> = {
    'player': { key: 'player', name: 'Player (Adventurer)', origin: { x: 0.5000, y: 0.9285 }, targetHeight: 64, isHd: false },
    'warden_hd': { key: 'warden_hd', name: 'Warden HD', origin: { x: 0.5000, y: 0.8800 }, targetHeight: 56, isHd: true },
    'blacksmith_hd': { key: 'blacksmith_hd', name: 'Blacksmith HD', origin: { x: 0.5000, y: 0.8800 }, targetHeight: 56, isHd: true },
    'craftsman_hd': { key: 'craftsman_hd', name: 'Craftsman HD', origin: { x: 0.5000, y: 0.8800 }, targetHeight: 56, isHd: true },
    'seamstress_hd': { key: 'seamstress_hd', name: 'Seamstress HD', origin: { x: 0.5000, y: 0.8800 }, targetHeight: 56, isHd: true },
    'bandit_hd': { key: 'bandit_hd', name: 'Bandit HD', origin: { x: 0.5000, y: 0.8800 }, targetHeight: 56, isHd: true },
    'priest_hd': { key: 'priest_hd', name: 'Priest HD', origin: { x: 0.5000, y: 0.8800 }, targetHeight: 56, isHd: true },
    'merchant_hd': { key: 'merchant_hd', name: 'Merchant HD', origin: { x: 0.5000, y: 0.8800 }, targetHeight: 56, isHd: true },
    'monster_stalker_hd': { key: 'monster_stalker_hd', name: 'Monster Stalker HD', origin: { x: 0.5000, y: 0.9000 }, targetHeight: 70, isHd: true },
    'timber_wolf_hd': { key: 'timber_wolf_hd', name: 'Timber Wolf HD', origin: { x: 0.5000, y: 0.8200 }, targetHeight: 52, isHd: true },
    'monster': { key: 'monster', name: 'Monster Stalker (Legacy)', origin: { x: 0.5000, y: 0.8500 }, targetHeight: 62, isHd: false },
  };

  // Custom Frame Extraction & Crop Configs (128 Calibrated Frames):
  public static readonly DEFAULT_FRAME_CROPS: Record<number, FrameCropData> = {
      0: {"boxShiftY": -1, "boxShiftX": 6, "top": 24, "bottom": 8, "left": 21, "right": 12, "nudgeX": 0, "nudgeY": 0},
      1: {"boxShiftY": -1, "boxShiftX": 6, "top": 24, "bottom": 8, "left": 21, "right": 12, "nudgeX": 0, "nudgeY": 0},
      2: {"boxShiftY": -1, "boxShiftX": -4, "top": 24, "bottom": 8, "left": 11, "right": 12, "nudgeX": 0, "nudgeY": 0},
      3: {"boxShiftY": -1, "boxShiftX": -3, "top": 24, "bottom": 8, "left": 11, "right": 12, "nudgeX": 0, "nudgeY": 0},
      4: {"boxShiftY": -1, "boxShiftX": -3, "top": 24, "bottom": 8, "left": 11, "right": 12, "nudgeX": 0, "nudgeY": 0},
      5: {"boxShiftY": -1, "boxShiftX": -6, "top": 24, "bottom": 8, "left": 11, "right": 12, "nudgeX": 0, "nudgeY": 0},
      6: {"boxShiftY": -1, "boxShiftX": -6, "top": 24, "bottom": 8, "left": 11, "right": 12, "nudgeX": 0, "nudgeY": 0},
      7: {"boxShiftY": -1, "boxShiftX": -6, "top": 24, "bottom": 8, "left": 11, "right": 12, "nudgeX": 0, "nudgeY": 0},
      8: {"boxShiftY": -1, "boxShiftX": -8, "top": 24, "bottom": 8, "left": 11, "right": 12, "nudgeX": 0, "nudgeY": 0},
      9: {"boxShiftY": -1, "boxShiftX": -6, "top": 24, "bottom": 8, "left": 11, "right": 12, "nudgeX": 0, "nudgeY": 0},
     10: {"boxShiftY": -1, "boxShiftX": -8, "top": 24, "bottom": 8, "left": 11, "right": 12, "nudgeX": 0, "nudgeY": 0},
     11: {"boxShiftY": -1, "boxShiftX": -8, "top": 24, "bottom": 8, "left": 11, "right": 12, "nudgeX": 0, "nudgeY": 0},
     12: {"boxShiftY": -1, "boxShiftX": -7, "top": 24, "bottom": 8, "left": 11, "right": 12, "nudgeX": 0, "nudgeY": 0},
     13: {"boxShiftY": -1, "boxShiftX": -7, "top": 24, "bottom": 8, "left": 11, "right": 12, "nudgeX": 0, "nudgeY": 0},
     14: {"boxShiftY": -1, "boxShiftX": -7, "top": 24, "bottom": 8, "left": 11, "right": 12, "nudgeX": 0, "nudgeY": 0},
     15: {"boxShiftY": -1, "boxShiftX": -8, "top": 24, "bottom": 8, "left": 11, "right": 12, "nudgeX": 0, "nudgeY": 0},
     16: {"boxShiftY": -1, "boxShiftX": 4, "top": 16, "bottom": 8, "left": 21, "right": 20, "nudgeX": 0, "nudgeY": 0},
     17: {"boxShiftY": -1, "boxShiftX": -2, "top": 16, "bottom": 8, "left": 23, "right": 24, "nudgeX": 0, "nudgeY": 0},
     18: {"boxShiftY": -1, "boxShiftX": -6, "top": 16, "bottom": 8, "left": 21, "right": 21, "nudgeX": 0, "nudgeY": 0},
     19: {"boxShiftY": -1, "boxShiftX": -10, "top": 16, "bottom": 8, "left": 21, "right": 21, "nudgeX": 0, "nudgeY": 0},
     20: {"boxShiftY": -1, "boxShiftX": -10, "top": 16, "bottom": 8, "left": 20, "right": 20, "nudgeX": 0, "nudgeY": 0},
     21: {"boxShiftY": -1, "boxShiftX": -10, "top": 16, "bottom": 8, "left": 20, "right": 20, "nudgeX": 0, "nudgeY": 0},
     22: {"boxShiftY": -1, "boxShiftX": -10, "top": 16, "bottom": 8, "left": 20, "right": 20, "nudgeX": 0, "nudgeY": 0},
     23: {"boxShiftY": -1, "boxShiftX": -11, "top": 16, "bottom": 8, "left": 19, "right": 20, "nudgeX": 0, "nudgeY": 0},
     24: {"boxShiftY": -1, "boxShiftX": 4, "top": 16, "bottom": 8, "left": 15, "right": 22, "nudgeX": 0, "nudgeY": 0},
     25: {"boxShiftY": -1, "boxShiftX": 9, "top": 16, "bottom": 8, "left": 18, "right": 20, "nudgeX": 0, "nudgeY": 0},
     26: {"boxShiftY": -1, "boxShiftX": 9, "top": 16, "bottom": 8, "left": 19, "right": 21, "nudgeX": 0, "nudgeY": 0},
     27: {"boxShiftY": -1, "boxShiftX": 10, "top": 16, "bottom": 8, "left": 19, "right": 20, "nudgeX": 0, "nudgeY": 0},
     28: {"boxShiftY": -1, "boxShiftX": 10, "top": 16, "bottom": 8, "left": 19, "right": 20, "nudgeX": 0, "nudgeY": 0},
     29: {"boxShiftY": -1, "boxShiftX": 10, "top": 16, "bottom": 8, "left": 19, "right": 20, "nudgeX": 0, "nudgeY": 0},
     30: {"boxShiftY": -1, "boxShiftX": 9, "top": 16, "bottom": 8, "left": 20, "right": 20, "nudgeX": 0, "nudgeY": 0},
     31: {"boxShiftY": -1, "boxShiftX": 7, "top": 16, "bottom": 8, "left": 19, "right": 20, "nudgeX": 0, "nudgeY": 0},
     32: {"boxShiftY": -1, "boxShiftX": 4, "top": 16, "bottom": 8, "left": 24, "right": 21, "nudgeX": 0, "nudgeY": 0},
     33: {"boxShiftY": -1, "boxShiftX": -1, "top": 16, "bottom": 8, "left": 24, "right": 24, "nudgeX": 0, "nudgeY": 0},
     34: {"boxShiftY": -1, "boxShiftX": -4, "top": 16, "bottom": 8, "left": 21, "right": 22, "nudgeX": 0, "nudgeY": 0},
     35: {"boxShiftY": -1, "boxShiftX": -6, "top": 16, "bottom": 8, "left": 21, "right": 22, "nudgeX": 0, "nudgeY": 0},
     36: {"boxShiftY": -1, "boxShiftX": -6, "top": 16, "bottom": 8, "left": 21, "right": 22, "nudgeX": 0, "nudgeY": 0},
     37: {"boxShiftY": -1, "boxShiftX": -9, "top": 16, "bottom": 8, "left": 18, "right": 22, "nudgeX": 0, "nudgeY": 0},
     38: {"boxShiftY": -1, "boxShiftX": -8, "top": 16, "bottom": 8, "left": 19, "right": 22, "nudgeX": 0, "nudgeY": 0},
     39: {"boxShiftY": -1, "boxShiftX": -6, "top": 16, "bottom": 8, "left": 20, "right": 22, "nudgeX": 0, "nudgeY": 0},
     40: {"boxShiftY": -1, "boxShiftX": 7, "top": 16, "bottom": 8, "left": 21, "right": 20, "nudgeX": 0, "nudgeY": 0},
     41: {"boxShiftY": -1, "boxShiftX": 6, "top": 16, "bottom": 8, "left": 19, "right": 21, "nudgeX": 0, "nudgeY": 0},
     42: {"boxShiftY": -1, "boxShiftX": 8, "top": 16, "bottom": 8, "left": 19, "right": 20, "nudgeX": 0, "nudgeY": 0},
     43: {"boxShiftY": -1, "boxShiftX": 8, "top": 16, "bottom": 8, "left": 19, "right": 19, "nudgeX": 0, "nudgeY": 0},
     44: {"boxShiftY": -1, "boxShiftX": 6, "top": 16, "bottom": 8, "left": 20, "right": 20, "nudgeX": 0, "nudgeY": 0},
     45: {"boxShiftY": -1, "boxShiftX": 8, "top": 16, "bottom": 8, "left": 18, "right": 19, "nudgeX": 0, "nudgeY": 0},
     46: {"boxShiftY": -1, "boxShiftX": 8, "top": 16, "bottom": 8, "left": 20, "right": 19, "nudgeX": 0, "nudgeY": 0},
     47: {"boxShiftY": -1, "boxShiftX": 8, "top": 16, "bottom": 8, "left": 18, "right": 19, "nudgeX": 0, "nudgeY": 0},
     48: {"boxShiftY": -1, "boxShiftX": -2, "top": 16, "bottom": 8, "left": 24, "right": 24, "nudgeX": 0, "nudgeY": 0},
     49: {"boxShiftY": -1, "boxShiftX": -2, "top": 16, "bottom": 8, "left": 22, "right": 23, "nudgeX": 0, "nudgeY": 0},
     50: {"boxShiftY": -1, "boxShiftX": -2, "top": 16, "bottom": 8, "left": 21, "right": 22, "nudgeX": 0, "nudgeY": 0},
     51: {"boxShiftY": -1, "boxShiftX": -4, "top": 16, "bottom": 8, "left": 20, "right": 22, "nudgeX": 0, "nudgeY": 0},
     52: {"boxShiftY": -1, "boxShiftX": 5, "top": 14, "bottom": 8, "left": 15, "right": 16, "nudgeX": 0, "nudgeY": 0},
     53: {"boxShiftY": -1, "boxShiftX": 2, "top": 14, "bottom": 8, "left": 16, "right": 15, "nudgeX": 0, "nudgeY": 0},
     54: {"boxShiftY": -1, "boxShiftX": -7, "top": 16, "bottom": 8, "left": 18, "right": 22, "nudgeX": 0, "nudgeY": 0},
     55: {"boxShiftY": -1, "boxShiftX": 5, "top": 14, "bottom": 8, "left": 19, "right": 20, "nudgeX": 0, "nudgeY": 0},
     56: {"boxShiftY": -1, "boxShiftX": 4, "top": 16, "bottom": 8, "left": 21, "right": 21, "nudgeX": 0, "nudgeY": 0},
     57: {"boxShiftY": -1, "boxShiftX": 4, "top": 16, "bottom": 8, "left": 21, "right": 22, "nudgeX": 0, "nudgeY": 0},
     58: {"boxShiftY": -1, "boxShiftX": -1, "top": 14, "bottom": 8, "left": 21, "right": 22, "nudgeX": 0, "nudgeY": 0},
     59: {"boxShiftY": -1, "boxShiftX": 4, "top": 16, "bottom": 8, "left": 21, "right": 21, "nudgeX": 0, "nudgeY": 0},
     60: {"boxShiftY": -1, "boxShiftX": -6, "top": 14, "bottom": 8, "left": 18, "right": 20, "nudgeX": 0, "nudgeY": 0},
     61: {"boxShiftY": -1, "boxShiftX": 2, "top": 16, "bottom": 8, "left": 21, "right": 22, "nudgeX": 0, "nudgeY": 0},
     62: {"boxShiftY": -1, "boxShiftX": 4, "top": 16, "bottom": 8, "left": 21, "right": 22, "nudgeX": 0, "nudgeY": 0},
     63: {"boxShiftY": -1, "boxShiftX": 2, "top": 16, "bottom": 8, "left": 21, "right": 23, "nudgeX": 0, "nudgeY": 0},
     64: {"boxShiftY": -1, "boxShiftX": 2, "top": 24, "bottom": 8, "left": 24, "right": 24, "nudgeX": 0, "nudgeY": 0},
     65: {"boxShiftY": -1, "boxShiftX": 2, "top": 24, "bottom": 8, "left": 24, "right": 24, "nudgeX": 0, "nudgeY": 0},
     66: {"boxShiftY": -1, "boxShiftX": 2, "top": 24, "bottom": 8, "left": 24, "right": 24, "nudgeX": 0, "nudgeY": 0},
     67: {"boxShiftY": -1, "boxShiftX": 2, "top": 24, "bottom": 8, "left": 24, "right": 24, "nudgeX": 0, "nudgeY": 0},
     68: {"boxShiftY": -1, "boxShiftX": 2, "top": 24, "bottom": 8, "left": 24, "right": 24, "nudgeX": 0, "nudgeY": 0},
     69: {"boxShiftY": -1, "boxShiftX": 2, "top": 24, "bottom": 8, "left": 24, "right": 24, "nudgeX": 0, "nudgeY": 0},
     70: {"boxShiftY": -1, "boxShiftX": 1, "top": 24, "bottom": 8, "left": 24, "right": 24, "nudgeX": 0, "nudgeY": 0},
     71: {"boxShiftY": -1, "boxShiftX": 3, "top": 24, "bottom": 8, "left": 24, "right": 24, "nudgeX": 0, "nudgeY": 0},
     72: {"boxShiftY": -1, "boxShiftX": 2, "top": 24, "bottom": 8, "left": 24, "right": 24, "nudgeX": 0, "nudgeY": 0},
     73: {"boxShiftY": -1, "boxShiftX": 4, "top": 24, "bottom": 8, "left": 21, "right": 22, "nudgeX": 0, "nudgeY": 0},
     74: {"boxShiftY": -1, "boxShiftX": 1, "top": 24, "bottom": 8, "left": 24, "right": 24, "nudgeX": 0, "nudgeY": 0},
     75: {"boxShiftY": -1, "boxShiftX": 2, "top": 24, "bottom": 8, "left": 24, "right": 24, "nudgeX": 0, "nudgeY": 0},
     76: {"boxShiftY": -1, "boxShiftX": 0, "top": 24, "bottom": 8, "left": 24, "right": 24, "nudgeX": 0, "nudgeY": 0},
     77: {"boxShiftY": -1, "boxShiftX": 3, "top": 24, "bottom": 8, "left": 21, "right": 22, "nudgeX": 0, "nudgeY": 0},
     78: {"boxShiftY": -1, "boxShiftX": 0, "top": 24, "bottom": 8, "left": 19, "right": 22, "nudgeX": 0, "nudgeY": 0},
     79: {"boxShiftY": -1, "boxShiftX": 0, "top": 24, "bottom": 8, "left": 24, "right": 24, "nudgeX": 0, "nudgeY": 0},
     80: {"boxShiftY": -1, "boxShiftX": -4, "top": 15, "bottom": 8, "left": 22, "right": 24, "nudgeX": 0, "nudgeY": 0},
     81: {"boxShiftY": -1, "boxShiftX": -4, "top": 15, "bottom": 8, "left": 22, "right": 24, "nudgeX": 0, "nudgeY": 0},
     82: {"boxShiftY": -1, "boxShiftX": 0, "top": 15, "bottom": 8, "left": 20, "right": 21, "nudgeX": 0, "nudgeY": 0},
     83: {"boxShiftY": -1, "boxShiftX": -3, "top": 15, "bottom": 8, "left": 24, "right": 24, "nudgeX": 0, "nudgeY": 0},
     84: {"boxShiftY": -1, "boxShiftX": -3, "top": 16, "bottom": 8, "left": 22, "right": 23, "nudgeX": 0, "nudgeY": 0},
     85: {"boxShiftY": -1, "boxShiftX": -6, "top": 15, "bottom": 8, "left": 24, "right": 24, "nudgeX": 0, "nudgeY": 0},
     86: {"boxShiftY": 0, "boxShiftX": 0, "top": 0, "bottom": 0, "left": 0, "right": 0, "nudgeX": 0, "nudgeY": 0},
     87: {"boxShiftY": -1, "boxShiftX": 2, "top": 16, "bottom": 8, "left": 24, "right": 24, "nudgeX": 0, "nudgeY": 0},
     88: {"boxShiftY": -1, "boxShiftX": 1, "top": 16, "bottom": 8, "left": 24, "right": 24, "nudgeX": 0, "nudgeY": 0},
     89: {"boxShiftY": -1, "boxShiftX": 0, "top": 16, "bottom": 8, "left": 23, "right": 24, "nudgeX": 0, "nudgeY": 0},
     90: {"boxShiftY": -1, "boxShiftX": -1, "top": 16, "bottom": 8, "left": 24, "right": 24, "nudgeX": 0, "nudgeY": 0},
     91: {"boxShiftY": -1, "boxShiftX": 2, "top": 15, "bottom": 8, "left": 24, "right": 24, "nudgeX": 0, "nudgeY": 0},
     92: {"boxShiftY": -1, "boxShiftX": 0, "top": 15, "bottom": 8, "left": 24, "right": 24, "nudgeX": 0, "nudgeY": 0},
     93: {"boxShiftY": -1, "boxShiftX": 0, "top": 16, "bottom": 8, "left": 18, "right": 17, "nudgeX": 0, "nudgeY": 0},
     94: {"boxShiftY": -1, "boxShiftX": -1, "top": 16, "bottom": 8, "left": 24, "right": 24, "nudgeX": 0, "nudgeY": 0},
     95: {"boxShiftY": 0, "boxShiftX": 0, "top": 0, "bottom": 0, "left": 0, "right": 0, "nudgeX": 0, "nudgeY": 0},
     96: {"boxShiftY": -1, "boxShiftX": -4, "top": 16, "bottom": 8, "left": 18, "right": 20, "nudgeX": 0, "nudgeY": 0},
     97: {"boxShiftY": -1, "boxShiftX": -3, "top": 16, "bottom": 8, "left": 18, "right": 20, "nudgeX": 0, "nudgeY": 0},
     98: {"boxShiftY": -1, "boxShiftX": -6, "top": 14, "bottom": 8, "left": 17, "right": 22, "nudgeX": 0, "nudgeY": 0},
     99: {"boxShiftY": -1, "boxShiftX": -6, "top": 14, "bottom": 8, "left": 16, "right": 22, "nudgeX": 0, "nudgeY": 0},
    100: {"boxShiftY": -1, "boxShiftX": -6, "top": 14, "bottom": 8, "left": 16, "right": 22, "nudgeX": 0, "nudgeY": 0},
    101: {"boxShiftY": -1, "boxShiftX": -6, "top": 14, "bottom": 8, "left": 17, "right": 22, "nudgeX": 0, "nudgeY": 0},
    102: {"boxShiftY": -1, "boxShiftX": -4, "top": 14, "bottom": 8, "left": 17, "right": 22, "nudgeX": 0, "nudgeY": 0},
    103: {"boxShiftY": -1, "boxShiftX": -8, "top": 14, "bottom": 8, "left": 13, "right": 22, "nudgeX": 0, "nudgeY": 0},
    104: {"boxShiftY": -1, "boxShiftX": -6, "top": 14, "bottom": 8, "left": 17, "right": 22, "nudgeX": 0, "nudgeY": 0},
    105: {"boxShiftY": -1, "boxShiftX": -3, "top": 14, "bottom": 8, "left": 19, "right": 19, "nudgeX": 0, "nudgeY": 0},
    106: {"boxShiftY": -1, "boxShiftX": -6, "top": 14, "bottom": 8, "left": 16, "right": 22, "nudgeX": 0, "nudgeY": 0},
    107: {"boxShiftY": -1, "boxShiftX": -7, "top": 14, "bottom": 8, "left": 16, "right": 22, "nudgeX": 0, "nudgeY": 0},
    108: {"boxShiftY": -1, "boxShiftX": -4, "top": 14, "bottom": 8, "left": 18, "right": 20, "nudgeX": 0, "nudgeY": 0},
    109: {"boxShiftY": -1, "boxShiftX": -8, "top": 14, "bottom": 8, "left": 14, "right": 22, "nudgeX": 0, "nudgeY": 0},
    110: {"boxShiftY": -1, "boxShiftX": -7, "top": 14, "bottom": 8, "left": 12, "right": 12, "nudgeX": 0, "nudgeY": 0},
    111: {"boxShiftY": -1, "boxShiftX": -8, "top": 14, "bottom": 8, "left": 14, "right": 22, "nudgeX": 0, "nudgeY": 0},
    112: {"boxShiftY": -1, "boxShiftX": -4, "top": 16, "bottom": 8, "left": 20, "right": 20, "nudgeX": 0, "nudgeY": 0},
    113: {"boxShiftY": -1, "boxShiftX": -10, "top": 16, "bottom": 8, "left": 17, "right": 20, "nudgeX": 0, "nudgeY": 0},
    114: {"boxShiftY": -1, "boxShiftX": -2, "top": 16, "bottom": 8, "left": 20, "right": 20, "nudgeX": 0, "nudgeY": 0},
    115: {"boxShiftY": -1, "boxShiftX": -5, "top": 16, "bottom": 8, "left": 19, "right": 20, "nudgeX": 0, "nudgeY": 0},
    116: {"boxShiftY": -1, "boxShiftX": -5, "top": 16, "bottom": 8, "left": 20, "right": 21, "nudgeX": 0, "nudgeY": 0},
    117: {"boxShiftY": -1, "boxShiftX": -4, "top": 16, "bottom": 8, "left": 20, "right": 21, "nudgeX": 0, "nudgeY": 0},
    118: {"boxShiftY": -1, "boxShiftX": -4, "top": 16, "bottom": 8, "left": 19, "right": 21, "nudgeX": 0, "nudgeY": 0},
    119: {"boxShiftY": -1, "boxShiftX": -5, "top": 16, "bottom": 8, "left": 20, "right": 21, "nudgeX": 0, "nudgeY": 0},
    120: {"boxShiftY": -1, "boxShiftX": -7, "top": 14, "bottom": 8, "left": 19, "right": 21, "nudgeX": 0, "nudgeY": 0},
    121: {"boxShiftY": -1, "boxShiftX": -10, "top": 14, "bottom": 8, "left": 14, "right": 22, "nudgeX": 0, "nudgeY": 0},
    122: {"boxShiftY": -1, "boxShiftX": -12, "top": 14, "bottom": 8, "left": 13, "right": 22, "nudgeX": 0, "nudgeY": 0},
    123: {"boxShiftY": -1, "boxShiftX": -9, "top": 14, "bottom": 8, "left": 17, "right": 22, "nudgeX": 0, "nudgeY": 0},
    124: {"boxShiftY": -1, "boxShiftX": -10, "top": 14, "bottom": 8, "left": 13, "right": 22, "nudgeX": 0, "nudgeY": 0},
    125: {"boxShiftY": -1, "boxShiftX": -11, "top": 14, "bottom": 8, "left": 13, "right": 22, "nudgeX": 0, "nudgeY": 0},
    126: {"boxShiftY": -1, "boxShiftX": -6, "top": 14, "bottom": 8, "left": 19, "right": 22, "nudgeX": 0, "nudgeY": 0},
    127: {"boxShiftY": -1, "boxShiftX": -5, "top": 14, "bottom": 8, "left": 20, "right": 22, "nudgeX": 0, "nudgeY": 0},
  };


  private static characterConfigs: Record<string, CharacterConfig> = { ...Character.DEFAULT_CHARACTER_CONFIGS };
  private static registeredInstances: Set<Character> = new Set();

  public static loadSavedConfigs() {
    try {
      const saved = localStorage.getItem('RPG_CHARACTER_ALIGNMENTS');
      if (saved) {
        const parsed = JSON.parse(saved);
        Object.entries(parsed).forEach(([k, v]: [string, any]) => {
          if (Character.characterConfigs[k] && v) {
            if (v.origin) Character.characterConfigs[k].origin = { x: v.origin.x, y: v.origin.y };
            if (typeof v.targetHeight === 'number') Character.characterConfigs[k].targetHeight = v.targetHeight;
          }
        });
      }
    } catch (e) {
      console.warn('Failed to load character alignments:', e);
    }
  }

  public static getCharacterConfig(key: string): CharacterConfig {
    if (!Character.characterConfigs[key]) {
      Character.characterConfigs[key] = {
        key,
        name: key,
        origin: { x: 0.5, y: 0.88 },
        targetHeight: 56,
        isHd: key.endsWith('_hd')
      };
    }
    return Character.characterConfigs[key];
  }

  public static setCharacterConfig(key: string, origin: { x: number; y: number }, targetHeight: number, saveToStorage: boolean = true) {
    const config = Character.getCharacterConfig(key);
    config.origin = { x: origin.x, y: origin.y };
    config.targetHeight = targetHeight;

    // Update all live character instances of this key in the game
    Character.registeredInstances.forEach(char => {
      if (char.textureKey === key && char.sprite && char.sprite.active) {
        char.applyConfig(config);
      }
    });

    if (saveToStorage) {
      try {
        localStorage.setItem('RPG_CHARACTER_ALIGNMENTS', JSON.stringify(Character.characterConfigs));
      } catch (e) {
        console.warn('Failed to save character alignments:', e);
      }
    }
  }

  public static getAllCharacterConfigs(): Record<string, CharacterConfig> {
    return Character.characterConfigs;
  }

  public static resetCharacterConfig(key: string) {
    const def = Character.DEFAULT_CHARACTER_CONFIGS[key];
    if (def) {
      Character.setCharacterConfig(key, def.origin, def.targetHeight, true);
    }
  }

  public static resetAllCharacterConfigs() {
    Character.characterConfigs = JSON.parse(JSON.stringify(Character.DEFAULT_CHARACTER_CONFIGS));
    try {
      localStorage.setItem('RPG_CHARACTER_ALIGNMENTS', JSON.stringify(Character.characterConfigs));
    } catch (e) {
      console.warn(e);
    }
    Character.registeredInstances.forEach(char => {
      char.applyConfig();
    });
  }

  public name: string;
  public hp: number;
  public maxHp: number;
  public ap: number;
  public maxAp: number;
  public isoX: number;
  public isoY: number;
  public sprite: Phaser.GameObjects.Sprite;
  public isPlayer: boolean;

  // Archery AP States
  public isAiming: boolean = false;
  public textureKey: string;
  public drawTension: number = 0; // 0 to 100
  public aimTarget: Character | null = null;

  // Direction state (defaults to Southeast 'se' as per GDD)
  public currentDir: string = 'se';

  private scene: Phaser.Scene;
  private map: IsometricMap;

  // Suffix mapping array for frame lookup
  private directions = ['n', 'ne', 'e', 'se', 's', 'sw', 'w', 'nw'];

  constructor(
    scene: Phaser.Scene,
    map: IsometricMap,
    x: number,
    y: number,
    name: string,
    maxHp: number,
    maxAp: number,
    textureKey: string,
    isPlayer: boolean = false
  ) {
    this.scene = scene;
    this.map = map;
    this.isoX = x;
    this.isoY = y;
    this.name = name;
    this.maxHp = maxHp;
    this.hp = maxHp;
    this.maxAp = maxAp;
    this.ap = maxAp;
    this.isPlayer = isPlayer;
    this.textureKey = textureKey;

    Character.loadSavedConfigs();
    Character.registeredInstances.add(this);

    const screenPos = this.map.gridToScreen(this.isoX, this.isoY);

    if (textureKey.endsWith('_hd')) {
      this.sprite = this.scene.add.sprite(screenPos.x, screenPos.y, textureKey);
    } else if (['player', 'monster', 'warden', 'official'].includes(textureKey)) {
      let initialFrame = 67;

      if (textureKey === 'monster') {
        initialFrame = 68; // South idle
        this.currentDir = 's';
      }

      this.sprite = this.scene.add.sprite(screenPos.x, screenPos.y, 'character_sprites', initialFrame);

      if (textureKey === 'monster') {
        this.sprite.setTint(0xef4444); // Red Crawler
      } else if (textureKey === 'warden') {
        this.sprite.setTint(0xeab308); // Gold Warden
      } else if (textureKey === 'official') {
        this.sprite.setTint(0x38bdf8); // Blue Official
      }
    } else {
      this.sprite = this.scene.add.sprite(screenPos.x, screenPos.y, textureKey);
    }

    this.applyConfig();
    this.updateDepth();
  }

  public applyConfig(config?: CharacterConfig) {
    const cfg = config || Character.getCharacterConfig(this.textureKey);
    if (!this.sprite || !this.sprite.active) return;

    if (this.textureKey.endsWith('_hd')) {
      if (this.sprite.height > 0) {
        this.sprite.setScale(cfg.targetHeight / this.sprite.height);
      }
    } else {
      // 88x96 standard frame height in spritesheet
      this.sprite.setScale(cfg.targetHeight / 96);
    }

    this.sprite.setOrigin(cfg.origin.x, cfg.origin.y);
  }

  public destroy() {
    Character.registeredInstances.delete(this);
    if (this.sprite) this.sprite.destroy();
  }

  public setPosition(x: number, y: number) {
    this.isoX = x;
    this.isoY = y;
    const screenPos = this.map.gridToScreen(x, y);
    if (this.sprite) {
      this.sprite.setPosition(screenPos.x, screenPos.y);
      this.updateDepth();
    }
  }

  // Update depth so it sorts relative to tiles and other entities
  public updateDepth() {
    if (this.sprite && this.sprite.active) {
      this.sprite.depth = 1000 + (this.isoX + this.isoY) * 10 + 5;
    }
  }

  // Helper: converts isometric movement delta into 8-directional suffix string
  public calculateDirection(dx: number, dy: number): string {
    // 2:1 Isometric Grid delta to screen compass direction:
    // (+1, 0)  -> Screen (+32, +16) -> South-East ('se')
    // (-1, 0)  -> Screen (-32, -16) -> North-West ('nw')
    // (0, +1)  -> Screen (-32, +16) -> South-West ('sw')
    // (0, -1)  -> Screen (+32, -16) -> North-East ('ne')
    // (+1, +1) -> Screen (0, +32)   -> South ('s')
    // (-1, -1) -> Screen (0, -32)   -> North ('n')
    // (+1, -1) -> Screen (+64, 0)   -> East ('e')
    // (-1, +1) -> Screen (-64, 0)   -> West ('w')
    if (dx > 0 && dy === 0) return 'se';
    if (dx < 0 && dy === 0) return 'nw';
    if (dx === 0 && dy > 0) return 'sw';
    if (dx === 0 && dy < 0) return 'ne';
    if (dx > 0 && dy > 0) return 's';
    if (dx < 0 && dy < 0) return 'n';
    if (dx > 0 && dy < 0) return 'e';
    if (dx < 0 && dy > 0) return 'w';
    return this.currentDir;
  }

  // Rotate character facing angle
  public faceTowards(targetX: number, targetY: number) {
    const dx = targetX - this.isoX;
    const dy = targetY - this.isoY;
    const dir = this.calculateDirection(dx, dy);
    this.currentDir = dir;

    // Single-image HD character textures do not use spritesheet direction frames
    if (this.textureKey.endsWith('_hd')) return;

    // Reset frame to matching idle index in Stand Still row (index starts at 64)
    if (this.sprite && this.sprite.active && this.sprite.anims) {
      const idx = this.directions.indexOf(dir);
      if (idx !== -1) {
        try {
          this.sprite.anims.stop();
          this.sprite.setFrame(64 + idx);
        } catch (e) { }
      }
    }
  }

  // Action: Move to adjacent tile, supporting optional completion callback
  public move(targetX: number, targetY: number, apCost: number = 2, onComplete?: () => void): boolean {
    if (this.hp <= 0 || !this.sprite || !this.sprite.active) return false;

    if (this.ap < apCost) {
      if (this.isPlayer) window.GameAPI.logAction(`Insufficient AP. Need ${apCost} AP to move.`, 'system');
      return false;
    }

    if (!this.map.isWalkable(targetX, targetY)) {
      if (this.isPlayer) window.GameAPI.logAction(`Tile [${targetX}, ${targetY}] is blocked.`, 'system');
      return false;
    }

    // Orient character direction
    const dx = targetX - this.isoX;
    const dy = targetY - this.isoY;
    const dir = this.calculateDirection(dx, dy);
    this.currentDir = dir;

    // Deduct AP
    this.ap -= apCost;
    this.isoX = targetX;
    this.isoY = targetY;

    // Play directional walk animation loop safely
    if (this.sprite && this.sprite.active && this.sprite.anims) {
      try {
        this.sprite.play(`walk_${dir}`, true);
      } catch (e) { }
    }

    // Slide sprite smoothly to target screen position
    const screenPos = this.map.gridToScreen(this.isoX, this.isoY);
    this.scene.tweens.add({
      targets: this.sprite,
      x: screenPos.x,
      y: screenPos.y,
      duration: 250,
      onUpdate: () => this.updateDepth(),
      onComplete: () => {
        this.updateDepth();

        // Return to stand still frame
        if (this.sprite && this.sprite.active && this.sprite.anims) {
          const idx = this.directions.indexOf(this.currentDir);
          if (idx !== -1) {
            try {
              this.sprite.anims.stop();
              this.sprite.setFrame(64 + idx);
            } catch (e) { }
          }
        }

        if (this.isPlayer) {
          window.GameAPI.logAction(`Moved to [${this.isoX}, ${this.isoY}]. Remaining AP: ${this.ap}`, 'action');
        }

        if (onComplete) {
          onComplete();
        }
      }
    });

    return true;
  }

  // Archery Action: Aim
  public aim(target: Character, apCost: number = 2): boolean {
    if (this.ap < apCost) {
      window.GameAPI.logAction(`Insufficient AP to Aim. Need ${apCost} AP.`, 'system');
      return false;
    }

    this.ap -= apCost;
    this.isAiming = true;
    this.aimTarget = target;

    // Turn to face target
    this.faceTowards(target.isoX, target.isoY);

    window.GameAPI.logAction(`${this.name} raises bow and marks target: ${target.name}. (AP Remaining: ${this.ap})`, 'combat');
    return true;
  }

  // Archery Action: Draw (builds tension)
  public drawBow(apCost: number = 3): boolean {
    if (!this.isAiming || !this.aimTarget) {
      window.GameAPI.logAction(`Must establish an Aim target before drawing the bow string.`, 'system');
      return false;
    }

    if (this.ap < apCost) {
      window.GameAPI.logAction(`Insufficient AP to Draw. Need ${apCost} AP.`, 'system');
      return false;
    }

    this.ap -= apCost;
    this.drawTension = Math.min(100, this.drawTension + 50);

    // Play drawing tension frame (Draw/Tension starts at frame 96)
    const idx = this.directions.indexOf(this.currentDir);
    if (idx !== -1) {
      this.sprite.anims.stop();
      this.sprite.setFrame(96 + idx);
    }

    window.GameAPI.logAction(`${this.name} draws the bow string. Tension: ${this.drawTension}%. (AP Remaining: ${this.ap})`, 'combat');
    return true;
  }

  // Archery Action: Release (fires shot)
  public releaseArrow(apCost: number = 3): boolean {
    if (!this.isAiming || !this.aimTarget) {
      window.GameAPI.logAction(`No target locked. Cannot release.`, 'system');
      return false;
    }

    if (this.ap < apCost) {
      window.GameAPI.logAction(`Insufficient AP to Release. Need ${apCost} AP.`, 'system');
      return false;
    }

    this.ap -= apCost;

    const target = this.aimTarget;
    const tension = this.drawTension;

    // Show release pose frame (Release starts at frame 112)
    const idx = this.directions.indexOf(this.currentDir);
    if (idx !== -1) {
      this.sprite.anims.stop();
      this.sprite.setFrame(112 + idx);
    }

    // Wait a brief moment to simulate the arrow release visually
    this.scene.time.delayedCall(200, () => {
      // Calculate hit probability and damage based on draw tension and distance
      const dist = Phaser.Math.Distance.Between(this.isoX, this.isoY, target.isoX, target.isoY);
      const hitChance = Math.max(30, Math.min(95, tension - dist * 5));
      const roll = Math.random() * 100;

      // Spawn projectile visual
      this.spawnArrowVisual(target, roll <= hitChance);

      // Return player back to idle stance frame
      const idleIdx = this.directions.indexOf(this.currentDir);
      if (idleIdx !== -1) {
        this.sprite.setFrame(64 + idleIdx);
      }
    });

    // Reset combat state variables
    this.isAiming = false;
    this.drawTension = 0;
    this.aimTarget = null;

    return true;
  }

  // Projectile animation
  private spawnArrowVisual(target: Character, isHit: boolean) {
    const startPos = this.map.gridToScreen(this.isoX, this.isoY);
    const endPos = this.map.gridToScreen(target.isoX, target.isoY);

    const arrow = this.scene.add.graphics();
    arrow.lineStyle(2, 0xeab308, 1);
    arrow.fillStyle(0xeab308, 1);
    arrow.strokeLineShape(new Phaser.Geom.Line(-10, 0, 10, 0));
    arrow.depth = 1000; // Force draw on top

    arrow.x = startPos.x;
    arrow.y = startPos.y - 12; // Height offset for firing chest level

    const angle = Phaser.Math.Angle.Between(startPos.x, startPos.y, endPos.x, endPos.y);
    arrow.rotation = angle;

    this.scene.tweens.add({
      targets: arrow,
      x: endPos.x,
      y: endPos.y - 12,
      duration: 350,
      onComplete: () => {
        arrow.destroy();
        if (isHit) {
          const dmg = Math.round(15 + Math.random() * 10);
          target.takeDamage(dmg);
          window.GameAPI.logAction(`🎯 SHOT HITS! Fired arrow struck ${target.name} for ${dmg} damage.`, 'combat');
        } else {
          window.GameAPI.logAction(`💨 SHOT MISSES! The arrow sails wide of ${target.name}.`, 'combat');
        }
      }
    });
  }

  private healthBarGraphics?: Phaser.GameObjects.Graphics;

  public takeDamage(amount: number) {
    this.hp = Math.max(0, this.hp - amount);

    // Log hit details and exact remaining HP
    if (this.hp > 0) {
      window.GameAPI.logAction(`💥 ${this.name} takes ${amount} damage! [Remaining HP: ${this.hp}/${this.maxHp}]`, 'combat');
    } else {
      window.GameAPI.logAction(`💥 ${this.name} takes ${amount} damage! Defeated! [0/${this.maxHp} HP]`, 'combat');
    }

    // Spawn floating animated damage text & remaining HP badge
    this.showDamagePopup(amount);
    this.renderHealthBar();

    // Flash hit animation
    this.scene.tweens.add({
      targets: this.sprite,
      alpha: 0.2,
      yoyo: true,
      duration: 75,
      repeat: 2,
      onComplete: () => {
        if (this.sprite && this.sprite.active) this.sprite.alpha = 1;
        if (this.hp <= 0) {
          this.die();
        }
      }
    });
  }

  // Floating damage text popup (-25 HP) and remaining HP overlay badge
  private showDamagePopup(amount: number) {
    const screenPos = this.map.gridToScreen(this.isoX, this.isoY);

    const popup = this.scene.add.container(screenPos.x, screenPos.y - 45);
    popup.depth = 9999;

    // Floating damage number text
    const dmgText = this.scene.add.text(0, -10, `-${amount} HP`, {
      fontFamily: 'system-ui, sans-serif',
      fontSize: '16px',
      fontStyle: 'bold',
      color: '#ef4444',
      stroke: '#000000',
      strokeThickness: 3
    }).setOrigin(0.5);

    // Remaining HP badge text
    const hpText = this.scene.add.text(0, 8, `HP: ${this.hp}/${this.maxHp}`, {
      fontFamily: 'system-ui, sans-serif',
      fontSize: '12px',
      fontStyle: 'bold',
      color: '#f87171',
      stroke: '#000000',
      strokeThickness: 2
    }).setOrigin(0.5);

    popup.add([dmgText, hpText]);

    // Animate upward float and fade out
    this.scene.tweens.add({
      targets: popup,
      y: screenPos.y - 90,
      alpha: 0,
      duration: 1250,
      ease: 'Cubic.easeOut',
      onComplete: () => {
        popup.destroy();
      }
    });
  }

  // Render persistent 2.5D overhead health bar above monster/character
  public renderHealthBar() {
    if (this.hp <= 0 || !this.sprite || !this.sprite.active) {
      if (this.healthBarGraphics) {
        this.healthBarGraphics.destroy();
        this.healthBarGraphics = undefined;
      }
      return;
    }

    if (!this.healthBarGraphics) {
      this.healthBarGraphics = this.scene.add.graphics();
      this.healthBarGraphics.setDepth(9990);
    }

    this.healthBarGraphics.clear();

    // Show health bar if damaged or if non-player monster
    if (this.hp < this.maxHp || !this.isPlayer) {
      const screenPos = this.map.gridToScreen(this.isoX, this.isoY);
      const barWidth = 40;
      const barHeight = 6;
      const x = screenPos.x - barWidth / 2;
      const y = screenPos.y - 52;

      const hpRatio = Math.max(0, this.hp / this.maxHp);

      // Background border and fill
      this.healthBarGraphics.fillStyle(0x000000, 0.85);
      this.healthBarGraphics.fillRect(x - 1, y - 1, barWidth + 2, barHeight + 2);

      // HP Bar Fill (Green -> Yellow -> Red based on HP ratio)
      let fillColor = 0x22c55e; // Green
      if (hpRatio < 0.3) fillColor = 0xef4444; // Red
      else if (hpRatio < 0.6) fillColor = 0xeab308; // Yellow

      this.healthBarGraphics.fillStyle(fillColor, 1);
      this.healthBarGraphics.fillRect(x, y, barWidth * hpRatio, barHeight);
    }
  }

  private die() {
    if (this.healthBarGraphics) {
      this.healthBarGraphics.destroy();
      this.healthBarGraphics = undefined;
    }

    window.GameAPI.logAction(`💀 ${this.name} has fallen.`, 'combat');
    this.scene.tweens.add({
      targets: this.sprite,
      angle: 90,
      alpha: 0,
      duration: 500,
      onComplete: () => {
        this.sprite.destroy();
      }
    });
  }

  public replenishAP() {
    this.ap = this.maxAp;
  }
}
