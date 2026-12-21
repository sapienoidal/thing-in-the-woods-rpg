export function getPorterTemplate(): string {
  return `
  <div class="pt-app">
    <header class="pt-header">
      <div class="pt-title-group">
        <div class="pt-title-row">
          <h1 class="pt-title">PORTER</h1>
          <span id="pt-day-loop" class="pt-loop-pill">Day Loop #1</span>
        </div>
        <span class="pt-subtitle">Scenario 1: Maple Avenue Morning — Sunny Lobby → Shady Pines Studio</span>
      </div>
      <div class="pt-controls">
        <div class="pt-weather-group" role="group" aria-label="Weather Mode">
          <button type="button" class="pt-btn active" data-pt-weather="hot">☀️ Hot</button>
          <button type="button" class="pt-btn" data-pt-weather="mild">🌤️ Mild</button>
          <button type="button" class="pt-btn" data-pt-weather="cold">❄️ Cold</button>
        </div>
        <button type="button" id="pt-restart-day" class="pt-btn pt-btn-primary">🔁 Restart Day (R)</button>
      </div>
    </header>

    <main class="pt-layout">
      <section class="pt-viewport">
        <div id="pt-game-container" class="pt-canvas-frame"></div>

        <!-- Floating Indoor NPC Dialogue / Run Result Overlay -->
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
            <div id="pt-dialogue-summary" class="pt-delivery-summary" style="display: none;"></div>
            <div id="pt-dialogue-actions" class="pt-dialogue-actions"></div>
          </div>
        </div>
      </section>

      <aside class="pt-sidebar">
        <div class="pt-card">
          <h3>Active Delivery</h3>
          <div class="pt-kpi-row">
            <div class="pt-kpi">
              <span class="pt-kpi-label">Clock</span>
              <strong id="pt-clock" class="pt-kpi-val">0:00.0</strong>
            </div>
            <div class="pt-kpi">
              <span class="pt-kpi-label">Est. Tip</span>
              <strong id="pt-tip" class="pt-kpi-val pt-gold">$12.00</strong>
            </div>
            <div class="pt-kpi">
              <span class="pt-kpi-label">Crossings</span>
              <strong id="pt-crossings" class="pt-kpi-val">0</strong>
            </div>
          </div>

          <div class="pt-meter-block">
            <div class="pt-meter-label">
              <span>Stamina</span>
              <span id="pt-exposure-pill" class="pt-exposure-pill indoors">Indoors</span>
            </div>
            <div class="pt-bar-track"><div id="pt-stamina-bar" class="pt-bar-fill stamina" style="width: 100%;"></div></div>
          </div>

          <div class="pt-meter-block">
            <div class="pt-meter-label">
              <span>Parcel Condition</span>
              <strong id="pt-condition-val">100%</strong>
            </div>
            <div class="pt-bar-track"><div id="pt-condition-bar" class="pt-bar-fill condition" style="width: 100%;"></div></div>
          </div>

          <div class="pt-stat-row">
            <span>Traffic Fines</span>
            <strong id="pt-fines" class="pt-fines-val">$0.00</strong>
          </div>
          <div class="pt-stat-row">
            <span>Traffic Status</span>
            <span id="pt-violation-pill" class="pt-violation-pill legal">Legal</span>
          </div>
          <div class="pt-stat-row">
            <span>Weather</span>
            <strong id="pt-weather-label">Hot 88°F (Prefer Shade)</strong>
          </div>
          <div class="pt-stat-row">
            <span>Next Signal</span>
            <strong id="pt-next-signal" class="pt-signal-text">—</strong>
          </div>
        </div>

        <div class="pt-card">
          <div class="pt-card-head">
            <h3>Groundhog Day Personal Best</h3>
            <button type="button" id="pt-clear-best" class="pt-btn-clear" title="Clear saved personal best &amp; worst scores" disabled>Clear</button>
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
          <div class="pt-stat-row pt-records-footer"><span>Completed Loops</span><strong id="pt-best-runs">0</strong></div>
        </div>

        <div class="pt-card pt-log-card">
          <h3>Courier Log</h3>
          <div id="pt-log" class="pt-log"></div>
        </div>
      </aside>
    </main>

    <footer class="pt-footer">
      <span><kbd>WASD</kbd> / <kbd>Arrows</kbd> Smooth Run</span>
      <span><kbd>Space</kbd> / <kbd>E</kbd> Talk / Pick Up</span>
      <span><kbd>R</kbd> Restart Day Loop</span>
      <span>Tip: Cross East → West once at a red light to reach the Shaded West Side!</span>
    </footer>
  </div>
  `;
}
