import { GameDefinition, GameRegistry, MountedGameHandle } from './GameRegistry';

/**
 * Multi-game shell host.
 * Renders a compact top studio bar to switch between hosted games, synchronizes
 * the active game with the `?game=<id>` URL parameter, and guarantees clean
 * Phaser + DOM teardown when switching games.
 */
export class GameHost {
  private registry: GameRegistry;
  private hostRoot: HTMLElement;
  private navEl!: HTMLElement;
  private stageEl!: HTMLElement;
  private activeGame: GameDefinition | null = null;
  private activeHandle: MountedGameHandle | null = null;

  constructor(registry: GameRegistry, hostRoot: HTMLElement) {
    this.registry = registry;
    this.hostRoot = hostRoot;
    this.renderShell();
  }

  private renderShell() {
    this.hostRoot.innerHTML = `
      <div class="studio-shell">
        <div class="studio-bar" role="navigation" aria-label="Hosted Games">
          <div class="studio-brand">
            <span class="studio-dot"></span>
            <span class="studio-title">GRID ENGINE STUDIO</span>
          </div>
          <div id="studio-game-tabs" class="studio-tabs"></div>
          <div id="studio-projection-pill" class="studio-meta"></div>
        </div>
        <div id="studio-game-stage" class="studio-stage"></div>
      </div>
    `;

    this.navEl = this.hostRoot.querySelector('#studio-game-tabs') as HTMLElement;
    this.stageEl = this.hostRoot.querySelector('#studio-game-stage') as HTMLElement;
    this.renderGameTabs();
  }

  private renderGameTabs() {
    this.navEl.innerHTML = '';
    for (const def of this.registry.getAll()) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'studio-tab';
      btn.dataset.gameId = def.id;
      btn.style.setProperty('--game-accent', def.accentColor);
      btn.innerHTML = `
        <span class="studio-tab-name">${def.name}</span>
        <span class="studio-tab-badge">${def.badge}</span>
      `;
      btn.addEventListener('click', () => {
        this.launch(def.id);
      });
      this.navEl.appendChild(btn);
    }
  }

  public bootFromURL() {
    const params = new URLSearchParams(window.location.search);
    const requestedId = params.get('game');
    const target =
      (requestedId ? this.registry.get(requestedId) : undefined) ??
      this.registry.getDefault();

    if (target) {
      this.launch(target.id, false);
    }
  }

  public launch(gameId: string, updateUrl: boolean = true) {
    const def = this.registry.get(gameId);
    if (!def) {
      console.error(`GameHost: Unknown game '${gameId}'`);
      return;
    }

    if (this.activeGame?.id === def.id && this.activeHandle) {
      return;
    }

    // 1. Cleanly tear down previous game instance & DOM listeners
    if (this.activeHandle) {
      try {
        this.activeHandle.destroy();
      } catch (err) {
        console.warn('GameHost: Error while destroying previous game:', err);
      }
      this.activeHandle = null;
    }

    this.stageEl.innerHTML = '';
    this.activeGame = def;

    // 2. Update document title & URL query param
    document.title = `${def.name} — Grid Engine Studio`;
    if (updateUrl) {
      const url = new URL(window.location.href);
      url.searchParams.set('game', def.id);
      window.history.replaceState({}, '', url.toString());
    }

    // 3. Update active tab & projection indicator
    this.navEl.querySelectorAll<HTMLButtonElement>('.studio-tab').forEach(btn => {
      const isActive = btn.dataset.gameId === def.id;
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-current', isActive ? 'page' : 'false');
    });

    const metaEl = this.hostRoot.querySelector('#studio-projection-pill') as HTMLElement | null;
    if (metaEl) {
      metaEl.textContent =
        def.projection === 'isometric'
          ? 'Projection: Isometric 2:1 (shared engine)'
          : 'Projection: Orthographic 2D Grid (shared engine)';
    }

    // 4. Mount the selected game
    this.activeHandle = def.mount({ rootEl: this.stageEl });
  }
}

