import Phaser from 'phaser';
import { GameDefinition, GameMountContext, MountedGameHandle } from '../../shared/host';
import { PorterPreloader } from './scenes/Preloader';
import { PorterBestRecord, PorterGameScene, PorterTelemetry } from './scenes/GameScene';
import { PORTER_JOBS, PORTER_LOCATIONS, PORTER_ZONES, PorterJobConfig, PorterLocationId } from './config/realms';
import { WeatherMode } from './systems/WeatherShadeSystem';
import { PorterMinimapRenderer } from './ui/MinimapRenderer';
import { getPorterTemplate } from './ui/template';
import './ui/style.css';

const GRADE_ORDER = ['S', 'A', 'B', 'C', 'F'];

function gradeRank(grade: string): number {
  const idx = GRADE_ORDER.indexOf(grade);
  return idx === -1 ? GRADE_ORDER.length : idx;
}

function computeUniversalRecord(recordsByJob: Record<string, PorterBestRecord>): PorterBestRecord | null {
  const list = Object.values(recordsByJob);
  if (list.length === 0) return null;

  let bestTimeSec = Infinity;
  let worstTimeSec = -Infinity;
  let hasWorstTime = false;
  let bestTip = -Infinity;
  let worstTip = Infinity;
  let hasWorstTip = false;
  let bestPayout = -Infinity;
  let worstPayout = Infinity;
  let hasBestPayout = false;
  let hasWorstPayout = false;
  let bestFines = Infinity;
  let worstFines = -Infinity;
  let hasBestFines = false;
  let hasWorstFines = false;
  let bestGrade = 'F';
  let worstGrade = 'S';
  let hasWorstGrade = false;
  let runsCompleted = 0;

  for (const r of list) {
    runsCompleted += r.runsCompleted;
    if (r.bestTimeSec < bestTimeSec) bestTimeSec = r.bestTimeSec;
    if (typeof r.worstTimeSec === 'number') {
      hasWorstTime = true;
      if (r.worstTimeSec > worstTimeSec) worstTimeSec = r.worstTimeSec;
    }
    if (r.bestTip > bestTip) bestTip = r.bestTip;
    if (typeof r.worstTip === 'number') {
      hasWorstTip = true;
      if (r.worstTip < worstTip) worstTip = r.worstTip;
    }
    if (typeof r.bestPayout === 'number') {
      hasBestPayout = true;
      if (r.bestPayout > bestPayout) bestPayout = r.bestPayout;
    }
    if (typeof r.worstPayout === 'number') {
      hasWorstPayout = true;
      if (r.worstPayout < worstPayout) worstPayout = r.worstPayout;
    }
    if (typeof r.bestFines === 'number') {
      hasBestFines = true;
      if (r.bestFines < bestFines) bestFines = r.bestFines;
    }
    if (typeof r.worstFines === 'number') {
      hasWorstFines = true;
      if (r.worstFines > worstFines) worstFines = r.worstFines;
    }
    if (gradeRank(r.bestGrade) < gradeRank(bestGrade)) bestGrade = r.bestGrade;
    const wg = r.worstGrade ?? r.bestGrade;
    if (wg) {
      hasWorstGrade = true;
      if (gradeRank(wg) > gradeRank(worstGrade)) worstGrade = wg;
    }
  }

  return {
    bestTimeSec,
    worstTimeSec: hasWorstTime ? worstTimeSec : undefined,
    bestTip,
    worstTip: hasWorstTip ? worstTip : undefined,
    bestPayout: hasBestPayout ? bestPayout : undefined,
    worstPayout: hasWorstPayout ? worstPayout : undefined,
    bestFines: hasBestFines ? bestFines : undefined,
    worstFines: hasWorstFines ? worstFines : undefined,
    bestGrade,
    worstGrade: hasWorstGrade ? worstGrade : undefined,
    runsCompleted
  };
}

