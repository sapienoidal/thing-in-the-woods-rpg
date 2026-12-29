export function getPorterTemplate(): string {
  return `
  <div class="pt-app">
    <header class="pt-header">
      <div class="pt-title-group">
        <div class="pt-title-row">
          <h1 class="pt-title">PORTER</h1>
          <span id="pt-day-loop" class="pt-loop-pill">Loop #1</span>
          <span id="pt-bank-pill" class="pt-bank-pill" title="Universal career bank balance">💵 Bank: $0.00</span>
          <span id="pt-zones-pill" class="pt-zone-pill">1 / 3 Zones Open</span>
        </div>
        <span id="pt-job-subtitle" class="pt-subtitle">Maple Avenue Morning — Maple Dispatch → Shady Pines Studio</span>
      </div>
      <div class="pt-controls">
        <button type="button" id="pt-bus-travel-btn" class="pt-btn pt-btn-bus" style="display: none;">🚌 Go to Port Mercer</button>
        <button type="button" id="pt-open-jobs" class="pt-btn pt-btn-jobs">📋 Past Runs &amp; Leads</button>
        <div class="pt-weather-group" role="group" aria-label="Weather Mode">
          <button type="button" class="pt-btn active" data-pt-weather="hot">☀️ Hot</button>
          <button type="button" class="pt-btn" data-pt-weather="mild">🌤️ Mild</button>
          <button type="button" class="pt-btn" data-pt-weather="cold">❄️ Cold</button>
        </div>
        <button type="button" id="pt-restart-day" class="pt-btn pt-btn-primary">🔁 Restart (R)</button>
      </div>
    </header>

    <main class="pt-layout">
      <section class="pt-viewport">
        <div id="pt-game-container" class="pt-canvas-frame"></div>

        <!-- Compact Floating Mobile HUD Strip (shown <= 960px so the game gets full-screen space) -->
        <div id="pt-mobile-hud" class="pt-mobile-hud" aria-label="Courier quick status">
          <div class="pt-mob-stats">
            <div class="pt-mob-row-top">
              <strong id="pt-mob-primary" class="pt-mob-primary">0:00.0</strong>
              <span id="pt-mob-objective" class="pt-mob-objective">Maple Avenue Morning</span>
              <span id="pt-mob-viol" class="pt-mob-viol" style="display: none;">🚨</span>
            </div>
            <div class="pt-mob-bars">
              <span class="pt-mob-bar-wrap" title="Health">
                <i class="pt-mob-ico" aria-hidden="true">❤️</i>
                <span class="pt-mob-track"><i id="pt-mob-hp-bar" class="pt-bar-fill health" style="width: 100%;"></i></span>
              </span>
              <span class="pt-mob-bar-wrap" title="Stamina">
                <i class="pt-mob-ico" aria-hidden="true">⚡</i>
                <span class="pt-mob-track"><i id="pt-mob-stam-bar" class="pt-bar-fill stamina" style="width: 100%;"></i></span>
              </span>
              <span id="pt-mob-cond-wrap" class="pt-mob-bar-wrap" title="Parcel Condition">
                <i class="pt-mob-ico" aria-hidden="true">📦</i>
                <span class="pt-mob-track"><i id="pt-mob-cond-bar" class="pt-bar-fill condition" style="width: 100%;"></i></span>
              </span>
            </div>
          </div>
          <div class="pt-mob-actions">
            <button
              type="button"
              id="pt-mob-map-btn"
              class="pt-mob-fab pt-mob-fab-map"
              aria-label="Open neighborhood map and pause game"
              aria-expanded="false"
              aria-controls="pt-sidebar-drawer"
            >
              <span class="pt-mob-map-glyph" aria-hidden="true">🗺️</span>
              <svg id="pt-mob-compass" class="pt-compass-overlay" viewBox="0 0 44 44" aria-hidden="true">
                <circle class="pt-compass-ring" cx="22" cy="22" r="18" />
                <g id="pt-mob-compass-needle" class="pt-compass-needle">
                  <path class="pt-compass-arrow" d="M22 6 L28.5 22 L22 18.5 L15.5 22 Z" />
                  <circle class="pt-compass-pivot" cx="22" cy="22" r="2.4" />
                </g>
              </svg>
            </button>
            <button
              type="button"
              id="pt-mob-drawer-btn"
              class="pt-mob-fab pt-mob-fab-menu"
              aria-label="Open courier HUD panel and pause game"
              aria-expanded="false"
              aria-controls="pt-sidebar-drawer"
            >
              <span aria-hidden="true">☰</span>
            </button>
          </div>
        </div>

        <!-- Floating Indoor NPC Dialogue / Delivery Receipt & Next-Job Overlay -->
        <div id="pt-dialogue-overlay" class="pt-dialogue-overlay" style="display: none;">
          <div class="pt-dialogue-card">
            <div class="pt-dialogue-head">
              <div class="pt-dialogue-speaker-group">
                <strong id="pt-dialogue-speaker">Mina</strong>
                <span id="pt-dialogue-badge" class="pt-rating-badge" style="display: none;"></span>
              </div>
              <span id="pt-dialogue-role" class="pt-dialogue-role">Maple Dispatch Clerk</span>
            </div>
            <p id="pt-dialogue-text" class="pt-dialogue-text"></p>

            <!-- Dialog Tabs (shown when both Delivery Result + What's Next, or Diner Menu + Lunch Jobs apply) -->
            <div id="pt-dialogue-tabs" class="pt-tab-bar pt-dialogue-tabs" role="tablist" style="display: none;">
              <button type="button" class="pt-tab-btn active" data-pt-dialog-tab="result" role="tab" aria-selected="true">
                📦 Delivery Result
              </button>
              <button type="button" class="pt-tab-btn" data-pt-dialog-tab="next" role="tab" aria-selected="false">
                🗺️ What’s Next
              </button>
            </div>

            <div id="pt-dialogue-summary" class="pt-delivery-summary" style="display: none;"></div>
            <div id="pt-dialogue-menu" class="pt-job-offers" style="display: none;"></div>
            <div id="pt-dialogue-offers" class="pt-job-offers" style="display: none;"></div>
            <div id="pt-dialogue-actions" class="pt-dialogue-actions"></div>
          </div>
        </div>

        <!-- Past Runs & Neighborhood Leads Modal -->
        <div id="pt-job-board-overlay" class="pt-job-board-overlay" style="display: none;">
          <div class="pt-job-board-card">
            <div class="pt-job-board-head">
              <div>
                <h3>Past Runs &amp; Neighborhood Leads</h3>
                <p class="pt-job-board-sub">Replay completed runs anytime, or set a Free Roam waypoint to visit an NPC in person for new job details.</p>
              </div>
              <button type="button" id="pt-close-jobs" class="pt-btn">✕ Close</button>
            </div>
            <div id="pt-job-board-list" class="pt-job-board-list"></div>
            <div class="pt-job-board-foot">
              <span id="pt-career-summary" class="pt-career-summary"></span>
              <button type="button" id="pt-reset-career" class="pt-btn-clear" title="Clear all records and restore neighborhood barricades">Reset Universe</button>
            </div>
          </div>
        </div>
      </section>

      <aside id="pt-sidebar-drawer" class="pt-sidebar">
        <div id="pt-drawer-scroller" class="pt-drawer-scroller">
          <div id="pt-drawer-sheet" class="pt-drawer-sheet">
            <!-- Mobile Slide-Out Drawer Header & Controls (hidden on desktop sidebar) -->
            <div class="pt-drawer-mobile-bar">
              <div class="pt-drawer-mobile-title">
                <span class="pt-paused-pill">⏸ Paused</span>
                <strong id="pt-drawer-bank" class="pt-gold">$0.00</strong>
              </div>
              <button
                type="button"
                id="pt-drawer-close"
                class="pt-btn pt-btn-primary pt-drawer-close-btn"
                aria-label="Close panel and resume game"
                autofocus
              >
                ▶ Resume
              </button>
            </div>

            <div class="pt-drawer-mobile-controls">
              <button type="button" id="pt-mob-bus-travel-btn" class="pt-btn pt-btn-bus pt-btn-full" style="display: none;">
                🚌 Use Bus Ticket → Port Mercer
              </button>
              <div class="pt-drawer-mobile-actions">
                <button type="button" id="pt-mob-open-jobs" class="pt-btn pt-btn-jobs">📋 Past Runs</button>
                <button type="button" id="pt-mob-restart" class="pt-btn pt-btn-primary">🔁 Restart</button>
              </div>
              <div class="pt-weather-group pt-drawer-weather" role="group" aria-label="Weather Mode">
                <button type="button" class="pt-btn active" data-pt-weather="hot">☀️ Hot</button>
                <button type="button" class="pt-btn" data-pt-weather="mild">🌤️ Mild</button>
                <button type="button" class="pt-btn" data-pt-weather="cold">❄️ Cold</button>
              </div>
            </div>

            <!-- Sidebar Card 1: Active Delivery / Free Roam Status <-> Neighborhood Map -->
            <div class="pt-card pt-top-card">
          <div class="pt-tab-bar" role="tablist">
            <button type="button" id="pt-top-status-tab" class="pt-tab-btn active" data-pt-top-tab="status" role="tab" aria-selected="true">
              📦 Active Delivery
            </button>
            <button type="button" id="pt-top-map-tab" class="pt-tab-btn pt-tab-map-btn" data-pt-top-tab="map" role="tab" aria-selected="false">
              <span>🗺️ Map</span>
              <svg id="pt-tab-compass" class="pt-tab-compass" viewBox="0 0 20 20" aria-hidden="true">
                <circle class="pt-compass-ring" cx="10" cy="10" r="8.2" />
                <g id="pt-tab-compass-needle" class="pt-compass-needle">
                  <path class="pt-compass-arrow" d="M10 2.5 L13.8 11.2 L10 9.4 L6.2 11.2 Z" />
                </g>
              </svg>
            </button>
          </div>

          <div id="pt-panel-status" class="pt-tab-panel">
            <!-- Active Delivery KPIs (hidden during Free Roam) -->
            <div id="pt-active-kpis" class="pt-kpi-row">
              <div class="pt-kpi">
                <span class="pt-kpi-label">Clock</span>
                <strong id="pt-clock" class="pt-kpi-val">0:00.0</strong>
              </div>
              <div class="pt-kpi">
                <span class="pt-kpi-label">Est. Tip</span>
                <strong id="pt-tip" class="pt-kpi-val pt-gold">$5.50</strong>
              </div>
              <div class="pt-kpi">
                <span class="pt-kpi-label">Crossings</span>
                <strong id="pt-crossings" class="pt-kpi-val">0</strong>
              </div>
            </div>

            <!-- Universal Free-Roam KPIs (shown during Free Roam) -->
            <div id="pt-freeroam-kpis" class="pt-kpi-row" style="display: none;">
              <div class="pt-kpi">
                <span class="pt-kpi-label">Bank</span>
                <strong id="pt-status-bank" class="pt-kpi-val pt-gold">$0.00</strong>
              </div>
              <div class="pt-kpi">
                <span class="pt-kpi-label">Zones</span>
                <strong id="pt-status-zones" class="pt-kpi-val">1 / 3</strong>
              </div>
              <div class="pt-kpi">
                <span class="pt-kpi-label">Leads</span>
                <strong id="pt-status-jobs" class="pt-kpi-val">1 / 5</strong>
              </div>
            </div>

            <div id="pt-goal-block" class="pt-meter-block pt-goal-block">
              <div class="pt-meter-label">
                <span id="pt-goal-title">🚌 Bus Ticket (Ch. 1)</span>
                <strong id="pt-goal-val" class="pt-goal-val">$1.00 / $100</strong>
              </div>
              <div class="pt-bar-track"><div id="pt-goal-bar" class="pt-bar-fill goal" style="width: 1%;"></div></div>
              <button type="button" id="pt-goal-travel-btn" class="pt-btn pt-btn-bus pt-btn-full pt-goal-travel-btn" style="display: none;">
                🚌 Use Bus Ticket → Port Mercer (Ch. 2)
              </button>
            </div>

            <div id="pt-pets-block" class="pt-meter-block pt-pets-block" style="display: none;">
              <div class="pt-meter-label">
                <span>🦎 Toby’s Pets (3F)</span>
                <strong id="pt-pets-val" class="pt-pets-val">35% · Chow: 0</strong>
              </div>
              <div class="pt-bar-track"><div id="pt-pets-bar" class="pt-bar-fill pets" style="width: 35%;"></div></div>
            </div>

            <div class="pt-meter-block">
              <div class="pt-meter-label">
                <span>Health</span>
                <strong id="pt-health-val" class="pt-health-val">100%</strong>
              </div>
              <div class="pt-bar-track"><div id="pt-health-bar" class="pt-bar-fill health" style="width: 100%;"></div></div>
            </div>

            <div class="pt-meter-block">
              <div class="pt-meter-label">
                <span>Stamina</span>
                <span id="pt-exposure-pill" class="pt-exposure-pill indoors">Indoors</span>
              </div>
              <div class="pt-bar-track"><div id="pt-stamina-bar" class="pt-bar-fill stamina" style="width: 100%;"></div></div>
            </div>

            <div id="pt-parcel-block" class="pt-meter-block">
              <div class="pt-meter-label">
                <span>Parcel Condition</span>
                <strong id="pt-condition-val">100%</strong>
              </div>
              <div class="pt-bar-track"><div id="pt-condition-bar" class="pt-bar-fill condition" style="width: 100%;"></div></div>
            </div>

            <div id="pt-fines-row" class="pt-stat-row">
              <span>Traffic Fines</span>
              <strong id="pt-fines" class="pt-fines-val">$0.00</strong>
            </div>
            <div id="pt-lead-row" class="pt-stat-row" style="display: none;">
              <span>Tracked Lead</span>
              <strong id="pt-tracked-lead" class="pt-signal-text">None (Explore freely)</strong>
            </div>
            <div class="pt-stat-row">
              <span>Traffic Status</span>
              <span id="pt-violation-pill" class="pt-violation-pill legal">Legal</span>
            </div>
            <div class="pt-stat-row">
              <span>Weather</span>
              <strong id="pt-weather-label">Hot 88°F (Prefer Shade)</strong>
            </div>
            <div id="pt-signal-row" class="pt-stat-row">
              <span>Next Signal</span>
              <strong id="pt-next-signal" class="pt-signal-text">—</strong>
            </div>
          </div>

          <div id="pt-panel-map" class="pt-tab-panel pt-map-panel" style="display: none;">
            <div class="pt-map-panel-head">
              <span id="pt-minimap-title" title="Neighborhood Map">Neighborhood Map</span>
            </div>
            <div class="pt-map-canvas-wrap">
              <canvas id="pt-minimap-canvas" width="268" height="248"></canvas>
            </div>
            <div class="pt-minimap-legend">
              <span><i class="pt-dot player"></i>You</span>
              <span><i class="pt-dot dest"></i>Target</span>
              <span><i class="pt-dot heal"></i>Heal</span>
              <span><i class="pt-dot barrier"></i>Closed</span>
            </div>
          </div>
        </div>

        <!-- Sidebar Card 2: Best/Worst Records <-> Courier Log -->
        <div class="pt-card pt-bottom-card">
          <div class="pt-tab-bar" role="tablist">
            <button type="button" class="pt-tab-btn active" data-pt-bottom-tab="records" role="tab" aria-selected="true">
              🏆 Records
            </button>
            <button type="button" id="pt-log-tab-btn" class="pt-tab-btn" data-pt-bottom-tab="log" role="tab" aria-selected="false">
              📜 Courier Log
            </button>
          </div>

          <div id="pt-panel-records" class="pt-tab-panel pt-records-panel">
            <div class="pt-card-head">
              <h3 id="pt-records-title">Job Best &amp; Worst</h3>
              <button type="button" id="pt-clear-best" class="pt-btn-clear" title="Clear saved best &amp; worst records for this job" disabled>Clear</button>
            </div>
            <div class="pt-records-table">
              <div class="pt-records-row pt-records-head">
                <span>Metric</span>
                <span>Best</span>
                <span>Worst</span>
              </div>
              <div class="pt-records-row">
                <span>Time</span>
                <strong id="pt-best-time">—</strong>
                <strong id="pt-worst-time" class="pt-worst-val">—</strong>
              </div>
              <div class="pt-records-row">
                <span>Payout</span>
                <strong id="pt-best-payout" class="pt-gold">—</strong>
                <strong id="pt-worst-payout" class="pt-worst-val">—</strong>
              </div>
              <div class="pt-records-row">
                <span>Tip</span>
                <strong id="pt-best-tip" class="pt-gold">—</strong>
                <strong id="pt-worst-tip" class="pt-worst-val">—</strong>
              </div>
              <div class="pt-records-row">
                <span>Fines</span>
                <strong id="pt-best-fines">—</strong>
                <strong id="pt-worst-fines" class="pt-worst-val">—</strong>
              </div>
              <div class="pt-records-row">
                <span>Grade</span>
                <strong id="pt-best-grade" class="pt-grade">—</strong>
                <strong id="pt-worst-grade" class="pt-worst-val">—</strong>
              </div>
            </div>
            <div class="pt-stat-row pt-records-footer">
              <span id="pt-runs-label">Completed Loops</span>
              <strong id="pt-best-runs">0</strong>
            </div>
            <div class="pt-records-actions">
              <button type="button" id="pt-records-past-runs" class="pt-btn pt-btn-jobs pt-btn-full">
                📋 View Past Runs &amp; Leads
              </button>
            </div>
          </div>

          <div id="pt-panel-log" class="pt-tab-panel pt-log-panel" style="display: none;">
            <div id="pt-log" class="pt-log"></div>
          </div>
        </div>
          </div>
        </div>
      </aside>
    </main>

    <footer class="pt-footer">
      <span><kbd>WASD</kbd> / <kbd>Arrows</kbd> Smooth Run</span>
      <span><kbd>Click</kbd> / <kbd>Tap Tile</kbd> Navigate (Tap Self to Stop)</span>
      <span><kbd>Space</kbd> / <kbd>E</kbd> Talk / Pick Up</span>
      <span><kbd>R</kbd> Restart Run</span>
    </footer>
  </div>
  `;
}
