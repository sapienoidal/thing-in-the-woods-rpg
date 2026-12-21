export function getSunkenKeepTemplate(): string {
  return `
  <div class="sk-app">
    <header class="sk-header">
      <div class="sk-title-group">
        <h1 class="sk-title">SUNKEN KEEP</h1>
        <span class="sk-subtitle">2D Orthographic Grid • Shared Semantic Tile & Realm Engine</span>
      </div>
      <div class="sk-controls">
        <button type="button" class="sk-btn active" data-sk-realm="keep-realm">🏰 Keep Courtyard</button>
        <button type="button" class="sk-btn" data-sk-realm="crypt-realm">🕯️ Sunken Crypt</button>
        <button type="button" id="sk-toggle-grid" class="sk-btn sk-btn-secondary">📐 2D Grid: ON</button>
      </div>
    </header>

    <main class="sk-layout">
      <section class="sk-viewport">
        <div id="sk-game-container" class="sk-canvas-frame"></div>
      </section>

      <aside class="sk-sidebar">
        <div class="sk-card">
          <h3>Active Grid Telemetry</h3>
          <div class="sk-stat-row"><span>Projection</span><strong class="sk-accent">Orthographic 2D (48×48px)</strong></div>
          <div class="sk-stat-row"><span>Active Realm</span><strong id="sk-realm-name">Outer Keep Courtyard</strong></div>
          <div class="sk-stat-row"><span>Player Tile</span><strong id="sk-player-pos">[7, 1]</strong></div>
          <div class="sk-stat-row"><span>Relics Found</span><strong id="sk-relics">0 / 6</strong></div>
          <div class="sk-stat-row"><span>Cursor</span><strong id="sk-hover">Hover any cell</strong></div>
        </div>

        <div class="sk-card">
          <h3>Shared Systems Active Here</h3>
          <ul class="sk-feature-list">
            <li><strong>.segment.txt Authoring:</strong> Same 3-char semantic grammar (<code>|k1</code>, <code>#k1</code>, <code>_k1</code>, <code>+k1</code>, <code>~xx</code>, <code>*p1</code>).</li>
            <li><strong>Modular Roof Cutaway:</strong> Walk through any wooden doorway (<code>+k1</code> / <code>+v1</code>) to fade the roof.</li>
            <li><strong>Infinite Frustum Streaming:</strong> Zero-GC sprite pooling + procedural biome fill outside authored bounds.</li>
            <li><strong>BFS Pathfinding & Portals:</strong> Click any walkable tile or step onto the glowing portal to travel between realms.</li>
          </ul>
        </div>

        <div class="sk-card sk-log-card">
          <h3>Expedition Log</h3>
          <div id="sk-log" class="sk-log"></div>
        </div>
      </aside>
    </main>

    <footer class="sk-footer">
      <span><kbd>Left-Click</kbd> Pathfind / Open Adjacent Chest</span>
      <span><kbd>WASD</kbd> or <kbd>Arrow Keys</kbd> Step on 2D Grid</span>
      <span><kbd>Step on Portal</kbd> Travel Between Realms</span>
    </footer>
  </div>
  `;
}

