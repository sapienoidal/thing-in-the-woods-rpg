import {
  PORTER_LOCATIONS,
  PORTER_ZONES,
  PorterJobConfig,
  PorterLocationConfig,
  PorterLocationId,
  PorterZoneId
} from '../config/realms';
import { MinimapCellKind, MinimapDynamicSnapshot, MinimapTerrainSnapshot } from '../scenes/GameScene';

const CELL_COLORS: Record<MinimapCellKind, string> = {
  lawn: '#1f3b28',
  tree: '#142a1c',
  sidewalk: '#6e737b',
  cracked: '#92400e',
  road: '#232833',
  crosswalk: '#94a3b8',
  barricade: '#f97316',
  building: '#475569',
  door: '#38bdf8',
  water: '#0f766e'
};

/**
 * Lightweight Canvas 2D minimap for Porter.
 * Renders the currently unlocked neighborhood, live courier/signal positions,
 * active delivery beacons, and interactive route previews for offered or past jobs
 * (including highlighting newly unlocked expansion zones).
 */
export class PorterMinimapRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D | null;
  private terrain: MinimapTerrainSnapshot | null = null;
  private dynamic: MinimapDynamicSnapshot | null = null;
  private previewJob: PorterJobConfig | null = null;
  private previewLocationId: PorterLocationId | null = null;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
  }

  public setTerrain(terrain: MinimapTerrainSnapshot) {
    this.terrain = terrain;
    this.render();
  }

  public setDynamic(dynamic: MinimapDynamicSnapshot) {
    this.dynamic = dynamic;
    this.render();
  }

  public setPreviewJob(job: PorterJobConfig | null) {
    if (this.previewJob?.id === job?.id && !this.previewLocationId) return;
    this.previewJob = job;
    this.previewLocationId = null;
    this.render();
  }

  public setPreviewLocation(locationId: PorterLocationId | null) {
    if (this.previewLocationId === locationId && !this.previewJob) return;
    this.previewLocationId = locationId;
    this.previewJob = null;
    this.render();
  }

  public render() {
    const ctx = this.ctx;
    const terrain = this.terrain;
    if (!ctx || !terrain) return;

    const w = this.canvas.width;
    const h = this.canvas.height;
    ctx.clearRect(0, 0, w, h);

    // Background
    ctx.fillStyle = '#0c1512';
    ctx.fillRect(0, 0, w, h);

    // Compute visible grid window per active realm
    const unlocked = new Set<PorterZoneId>(terrain.unlockedZones);
    const realmId = terrain.currentRealmId;
    const isMaple = realmId === 'maple-avenue-realm';
    const isPortMercer = realmId === 'port-mercer-realm';
    const isMidtown = realmId === 'metro-midtown-realm';
    const isTourCircuit = realmId === 'food-truck-circuit-realm';
    const isStreetRealm = isMaple || isPortMercer || isMidtown || isTourCircuit;

    let viewMinX: number;
    let viewMaxX: number;
    let viewMinY: number;
    let viewMaxY: number;

    if (isMaple) {
      viewMinX = unlocked.has('zone_west_birch') ? -1 : 3;
      viewMaxX = unlocked.has('zone_east_elm') || unlocked.has('zone_north_grand') ? 27 : 21;
      viewMinY = unlocked.has('zone_north_grand') ? -20 : 3;
      viewMaxY = 39;
    } else if (isPortMercer) {
      viewMinX = -7;
      viewMaxX = 32;
      viewMinY = 2;
      viewMaxY = 33;
    } else if (isMidtown) {
      viewMinX = 2;
      viewMaxX = 31;
      viewMinY = 2;
      viewMaxY = 43;
    } else if (isTourCircuit) {
      viewMinX = 2;
      viewMaxX = 53;
      viewMinY = 2;
      viewMaxY = 39;
    } else {
      viewMinX = terrain.bounds.minX;
      viewMaxX = terrain.bounds.maxX;
      viewMinY = terrain.bounds.minY;
      viewMaxY = terrain.bounds.maxY;
    }

    const previewNewZones: PorterZoneId[] = [];
    if (isMaple && this.previewJob) {
      for (const z of this.previewJob.requiredZones) {
        if (!unlocked.has(z)) {
          previewNewZones.push(z);
          const rect = PORTER_ZONES[z].highlightRect;
          viewMinX = Math.min(viewMinX, rect.minX - 1);
          viewMaxX = Math.max(viewMaxX, rect.maxX + 1);
          viewMinY = Math.min(viewMinY, rect.minY - 1);
          viewMaxY = Math.max(viewMaxY, rect.maxY + 1);
        }
      }
    } else if (isMaple && this.previewLocationId) {
      const loc = PORTER_LOCATIONS[this.previewLocationId];
      if (loc.requiredZone && !unlocked.has(loc.requiredZone)) {
        previewNewZones.push(loc.requiredZone);
        const rect = PORTER_ZONES[loc.requiredZone].highlightRect;
        viewMinX = Math.min(viewMinX, rect.minX - 1);
        viewMaxX = Math.max(viewMaxX, rect.maxX + 1);
        viewMinY = Math.min(viewMinY, rect.minY - 1);
        viewMaxY = Math.max(viewMaxY, rect.maxY + 1);
      }
    }

    const cols = viewMaxX - viewMinX + 1;
    const rows = viewMaxY - viewMinY + 1;
    const pad = 8;
    const scale = Math.min((w - pad * 2) / cols, (h - pad * 2) / rows);
    const offsetX = (w - cols * scale) / 2;
    const offsetY = (h - rows * scale) / 2;

    const toPxX = (gx: number) => offsetX + (gx - viewMinX) * scale;
    const toPxY = (gy: number) => offsetY + (gy - viewMinY) * scale;

    // 1. Render unlocked terrain cells
    const b = terrain.bounds;
    for (let gy = viewMinY; gy <= viewMaxY; gy++) {
      const rowIdx = gy - b.minY;
      const row = terrain.cells[rowIdx];
      for (let gx = viewMinX; gx <= viewMaxX; gx++) {
        const colIdx = gx - b.minX;
        const kind: MinimapCellKind = row && colIdx >= 0 && colIdx < row.length ? row[colIdx] : 'tree';
        ctx.fillStyle = CELL_COLORS[kind];
        ctx.fillRect(toPxX(gx), toPxY(gy), Math.ceil(scale), Math.ceil(scale));
      }
    }

    // 2. Subtle sun vs shade sidewalk strips along main avenue (outdoor street realms only)
    if (isStreetRealm) {
      const shadeCol = isMidtown ? 14 : 11;
      const sunCol = isMidtown ? 19 : 14;
      ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
      ctx.fillRect(toPxX(shadeCol), toPxY(viewMinY), scale, rows * scale);
      ctx.fillStyle = 'rgba(251, 191, 36, 0.18)';
      ctx.fillRect(toPxX(sunCol), toPxY(viewMinY), scale, rows * scale);
    }

    // 2b. Port Mercer East Factory Smog Belt haze & West Junkyard tint on minimap
    if (isPortMercer) {
      ctx.fillStyle = 'rgba(132, 204, 22, 0.14)';
      ctx.fillRect(toPxX(22), toPxY(4), 10 * scale, 27 * scale);
      ctx.fillStyle = 'rgba(234, 88, 12, 0.08)';
      ctx.fillRect(toPxX(-6), toPxY(4), 10 * scale, 27 * scale);
    }

    // 2c. Metro Midtown Subway Concourse corner entrances
    if (isMidtown) {
      for (const [sx, sy] of [
        [13, 11],
        [20, 11],
        [13, 37],
        [20, 37]
      ]) {
        this.drawPin(ctx, toPxX(sx + 0.5), toPxY(sy + 0.5), '#eab308', 'M');
      }
    }

    // 3. Highlight newly unlocking expansion zones when previewing a job
    for (const z of previewNewZones) {
      const r = PORTER_ZONES[z].highlightRect;
      const rx = toPxX(r.minX);
      const ry = toPxY(r.minY);
      const rw = (r.maxX - r.minX + 1) * scale;
      const rh = (r.maxY - r.minY + 1) * scale;

      ctx.fillStyle = 'rgba(16, 185, 129, 0.22)';
      ctx.fillRect(rx, ry, rw, rh);
      ctx.save();
      ctx.setLineDash([4, 3]);
      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(rx + 0.5, ry + 0.5, rw - 1, rh - 1);
      ctx.restore();

      ctx.font = 'bold 8px Outfit, sans-serif';
      ctx.fillStyle = '#6ee7b7';
      ctx.textAlign = 'center';
      ctx.fillText('NEW ZONE', rx + rw / 2, Math.max(10, ry - 3));
    }

    // 4. Named courier buildings (unlocked + any previewed origin/dest/lead)
    const previewLocIds = new Set<PorterLocationId>(
      this.previewJob
        ? [this.previewJob.originLocationId, this.previewJob.destinationLocationId]
        : this.previewLocationId
        ? [this.previewLocationId]
        : []
    );

    const drawLocation = (loc: PorterLocationConfig, isPreviewed: boolean) => {
      const isUnlocked = !loc.requiredZone || unlocked.has(loc.requiredZone);
      if (!isUnlocked && !isPreviewed) return;

      const r = loc.buildingRect;
      const rx = toPxX(r.minX);
      const ry = toPxY(r.minY);
      const rw = (r.maxX - r.minX + 1) * scale;
      const rh = (r.maxY - r.minY + 1) * scale;

      ctx.fillStyle = loc.markerColor;
      ctx.globalAlpha = isUnlocked ? 0.34 : 0.24;
      ctx.fillRect(rx, ry, rw, rh);
      ctx.globalAlpha = 1;

      ctx.strokeStyle = loc.markerColor;
      ctx.lineWidth = isPreviewed ? 1.8 : 1.1;
      ctx.strokeRect(rx + 0.5, ry + 0.5, rw - 1, rh - 1);

      ctx.font = 'bold 8px Outfit, sans-serif';
      ctx.fillStyle = '#f8fafc';
      ctx.textAlign = 'center';
      ctx.fillText(loc.shortLabel, rx + rw / 2, ry + rh / 2 + 2.5, Math.max(12, rw - 2));
    };

    // Deduplicate multi-suite office buildings so Metro Tower draws once cleanly (filter to active realm)
    const drawnGroups = new Set<string>();
    const allLocs = Object.values(PORTER_LOCATIONS).filter(
      loc => (loc.realmId ?? 'maple-avenue-realm') === realmId
    );
    for (const loc of allLocs) {
      if (loc.buildingGroup) {
        if (drawnGroups.has(loc.buildingGroup)) continue;
        drawnGroups.add(loc.buildingGroup);
        const groupPreviewed = allLocs.some(
          l => l.buildingGroup === loc.buildingGroup && previewLocIds.has(l.id)
        );
        drawLocation(loc, groupPreviewed);
      } else {
        drawLocation(loc, previewLocIds.has(loc.id));
      }
    }

    // 5. Live intersection signal dots
    if (this.dynamic) {
      for (const sig of this.dynamic.signals) {
        const sx = toPxX(sig.x);
        const sy = toPxY(sig.y);
        ctx.fillStyle = sig.broken
          ? '#f59e0b'
          : sig.nsColor === 'GREEN'
          ? '#22c55e'
          : sig.nsColor === 'YELLOW'
          ? '#f59e0b'
          : '#ef4444';
        ctx.beginPath();
        ctx.arc(sx, sy, 2.3, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 6. Preview route overlay (takes visual precedence when hovering a job offer / board card in same realm)
    if (this.previewJob) {
      const orig = PORTER_LOCATIONS[this.previewJob.originLocationId];
      const dest = PORTER_LOCATIONS[this.previewJob.destinationLocationId];
      if ((orig.realmId ?? 'maple-avenue-realm') !== realmId) return;
      const origPt = orig.entrancePos ?? orig.npcPos;
      const destPt = dest.entrancePos ?? dest.npcPos;
      const ox = toPxX(origPt.x + 0.5);
      const oy = toPxY(origPt.y + 0.5);
      const dx = toPxX(destPt.x + 0.5);
      const dy = toPxY(destPt.y + 0.5);

      ctx.save();
      ctx.setLineDash([4, 3]);
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(ox, oy);
      ctx.lineTo(dx, dy);
      ctx.stroke();
      ctx.restore();

      // Arrowhead near destination
      const ang = Math.atan2(dy - oy, dx - ox);
      const headLen = 7;
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.moveTo(dx - Math.cos(ang) * 5, dy - Math.sin(ang) * 5);
      ctx.lineTo(dx - Math.cos(ang - 0.45) * (5 + headLen), dy - Math.sin(ang - 0.45) * (5 + headLen));
      ctx.lineTo(dx - Math.cos(ang + 0.45) * (5 + headLen), dy - Math.sin(ang + 0.45) * (5 + headLen));
      ctx.closePath();
      ctx.fill();

      this.drawPin(ctx, ox, oy, '#f59e0b', 'A');
      this.drawPin(ctx, dx, dy, '#38bdf8', 'B');
      return;
    }

    // 6b. NPC Lead location preview (when hovering a Hot Tip pointing to another NPC in same realm)
    if (this.previewLocationId) {
      const targetLoc = PORTER_LOCATIONS[this.previewLocationId];
      if ((targetLoc.realmId ?? 'maple-avenue-realm') !== realmId) return;
      const tx = toPxX(targetLoc.npcPos.x + 0.5);
      const ty = toPxY(targetLoc.npcPos.y + 0.5);

      if (this.dynamic) {
        const px = toPxX(this.dynamic.playerGrid.x);
        const py = toPxY(this.dynamic.playerGrid.y);
        ctx.save();
        ctx.setLineDash([4, 3]);
        ctx.strokeStyle = '#34d399';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(tx, ty);
        ctx.stroke();
        ctx.restore();

        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(px, py, 4.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(px, py, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }

      this.drawPin(ctx, tx, ty, '#34d399', '?');
      return;
    }

    // 7. Live gameplay overlay: active click-to-move waypoints, pickup/drop-off/free-roam beacons, player dot
    if (this.dynamic) {
      const dyn = this.dynamic;

      // Active navigation path
      if (dyn.waypoints.length > 0) {
        ctx.save();
        ctx.setLineDash([3, 2]);
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.75)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(toPxX(dyn.playerGrid.x), toPxY(dyn.playerGrid.y));
        for (const wp of dyn.waypoints) {
          ctx.lineTo(toPxX(wp.x), toPxY(wp.y));
        }
        ctx.stroke();
        ctx.restore();
      }

      // Objective guide line & destination / NPC pins
      if (dyn.phase === 'awaiting_pickup') {
        this.drawPin(ctx, toPxX(dyn.pickupPos.x + 0.5), toPxY(dyn.pickupPos.y + 0.5), '#f59e0b', 'P');
      } else if (dyn.phase === 'in_transit') {
        const px = toPxX(dyn.playerGrid.x);
        const py = toPxY(dyn.playerGrid.y);
        const gx = toPxX(dyn.dropoffPos.x + 0.5);
        const gy = toPxY(dyn.dropoffPos.y + 0.5);

        ctx.save();
        ctx.setLineDash([2, 3]);
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(gx, gy);
        ctx.stroke();
        ctx.restore();

        this.drawPin(ctx, gx, gy, '#38bdf8', 'D');
      } else if (dyn.phase === 'free_roam') {
        if (dyn.trackedLeadPos) {
          const px = toPxX(dyn.playerGrid.x);
          const py = toPxY(dyn.playerGrid.y);
          const lx = toPxX(dyn.trackedLeadPos.x + 0.5);
          const ly = toPxY(dyn.trackedLeadPos.y + 0.5);
          ctx.save();
          ctx.setLineDash([3, 3]);
          ctx.strokeStyle = 'rgba(52, 211, 153, 0.75)';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(lx, ly);
          ctx.stroke();
          ctx.restore();
        }
        for (const npc of dyn.availableNpcPins) {
          const nx = toPxX(npc.x + 0.5);
          const ny = toPxY(npc.y + 0.5);
          this.drawPin(ctx, nx, ny, npc.isTrackedLead ? '#34d399' : '#f59e0b', npc.isTrackedLead ? '?' : '!');
        }
      }

      // Healing counter pins whenever the courier is injured (Diner best value + Bakery pastry counter if open)
      for (const hpPin of dyn.foodCounterHealPins) {
        this.drawPin(
          ctx,
          toPxX(hpPin.x + 0.5),
          toPxY(hpPin.y + 0.5),
          hpPin.isPrimaryDiner ? '#ef4444' : '#f59e0b',
          '+'
        );
      }

      // Live moving pin for Margo's Traveling Food Cart / Vera's Subway Cart!
      if (dyn.foodCartPos) {
        this.drawPin(
          ctx,
          toPxX(dyn.foodCartPos.x),
          toPxY(dyn.foodCartPos.y),
          '#14b8a6',
          'C'
        );
      }

      // Live touring pin for Toby's Refurbished Food Truck in Chapter 4!
      if (dyn.foodTruckPos) {
        const tx = toPxX(dyn.foodTruckPos.x + 0.5);
        const ty = toPxY(dyn.foodTruckPos.y + 0.5);
        if (!dyn.foodTruckPos.parked) {
          const wx = toPxX(dyn.foodTruckPos.windowGrid.x + 0.5);
          const wy = toPxY(dyn.foodTruckPos.windowGrid.y + 0.5);
          ctx.save();
          ctx.setLineDash([2, 2]);
          ctx.strokeStyle = 'rgba(251, 191, 36, 0.78)';
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.moveTo(tx, ty);
          ctx.lineTo(wx, wy);
          ctx.stroke();
          ctx.restore();
        }
        this.drawPin(ctx, tx, ty, dyn.foodTruckPos.parked ? '#ef4444' : '#f59e0b', 'T');
      }

      // Highlight Cedar Street Bus Depot once the player has earned $100 for the Port Mercer ticket
      if (dyn.busTicketReadyPin) {
        this.drawPin(
          ctx,
          toPxX(dyn.busTicketReadyPin.x + 0.5),
          toPxY(dyn.busTicketReadyPin.y + 0.5),
          '#c084fc',
          '$'
        );
      }

      // Player marker
      const px = toPxX(dyn.playerGrid.x);
      const py = toPxY(dyn.playerGrid.y);
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(px, py, 4.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(px, py, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private drawPin(ctx: CanvasRenderingContext2D, x: number, y: number, color: string, letter: string) {
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(x, y, 6.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, 4.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = 'bold 7.5px Outfit, sans-serif';
    ctx.fillStyle = '#020617';
    ctx.textAlign = 'center';
    ctx.fillText(letter, x, y + 2.6);
  }
}
