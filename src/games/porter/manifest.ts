import Phaser from 'phaser';
import { GameDefinition, GameMountContext, MountedGameHandle } from '../../shared/host';
import { PorterPreloader } from './scenes/Preloader';
import { PorterGameScene, PorterTelemetry } from './scenes/GameScene';
import { PORTER_JOBS, PORTER_LOCATIONS, PORTER_ZONES, PorterJobConfig, PorterLocationId } from './config/realms';
import { WeatherMode } from './systems/WeatherShadeSystem';
import { PorterMinimapRenderer } from './ui/MinimapRenderer';
import { getPorterTemplate } from './ui/template';
import './ui/style.css';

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

    const clockEl = rootEl.querySelector('#pt-clock') as HTMLElement | null;
    const tipEl = rootEl.querySelector('#pt-tip') as HTMLElement | null;
    const crossingsEl = rootEl.querySelector('#pt-crossings') as HTMLElement | null;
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
    const minimapCardEl = rootEl.querySelector('#pt-minimap-card') as HTMLElement | null;
    const minimapToggleBtn = rootEl.querySelector('#pt-minimap-toggle') as HTMLButtonElement | null;
    const minimap = minimapCanvas ? new PorterMinimapRenderer(minimapCanvas) : null;

    const dialogueOverlay = rootEl.querySelector('#pt-dialogue-overlay') as HTMLElement | null;
    const dialogueSpeaker = rootEl.querySelector('#pt-dialogue-speaker') as HTMLElement | null;
    const dialogueBadge = rootEl.querySelector('#pt-dialogue-badge') as HTMLElement | null;
    const dialogueRole = rootEl.querySelector('#pt-dialogue-role') as HTMLElement | null;
    const dialogueText = rootEl.querySelector('#pt-dialogue-text') as HTMLElement | null;
    const dialogueSummary = rootEl.querySelector('#pt-dialogue-summary') as HTMLElement | null;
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

    let latestTelemetry: PorterTelemetry | null = null;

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

    const setMinimapPreview = (job: PorterJobConfig | null) => {
      minimap?.setPreviewJob(job);
      if (minimapTitleEl) {
        minimapTitleEl.textContent = job ? `Route: ${job.title}` : 'Neighborhood Map';
      }
      minimapCardEl?.classList.toggle('previewing', Boolean(job));
    };

    const setMinimapLocationPreview = (locationId: PorterLocationId | null) => {
      minimap?.setPreviewLocation(locationId);
      if (minimapTitleEl) {
        minimapTitleEl.textContent = locationId
          ? `Lead: ${PORTER_LOCATIONS[locationId].buildingName}`
          : 'Neighborhood Map';
      }
      minimapCardEl?.classList.toggle('previewing', Boolean(locationId));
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
    };

    const gameScene = new PorterGameScene();

    const closeJobBoard = () => {
      if (jobBoardOverlay) jobBoardOverlay.style.display = 'none';
      setMinimapPreview(null);
    };

    const openJobBoard = () => {
      if (!jobBoardOverlay || !jobBoardList) return;
      const career = gameScene.getCareerState();
      const activeJob = gameScene.getActiveJob();
      const totalZones = 1 + Object.keys(PORTER_ZONES).length;
      const openZonesCount = 1 + career.unlockedZones.length;

      if (careerSummaryEl) {
        careerSummaryEl.textContent = `Bank: ${formatMoney(career.bankBalance)} · ${career.unlockedJobs.length} / ${PORTER_JOBS.length} Jobs · ${openZonesCount} / ${totalZones} Zones`;
      }

      jobBoardList.innerHTML = '';

      for (const job of PORTER_JOBS) {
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
          ? job.title
          : `💡 Lead at ${originLoc.buildingName}`;
        const subEl = document.createElement('div');
        subEl.className = 'pt-job-item-sub';
        subEl.textContent = !isUnlocked
          ? 'Complete deliveries and follow NPC tips to discover this route.'
          : hasCompletedBefore
          ? `${job.subtitle} · Expected ${formatTime(job.parTimeSec)} · Base $${job.basePay} + $${job.maxTip} tip`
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
          if (hasCompletedBefore) {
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

    gameScene.setHUDCallbacks({
      onMapChanged: terrain => {
        minimap?.setTerrain(terrain);
      },
      onOpenJobBoard: () => openJobBoard(),
      onTelemetry: t => {
        latestTelemetry = t;
        minimap?.setDynamic(t.minimapDynamic);

        const totalZones = 1 + Object.keys(PORTER_ZONES).length;
        if (dayLoopEl) {
          dayLoopEl.textContent = t.phase === 'free_roam' ? 'Free Roam' : `Loop #${t.dayLoop}`;
          dayLoopEl.classList.toggle('free-roam', t.phase === 'free_roam');
        }
        if (bankPillEl) {
          bankPillEl.textContent = `💵 Bank: ${formatMoney(t.bankBalance)}`;
          bankPillEl.classList.toggle('positive', t.bankBalance > 0);
          bankPillEl.classList.toggle('negative', t.bankBalance < 0);
        }
        if (zonesPillEl) zonesPillEl.textContent = `${1 + t.unlockedZones.length} / ${totalZones} Zones Open`;
        if (jobSubtitleEl) {
          if (t.phase === 'free_roam') {
            jobSubtitleEl.textContent = t.trackedLeadLabel
              ? `Free Roam — Navigate to ${t.trackedLeadLabel} to hear job details`
              : 'Free Roam — Visit any NPC with a gold beacon to hear available jobs';
          } else {
            jobSubtitleEl.textContent = `${t.activeJob.title} — ${t.activeJob.subtitle}`;
          }
        }
        if (recordsTitleEl) recordsTitleEl.textContent = `${t.activeJob.title} Records`;

        if (clockEl) clockEl.textContent = formatTime(t.elapsedSec);
        if (tipEl) tipEl.textContent = `$${t.liveTip.toFixed(2)}`;
        if (crossingsEl) {
          crossingsEl.textContent = String(t.avenueCrossings);
        }
        if (healthBar) {
          healthBar.style.width = `${t.health}%`;
          healthBar.classList.toggle('low', t.health < 35);
          healthBar.classList.toggle('mid', t.health >= 35 && t.health < 70);
        }
        if (healthVal) {
          const healStr = t.healthRate > 0.05 && t.health < 100 ? ` (+${t.healthRate.toFixed(1)}/s)` : '';
          healthVal.textContent = `${t.health}%${healStr}`;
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
          const zoneLabel =
            t.exposure === 'shaded'
              ? 'Shaded'
              : t.exposure === 'sunny'
              ? 'Sunny'
              : t.exposure === 'road'
              ? 'Roadway'
              : 'Indoors';
          exposurePill.className = `pt-exposure-pill ${t.exposure}${t.inPenaltyZone ? ' penalty' : ''}`;
          exposurePill.textContent = `${zoneLabel} (${rateStr})`;
        }
        if (condBar) condBar.style.width = t.phase === 'free_roam' ? '0%' : `${t.packageCondition}%`;
        if (condVal) condVal.textContent = t.phase === 'free_roam' ? 'No Parcel' : `${t.packageCondition}%`;
        if (finesEl) {
          finesEl.textContent =
            t.phase === 'free_roam'
              ? 'Direct to Bank'
              : t.trafficFines > 0
              ? `-$${t.trafficFines.toFixed(2)}`
              : '$0.00';
          finesEl.classList.toggle('has-fines', t.phase !== 'free_roam' && t.trafficFines > 0);
        }
        if (violationPill) {
          if (t.activeViolation === 'jaywalking') {
            violationPill.className = 'pt-violation-pill violating';
            violationPill.textContent = '🚨 Jaywalking (-$0.75/s)';
          } else if (t.activeViolation === 'red_light') {
            violationPill.className = 'pt-violation-pill violating';
            violationPill.textContent = '🚨 Red Light (-$0.50/s)';
          } else {
            violationPill.className = 'pt-violation-pill legal';
            violationPill.textContent = 'Legal';
          }
        }
        if (weatherLabelEl) weatherLabelEl.textContent = t.weatherLabel;
        if (nextSignalEl) nextSignalEl.textContent = t.nextSignalText;

        if (t.bestRecord) {
          const rec = t.bestRecord;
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
          if (clearBestBtn) clearBestBtn.disabled = false;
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
          if (clearBestBtn) clearBestBtn.disabled = true;
        }

        weatherButtons.forEach(btn => {
          btn.classList.toggle('active', btn.dataset.ptWeather === t.weather);
        });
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

        if (dialogueSummary) {
          dialogueSummary.innerHTML = '';
          if (summary) {
            // 1. Expected vs Actual Delivery Duration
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

            // 2. Payment Breakdown: Base Fee + Tip - Condition Penalty - Traffic Fines = Total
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

            dialogueSummary.style.display = 'flex';
          } else {
            dialogueSummary.style.display = 'none';
          }
        }

        // 3. In-Person NPC Job Details (when standing next to origin NPC) & Hot Tips (walk to another NPC)
        if (dialogueOffers) {
          dialogueOffers.innerHTML = '';
          const offers = payload.jobOffers ?? [];
          if (offers.length > 0) {
            const hasOnlyLocal = offers.every(o => o.isLocalNpc);
            const offersHeader = document.createElement('div');
            offersHeader.className = 'pt-summary-title';
            offersHeader.textContent = hasOnlyLocal
              ? offers.length === 1
                ? 'Job Details (Route Previewed on Map)'
                : 'Available Jobs Here (Hover to Preview Route on Map)'
              : 'What’s Next? (Hover to Preview on Map)';
            dialogueOffers.appendChild(offersHeader);

            // Auto-preview the route when standing in front of an NPC offering a single local job
            if (offers.length === 1 && offers[0].isLocalNpc && !summary) {
              setMinimapPreview(offers[0].job);
            }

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
                // Full job contract details visible ONLY because the player is standing next to this NPC!
                const routeLine = document.createElement('div');
                routeLine.className = 'pt-offer-route';
                routeLine.textContent = `${offer.job.subtitle} · ${offer.job.packageName}`;

                const specs = document.createElement('div');
                specs.className = 'pt-offer-specs';
                const specTexts = [
                  `⏱ Est. ${formatTime(offer.job.parTimeSec)}`,
                  `💵 $${offer.job.basePay} base + up to $${offer.job.maxTip} tip`,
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
                btn.addEventListener('mouseleave', () => {
                  if (offers.length === 1 && !summary) {
                    setMinimapPreview(offer.job);
                  } else {
                    setMinimapPreview(null);
                  }
                });
                btn.addEventListener('focus', () => setMinimapPreview(offer.job));
                btn.addEventListener('blur', () => {
                  if (!(offers.length === 1 && !summary)) {
                    setMinimapPreview(null);
                  }
                });
              } else {
                // Tip about another NPC elsewhere: show only the rumor + walk-there prompt (no remote job details!)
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

            dialogueOffers.style.display = 'flex';
          } else {
            dialogueOffers.style.display = 'none';
          }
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
        autoCenter: Phaser.Scale.CENTER_BOTH
      }
    });

    weatherButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        const mode = btn.dataset.ptWeather as WeatherMode | undefined;
        if (mode) gameScene.setWeather(mode);
      });
    });

    restartBtn?.addEventListener('click', () => {
      closeJobBoard();
      gameScene.restartDay(true);
    });

    clearBestBtn?.addEventListener('click', () => {
      gameScene.clearBestRecord();
    });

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

    minimapToggleBtn?.addEventListener('click', () => {
      const collapsed = minimapCardEl?.classList.toggle('collapsed');
      if (minimapToggleBtn) {
        minimapToggleBtn.textContent = collapsed ? '+' : '−';
      }
      if (!collapsed && latestTelemetry) {
        minimap?.setDynamic(latestTelemetry.minimapDynamic);
      }
    });

    return {
      phaserGame,
      destroy() {
        phaserGame.destroy(true);
      }
    };
  }
};
