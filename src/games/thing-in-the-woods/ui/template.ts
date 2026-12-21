export function getThingInTheWoodsTemplate(): string {
  return `
  <div id="app" class="titw-app">
    <!-- Header -->
    <header class="game-header">
      <div class="header-left">
        <h1 class="logo">THING IN THE WOODS</h1>
        <div class="subtitle">Agent of the Deep Deity</div>
      </div>
      <!-- World Region Navigation -->
      <nav class="region-nav">
        <span class="region-label">Area:</span>
        <button class="region-btn active" data-region="village" title="Medieval Village Square">🏰 Village</button>
        <span class="region-arrow">➔</span>
        <button class="region-btn" data-region="forest-edge" title="Forest Edge Boundary">🌲 Forest Edge</button>
        <span class="region-arrow">➔</span>
        <button class="region-btn" data-region="deep-forest" title="Mystic Deep Woods">🍄 Deep Forest</button>
        <span class="region-arrow">➔</span>
        <button class="region-btn" data-region="forest-temple" title="Ancient Forest Temple Ruins">🏛️ Forest Temple</button>
      </nav>
      <!-- Mode Switcher Navigation -->
      <nav class="mode-nav">
        <button id="nav-mode-play" class="mode-btn active">🎮 Play Game</button>
        <button id="nav-mode-editor" class="mode-btn">🗺️ Map Editor</button>
        <button id="nav-btn-alignment" class="mode-btn align-nav-btn" title="Open Tile Origin & Scale Alignment Calibration Tool">📐 Tile Alignment</button>
      </nav>
    </header>

    <!-- Main Workspace -->
    <main class="game-layout">
      <!-- Phaser Canvas Container -->
      <section class="viewport-panel">
        <div id="game-container" class="canvas-frame"></div>
        <div id="play-action-bar" class="action-bar-overlay">
          <div class="ap-display">
            <span class="ap-icon">⚡</span> AP: <span id="ap-current">10</span>/<span id="ap-max">10</span>
          </div>
          <div class="tension-display" id="tension-wrapper" style="display: none;">
            🏹 Tension: <span id="tension-current">0</span>%
          </div>
          <button id="btn-aim" class="action-btn">Aim (2 AP)</button>
          <button id="btn-draw" class="action-btn">Draw (3 AP)</button>
          <button id="btn-release" class="action-btn">Release (3 AP)</button>
          <button id="btn-end-turn" class="action-btn end-turn-btn">End Turn</button>
        </div>

        <!-- Editor Toolbar Overlay (Visible in Editor Mode) -->
        <div id="editor-action-bar" class="action-bar-overlay editor-overlay" style="display: none;">
          <div class="editor-tool-group">
            <button id="tool-paint" class="editor-tool-btn active" title="Paint Brush (Click/Drag)">🖌️ Paint</button>
            <button id="tool-fill" class="editor-tool-btn" title="Bucket Fill Area">🪣 Fill</button>
            <button id="tool-erase" class="editor-tool-btn" title="Eraser">🧹 Erase</button>
            <button id="tool-entity" class="editor-tool-btn" title="Place Entity Marker">📍 Entity</button>
            <button id="tool-select" class="editor-tool-btn" title="Select & Inspect">🔍 Select</button>
          </div>
          <div class="editor-action-group">
            <button id="btn-editor-grid" class="editor-action-btn" title="Toggle Grid Lines">🌐 Grid: ON</button>
            <button id="btn-editor-clear" class="editor-action-btn danger-btn" title="Clear Map">🗑️ Clear</button>
            <button id="btn-editor-export" class="editor-action-btn primary-btn" title="Export Map JSON">💾 Export JSON</button>
            <label class="editor-action-btn file-input-label" title="Import Map JSON">
              📂 Import JSON
              <input type="file" id="input-editor-import" accept=".json" style="display:none;">
            </label>
            <button id="btn-editor-test" class="editor-action-btn test-btn" title="Playtest Map">▶️ Test Map</button>
          </div>
        </div>
      </section>

      <!-- Sidebar UI Dashboard -->
      <section class="dashboard-panel">
        <!-- GAME PLAY DASHBOARD PANELS -->
        <div id="play-dashboard-content">
          <div class="card favor-card">
            <h3>Shrine Alignment</h3>
            <div class="stat-group">
              <div class="stat-row">
                <span class="label">Divine Favor:</span>
                <div class="bar-container"><div id="bar-favor" class="bar favor-bar" style="width: 50%;"></div></div>
                <span id="val-favor" class="value">50</span>
              </div>
              <div class="stat-row">
                <span class="label">Village Trust:</span>
                <div class="bar-container"><div id="bar-trust" class="bar trust-bar" style="width: 50%;"></div></div>
                <span id="val-trust" class="value">50</span>
              </div>
              <div class="stat-row">
                <span class="label">Forest Anger:</span>
                <div class="bar-container"><div id="bar-anger" class="bar anger-bar" style="width: 20%;"></div></div>
                <span id="val-anger" class="value">20</span>
              </div>
              <div class="stat-row">
                <span class="label">Deity Patience:</span>
                <div class="bar-container"><div id="bar-patience" class="bar patience-bar" style="width: 80%;"></div></div>
                <span id="val-patience" class="value">80</span>
              </div>
            </div>
          </div>

          <div class="card dialogue-card">
            <h3>Dialogue Parser</h3>
            <div id="dialogue-box" class="dialogue-box-content">
              <p class="dialogue-placeholder">Approach the shrine or speak to village folk to begin...</p>
            </div>
            <div id="dialogue-choices" class="dialogue-choices-container"></div>
          </div>
        </div>

        <!-- MAP EDITOR DASHBOARD PANELS -->
        <div id="editor-dashboard-content" style="display: none;">
          <div class="card editor-card">
            <h3>Tileset Asset Browser</h3>
            <div class="tile-palette-grid">
              <button class="tile-palette-btn active" data-tile-id="0" title="Grass Terrain"><span class="tile-preview grass-preview"></span><span class="tile-name">Grass</span></button>
              <button class="tile-palette-btn" data-tile-id="1" title="Root Base"><span class="tile-preview root-preview"></span><span class="tile-name">Root Base</span></button>
              <button class="tile-palette-btn" data-tile-id="2" title="Fern Cluster"><span class="tile-preview fern-preview"></span><span class="tile-name">Fern</span></button>
              <button class="tile-palette-btn" data-tile-id="3" title="Overgrown Ruin"><span class="tile-preview overgrown-preview"></span><span class="tile-name">Moss Ruin</span></button>
              <button class="tile-palette-btn" data-tile-id="4" title="Stone Path"><span class="tile-preview path-preview"></span><span class="tile-name">Stone Path</span></button>
              <button class="tile-palette-btn" data-tile-id="5" title="Cobblestone Road"><span class="tile-preview cobble-preview"></span><span class="tile-name">Cobblestone</span></button>
              <button class="tile-palette-btn" data-tile-id="6" title="Muddy Swamp"><span class="tile-preview mud-preview"></span><span class="tile-name">Swamp Mud</span></button>
              <button class="tile-palette-btn" data-tile-id="11" title="Ruin Floor"><span class="tile-preview ruin-preview"></span><span class="tile-name">Ruin Floor</span></button>
              <button class="tile-palette-btn" data-tile-id="7" title="Stone Wall"><span class="tile-preview wall-preview"></span><span class="tile-name">Stone Wall</span></button>
              <button class="tile-palette-btn" data-tile-id="8" title="Mossy Wall"><span class="tile-preview mossywall-preview"></span><span class="tile-name">Mossy Wall</span></button>
              <button class="tile-palette-btn" data-tile-id="9" title="Ancient Pillar"><span class="tile-preview pillar-preview"></span><span class="tile-name">Pillar</span></button>
              <button class="tile-palette-btn" data-tile-id="10" title="Ruin Archway"><span class="tile-preview arch-preview"></span><span class="tile-name">Rune Arch</span></button>
              <button class="tile-palette-btn" data-tile-id="12" title="Broken Wall"><span class="tile-preview broken-preview"></span><span class="tile-name">Broken Wall</span></button>
              <button class="tile-palette-btn" data-tile-id="13" title="Glowing Mushroom"><span class="tile-preview mushroom-preview"></span><span class="tile-name">Mushroom</span></button>
              <button class="tile-palette-btn" data-tile-id="14" title="Gnarled Tree"><span class="tile-preview tree-preview"></span><span class="tile-name">Gnarled Tree</span></button>
              <button class="tile-palette-btn" data-tile-id="15" title="Ember Campfire"><span class="tile-preview campfire-preview"></span><span class="tile-name">Campfire</span></button>
              <button class="tile-palette-btn" data-tile-id="16" title="Ancient Deity Totem"><span class="tile-preview totem-preview"></span><span class="tile-name">Deity Totem</span></button>
              <button class="tile-palette-btn" data-tile-id="17" title="Mystic Water Pool"><span class="tile-preview pool-preview"></span><span class="tile-name">Mystic Pool</span></button>
              <button class="tile-palette-btn" data-tile-id="18" title="Timber Cottage"><span class="tile-preview cottage-preview"></span><span class="tile-name">Cottage</span></button>
              <button class="tile-palette-btn" data-tile-id="19" title="Blacksmith Forge"><span class="tile-preview forge-preview"></span><span class="tile-name">Forge</span></button>
              <button class="tile-palette-btn" data-tile-id="20" title="Market Stall"><span class="tile-preview stall-preview"></span><span class="tile-name">Market Stall</span></button>
              <button class="tile-palette-btn" data-tile-id="21" title="Village Well"><span class="tile-preview well-preview"></span><span class="tile-name">Village Well</span></button>
            </div>
          </div>

          <div id="entity-selector-card" class="card editor-card" style="display: none;">
            <h3>Entity Type Marker</h3>
            <div class="entity-type-grid">
              <button class="entity-type-btn active" data-entity-type="PLAYER_SPAWN"><span class="badge player-badge">P</span> Player Start</button>
              <button class="entity-type-btn" data-entity-type="MONSTER_SPAWN"><span class="badge monster-badge">M</span> Monster Spawn</button>
              <button class="entity-type-btn" data-entity-type="SHRINE"><span class="badge shrine-badge">S</span> Ancient Shrine</button>
              <button class="entity-type-btn" data-entity-type="TORCH"><span class="badge torch-badge">T</span> Light Torch</button>
            </div>
          </div>

          <div class="card editor-card inspector-card">
            <h3>Object Inspector</h3>
            <div class="inspector-form">
              <div class="inspector-field"><label>Grid Coord:</label><span id="inspector-coords" class="field-val">[0, 0]</span></div>
              <div class="inspector-field"><label>Selected Tile:</label><span id="inspector-tile-name" class="field-val">grass_flat</span></div>
              <div class="inspector-field"><label for="inspector-walkable">Walkable:</label><input type="checkbox" id="inspector-walkable" checked></div>
              <div class="inspector-field">
                <label for="inspector-occlusion">Occlusion Mode:</label>
                <select id="inspector-occlusion">
                  <option value="NONE">None</option>
                  <option value="SILHOUETTE">SILHOUETTE (Fade)</option>
                  <option value="KNOCKOUT">KNOCKOUT (Stencil)</option>
                </select>
              </div>
              <div class="inspector-field"><label for="inspector-ap-cost">AP Movement Cost:</label><input type="number" id="inspector-ap-cost" value="1" min="1" max="5"></div>
              <div id="inspector-entity-row" class="inspector-field" style="display: none;"><label>Entity at Tile:</label><span id="inspector-entity-name" class="field-val">None</span></div>
              <button type="button" id="btn-inspect-align" class="align-nav-btn" style="margin-top: 0.25rem; padding: 0.35rem 0.5rem; font-size: 0.78rem; border-radius: 6px; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 0.3rem;" title="Open Tile Alignment Tool for selected tile">📐 Calibrate Tile Alignment</button>
            </div>
          </div>
        </div>

        <div class="card log-card">
          <h3>Action Log</h3>
          <div id="action-log" class="action-log-content">
            <div class="log-entry system-log">Engine loading... Welcome, Agent.</div>
          </div>
        </div>
      </section>
    </main>

    <footer class="game-footer">
      <div id="hint-play" class="controls-hint">
        <span class="key">WASD / Arrow Keys</span> Pan Camera |
        <span class="key">Left-Click</span> Interact / Move / Target |
        <span class="key">Buttons</span> Execute AP Archery (Aim / Draw / Release)
      </div>
      <div id="hint-editor" class="controls-hint" style="display: none;">
        <span class="key">WASD / Middle-Drag</span> Pan Camera |
        <span class="key">Scroll Wheel</span> Zoom |
        <span class="key">Left-Click</span> Paint / Place / Inspect |
        <span class="key">Right-Click + Drag</span> Pan
      </div>
    </footer>
  </div>

  <!-- Tile Alignment Calibration Tool Modal Dialog -->
  <dialog id="tile-alignment-dialog" class="alignment-dialog">
    <div class="alignment-modal-content">
      <div class="alignment-header">
        <div class="alignment-title-wrap">
          <span class="alignment-icon">📐</span>
          <h3>Tile & Character Alignment Tool</h3>
        </div>
        <div class="alignment-mode-tabs">
          <button type="button" id="align-tab-tiles" class="align-mode-tab active">🧱 Tiles & Structures</button>
          <button type="button" id="align-tab-chars" class="align-mode-tab">🧙 Characters & NPCs</button>
        </div>
        <button type="button" id="align-close-btn" class="align-close-btn" title="Close Tool (Esc)">&times;</button>
      </div>

      <div id="align-tile-select-row" class="alignment-selector-row">
        <label for="align-tile-select">Select Tile / Structure:</label>
        <div class="align-select-wrap">
          <button type="button" id="align-prev-tile-btn" class="align-nav-arrow-btn">◀</button>
          <select id="align-tile-select" class="alignment-select"></select>
          <button type="button" id="align-next-tile-btn" class="align-nav-arrow-btn">▶</button>
        </div>
      </div>

      <div id="align-char-select-row" class="alignment-selector-row" style="display: none;">
        <label for="align-char-select">Select Character Sprite:</label>
        <div class="align-select-wrap">
          <button type="button" id="align-prev-char-btn" class="align-nav-arrow-btn">◀</button>
          <select id="align-char-select" class="alignment-select">
            <option value="player">🎮 Player (Adventurer)</option>
            <option value="warden_hd">🛡️ Warden HD</option>
            <option value="blacksmith_hd">⚒️ Blacksmith HD</option>
            <option value="craftsman_hd">🪵 Craftsman HD</option>
            <option value="seamstress_hd">🧵 Seamstress HD</option>
            <option value="bandit_hd">🗡️ Bandit HD</option>
            <option value="priest_hd">✨ Priest HD</option>
            <option value="merchant_hd">💰 Merchant HD</option>
            <option value="monster_stalker_hd">👹 Monster Stalker HD</option>
            <option value="timber_wolf_hd">🐺 Timber Wolf HD</option>
            <option value="monster">👾 Monster Legacy</option>
          </select>
          <button type="button" id="align-next-char-btn" class="align-nav-arrow-btn">▶</button>
        </div>
      </div>

      <div id="align-char-anim-row" class="alignment-anim-stepper-row" style="display: none;">
        <div class="anim-stepper-group">
          <label for="align-char-anim-select">Action:</label>
          <select id="align-char-anim-select" class="alignment-select anim-select">
            <option value="idle">🧍 Idle Stance (8 Dirs)</option>
            <option value="walk_se">🚶 Walk South-East (SE)</option>
            <option value="walk_sw">🚶 Walk South-West (SW)</option>
            <option value="walk_s">🚶 Walk South (S)</option>
            <option value="walk_ne">🚶 Walk North-East (NE)</option>
            <option value="walk_nw">🚶 Walk North-West (NW)</option>
            <option value="walk_n">🚶 Walk North (N)</option>
            <option value="walk_e">🚶 Walk East (E)</option>
            <option value="walk_w">🚶 Walk West (W)</option>
            <option value="bow_aim">🏹 Bow Aim & Shoot</option>
            <option value="manual">🔢 Manual Frame (0..127)</option>
          </select>
        </div>

        <div class="anim-frame-stepper">
          <label>Frame:</label>
          <button type="button" id="align-prev-frame-btn" class="align-frame-step-btn">◀</button>
          <input type="number" id="align-char-frame-num" class="align-frame-input" min="0" max="127" value="67">
          <button type="button" id="align-next-frame-btn" class="align-frame-step-btn">▶</button>
          <button type="button" id="align-play-anim-btn" class="align-play-btn">▶ Play Loop</button>
        </div>
      </div>

      <div class="alignment-info-card">
        <div class="info-pill"><span class="info-k" id="align-label-name">Target:</span> <strong id="align-info-name" class="info-v">cobblestone_road</strong></div>
        <div class="info-pill"><span class="info-k" id="align-label-frame">Frame:</span> <span id="align-info-frame" class="info-v">Frame 6</span></div>
        <div class="info-pill"><span class="info-k">Origin:</span> <span id="align-info-origin" class="info-v">{ x: 0.5000, y: 0.4010 }</span></div>
        <div class="info-pill"><span class="info-k" id="align-label-size">Size:</span> <span id="align-info-width" class="info-v">64px</span></div>
        <div class="info-pill" id="align-pill-footprint"><span class="info-k">Footprint:</span> <span id="align-info-footprint" class="info-v">1x1 Tile</span></div>
      </div>

      <div class="alignment-preview-card">
        <div class="preview-header">
          <div class="preview-title"><span>🔬 Live Alignment Preview (3x3 Isometric Patch)</span></div>
          <div class="preview-options">
            <select id="align-preview-env" class="preview-env-select">
              <option value="grass">🌾 Surround with Grass</option>
              <option value="cobble">🪨 Surround with Road</option>
              <option value="ruin">🏛️ Surround with Ruin Floor</option>
              <option value="wall_row">🧱 Contiguous Wall Row</option>
              <option value="solo">🎯 Solo Tile + Grid Wireframe</option>
            </select>
            <div class="zoom-btn-group">
              <button type="button" class="zoom-btn" data-zoom="1">1x</button>
              <button type="button" class="zoom-btn active" data-zoom="1.5">1.5x</button>
              <button type="button" class="zoom-btn" data-zoom="2">2x</button>
            </div>
          </div>
        </div>
        <div class="preview-canvas-wrapper">
          <canvas id="align-preview-canvas" width="480" height="220" class="align-preview-canvas"></canvas>
          <div class="preview-legend">
            <span class="legend-item"><span class="legend-dot cyan"></span> Center Active Tile Diamond Grid</span>
            <span class="legend-item"><span class="legend-dot pink"></span> Origin Anchor Point (+)</span>
          </div>
        </div>
      </div>

      <div class="alignment-body">
        <div class="control-group">
          <div class="control-label-row">
            <label for="align-origin-y">Vertical Origin (Origin Y):</label>
            <div class="input-with-unit"><input type="number" id="align-origin-y" step="0.0005" min="0" max="1" class="align-num-input"></div>
          </div>
          <input type="range" id="align-origin-y-slider" min="0" max="1" step="0.0005" class="align-range-slider">
          <div class="nudge-buttons-row">
            <span class="nudge-label">Vertical Nudge:</span>
            <button type="button" id="align-nudge-up" class="align-btn-nudge">▲ Up</button>
            <button type="button" id="align-nudge-down" class="align-btn-nudge">▼ Down</button>
            <button type="button" id="align-nudge-up-large" class="align-btn-nudge fine">▲▲ +0.005</button>
            <button type="button" id="align-nudge-down-large" class="align-btn-nudge fine">▼▼ -0.005</button>
          </div>
        </div>

        <div class="control-group">
          <div class="control-label-row">
            <label for="align-origin-x">Horizontal Origin (Origin X):</label>
            <div class="input-with-unit"><input type="number" id="align-origin-x" step="0.0005" min="0" max="1" class="align-num-input"></div>
          </div>
          <input type="range" id="align-origin-x-slider" min="0" max="1" step="0.0005" class="align-range-slider">
          <div class="nudge-buttons-row">
            <span class="nudge-label">Horizontal Nudge:</span>
            <button type="button" id="align-nudge-left" class="align-btn-nudge">◀ Left</button>
            <button type="button" id="align-nudge-right" class="align-btn-nudge">▶ Right</button>
            <button type="button" id="align-nudge-left-large" class="align-btn-nudge fine">◀◀ +0.005</button>
            <button type="button" id="align-nudge-right-large" class="align-btn-nudge fine">▶▶ -0.005</button>
          </div>
        </div>

        <div class="control-group">
          <div class="control-label-row">
            <label for="align-width" id="align-label-control-size">Target Size (Width / Height):</label>
            <div class="input-with-unit">
              <input type="number" id="align-width" step="1" min="16" max="300" class="align-num-input">
              <span class="unit">px</span>
            </div>
          </div>
          <input type="range" id="align-width-slider" min="16" max="256" step="1" class="align-range-slider">
          <div class="nudge-buttons-row">
            <span class="nudge-label">Width Adjust:</span>
            <button type="button" id="align-width-minus" class="align-btn-nudge">-2px</button>
            <button type="button" id="align-width-plus" class="align-btn-nudge">+2px</button>
          </div>
        </div>

        <div id="align-char-crop-section" class="control-group" style="display: none;">
          <div class="crop-section-header">
            <span class="crop-header-title">✂️ Frame Extraction & Crop Margins (Frame <span id="align-crop-frame-label">67</span>):</span>
            <div class="crop-header-actions">
              <button type="button" id="align-crop-apply-action-btn" class="align-btn-secondary">Apply to Action</button>
              <button type="button" id="align-crop-reset-btn" class="align-btn-secondary">Reset Frame</button>
            </div>
          </div>
          <div class="crop-grid-controls">
            <div class="crop-input-box highlight"><label for="align-box-shift-y">Shift Box Y:</label><input type="number" id="align-box-shift-y" min="-60" max="60" value="0" class="align-num-input crop-input"><span class="unit">px</span></div>
            <div class="crop-input-box highlight"><label for="align-box-shift-x">Shift Box X:</label><input type="number" id="align-box-shift-x" min="-60" max="60" value="0" class="align-num-input crop-input"><span class="unit">px</span></div>
            <div class="crop-input-box"><label for="align-crop-top">Top Clip:</label><input type="number" id="align-crop-top" min="0" max="60" value="0" class="align-num-input crop-input"><span class="unit">px</span></div>
            <div class="crop-input-box"><label for="align-crop-bottom">Bottom Clip:</label><input type="number" id="align-crop-bottom" min="0" max="60" value="0" class="align-num-input crop-input"><span class="unit">px</span></div>
            <div class="crop-input-box"><label for="align-crop-left">Left Clip:</label><input type="number" id="align-crop-left" min="0" max="40" value="0" class="align-num-input crop-input"><span class="unit">px</span></div>
            <div class="crop-input-box"><label for="align-crop-right">Right Clip:</label><input type="number" id="align-crop-right" min="0" max="40" value="0" class="align-num-input crop-input"><span class="unit">px</span></div>
            <div class="crop-input-box"><label for="align-nudge-px-x">Nudge X:</label><input type="number" id="align-nudge-px-x" min="-40" max="40" value="0" class="align-num-input crop-input"><span class="unit">px</span></div>
            <div class="crop-input-box"><label for="align-nudge-px-y">Nudge Y:</label><input type="number" id="align-nudge-px-y" min="-40" max="40" value="0" class="align-num-input crop-input"><span class="unit">px</span></div>
          </div>
        </div>

        <div class="alignment-guide-row">
          <label class="guide-checkbox-label">
            <input type="checkbox" id="align-guide-toggle" checked>
            <span>Show Isometric Diamond Wireframe & Crosshairs Guide (Press 'G')</span>
          </label>
        </div>

        <div class="alignment-shortcuts-hint">
          <span>💡 <strong>Shortcuts:</strong> <code>Arrow Keys</code>: Nudge &nbsp;|&nbsp; <code>Shift+Arrow</code>: 5x &nbsp;|&nbsp; <code>[ / ]</code>: Switch Tile &nbsp;|&nbsp; <code>G</code>: Guide &nbsp;|&nbsp; <code>Esc</code>: Close</span>
        </div>
      </div>

      <div class="alignment-footer">
        <div class="footer-left">
          <button type="button" id="align-reset-tile-btn" class="align-btn secondary-btn">🔄 Reset Tile</button>
          <button type="button" id="align-reset-all-btn" class="align-btn danger-btn">🔄 Reset All</button>
        </div>
        <div class="footer-right">
          <button type="button" id="align-save-btn" class="align-btn save-btn">💾 Save to Storage</button>
          <button type="button" id="align-copy-code-btn" class="align-btn copy-btn">📋 Copy Config Code</button>
        </div>
      </div>
    </div>
  </dialog>
  `;
}