export const porterGame: GameDefinition = {
  id: 'porter',
  name: 'Porter',
  subtitle: 'Urban Parcel Courier — Expanding Neighborhood & Groundhog Day',
  description:
    'Smooth 2D top-down courier time-attack with chained NPC handoffs, job tips that remove barriers to expand the neighborhood, live minimap route previews, and per-job Best/Worst records.',
  projection: 'orthographic',
  badge: '2D Real-Time',
  accentColor: '#f59e0b',

  mount({ rootEl }: GameMountContext): MountedGameHandle {
    rootEl.innerHTML = getPorterTemplate();

    const dayLoopEl = rootEl.querySelector('#pt-day-loop') as HTMLElement | null;
    const bankPillEl = rootEl.querySelector('#pt-bank-pill') as HTMLElement | null;
    const zonesPillEl = rootEl.querySelector('#pt-zones-pill') as HTMLElement | null;
    const jobSubtitleEl = rootEl.querySelector('#pt-job-subtitle') as HTMLElement | null;
    const recordsTitleEl = rootEl.querySelector('#pt-records-title') as HTMLElement | null;
    const runsLabelEl = rootEl.querySelector('#pt-runs-label') as HTMLElement | null;

    // Top Sidebar Card tabs & panels
    const topStatusTabBtn = rootEl.querySelector('#pt-top-status-tab') as HTMLButtonElement | null;
    const topMapTabBtn = rootEl.querySelector('#pt-top-map-tab') as HTMLButtonElement | null;
    const panelStatus = rootEl.querySelector('#pt-panel-status') as HTMLElement | null;
    const panelMap = rootEl.querySelector('#pt-panel-map') as HTMLElement | null;
    const activeKpisEl = rootEl.querySelector('#pt-active-kpis') as HTMLElement | null;
    const freeroamKpisEl = rootEl.querySelector('#pt-freeroam-kpis') as HTMLElement | null;
    const statusBankEl = rootEl.querySelector('#pt-status-bank') as HTMLElement | null;
    const statusZonesEl = rootEl.querySelector('#pt-status-zones') as HTMLElement | null;
    const statusJobsEl = rootEl.querySelector('#pt-status-jobs') as HTMLElement | null;
    const parcelBlockEl = rootEl.querySelector('#pt-parcel-block') as HTMLElement | null;
    const finesRowEl = rootEl.querySelector('#pt-fines-row') as HTMLElement | null;
    const leadRowEl = rootEl.querySelector('#pt-lead-row') as HTMLElement | null;
    const trackedLeadEl = rootEl.querySelector('#pt-tracked-lead') as HTMLElement | null;

    // Bottom Sidebar Card tabs & panels
    const bottomTabBtns = rootEl.querySelectorAll<HTMLButtonElement>('[data-pt-bottom-tab]');
    const logTabBtn = rootEl.querySelector('#pt-log-tab-btn') as HTMLButtonElement | null;
    const panelRecords = rootEl.querySelector('#pt-panel-records') as HTMLElement | null;
    const panelLog = rootEl.querySelector('#pt-panel-log') as HTMLElement | null;
    const recordsPastRunsBtn = rootEl.querySelector('#pt-records-past-runs') as HTMLButtonElement | null;

    const clockEl = rootEl.querySelector('#pt-clock') as HTMLElement | null;
    const tipEl = rootEl.querySelector('#pt-tip') as HTMLElement | null;
    const crossingsEl = rootEl.querySelector('#pt-crossings') as HTMLElement | null;
    const goalTitleEl = rootEl.querySelector('#pt-goal-title') as HTMLElement | null;
    const goalBar = rootEl.querySelector('#pt-goal-bar') as HTMLElement | null;
    const goalVal = rootEl.querySelector('#pt-goal-val') as HTMLElement | null;
    const goalTravelBtn = rootEl.querySelector('#pt-goal-travel-btn') as HTMLButtonElement | null;
    const busTravelBtn = rootEl.querySelector('#pt-bus-travel-btn') as HTMLButtonElement | null;
    const mobBusTravelBtn = rootEl.querySelector('#pt-mob-bus-travel-btn') as HTMLButtonElement | null;
    const petsBlockEl = rootEl.querySelector('#pt-pets-block') as HTMLElement | null;
    const petsValEl = rootEl.querySelector('#pt-pets-val') as HTMLElement | null;
    const petsBarEl = rootEl.querySelector('#pt-pets-bar') as HTMLElement | null;
    const healthBar = rootEl.querySelector('#pt-health-bar') as HTMLElement | null;
    const healthVal = rootEl.querySelector('#pt-health-val') as HTMLElement | null;
    const staminaBar = rootEl.querySelector('#pt-stamina-bar') as HTMLElement | null;
    const exposurePill = rootEl.querySelector('#pt-exposure-pill') as HTMLElement | null;
    const condBar = rootEl.querySelector('#pt-condition-bar') as HTMLElement | null;
    const condVal = rootEl.querySelector('#pt-condition-val') as HTMLElement | null;
    const finesEl = rootEl.querySelector('#pt-fines') as HTMLElement | null;
    const violationPill = rootEl.querySelector('#pt-violation-pill') as HTMLElement | null;
    const weatherLabelEl = rootEl.querySelector('#pt-weather-label') as HTMLElement | null;
    const nextSignalEl = rootEl.querySelector('#pt-next-signal') as HTMLElement | null;

    const bestTimeEl = rootEl.querySelector('#pt-best-time') as HTMLElement | null;
    const worstTimeEl = rootEl.querySelector('#pt-worst-time') as HTMLElement | null;
    const bestPayoutEl = rootEl.querySelector('#pt-best-payout') as HTMLElement | null;
    const worstPayoutEl = rootEl.querySelector('#pt-worst-payout') as HTMLElement | null;
    const bestTipEl = rootEl.querySelector('#pt-best-tip') as HTMLElement | null;
    const worstTipEl = rootEl.querySelector('#pt-worst-tip') as HTMLElement | null;
    const bestFinesEl = rootEl.querySelector('#pt-best-fines') as HTMLElement | null;
    const worstFinesEl = rootEl.querySelector('#pt-worst-fines') as HTMLElement | null;
    const bestGradeEl = rootEl.querySelector('#pt-best-grade') as HTMLElement | null;
    const worstGradeEl = rootEl.querySelector('#pt-worst-grade') as HTMLElement | null;
    const bestRunsEl = rootEl.querySelector('#pt-best-runs') as HTMLElement | null;
    const logEl = rootEl.querySelector('#pt-log') as HTMLElement | null;

    const minimapCanvas = rootEl.querySelector('#pt-minimap-canvas') as HTMLCanvasElement | null;
    const minimapTitleEl = rootEl.querySelector('#pt-minimap-title') as HTMLElement | null;
    const minimap = minimapCanvas ? new PorterMinimapRenderer(minimapCanvas) : null;

    const dialogueOverlay = rootEl.querySelector('#pt-dialogue-overlay') as HTMLElement | null;
    const dialogueSpeaker = rootEl.querySelector('#pt-dialogue-speaker') as HTMLElement | null;
    const dialogueBadge = rootEl.querySelector('#pt-dialogue-badge') as HTMLElement | null;
    const dialogueRole = rootEl.querySelector('#pt-dialogue-role') as HTMLElement | null;
    const dialogueText = rootEl.querySelector('#pt-dialogue-text') as HTMLElement | null;
    const dialogueTabsEl = rootEl.querySelector('#pt-dialogue-tabs') as HTMLElement | null;
    const dialogueTabResultBtn = rootEl.querySelector('[data-pt-dialog-tab="result"]') as HTMLButtonElement | null;
    const dialogueTabNextBtn = rootEl.querySelector('[data-pt-dialog-tab="next"]') as HTMLButtonElement | null;
    const dialogueSummary = rootEl.querySelector('#pt-dialogue-summary') as HTMLElement | null;
    const dialogueMenu = rootEl.querySelector('#pt-dialogue-menu') as HTMLElement | null;
    const dialogueOffers = rootEl.querySelector('#pt-dialogue-offers') as HTMLElement | null;
    const dialogueActions = rootEl.querySelector('#pt-dialogue-actions') as HTMLElement | null;

    const jobBoardOverlay = rootEl.querySelector('#pt-job-board-overlay') as HTMLElement | null;
    const jobBoardList = rootEl.querySelector('#pt-job-board-list') as HTMLElement | null;
    const careerSummaryEl = rootEl.querySelector('#pt-career-summary') as HTMLElement | null;
    const openJobsBtn = rootEl.querySelector('#pt-open-jobs') as HTMLButtonElement | null;
    const closeJobsBtn = rootEl.querySelector('#pt-close-jobs') as HTMLButtonElement | null;
    const resetCareerBtn = rootEl.querySelector('#pt-reset-career') as HTMLButtonElement | null;

    const weatherButtons = rootEl.querySelectorAll<HTMLButtonElement>('[data-pt-weather]');
    const restartBtn = rootEl.querySelector('#pt-restart-day') as HTMLButtonElement | null;
    const clearBestBtn = rootEl.querySelector('#pt-clear-best') as HTMLButtonElement | null;

    // Mobile HUD & Slide-Out Right Drawer elements
    const headerEl = rootEl.querySelector('.pt-header') as HTMLElement | null;
    const viewportEl = rootEl.querySelector('.pt-viewport') as HTMLElement | null;
    const footerEl = rootEl.querySelector('.pt-footer') as HTMLElement | null;
    const sidebarDrawer = rootEl.querySelector('#pt-sidebar-drawer') as HTMLElement | null;
    const drawerScroller = rootEl.querySelector('#pt-drawer-scroller') as HTMLElement | null;
    const drawerSheet = rootEl.querySelector('#pt-drawer-sheet') as HTMLElement | null;
    const drawerCloseBtn = rootEl.querySelector('#pt-drawer-close') as HTMLButtonElement | null;
    const drawerBankEl = rootEl.querySelector('#pt-drawer-bank') as HTMLElement | null;
    const mobMapBtn = rootEl.querySelector('#pt-mob-map-btn') as HTMLButtonElement | null;
    const mobCompassEl = rootEl.querySelector('#pt-mob-compass') as SVGSVGElement | null;
    const mobCompassNeedle = rootEl.querySelector('#pt-mob-compass-needle') as SVGGElement | null;
    const tabCompassEl = rootEl.querySelector('#pt-tab-compass') as SVGSVGElement | null;
    const tabCompassNeedle = rootEl.querySelector('#pt-tab-compass-needle') as SVGGElement | null;
    const mobDrawerBtn = rootEl.querySelector('#pt-mob-drawer-btn') as HTMLButtonElement | null;
    const mobOpenJobsBtn = rootEl.querySelector('#pt-mob-open-jobs') as HTMLButtonElement | null;
    const mobRestartBtn = rootEl.querySelector('#pt-mob-restart') as HTMLButtonElement | null;
    const mobPrimaryEl = rootEl.querySelector('#pt-mob-primary') as HTMLElement | null;
    const mobObjectiveEl = rootEl.querySelector('#pt-mob-objective') as HTMLElement | null;
    const mobViolEl = rootEl.querySelector('#pt-mob-viol') as HTMLElement | null;
    const mobHpBar = rootEl.querySelector('#pt-mob-hp-bar') as HTMLElement | null;
    const mobStamBar = rootEl.querySelector('#pt-mob-stam-bar') as HTMLElement | null;
    const mobCondWrap = rootEl.querySelector('#pt-mob-cond-wrap') as HTMLElement | null;
    const mobCondBar = rootEl.querySelector('#pt-mob-cond-bar') as HTMLElement | null;

    let latestTelemetry: PorterTelemetry | null = null;
    let userTopTab: 'status' | 'map' = 'status';
    let activeBottomTab: 'records' | 'log' = 'records';
    let activeDialogTab: 'result' | 'next' = 'result';
    let dialogPrimaryMode: 'summary' | 'menu' = 'summary';
    let unreadLogs = 0;
    let isDrawerOpen = false;
    let drawerHasSettledOpen = false;
    let isClosingDrawer = false;
    let isJobBoardOpen = false;
    let lastDrawerOpener: HTMLButtonElement | null = null;
    let smoothCompassDeg: number | null = null;
    const mobileMedia = window.matchMedia('(max-width: 960px)');

    const formatTime = (sec: number) => {
      const m = Math.floor(sec / 60);
      const s = sec % 60;
      return `${m}:${s < 10 ? '0' : ''}${s.toFixed(1)}`;
    };

    const formatMoney = (amount: number) => {
      const abs = Math.abs(amount).toFixed(2);
      return amount < 0 ? `-$${abs}` : `$${abs}`;
    };

    const formatFines = (fines: number) => (fines > 0 ? `-${formatMoney(fines)}` : '$0.00');

    const applyTopTabVisual = (tab: 'status' | 'map') => {
      if (topStatusTabBtn) {
        topStatusTabBtn.classList.toggle('active', tab === 'status');
        topStatusTabBtn.setAttribute('aria-selected', String(tab === 'status'));
      }
      if (topMapTabBtn) {
        topMapTabBtn.classList.toggle('active', tab === 'map');
        topMapTabBtn.setAttribute('aria-selected', String(tab === 'map'));
      }
      if (panelStatus) panelStatus.style.display = tab === 'status' ? 'block' : 'none';
      if (panelMap) panelMap.style.display = tab === 'map' ? 'flex' : 'none';
      if (tab === 'map') {
        tabCompassEl?.classList.remove('active');
        minimap?.render();
      }
    };

    const setTopTab = (tab: 'status' | 'map') => {
      userTopTab = tab;
      applyTopTabVisual(tab);
    };

    const setBottomTab = (tab: 'records' | 'log') => {
      activeBottomTab = tab;
      bottomTabBtns.forEach(btn => {
        const isActive = btn.dataset.ptBottomTab === tab;
        btn.classList.toggle('active', isActive);
        btn.setAttribute('aria-selected', String(isActive));
      });
      if (panelRecords) panelRecords.style.display = tab === 'records' ? 'flex' : 'none';
      if (panelLog) panelLog.style.display = tab === 'log' ? 'flex' : 'none';
      if (tab === 'log') {
        unreadLogs = 0;
        if (logTabBtn) logTabBtn.textContent = '📜 Courier Log';
        if (logEl) logEl.scrollTop = logEl.scrollHeight;
      }
    };

    const applyDialogTab = (tab: 'result' | 'next') => {
      activeDialogTab = tab;
      if (dialogueTabResultBtn) {
        dialogueTabResultBtn.classList.toggle('active', tab === 'result');
        dialogueTabResultBtn.setAttribute('aria-selected', String(tab === 'result'));
      }
      if (dialogueTabNextBtn) {
        dialogueTabNextBtn.classList.toggle('active', tab === 'next');
        dialogueTabNextBtn.setAttribute('aria-selected', String(tab === 'next'));
      }
      if (dialogueSummary) {
        dialogueSummary.style.display = tab === 'result' && dialogPrimaryMode === 'summary' ? 'flex' : 'none';
      }
      if (dialogueMenu) {
        dialogueMenu.style.display = tab === 'result' && dialogPrimaryMode === 'menu' ? 'flex' : 'none';
      }
      if (dialogueOffers) dialogueOffers.style.display = tab === 'next' ? 'flex' : 'none';
    };

    const setMinimapPreview = (job: PorterJobConfig | null) => {
      minimap?.setPreviewJob(job);
      if (minimapTitleEl) {
        const label = job ? `Route: ${job.title}` : 'Neighborhood Map';
        minimapTitleEl.textContent = label;
        minimapTitleEl.title = label;
      }
      panelMap?.classList.toggle('previewing', Boolean(job));
      applyTopTabVisual(job ? 'map' : userTopTab);
    };

    const setMinimapLocationPreview = (locationId: PorterLocationId | null) => {
      minimap?.setPreviewLocation(locationId);
      if (minimapTitleEl) {
        const label = locationId
          ? `Lead: ${PORTER_LOCATIONS[locationId].buildingName}`
          : 'Neighborhood Map';
        minimapTitleEl.textContent = label;
        minimapTitleEl.title = label;
      }
      panelMap?.classList.toggle('previewing', Boolean(locationId));
      applyTopTabVisual(locationId ? 'map' : userTopTab);
    };

    const appendLog = (
      message: string,
      kind: 'system' | 'pickup' | 'warning' | 'success' | 'danger' = 'system'
    ) => {
      if (!logEl) return;
      const entry = document.createElement('div');
      entry.className = `pt-log-entry ${kind}`;
      entry.textContent = `[${new Date().toLocaleTimeString()}] ${message}`;
      logEl.appendChild(entry);
      logEl.scrollTop = logEl.scrollHeight;

      if (activeBottomTab !== 'log') {
        unreadLogs += 1;
        if (logTabBtn) logTabBtn.textContent = `📜 Courier Log (${unreadLogs})`;
      }
    };

    const gameScene = new PorterGameScene();

    const syncPauseState = () => {
      gameScene.setPaused(isDrawerOpen || isJobBoardOpen);
    };

    const setBackgroundInert = (inert: boolean) => {
      if (headerEl) headerEl.inert = inert;
      if (viewportEl) viewportEl.inert = inert;
      if (footerEl) footerEl.inert = inert;
    };

    const setDrawerExpandedAttrs = (expanded: boolean) => {
      mobMapBtn?.setAttribute('aria-expanded', String(expanded));
      mobDrawerBtn?.setAttribute('aria-expanded', String(expanded));
    };

    const finishDrawerClose = (restoreFocus: boolean = true) => {
      if (!isDrawerOpen) return;
      isDrawerOpen = false;
      drawerHasSettledOpen = false;
      isClosingDrawer = false;
      if (sidebarDrawer?.hasAttribute('popover')) {
        try {
          sidebarDrawer.hidePopover();
        } catch {
          // Ignore if already hidden
        }
      }
      setBackgroundInert(false);
      sidebarDrawer?.removeAttribute('aria-modal');
      setDrawerExpandedAttrs(false);
      syncPauseState();
      if (restoreFocus && lastDrawerOpener) {
        lastDrawerOpener.focus({ preventScroll: true });
      }
      lastDrawerOpener = null;
    };

    const openDrawer = async (
      preferredTopTab?: 'status' | 'map',
      openerBtn?: HTMLButtonElement | null
    ) => {
      if (!mobileMedia.matches || !sidebarDrawer || !drawerScroller || !drawerSheet) return;
      if (preferredTopTab) {
        setTopTab(preferredTopTab);
      }
      if (isDrawerOpen) return;

      lastDrawerOpener = openerBtn ?? null;
      isDrawerOpen = true;
      drawerHasSettledOpen = false;
      isClosingDrawer = false;
      syncPauseState();

      if (sidebarDrawer.hasAttribute('popover')) {
        try {
          sidebarDrawer.showPopover();
        } catch {
          // Ignore if already open
        }
      }
      setBackgroundInert(true);
      sidebarDrawer.setAttribute('aria-modal', 'true');
      setDrawerExpandedAttrs(true);

      // Initial scroll position fallback for browsers without CSS scroll-initial-target (Safari/Firefox)
      if (!CSS.supports('scroll-initial-target', 'nearest')) {
        drawerScroller.scrollTo({ left: 0, behavior: 'instant' as ScrollBehavior });
        await new Promise<void>(resolve =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
        );
      }

      if (!isDrawerOpen) return;
      drawerScroller.scrollTo({ left: drawerSheet.offsetWidth, behavior: 'auto' });
      if (preferredTopTab === 'map') {
        minimap?.render();
      }
    };

    const closeDrawer = (immediate: boolean = false, restoreFocus: boolean = true) => {
      if (!isDrawerOpen) return;
      isClosingDrawer = true;
      if (immediate || !drawerScroller || drawerScroller.scrollLeft <= 1) {
        finishDrawerClose(restoreFocus);
        return;
      }
      drawerScroller.scrollTo({ left: 0, behavior: 'auto' });
    };

    const syncDrawerMode = (isMobile: boolean) => {
      if (!sidebarDrawer) return;
      if (isMobile) {
        sidebarDrawer.setAttribute('popover', 'manual');
        sidebarDrawer.setAttribute('role', 'dialog');
        sidebarDrawer.setAttribute('aria-label', 'Courier HUD and Neighborhood Map');
      } else {
        if (isDrawerOpen) {
          finishDrawerClose(false);
        }
        sidebarDrawer.removeAttribute('popover');
        sidebarDrawer.removeAttribute('role');
        sidebarDrawer.removeAttribute('aria-modal');
        sidebarDrawer.removeAttribute('aria-label');
        sidebarDrawer.style.removeProperty('--pt-drawer-backdrop');
      }
    };

    syncDrawerMode(mobileMedia.matches);
    const onMediaChange = (e: MediaQueryListEvent) => syncDrawerMode(e.matches);
    mobileMedia.addEventListener('change', onMediaChange);

    // IntersectionObserver detects open/closed settles from swipe gestures, button clicks, or backdrop taps
    let drawerObserver: IntersectionObserver | null = null;
    if (sidebarDrawer && drawerSheet) {
      const visibleThreshold = 1 / Math.max(window.innerWidth, 320);
      drawerObserver = new IntersectionObserver(
        entries => {
          if (!mobileMedia.matches || !isDrawerOpen) return;
          const entry = entries[entries.length - 1];
          if (!entry) return;
          if (entry.intersectionRatio >= 0.99) {
            drawerHasSettledOpen = true;
            setDrawerExpandedAttrs(true);
            if (userTopTab === 'map') minimap?.render();
          } else if (entry.intersectionRatio < visibleThreshold && (drawerHasSettledOpen || isClosingDrawer)) {
            finishDrawerClose(true);
          }
        },
        { root: sidebarDrawer, threshold: [visibleThreshold, 0.99] }
      );
      drawerObserver.observe(drawerSheet);
    }

    // Backdrop opacity fallback for browsers without CSS scroll-driven animations
    if (!CSS.supports('animation-timeline: scroll()') && sidebarDrawer && drawerScroller && drawerSheet) {
      drawerScroller.addEventListener('scroll', () => {
        if (!mobileMedia.matches) return;
        const w = drawerSheet.offsetWidth;
        const ratio = w > 0 ? Math.min(1, Math.max(0, drawerScroller.scrollLeft / w)) : 0;
        sidebarDrawer.style.setProperty('--pt-drawer-backdrop', String(ratio));
      });
    }

    const closeJobBoard = () => {
      isJobBoardOpen = false;
      if (jobBoardOverlay) jobBoardOverlay.style.display = 'none';
      setMinimapPreview(null);
      syncPauseState();
    };

    const openJobBoard = () => {
      if (!jobBoardOverlay || !jobBoardList) return;
      if (isDrawerOpen) {
        finishDrawerClose(false);
      }
      isJobBoardOpen = true;
      syncPauseState();
      const career = gameScene.getCareerState();
      const activeJob = gameScene.getActiveJob();
      const totalZones = 1 + Object.keys(PORTER_ZONES).length;
      const openZonesCount = 1 + career.unlockedZones.length;

      if (careerSummaryEl) {
        careerSummaryEl.textContent = `Bank: ${formatMoney(career.bankBalance)} · ${career.unlockedJobs.length} / ${PORTER_JOBS.length} Jobs · ${openZonesCount} / ${totalZones} Zones`;
      }

      jobBoardList.innerHTML = '';

      for (const job of PORTER_JOBS) {
        const isCh2 = job.chapter === 'chapter2';
        const isCh3 = job.chapter === 'chapter3';
        const isCh4 = job.chapter === 'chapter4';
        if (isCh2 && !career.chapter1Complete) continue;
        if (isCh3 && !career.chapter2Complete) continue;
        if (isCh4 && !career.chapter3Complete) continue;
        const chPrefix = isCh4 ? '[Ch. 4] ' : isCh3 ? '[Ch. 3] ' : isCh2 ? '[Ch. 2] ' : '';
        const isUnlocked = career.unlockedJobs.includes(job.id);
        const isCurrent = job.id === activeJob.id && latestTelemetry?.phase !== 'free_roam';
        const rec = career.recordsByJob[job.id] ?? null;
        const hasCompletedBefore = rec !== null;
        const originLoc = PORTER_LOCATIONS[job.originLocationId];
        const missingZones = job.requiredZones.filter(z => !career.unlockedZones.includes(z));

        const card = document.createElement('div');
        card.className = `pt-job-board-item${isUnlocked ? '' : ' locked'}${isCurrent ? ' current' : ''}`;

        const topRow = document.createElement('div');
        topRow.className = 'pt-job-item-top';

        const titleWrap = document.createElement('div');
        const titleEl = document.createElement('strong');
        titleEl.textContent = !isUnlocked
          ? '🔒 Undiscovered Route'
          : hasCompletedBefore
          ? `${chPrefix}${job.title}`
          : `💡 ${chPrefix}Lead at ${originLoc.buildingName}`;
        const subEl = document.createElement('div');
        subEl.className = 'pt-job-item-sub';
        subEl.textContent = !isUnlocked
          ? 'Complete deliveries and follow NPC tips to discover this route.'
          : hasCompletedBefore
          ? `${job.subtitle} · Expected ${formatTime(job.parTimeSec)} · Base ${formatMoney(job.basePay)} + ${formatMoney(job.maxTip)} tip`
          : `Visit ${originLoc.npcName} at ${originLoc.buildingName} in Free Roam to hear full job details.`;
        titleWrap.append(titleEl, subEl);

        const badges = document.createElement('div');
        badges.className = 'pt-job-item-badges';
        if (isCurrent) {
          const curBadge = document.createElement('span');
          curBadge.className = 'pt-mini-pill active';
          curBadge.textContent = 'Active';
          badges.appendChild(curBadge);
        } else if (isUnlocked && !hasCompletedBefore) {
          const leadBadge = document.createElement('span');
          leadBadge.className = 'pt-mini-pill tip';
          leadBadge.textContent = 'Visit NPC';
          badges.appendChild(leadBadge);
        }
        if (isUnlocked && hasCompletedBefore && missingZones.length > 0) {
          const zBadge = document.createElement('span');
          zBadge.className = 'pt-mini-pill unlock';
          zBadge.textContent = `🔓 Opens ${missingZones.map(z => PORTER_ZONES[z].name).join(' + ')}`;
          badges.appendChild(zBadge);
        }
        topRow.append(titleWrap, badges);
        card.appendChild(topRow);

        if (isUnlocked) {
          const metaRow = document.createElement('div');
          metaRow.className = 'pt-job-item-meta';

          const tagsWrap = document.createElement('div');
          tagsWrap.className = 'pt-job-tags';
          if (hasCompletedBefore) {
            for (const tag of job.hazardTags) {
              const tSpan = document.createElement('span');
              tSpan.className = 'pt-tag';
              tSpan.textContent = tag;
              tagsWrap.appendChild(tSpan);
            }
          } else {
            const locTag = document.createElement('span');
            locTag.className = 'pt-tag';
            locTag.textContent = `📍 ${originLoc.npcName} · ${originLoc.buildingName}`;
            tagsWrap.appendChild(locTag);
          }

          const statsWrap = document.createElement('div');
          statsWrap.className = 'pt-job-item-stats';
          if (rec) {
            const bestPayStr = typeof rec.bestPayout === 'number' ? formatMoney(rec.bestPayout) : formatMoney(rec.bestTip);
            statsWrap.textContent = `Best: ${rec.bestGrade} · ${formatTime(rec.bestTimeSec)} · ${bestPayStr} (${rec.runsCompleted} runs)`;
          } else {
            statsWrap.textContent = 'Walk over to talk in person';
          }

          const goBtn = document.createElement('button');
          goBtn.type = 'button';
          goBtn.className = `pt-btn${hasCompletedBefore && !isCurrent ? ' pt-btn-primary' : ''}`;
          if (hasCompletedBefore && job.oneTime) {
            goBtn.className = 'pt-btn';
            goBtn.textContent = '✓ Story Complete';
            goBtn.disabled = true;
          } else if (hasCompletedBefore) {
            goBtn.textContent = isCurrent ? '🔁 Restart Run' : '🔁 Replay Past Run';
            goBtn.addEventListener('click', () => {
              closeJobBoard();
              gameScene.startJob(job.id, { keepPosition: false, autoAccept: false, resetLoopCount: !isCurrent });
            });
          } else {
            goBtn.className = 'pt-btn pt-btn-primary';
            goBtn.textContent = `🧭 Head to ${originLoc.shortLabel}`;
            goBtn.addEventListener('click', () => {
              closeJobBoard();
              gameScene.followTipToNpc(job.id);
            });
          }

          metaRow.append(tagsWrap, statsWrap, goBtn);
          card.appendChild(metaRow);

          if (hasCompletedBefore) {
            card.addEventListener('mouseenter', () => setMinimapPreview(job));
            card.addEventListener('mouseleave', () => setMinimapPreview(null));
            card.addEventListener('focusin', () => setMinimapPreview(job));
            card.addEventListener('focusout', () => setMinimapPreview(null));
          } else {
            card.addEventListener('mouseenter', () => setMinimapLocationPreview(job.originLocationId));
            card.addEventListener('mouseleave', () => setMinimapLocationPreview(null));
            card.addEventListener('focusin', () => setMinimapLocationPreview(job.originLocationId));
            card.addEventListener('focusout', () => setMinimapLocationPreview(null));
          }
        }

        jobBoardList.appendChild(card);
      }

      jobBoardOverlay.style.display = 'flex';
    };

    const renderRecordsTable = (rec: PorterBestRecord | null) => {
      if (rec) {
        if (bestTimeEl) bestTimeEl.textContent = formatTime(rec.bestTimeSec);
        if (worstTimeEl) {
          worstTimeEl.textContent = typeof rec.worstTimeSec === 'number' ? formatTime(rec.worstTimeSec) : '—';
        }
        if (bestPayoutEl) {
          bestPayoutEl.textContent = typeof rec.bestPayout === 'number' ? formatMoney(rec.bestPayout) : '—';
        }
        if (worstPayoutEl) {
          worstPayoutEl.textContent = typeof rec.worstPayout === 'number' ? formatMoney(rec.worstPayout) : '—';
        }
        if (bestTipEl) bestTipEl.textContent = formatMoney(rec.bestTip);
        if (worstTipEl) {
          worstTipEl.textContent = typeof rec.worstTip === 'number' ? formatMoney(rec.worstTip) : '—';
        }
        if (bestFinesEl) {
          const hasVal = typeof rec.bestFines === 'number';
          bestFinesEl.textContent = hasVal ? formatFines(rec.bestFines!) : '—';
          bestFinesEl.classList.toggle('has-fines', hasVal && rec.bestFines! > 0);
        }
        if (worstFinesEl) {
          const hasVal = typeof rec.worstFines === 'number';
          worstFinesEl.textContent = hasVal ? formatFines(rec.worstFines!) : '—';
          worstFinesEl.classList.toggle('has-fines', hasVal && rec.worstFines! > 0);
        }
        if (bestGradeEl) bestGradeEl.textContent = rec.bestGrade;
        if (worstGradeEl) worstGradeEl.textContent = rec.worstGrade ?? '—';
        if (bestRunsEl) bestRunsEl.textContent = String(rec.runsCompleted);
      } else {
        if (bestTimeEl) bestTimeEl.textContent = '—';
        if (worstTimeEl) worstTimeEl.textContent = '—';
        if (bestPayoutEl) bestPayoutEl.textContent = '—';
        if (worstPayoutEl) worstPayoutEl.textContent = '—';
        if (bestTipEl) bestTipEl.textContent = '—';
        if (worstTipEl) worstTipEl.textContent = '—';
        if (bestFinesEl) {
          bestFinesEl.textContent = '—';
          bestFinesEl.classList.remove('has-fines');
        }
        if (worstFinesEl) {
          worstFinesEl.textContent = '—';
          worstFinesEl.classList.remove('has-fines');
        }
        if (bestGradeEl) bestGradeEl.textContent = '—';
        if (worstGradeEl) worstGradeEl.textContent = '—';
        if (bestRunsEl) bestRunsEl.textContent = '0';
      }
    };

    gameScene.setHUDCallbacks({
      onMapChanged: terrain => {
        minimap?.setTerrain(terrain);
      },
      onOpenJobBoard: () => openJobBoard(),
      onTelemetry: t => {
        latestTelemetry = t;
        minimap?.setDynamic(t.minimapDynamic);

        const isFreeRoam = t.phase === 'free_roam';
        const totalZones = 1 + Object.keys(PORTER_ZONES).length;
        const openZonesCount = 1 + t.unlockedZones.length;

        if (dayLoopEl) {
          dayLoopEl.textContent = isFreeRoam ? 'Free Roam' : `Loop #${t.dayLoop}`;
          dayLoopEl.classList.toggle('free-roam', isFreeRoam);
        }
        if (bankPillEl) {
          bankPillEl.textContent = `💵 Bank: ${formatMoney(t.bankBalance)}`;
          bankPillEl.classList.toggle('positive', t.bankBalance > 0);
          bankPillEl.classList.toggle('negative', t.bankBalance < 0);
        }
        const isCh2 = t.activeChapter === 'chapter2';
        const isCh3 = t.activeChapter === 'chapter3';
        const isCh4 = t.activeChapter === 'chapter4';
        if (zonesPillEl) {
          if (isCh4) {
            const ft = t.foodTruckStatus;
            zonesPillEl.textContent = ft
              ? ft.state === 'parked'
                ? `Ch. 4 · ${ft.currentBayName.replace(' Vendor Lot', '')} (${ft.secondsRemaining}s)`
                : `Ch. 4 · 🚚 → ${ft.nextBayName.replace(' Vendor Lot', '')}`
              : 'Ch. 4 · Food Truck Tour';
          } else if (isCh3) {
            zonesPillEl.textContent =
              t.currentRealmId === 'midtown-subway-realm' ? 'Ch. 3 · Subway Concourse' : 'Ch. 3 · Metro Midtown';
          } else if (isCh2) {
            zonesPillEl.textContent =
              t.currentRealmId === 'pm-sewer-maze-realm'
                ? 'Ch. 2 · Sewer Tunnels'
                : t.currentRealmId === 'toby-floor3-realm'
                ? "Ch. 2 · Toby's Apt (3F)"
                : t.currentRealmId === 'toby-floor2-realm'
                ? "Ch. 2 · Toby's Walk-Up (2F)"
                : 'Ch. 2 · Port Mercer';
          } else {
            zonesPillEl.textContent = `${openZonesCount} / ${totalZones} Zones Open`;
          }
        }
        if (jobSubtitleEl) {
          if (isFreeRoam) {
            if (isCh4) {
              const ft = t.foodTruckStatus;
              const truckLine = ft
                ? ft.state === 'parked'
                  ? `Toby parked at ${ft.currentBayName} (${ft.secondsRemaining}s → ${ft.nextBayName.replace(' Vendor Lot', '')})`
                  : `Toby driving clockwise → ${ft.nextBayName}`
                : 'Touring Circuit';
              jobSubtitleEl.textContent = t.trackedLeadLabel
                ? `Food Truck Tour — Navigate to ${t.trackedLeadLabel} (${truckLine})`
                : `${truckLine} · Truck Rep ${t.cateringReputation}/${t.cateringRepGoal} ★`;
            } else if (isCh3) {
              jobSubtitleEl.textContent = t.trackedLeadLabel
                ? `Metro Midtown — Navigate to ${t.trackedLeadLabel}`
                : t.currentRealmId === 'midtown-subway-realm'
                ? 'Midtown Subway Concourse — Traffic-free underground shortcuts to NW/NE/SW/SE towers'
                : t.chapter3Complete
                ? 'Metro Midtown Downtown — Big skyscrapers, 4-lane expressways & Subway Concourse shortcuts'
                : `Metro Midtown — Deposit $${t.estatePassGoal} at First National Bank (Galleria) to refurbish Toby's Truck`;
            } else if (isCh2) {
              jobSubtitleEl.textContent = t.trackedLeadLabel
                ? `Port Mercer — Navigate to ${t.trackedLeadLabel}`
                : t.currentRealmId === 'pm-sewer-maze-realm'
                ? 'Port Mercer Sewer Maze — Follow the underground tunnels to the sealed East Factory'
                : t.currentRealmId === 'toby-floor3-realm'
                ? "Toby's 3rd-Floor Apartment — Feed Spike & Pretzel with Exotic Critter Chow from Sal's"
                : t.currentRealmId === 'toby-floor2-realm'
                ? "Toby's Walk-Up (2nd Floor) — Climb to 3F or head back down to Dock St"
                : `Port Mercer Harbor District — Feed Toby's 3F pets & save for the $${t.railPassGoal} Metro Rail Pass`;
            } else {
              jobSubtitleEl.textContent = t.trackedLeadLabel
                ? `Free Roam — Navigate to ${t.trackedLeadLabel} to hear job details`
                : 'Free Roam — Visit any NPC with a gold beacon to hear available jobs';
            }
          } else {
            jobSubtitleEl.textContent = `${t.activeJob.title} — ${t.activeJob.subtitle}`;
          }
        }

        // Express Pass Travel Buttons (Cycles freely across all unlocked chapters!)
        const showBusTravel = t.chapter1Complete;
        const nextDestLabelShort =
          t.activeChapter === 'chapter1'
            ? '🚌 Go to Port Mercer'
            : t.activeChapter === 'chapter2'
            ? t.chapter2Complete
              ? '🚇 Go to Metro Midtown'
              : '🚌 Return to Maple Ave'
            : t.activeChapter === 'chapter3'
            ? t.chapter3Complete
              ? '🚚 Go to Food Truck Tour'
              : '🚌 Return to Maple Ave'
            : '🚌 Return to Maple Ave';
        const nextDestLabelFull =
          t.activeChapter === 'chapter1'
            ? '🚌 Use Pass → Travel to Port Mercer (Ch. 2)'
            : t.activeChapter === 'chapter2'
            ? t.chapter2Complete
              ? '🚇 Use Rail Pass → Metro Midtown (Ch. 3)'
              : '🚌 Use Pass → Return to Maple Ave (Ch. 1)'
            : t.activeChapter === 'chapter3'
            ? t.chapter3Complete
              ? "🚚 Hit the Road → Toby's Food Truck Tour (Ch. 4)"
              : '🚌 Use Pass → Return to Maple Ave (Ch. 1)'
            : '🚌 Use Pass → Return to Maple Ave (Ch. 1)';
        if (busTravelBtn) {
          busTravelBtn.style.display = showBusTravel ? 'inline-flex' : 'none';
          busTravelBtn.textContent = nextDestLabelShort;
        }
        if (mobBusTravelBtn) {
          mobBusTravelBtn.style.display = showBusTravel ? 'block' : 'none';
          mobBusTravelBtn.textContent = nextDestLabelFull;
        }
        if (goalTravelBtn) {
          goalTravelBtn.style.display = showBusTravel ? 'block' : 'none';
          goalTravelBtn.textContent = nextDestLabelFull;
        }
        if (goalTitleEl) {
          goalTitleEl.textContent = isCh4
            ? "🚚 Toby's Truck Rep (Ch. 4)"
            : isCh3 && !t.chapter3Complete
            ? '🏦 Truck Refurb Fund (Ch. 3)'
            : t.chapter3Complete
            ? '🚚 All 4 Chapters Unlocked'
            : t.chapter2Complete
            ? '🚇 All-District Rail & Bus Pass'
            : isCh2
            ? '🚇 Metro Rail Pass (Ch. 2)'
            : t.chapter1Complete
            ? '🚌 Port Mercer Express'
            : '🚌 Bus Ticket (Ch. 1)';
        }

        // Toby's Exotic Pets HUD meter (shown while in Chapter 2)
        if (petsBlockEl) {
          petsBlockEl.style.display = isCh2 ? 'block' : 'none';
        }
        if (isCh2 && petsValEl && petsBarEl) {
          const hungry = t.petHunger < 45;
          petsValEl.textContent = `${t.petHunger}% · Fed ${t.petsFedCount}/${t.minPetFeedings} · Chow: ${t.petFoodPacks}`;
          petsValEl.classList.toggle('hungry', hungry);
          petsBarEl.style.width = `${t.petHunger}%`;
          petsBarEl.classList.toggle('hungry', hungry);
        }

        // Top Card Status Tab adapts between Active Delivery and Universal Free Roam details
        if (topStatusTabBtn) {
          topStatusTabBtn.textContent = isFreeRoam ? '🚶 Free Roam' : '📦 Active Delivery';
        }
        if (activeKpisEl) activeKpisEl.style.display = isFreeRoam ? 'none' : 'grid';
        if (freeroamKpisEl) freeroamKpisEl.style.display = isFreeRoam ? 'grid' : 'none';
        if (parcelBlockEl) parcelBlockEl.style.display = isFreeRoam ? 'none' : 'block';
        if (finesRowEl) finesRowEl.style.display = isFreeRoam ? 'none' : 'flex';
        if (leadRowEl) leadRowEl.style.display = isFreeRoam ? 'flex' : 'none';

        if (isFreeRoam) {
          if (statusBankEl) {
            statusBankEl.textContent = formatMoney(t.bankBalance);
            statusBankEl.classList.toggle('pt-negative', t.bankBalance < 0);
          }
          if (statusZonesEl) statusZonesEl.textContent = `${openZonesCount} / ${totalZones}`;
          if (statusJobsEl) statusJobsEl.textContent = `${t.unlockedJobs.length} / ${PORTER_JOBS.length}`;
          if (trackedLeadEl) trackedLeadEl.textContent = t.trackedLeadLabel ?? 'Explore freely';
        } else {
          if (clockEl) clockEl.textContent = formatTime(t.elapsedSec);
          if (tipEl) tipEl.textContent = `$${t.liveTip.toFixed(2)}`;
          if (crossingsEl) crossingsEl.textContent = String(t.avenueCrossings);
          if (condBar) condBar.style.width = `${t.packageCondition}%`;
          if (condVal) condVal.textContent = `${t.packageCondition}%`;
          if (finesEl) {
            finesEl.textContent = t.trafficFines > 0 ? `-$${t.trafficFines.toFixed(2)}` : '$0.00';
            finesEl.classList.toggle('has-fines', t.trafficFines > 0);
          }
        }

        if (goalBar && goalVal) {
          if (isCh4) {
            const rep = t.cateringReputation;
            const goal = t.cateringRepGoal;
            const ready = rep >= goal;
            const pct = Math.max(0, Math.min(100, (rep / goal) * 100));
            goalBar.style.width = `${pct}%`;
            goalBar.classList.toggle('ready', ready);
            goalVal.textContent = ready ? `🏆 5-Star Caterer! (${goal} ★)` : `${rep} / ${goal} ★ Truck Rep`;
            goalVal.classList.toggle('ready', ready);
          } else if (isCh3 && !t.chapter3Complete) {
            const pct = Math.max(0, Math.min(100, (t.bankBalance / t.estatePassGoal) * 100));
            const ready = t.bankBalance >= t.estatePassGoal;
            goalBar.style.width = `${pct}%`;
            goalBar.classList.toggle('ready', ready);
            goalVal.textContent = ready
              ? 'Deposit at First Bank!'
              : `${formatMoney(Math.max(0, t.bankBalance))} / $${t.estatePassGoal}`;
            goalVal.classList.toggle('ready', ready);
          } else if (t.chapter3Complete) {
            goalBar.style.width = '100%';
            goalBar.classList.add('ready');
            goalVal.textContent = 'All 4 Districts ✓';
            goalVal.classList.add('ready');
          } else if (t.chapter2Complete) {
            goalBar.style.width = '100%';
            goalBar.classList.add('ready');
            goalVal.textContent = 'All 3 Districts ✓';
            goalVal.classList.add('ready');
          } else if (isCh2) {
            const fedOk = t.petsFedCount >= t.minPetFeedings;
            const cashOk = t.bankBalance >= t.railPassGoal;
            const ready = fedOk && cashOk;
            const pct = Math.max(
              0,
              Math.min(
                100,
                (Math.min(1, t.bankBalance / t.railPassGoal) * 0.7 +
                  Math.min(1, t.petsFedCount / t.minPetFeedings) * 0.3) *
                  100
              )
            );
            goalBar.style.width = `${pct}%`;
            goalBar.classList.toggle('ready', ready);
            goalVal.textContent = ready
              ? 'Ready at Terminal!'
              : `${formatMoney(Math.max(0, t.bankBalance))} / $${t.railPassGoal} · Fed ${t.petsFedCount}/${t.minPetFeedings}`;
            goalVal.classList.toggle('ready', ready);
          } else if (t.chapter1Complete) {
            goalBar.style.width = '100%';
            goalBar.classList.add('ready');
            goalVal.textContent = 'Unlimited Pass ✓';
            goalVal.classList.add('ready');
          } else {
            const pct = Math.max(0, Math.min(100, (t.bankBalance / t.busTicketGoal) * 100));
            const ready = t.bankBalance >= t.busTicketGoal;
            goalBar.style.width = `${pct}%`;
            goalBar.classList.toggle('ready', ready);
            goalVal.textContent = ready
              ? 'Ready at Bus Depot!'
              : `${formatMoney(Math.max(0, t.bankBalance))} / $${t.busTicketGoal}`;
            goalVal.classList.toggle('ready', ready);
          }
        }

        if (healthBar) {
          healthBar.style.width = `${t.health}%`;
          healthBar.classList.toggle('low', t.health < 35);
          healthBar.classList.toggle('mid', t.health >= 35 && t.health < 70);
        }
        if (healthVal) {
          healthVal.textContent = t.health < 100 ? `${t.health}% · Eat to heal` : `${t.health}%`;
          healthVal.classList.toggle('low', t.health < 35);
          healthVal.classList.toggle('mid', t.health >= 35 && t.health < 70);
        }
        if (staminaBar) {
          staminaBar.style.width = `${t.stamina}%`;
          staminaBar.classList.toggle('low', t.stamina < 30);
          staminaBar.classList.toggle('mid', t.stamina >= 30 && t.stamina < 60);
        }
        if (exposurePill) {
          const rateSign = t.staminaRate >= 0 ? '+' : '';
          const rateStr = `${rateSign}${t.staminaRate.toFixed(1)}/s`;
          const zoneLabel = t.inSmogCloud
            ? '🌫️ Smog'
            : t.onCrackedSidewalk
            ? '🪨 Cracked'
            : t.exposure === 'shaded'
            ? 'Shaded'
            : t.exposure === 'sunny'
            ? 'Sunny'
            : t.exposure === 'road'
            ? 'Roadway'
            : 'Indoors';
          exposurePill.className = `pt-exposure-pill ${t.exposure}${t.inPenaltyZone ? ' penalty' : ''}`;
          exposurePill.textContent = `${zoneLabel} (${rateStr})`;
        }
        if (violationPill) {
          if (t.activeViolation === 'jaywalking') {
            violationPill.className = 'pt-violation-pill violating';
            violationPill.textContent = isFreeRoam ? '🚨 Jaywalking (-$0.75/s Bank)' : '🚨 Jaywalking (-$0.75/s)';
          } else if (t.activeViolation === 'red_light') {
            violationPill.className = 'pt-violation-pill violating';
            violationPill.textContent = isFreeRoam ? '🚨 Red Light (-$0.50/s Bank)' : '🚨 Red Light (-$0.50/s)';
          } else {
            violationPill.className = 'pt-violation-pill legal';
            violationPill.textContent = 'Legal';
          }
        }
        if (weatherLabelEl) weatherLabelEl.textContent = t.weatherLabel;
        if (nextSignalEl) nextSignalEl.textContent = t.nextSignalText;

        // Records Tab: Universal Best & Worst in Free Roam, per-job Records during active job
        if (isFreeRoam) {
          if (recordsTitleEl) recordsTitleEl.textContent = 'Universal Best & Worst';
          if (runsLabelEl) runsLabelEl.textContent = 'Total Runs Completed';
          if (clearBestBtn) clearBestBtn.style.display = 'none';
          renderRecordsTable(computeUniversalRecord(t.recordsByJob));
        } else {
          if (recordsTitleEl) recordsTitleEl.textContent = `${t.activeJob.title} Records`;
          if (runsLabelEl) runsLabelEl.textContent = 'Completed Loops';
          if (clearBestBtn) {
            clearBestBtn.style.display = 'inline-block';
            clearBestBtn.disabled = !t.bestRecord;
          }
          renderRecordsTable(t.bestRecord);
        }

        weatherButtons.forEach(btn => {
          btn.classList.toggle('active', btn.dataset.ptWeather === t.weather);
        });

        // Compact Floating Mobile HUD Strip + Drawer Bank Pill
        const isActiveRun = t.phase === 'in_transit';
        if (drawerBankEl) {
          drawerBankEl.textContent = `💵 ${formatMoney(t.bankBalance)}`;
          drawerBankEl.classList.toggle('pt-negative', t.bankBalance < 0);
        }
        if (mobPrimaryEl) {
          mobPrimaryEl.textContent = isActiveRun ? formatTime(t.elapsedSec) : formatMoney(t.bankBalance);
          mobPrimaryEl.classList.toggle('free-roam', !isActiveRun && t.bankBalance > 0);
          mobPrimaryEl.classList.toggle('negative', !isActiveRun && t.bankBalance < 0);
        }
        if (mobObjectiveEl) {
          const originLoc = PORTER_LOCATIONS[t.activeJob.originLocationId];
          const destLoc = PORTER_LOCATIONS[t.activeJob.destinationLocationId];
          if (isActiveRun) {
            mobObjectiveEl.textContent = destLoc.suiteNumber
              ? `Suite ${destLoc.suiteNumber} · ${destLoc.npcName}`
              : destLoc.buildingName;
          } else if (t.phase === 'awaiting_pickup') {
            mobObjectiveEl.textContent = `Talk to ${originLoc.npcName}`;
          } else if (!t.chapter1Complete && t.bankBalance >= t.busTicketGoal) {
            mobObjectiveEl.textContent = '🚌 Buy Ticket at Bus Depot!';
          } else if (t.trackedLeadLabel) {
            mobObjectiveEl.textContent = `→ ${t.trackedLeadLabel}`;
          } else if (isCh4) {
            const ft = t.foodTruckStatus;
            mobObjectiveEl.textContent =
              t.cateringReputation >= t.cateringRepGoal
                ? '🏆 5-Star Touring Truck!'
                : ft && ft.state === 'driving'
                ? `🚚 → ${ft.nextBayName.replace(' Vendor Lot', '')} · ${t.cateringReputation}★`
                : ft
                ? `🚚 ${ft.currentBayName.replace(' Vendor Lot', '')} (${ft.secondsRemaining}s) · ${t.cateringReputation}★`
                : `🚚 Tour · ${t.cateringReputation}/${t.cateringRepGoal} ★`;
          } else if (isCh3) {
            mobObjectiveEl.textContent =
              t.currentRealmId === 'midtown-subway-realm'
                ? '🚇 Subway Concourse'
                : !t.chapter3Complete && t.bankBalance >= t.estatePassGoal
                ? '🏦 Deposit $200 at First Bank!'
                : '🚇 Metro Midtown';
          } else if (isCh2) {
            mobObjectiveEl.textContent =
              t.currentRealmId === 'pm-sewer-maze-realm'
                ? '🕳️ Sewer Maze'
                : t.currentRealmId === 'toby-floor3-realm'
                ? "🦎 Toby's Apt (3F)"
                : t.currentRealmId === 'toby-floor2-realm'
                ? "Toby's Walk-Up (2F)"
                : !t.chapter2Complete && t.petsFedCount >= t.minPetFeedings && t.bankBalance >= t.railPassGoal
                ? '🚇 Buy Rail Pass at Terminal!'
                : `Port Mercer · 🦎 ${t.petsFedCount}/${t.minPetFeedings}`;
          } else if (!t.chapter1Complete) {
            mobObjectiveEl.textContent = `Goal: $${t.busTicketGoal} Bus Ticket`;
          } else {
            mobObjectiveEl.textContent = 'Free Roam';
          }
        }
        if (mobViolEl) {
          if (t.activeViolation === 'jaywalking') {
            mobViolEl.style.display = 'inline-block';
            mobViolEl.textContent = '🚨 Jaywalk';
          } else if (t.activeViolation === 'red_light') {
            mobViolEl.style.display = 'inline-block';
            mobViolEl.textContent = '🚨 Red';
          } else {
            mobViolEl.style.display = 'none';
          }
        }
        if (mobHpBar) {
          mobHpBar.style.width = `${t.health}%`;
          mobHpBar.classList.toggle('low', t.health < 35);
          mobHpBar.classList.toggle('mid', t.health >= 35 && t.health < 70);
        }
        if (mobStamBar) {
          mobStamBar.style.width = `${t.stamina}%`;
          mobStamBar.classList.toggle('low', t.stamina < 30);
          mobStamBar.classList.toggle('mid', t.stamina >= 30 && t.stamina < 60);
        }
        if (mobCondWrap) {
          mobCondWrap.style.display = isActiveRun ? 'inline-flex' : 'none';
        }
        if (mobCondBar) {
          mobCondBar.style.width = `${t.packageCondition}%`;
        }

        // Destination Compass overlaid on the Map icon while navigating with the map closed
        const dyn = t.minimapDynamic;
        let compassTarget: { x: number; y: number } | null = null;
        let compassTone: 'delivery' | 'lead' | 'pickup' = 'delivery';

        if (isActiveRun) {
          const destLoc = PORTER_LOCATIONS[t.activeJob.destinationLocationId];
          // Once inside a multi-suite office tower, hide the compass so suite navigation relies on the plaques
          const r = destLoc.buildingRect;
          const insideSuiteTower =
            Boolean(destLoc.buildingGroup) &&
            t.playerGrid.x >= r.minX &&
            t.playerGrid.x <= r.maxX &&
            t.playerGrid.y >= r.minY &&
            t.playerGrid.y <= r.maxY;
          if (!insideSuiteTower) {
            compassTarget = { x: dyn.dropoffPos.x + 0.5, y: dyn.dropoffPos.y + 0.5 };
            compassTone = 'delivery';
          }
        } else if (t.phase === 'free_roam' && dyn.trackedLeadPos) {
          compassTarget = { x: dyn.trackedLeadPos.x + 0.5, y: dyn.trackedLeadPos.y + 0.5 };
          compassTone = 'lead';
        } else if (t.phase === 'free_roam' && dyn.busTicketReadyPin) {
          compassTarget = { x: dyn.busTicketReadyPin.x + 0.5, y: dyn.busTicketReadyPin.y + 0.5 };
          compassTone = 'pickup';
        } else if (t.phase === 'awaiting_pickup') {
          const pdx = dyn.pickupPos.x + 0.5 - dyn.playerGrid.x;
          const pdy = dyn.pickupPos.y + 0.5 - dyn.playerGrid.y;
          if (Math.hypot(pdx, pdy) > 2.5) {
            compassTarget = { x: dyn.pickupPos.x + 0.5, y: dyn.pickupPos.y + 0.5 };
            compassTone = 'pickup';
          }
        }

        let showCompass = false;
        if (compassTarget) {
          const dx = compassTarget.x - dyn.playerGrid.x;
          const dy = compassTarget.y - dyn.playerGrid.y;
          if (Math.hypot(dx, dy) > 1.6) {
            showCompass = true;
            const rawDeg = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
            if (smoothCompassDeg === null) {
              smoothCompassDeg = rawDeg;
            } else {
              const delta = ((((rawDeg - smoothCompassDeg) % 360) + 540) % 360) - 180;
              smoothCompassDeg += delta;
            }
            const rot = `rotate(${smoothCompassDeg.toFixed(1)}deg)`;
            if (mobCompassNeedle) mobCompassNeedle.style.transform = rot;
            if (tabCompassNeedle) tabCompassNeedle.style.transform = rot;
          }
        }
        if (!showCompass) {
          smoothCompassDeg = null;
        }

        const showMobCompass = showCompass && !isDrawerOpen;
        const showTabCompass = showCompass && userTopTab !== 'map';
        if (mobMapBtn) {
          mobMapBtn.classList.toggle('has-compass', showMobCompass);
          mobMapBtn.classList.toggle('lead', showMobCompass && compassTone === 'lead');
          mobMapBtn.classList.toggle('pickup', showMobCompass && compassTone === 'pickup');
        }
        if (mobCompassEl) {
          mobCompassEl.classList.toggle('active', showMobCompass);
          mobCompassEl.classList.toggle('lead', compassTone === 'lead');
          mobCompassEl.classList.toggle('pickup', compassTone === 'pickup');
        }
        if (tabCompassEl) {
          tabCompassEl.classList.toggle('active', showTabCompass);
          tabCompassEl.classList.toggle('lead', compassTone === 'lead');
          tabCompassEl.classList.toggle('pickup', compassTone === 'pickup');
        }
      },
      onLog: appendLog,
      onDialogue: payload => {
        if (!dialogueOverlay || !dialogueSpeaker || !dialogueRole || !dialogueText || !dialogueActions) {
          return;
        }
        if (!payload) {
          dialogueOverlay.style.display = 'none';
          setMinimapPreview(null);
          return;
        }
        dialogueSpeaker.textContent = payload.speaker;
        dialogueRole.textContent = payload.role;
        dialogueText.textContent = payload.text;

        const summary = payload.deliverySummary;
        const offers = payload.jobOffers ?? [];
        const dinerMenu = payload.dinerMenu ?? [];
        const hasBothResultAndNext = Boolean(summary) && offers.length > 0;
        const hasBothMenuAndJobs = !summary && dinerMenu.length > 0 && offers.length > 0;

        const makePbStar = (title: string = 'New Personal Best!') => {
          const star = document.createElement('span');
          star.className = 'pt-pb-star';
          star.title = title;
          star.textContent = '★';
          return star;
        };

        if (dialogueBadge) {
          if (summary) {
            dialogueBadge.className = `pt-rating-badge ${summary.rating}`;
            dialogueBadge.textContent = `${summary.ratingLabel} · Grade ${summary.grade}`;
            if (summary.newBests.grade) {
              dialogueBadge.appendChild(makePbStar('New Best Grade!'));
            }
            dialogueBadge.style.display = 'inline-flex';
          } else {
            dialogueBadge.style.display = 'none';
          }
        }

        // 1. Build Delivery Result panel (if applicable)
        if (dialogueSummary) {
          dialogueSummary.innerHTML = '';
          if (summary) {
            const durationSec = document.createElement('div');
            durationSec.className = 'pt-summary-section';

            const durationTitle = document.createElement('div');
            durationTitle.className = 'pt-summary-title';
            durationTitle.textContent = 'Delivery Duration';
            durationSec.appendChild(durationTitle);

            const durationGrid = document.createElement('div');
            durationGrid.className = 'pt-duration-grid';

            const expectedCell = document.createElement('div');
            expectedCell.className = 'pt-duration-cell';
            const expectedLbl = document.createElement('span');
            expectedLbl.textContent = 'Expected';
            const expectedVal = document.createElement('strong');
            expectedVal.textContent = formatTime(summary.expectedDurationSec);
            expectedCell.append(expectedLbl, expectedVal);

            const actualCell = document.createElement('div');
            actualCell.className = 'pt-duration-cell';
            const actualLbl = document.createElement('span');
            actualLbl.textContent = 'Actual';
            const actualVal = document.createElement('strong');
            actualVal.textContent = formatTime(summary.actualDurationSec);
            if (summary.newBests.time) {
              actualVal.appendChild(makePbStar('New Best Time!'));
            }
            actualCell.append(actualLbl, actualVal);

            const diff = Math.round((summary.actualDurationSec - summary.expectedDurationSec) * 10) / 10;
            const deltaPill = document.createElement('span');
            if (diff < -0.05) {
              deltaPill.className = 'pt-duration-delta ahead';
              deltaPill.textContent = `${Math.abs(diff).toFixed(1)}s faster`;
            } else if (diff > 0.05) {
              deltaPill.className = 'pt-duration-delta late';
              deltaPill.textContent = `+${diff.toFixed(1)}s over`;
            } else {
              deltaPill.className = 'pt-duration-delta on-time';
              deltaPill.textContent = 'On schedule';
            }

            durationGrid.append(expectedCell, actualCell, deltaPill);
            durationSec.appendChild(durationGrid);
            dialogueSummary.appendChild(durationSec);

            const paySec = document.createElement('div');
            paySec.className = 'pt-summary-section';

            const payTitle = document.createElement('div');
            payTitle.className = 'pt-summary-title';
            payTitle.textContent = 'Payment Breakdown';
            paySec.appendChild(payTitle);

            const payTable = document.createElement('div');
            payTable.className = 'pt-payment-table';

            const addPayRow = (
              op: string,
              label: string,
              note: string | null,
              valueText: string,
              tone: 'neutral' | 'positive' | 'negative',
              isTotal: boolean = false,
              isBest: boolean = false,
              bestTitle?: string
            ) => {
              const row = document.createElement('div');
              row.className = `pt-payment-row${isTotal ? ' total' : ''}`;

              const left = document.createElement('span');
              left.className = 'pt-pay-label';
              const opSpan = document.createElement('span');
              opSpan.className = 'pt-pay-op';
              opSpan.textContent = op;
              const lblText = document.createElement('span');
              lblText.textContent = label;
              left.append(opSpan, lblText);

              if (note) {
                const noteSpan = document.createElement('span');
                noteSpan.className = 'pt-pay-note';
                noteSpan.textContent = note;
                left.appendChild(noteSpan);
              }

              const valSpan = document.createElement('strong');
              valSpan.className = `pt-pay-val ${tone}`;
              valSpan.textContent = valueText;
              if (isBest) {
                valSpan.appendChild(makePbStar(bestTitle));
              }

              row.append(left, valSpan);
              payTable.appendChild(row);
            };

            const p = summary.payment;
            addPayRow('', 'Base Fee', null, formatMoney(p.baseFee), 'neutral');
            addPayRow(
              '+',
              'Tip',
              null,
              `+${formatMoney(p.tip)}`,
              p.tip > 0 ? 'positive' : 'neutral',
              false,
              summary.newBests.tip,
              'New Best Tip!'
            );
            addPayRow(
              '−',
              'Condition Penalty',
              `(${summary.packageCondition}% condition)`,
              p.conditionPenalty > 0 ? `-${formatMoney(p.conditionPenalty)}` : '$0.00',
              p.conditionPenalty > 0 ? 'negative' : 'neutral'
            );
            addPayRow(
              '−',
              'Traffic Fines',
              summary.violationSeconds > 0 ? `(${summary.violationSeconds.toFixed(1)}s violating)` : '(Clean record)',
              p.fines > 0 ? `-${formatMoney(p.fines)}` : '$0.00',
              p.fines > 0 ? 'negative' : 'neutral',
              false,
              summary.newBests.fines,
              'New Best (Lowest) Fines!'
            );
            addPayRow(
              '=',
              'Total Payout',
              null,
              formatMoney(p.total),
              p.total < 0 ? 'negative' : 'neutral',
              true,
              summary.newBests.payout,
              'New Best Payout!'
            );
            if (typeof summary.cateringRepGain === 'number' && typeof summary.cateringRepAfter === 'number') {
              addPayRow(
                '🚚',
                "Toby's Truck Rep",
                `(${summary.cateringRepAfter} / 100 ★)`,
                `+${summary.cateringRepGain} ★`,
                'positive',
                false
              );
            }

            const equationLine = document.createElement('div');
            equationLine.className = 'pt-payment-equation';
            equationLine.textContent = `${formatMoney(p.baseFee)} + ${formatMoney(p.tip)} − ${formatMoney(p.conditionPenalty)} − ${formatMoney(p.fines)} = ${formatMoney(p.total)}  ·  Bank: ${formatMoney(summary.bankBalanceAfter)}`;

            paySec.append(payTable, equationLine);
            dialogueSummary.appendChild(paySec);

            if (summary.notesToSelf.length > 0) {
              const noteBox = document.createElement('div');
              noteBox.className = 'pt-note-to-self';
              const noteLabel = document.createElement('span');
              noteLabel.className = 'pt-note-label';
              noteLabel.textContent = summary.notesToSelf.length > 1 ? 'Notes to self' : 'Note to self';
              noteBox.appendChild(noteLabel);

              if (summary.notesToSelf.length === 1) {
                const noteText = document.createElement('span');
                noteText.textContent = summary.notesToSelf[0];
                noteBox.appendChild(noteText);
              } else {
                const list = document.createElement('ul');
                list.className = 'pt-note-list';
                for (const note of summary.notesToSelf) {
                  const li = document.createElement('li');
                  li.textContent = note;
                  list.appendChild(li);
                }
                noteBox.appendChild(list);
              }
              dialogueSummary.appendChild(noteBox);
            }
          }
        }

        // 2. Build Food Counter Menu panel (if applicable)
        if (dialogueMenu) {
          dialogueMenu.innerHTML = '';

          if (dinerMenu.length > 0) {
            const menuHeader = document.createElement('div');
            menuHeader.className = 'pt-summary-title';
            const bankStr = latestTelemetry ? formatMoney(latestTelemetry.bankBalance) : '$0.00';
            menuHeader.textContent = `${payload.dinerMenuTitle ?? 'Counter Menu'} (Bank: ${bankStr})`;
            dialogueMenu.appendChild(menuHeader);

            for (const entry of dinerMenu) {
              const btn = document.createElement('button');
              btn.type = 'button';
              btn.className = 'pt-offer-card diner';
              btn.disabled = !entry.canAfford || entry.alreadyFull;

              const head = document.createElement('div');
              head.className = 'pt-offer-head pt-diner-head';

              const nameEl = document.createElement('strong');
              nameEl.textContent = entry.item.name;

              const priceBadge = document.createElement('span');
              priceBadge.className = `pt-mini-pill ${entry.item.cost === 0 ? 'unlock' : entry.canAfford ? 'outbound' : 'diner-unaffordable'}`;
              priceBadge.textContent = entry.item.cost === 0 ? 'FREE' : formatMoney(entry.item.cost);

              head.append(nameEl, priceBadge);

              const specs = document.createElement('div');
              specs.className = 'pt-offer-specs';
              if (entry.item.isPetFood) {
                const petTag = document.createElement('span');
                petTag.className = 'pt-offer-spec pt-spec-heal';
                petTag.textContent = "🦎 For Toby's 3F Pets";
                const packTag = document.createElement('span');
                packTag.className = 'pt-offer-spec';
                packTag.textContent = `🎒 Carrying: ${latestTelemetry?.petFoodPacks ?? 0}`;
                specs.append(petTag, packTag);
              } else {
                const hpTag = document.createElement('span');
                hpTag.className = 'pt-offer-spec pt-spec-heal';
                hpTag.textContent = entry.item.healHp >= 100 ? '❤️ Full Health' : `❤️ +${entry.item.healHp} HP`;
                const stamTag = document.createElement('span');
                stamTag.className = 'pt-offer-spec';
                stamTag.textContent =
                  entry.item.restoreStamina >= 100 ? '⚡ Full Stamina' : `⚡ +${entry.item.restoreStamina} Stamina`;
                specs.append(hpTag, stamTag);
              }

              const desc = document.createElement('div');
              desc.className = 'pt-offer-pitch';
              desc.textContent = entry.alreadyFull
                ? 'Already at full Health & Stamina!'
                : !entry.canAfford
                ? `${entry.item.description} (Need ${formatMoney(entry.item.cost)})`
                : entry.item.description;

              btn.append(head, specs, desc);
              btn.addEventListener('click', () => entry.callback());
              dialogueMenu.appendChild(btn);
            }
          }
        }

        // 3. Build Available Jobs / Tips panel (if applicable)
        if (dialogueOffers) {
          dialogueOffers.innerHTML = '';

          if (offers.length > 0) {
            const hasOnlyLocal = offers.every(o => o.isLocalNpc);
            const offersHeader = document.createElement('div');
            offersHeader.className = 'pt-summary-title';
            offersHeader.textContent = hasOnlyLocal
              ? offers.length === 1
                ? 'Job Details (Hover to Preview Route on Map)'
                : 'Available Jobs Here (Hover to Preview Route on Map)'
              : 'Available Next Steps (Hover to Preview on Map)';
            dialogueOffers.appendChild(offersHeader);

            for (const offer of offers) {
              const btn = document.createElement('button');
              btn.type = 'button';
              btn.className = `pt-offer-card ${offer.isLocalNpc ? 'outbound' : 'tip'}`;

              const head = document.createElement('div');
              head.className = 'pt-offer-head';

              const kindBadge = document.createElement('span');
              kindBadge.className = `pt-mini-pill ${offer.isLocalNpc ? 'outbound' : 'tip'}`;
              kindBadge.textContent = offer.isLocalNpc ? '📦 Available Here' : '💡 Word on the Street';

              const title = document.createElement('strong');
              title.textContent = offer.isLocalNpc
                ? offer.job.title
                : `Check in with ${offer.originNpcName} at ${offer.originBuildingName}`;

              head.append(kindBadge, title);

              if (offer.isLocalNpc && offer.unlocksNewZones.length > 0) {
                const zoneTag = document.createElement('span');
                zoneTag.className = 'pt-mini-pill unlock';
                zoneTag.textContent = `🔓 Opens ${offer.unlocksNewZones.map(z => PORTER_ZONES[z].name).join(' + ')}`;
                head.appendChild(zoneTag);
              }

              btn.appendChild(head);

              if (offer.isLocalNpc) {
                const routeLine = document.createElement('div');
                routeLine.className = 'pt-offer-route';
                routeLine.textContent = `${offer.job.subtitle} · ${offer.job.packageName}`;

                const specs = document.createElement('div');
                specs.className = 'pt-offer-specs';
                const specTexts = [
                  `⏱ Est. ${formatTime(offer.job.parTimeSec)}`,
                  `💵 ${formatMoney(offer.job.basePay)} base + up to ${formatMoney(offer.job.maxTip)} tip`,
                  ...offer.job.hazardTags
                ];
                for (const st of specTexts) {
                  const sp = document.createElement('span');
                  sp.className = 'pt-offer-spec';
                  sp.textContent = st;
                  specs.appendChild(sp);
                }

                const noteLine = document.createElement('div');
                noteLine.className = 'pt-offer-pitch';
                noteLine.textContent = summary ? offer.pitch : offer.job.packageNote;

                const cta = document.createElement('div');
                cta.className = 'pt-offer-cta';
                cta.textContent = '📦 Click to Accept Parcel & Start Clock →';

                btn.append(routeLine, specs, noteLine, cta);

                btn.addEventListener('mouseenter', () => setMinimapPreview(offer.job));
                btn.addEventListener('mouseleave', () => setMinimapPreview(null));
                btn.addEventListener('focus', () => setMinimapPreview(offer.job));
                btn.addEventListener('blur', () => setMinimapPreview(null));
              } else {
                const pitch = document.createElement('div');
                pitch.className = 'pt-offer-pitch';
                pitch.textContent = offer.pitch;

                const cta = document.createElement('div');
                cta.className = 'pt-offer-cta';
                cta.textContent = `🧭 Head to ${offer.originBuildingName} in Free Roam to talk to ${offer.originNpcName} →`;

                btn.append(pitch, cta);

                btn.addEventListener('mouseenter', () => setMinimapLocationPreview(offer.job.originLocationId));
                btn.addEventListener('mouseleave', () => setMinimapLocationPreview(null));
                btn.addEventListener('focus', () => setMinimapLocationPreview(offer.job.originLocationId));
                btn.addEventListener('blur', () => setMinimapLocationPreview(null));
              }

              btn.addEventListener('click', () => {
                setMinimapPreview(null);
                offer.callback();
              });

              dialogueOffers.appendChild(btn);
            }
          }
        }

        // 4. Configure Dialog Tabs: tabbed for (Delivery Result + What's Next) OR (Diner Menu + Lunch Jobs)
        if (hasBothResultAndNext) {
          dialogPrimaryMode = 'summary';
          if (dialogueTabsEl) dialogueTabsEl.style.display = 'grid';
          if (dialogueTabResultBtn) dialogueTabResultBtn.textContent = '📦 Delivery Result';
          if (dialogueTabNextBtn) dialogueTabNextBtn.textContent = `🗺️ What’s Next (${offers.length})`;
          applyDialogTab(payload.defaultDialogTab ?? 'result');
        } else if (hasBothMenuAndJobs) {
          dialogPrimaryMode = 'menu';
          if (dialogueTabsEl) dialogueTabsEl.style.display = 'grid';
          if (dialogueTabResultBtn) dialogueTabResultBtn.textContent = '🍽️ Counter Menu';
          if (dialogueTabNextBtn) {
            dialogueTabNextBtn.textContent = `${payload.secondaryTabLabel ?? '🥡 Deliveries'} (${offers.length})`;
          }
          applyDialogTab(payload.defaultDialogTab ?? 'result');
        } else {
          if (dialogueTabsEl) dialogueTabsEl.style.display = 'none';
          if (dialogueSummary) dialogueSummary.style.display = summary ? 'flex' : 'none';
          if (dialogueMenu) dialogueMenu.style.display = dinerMenu.length > 0 ? 'flex' : 'none';
          if (dialogueOffers) dialogueOffers.style.display = offers.length > 0 ? 'flex' : 'none';
        }

        dialogueActions.innerHTML = '';
        for (const action of payload.actions) {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = `pt-btn${action.primary ? ' pt-btn-primary' : ''}`;
          btn.textContent = action.label;
          btn.addEventListener('click', () => {
            setMinimapPreview(null);
            action.callback();
          });
          dialogueActions.appendChild(btn);
        }
        dialogueOverlay.style.display = 'flex';
      }
    });

    const phaserGame = new Phaser.Game({
      type: Phaser.WEBGL,
      width: 800,
      height: 550,
      parent: 'pt-game-container',
      backgroundColor: '#142218',
      scene: [PorterPreloader, gameScene],
      scale: {
        mode: Phaser.Scale.RESIZE,
        autoCenter: Phaser.Scale.NO_CENTER
      }
    });

    const onViewportResize = () => {
      if (window.scrollY !== 0 || window.scrollX !== 0) {
        window.scrollTo(0, 0);
      }
      phaserGame.scale.refresh();
    };
    window.visualViewport?.addEventListener('resize', onViewportResize);
    window.visualViewport?.addEventListener('scroll', onViewportResize);

    // Tab event listeners
    topStatusTabBtn?.addEventListener('click', () => setTopTab('status'));
    topMapTabBtn?.addEventListener('click', () => setTopTab('map'));

    bottomTabBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const tab = btn.dataset.ptBottomTab as 'records' | 'log' | undefined;
        if (tab) setBottomTab(tab);
      });
    });

    dialogueTabResultBtn?.addEventListener('click', () => {
      if (activeDialogTab !== 'result') {
        setMinimapPreview(null);
        applyDialogTab('result');
      }
    });
    dialogueTabNextBtn?.addEventListener('click', () => {
      if (activeDialogTab !== 'next') {
        applyDialogTab('next');
      }
    });

    weatherButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        const mode = btn.dataset.ptWeather as WeatherMode | undefined;
        if (mode) gameScene.setWeather(mode);
      });
    });

    const handleBusTicketTravel = () => {
      const cur = latestTelemetry?.activeChapter ?? 'chapter1';
      const hasCh3 = Boolean(latestTelemetry?.chapter2Complete);
      const hasCh4 = Boolean(latestTelemetry?.chapter3Complete);
      const targetChapter =
        cur === 'chapter1'
          ? 'chapter2'
          : cur === 'chapter2'
          ? hasCh3
            ? 'chapter3'
            : 'chapter1'
          : cur === 'chapter3'
          ? hasCh4
            ? 'chapter4'
            : 'chapter1'
          : 'chapter1';
      closeDrawer(true, false);
      closeJobBoard();
      gameScene.travelToChapter(targetChapter);
    };

    busTravelBtn?.addEventListener('click', handleBusTicketTravel);
    mobBusTravelBtn?.addEventListener('click', handleBusTicketTravel);
    goalTravelBtn?.addEventListener('click', handleBusTicketTravel);

    restartBtn?.addEventListener('click', () => {
      closeJobBoard();
      gameScene.restartDay(true);
    });

    clearBestBtn?.addEventListener('click', () => {
      gameScene.clearBestRecord();
    });

    recordsPastRunsBtn?.addEventListener('click', () => openJobBoard());

    openJobsBtn?.addEventListener('click', () => {
      if (jobBoardOverlay && jobBoardOverlay.style.display === 'flex') {
        closeJobBoard();
      } else {
        openJobBoard();
      }
    });

    closeJobsBtn?.addEventListener('click', () => closeJobBoard());

    resetCareerBtn?.addEventListener('click', () => {
      closeJobBoard();
      gameScene.resetCareer();
    });

    // Mobile slide-out drawer triggers, light-dismiss, quick actions & Escape key
    mobMapBtn?.addEventListener('click', () => openDrawer('map', mobMapBtn));
    mobDrawerBtn?.addEventListener('click', () => openDrawer('status', mobDrawerBtn));
    drawerCloseBtn?.addEventListener('click', () => closeDrawer(false, true));

    sidebarDrawer?.addEventListener('click', event => {
      if (!mobileMedia.matches || !isDrawerOpen || !drawerSheet) return;
      if (!drawerSheet.contains(event.target as Node)) {
        closeDrawer(false, true);
      }
    });

    mobOpenJobsBtn?.addEventListener('click', () => {
      openJobBoard();
    });

    mobRestartBtn?.addEventListener('click', () => {
      closeDrawer(true, false);
      closeJobBoard();
      gameScene.restartDay(true);
    });

    const onDocumentKeydown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (isDrawerOpen) {
        closeDrawer(false, true);
      } else if (isJobBoardOpen) {
        closeJobBoard();
      }
    };
    document.addEventListener('keydown', onDocumentKeydown);

    return {
      phaserGame,
      destroy() {
        document.removeEventListener('keydown', onDocumentKeydown);
        mobileMedia.removeEventListener('change', onMediaChange);
        window.visualViewport?.removeEventListener('resize', onViewportResize);
        window.visualViewport?.removeEventListener('scroll', onViewportResize);
        drawerObserver?.disconnect();
        setBackgroundInert(false);
        phaserGame.destroy(true);
      }
    };
  }
};
