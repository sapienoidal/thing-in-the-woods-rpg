import Phaser from 'phaser';
import { PorterScenarioConfig } from '../config/realms';

export type WeatherMode = 'hot' | 'mild' | 'cold';
export type ExposureZone = 'indoors' | 'shaded' | 'sunny' | 'road';

/**
 * Manages weather mode (Hot / Mild / Cold), sun-vs-shade visual overlays along the street,
 * and stamina drain/recovery rates that reward choosing the optimal side of the street.
 */
export class WeatherShadeSystem {
  private scenario: PorterScenarioConfig;
  private tileSize: number;
  private minRow: number = 0;
  private maxRow: number;
  private weather: WeatherMode;
  private enabled: boolean = true;
  private overlayGraphics: Phaser.GameObjects.Graphics;

  constructor(
    scene: Phaser.Scene,
    scenario: PorterScenarioConfig,
    tileSize: number,
    mapRows: number
  ) {
    this.scenario = scenario;
    this.tileSize = tileSize;
    this.maxRow = mapRows - 1;
    this.weather = scenario.defaultWeather;
    this.overlayGraphics = scene.add.graphics().setDepth(950);
    this.renderOverlay();
  }

  public setScenario(scenario: PorterScenarioConfig) {
    this.scenario = scenario;
    this.renderOverlay();
  }

  public setEnabled(enabled: boolean) {
    this.enabled = enabled;
    this.renderOverlay();
  }

  public setVerticalBounds(minRow: number, maxRow: number) {
    this.minRow = minRow;
    this.maxRow = maxRow;
    this.renderOverlay();
  }

  public getWeather(): WeatherMode {
    return this.weather;
  }

  public setWeather(mode: WeatherMode) {
    this.weather = mode;
    this.renderOverlay();
  }

  public getWeatherLabel(): string {
    switch (this.weather) {
      case 'hot':
        return 'Hot 88°F (Prefer Shade)';
      case 'cold':
        return 'Cold 28°F (Prefer Sun)';
      default:
        return 'Mild 68°F (Balanced)';
    }
  }

  public getExposureAt(gx: number, isIndoors: boolean, isRoad: boolean): ExposureZone {
    if (isIndoors) return 'indoors';
    if (this.scenario.shadedCols.includes(gx)) return 'shaded';
    if (this.scenario.sunnyCols.includes(gx)) return 'sunny';
    if (isRoad) return 'road';
    return gx <= this.scenario.westSidewalkCol ? 'shaded' : 'sunny';
  }

  /**
   * Returns whether the given zone imposes a weather/exposure stamina penalty.
   */
  public isPenaltyZone(zone: ExposureZone): boolean {
    if (zone === 'indoors') return false;
    if (zone === 'road') return true;
    if (this.weather === 'hot' && zone === 'sunny') return true;
    if (this.weather === 'cold' && zone === 'shaded') return true;
    return false;
  }

  /**
   * Returns stamina delta per second (negative = drain, positive = recovery).
   * - Moving ALWAYS drains stamina (base -6.5/s); penalty zones accelerate drain significantly.
   * - Standing still replenishes stamina; penalty zones sharply slow recovery.
   */
  public getStaminaRatePerSec(
    zone: ExposureZone,
    isMoving: boolean,
    isCrackedSidewalk: boolean = false,
    smogIntensity: number = 0
  ): number {
    // Toxic factory vapor clouds drain stamina heavily even when standing still!
    const smogPenalty = smogIntensity > 0.12 ? -(isMoving ? 10.5 : 13.5) * smogIntensity : 0;

    if (isMoving) {
      if (zone === 'indoors') return -5.0; // Carrying parcel indoors still costs movement effort

      // Cracked/broken Port Mercer sidewalks cost extra footing stamina!
      const roughPenalty = isCrackedSidewalk ? -4.5 : 0;

      if (this.weather === 'hot') {
        if (zone === 'sunny') return -15.5 + roughPenalty + smogPenalty;
        if (zone === 'road') return -12.5 + smogPenalty;
        return -6.5 + roughPenalty + smogPenalty;
      }

      if (this.weather === 'cold') {
        if (zone === 'shaded') return -15.5 + roughPenalty + smogPenalty;
        if (zone === 'road') return -12.0 + smogPenalty;
        return -6.5 + roughPenalty + smogPenalty;
      }

      // Mild day
      if (zone === 'road') return -9.5 + smogPenalty;
      return -6.5 + roughPenalty + smogPenalty;
    }

    // Standing still: replenish stamina (slowed sharply in penalty zones, reversed inside heavy smog!)
    if (zone === 'indoors') return 14.0;

    if (this.weather === 'hot') {
      if (zone === 'sunny') return 2.5 + smogPenalty;
      if (zone === 'road') return 1.5 + smogPenalty;
      return 10.5 + smogPenalty;
    }

    if (this.weather === 'cold') {
      if (zone === 'shaded') return 2.5 + smogPenalty;
      if (zone === 'road') return 1.5 + smogPenalty;
      return 10.5 + smogPenalty;
    }

    // Mild day
    if (zone === 'road') return 3.0 + smogPenalty;
    return 10.5 + smogPenalty;
  }

  private renderOverlay() {
    this.overlayGraphics.clear();
    if (!this.enabled) return;
    const s = this.tileSize;
    const topY = this.minRow * s;
    const totalH = (this.maxRow - this.minRow + 1) * s;
    const wCol = this.scenario.westSidewalkCol;
    const eCol = this.scenario.eastSidewalkCol;

    // West Sidewalk & Building Shadow Strip
    const shadeAlpha = this.weather === 'hot' ? 0.24 : this.weather === 'cold' ? 0.28 : 0.16;
    this.overlayGraphics.fillStyle(0x1e293b, shadeAlpha);
    this.overlayGraphics.fillRect(wCol * s, topY, s + 10, totalH);

    // Subtle cool edge highlight on shaded sidewalk
    this.overlayGraphics.lineStyle(2, 0x38bdf8, 0.28);
    this.overlayGraphics.lineBetween(wCol * s + 1, topY, wCol * s + 1, topY + totalH);

    // East Sidewalk Warm Sunlight Strip
    const sunAlpha = this.weather === 'hot' ? 0.16 : this.weather === 'cold' ? 0.14 : 0.08;
    this.overlayGraphics.fillStyle(0xfef08a, sunAlpha);
    this.overlayGraphics.fillRect(eCol * s - 6, topY, s + 6, totalH);

    this.overlayGraphics.lineStyle(2, 0xfbbf24, 0.3);
    this.overlayGraphics.lineBetween((eCol + 1) * s - 1, topY, (eCol + 1) * s - 1, topY + totalH);
  }
}
