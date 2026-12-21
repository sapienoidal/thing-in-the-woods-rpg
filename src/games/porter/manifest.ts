import Phaser from 'phaser';
import { GameDefinition, GameMountContext, MountedGameHandle } from '../../shared/host';
import { PorterPreloader } from './scenes/Preloader';
import { PorterGameScene } from './scenes/GameScene';
import { WeatherMode } from './systems/WeatherShadeSystem';
import { getPorterTemplate } from './ui/template';
import './ui/style.css';

export const porterGame: GameDefinition = {
  id: 'porter',
  name: 'Porter',
  subtitle: 'Urban Parcel Courier — Groundhog Day POC',
  description:
    'Smooth 2D top-down courier time-attack balancing red-light crossings, sun vs. shade stamina, slow neighborhood traffic, and indoor NPC deliveries.',
  projection: 'orthographic',
  badge: '2D Real-Time',
  accentColor: '#f59e0b',

  mount({ rootEl }: GameMountContext): MountedGameHandle {
    rootEl.innerHTML = getPorterTemplate();

    const dayLoopEl = rootEl.querySelector('#pt-day-loop') as HTMLElement | null;
    const clockEl = rootEl.querySelector('#pt-clock') as HTMLElement | null;
    const tipEl = rootEl.querySelector('#pt-tip') as HTMLElement | null;
    const crossingsEl = rootEl.querySelector('#pt-crossings') as HTMLElement | null;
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

    const dialogueOverlay = rootEl.querySelector('#pt-dialogue-overlay') as HTMLElement | null;
    const dialogueSpeaker = rootEl.querySelector('#pt-dialogue-speaker') as HTMLElement | null;
    const dialogueBadge = rootEl.querySelector('#pt-dialogue-badge') as HTMLElement | null;
    const dialogueRole = rootEl.querySelector('#pt-dialogue-role') as HTMLElement | null;
    const dialogueText = rootEl.querySelector('#pt-dialogue-text') as HTMLElement | null;
    const dialogueSummary = rootEl.querySelector('#pt-dialogue-summary') as HTMLElement | null;
    const dialogueActions = rootEl.querySelector('#pt-dialogue-actions') as HTMLElement | null;

    const weatherButtons = rootEl.querySelectorAll<HTMLButtonElement>('[data-pt-weather]');
    const restartBtn = rootEl.querySelector('#pt-restart-day') as HTMLButtonElement | null;
    const clearBestBtn = rootEl.querySelector('#pt-clear-best') as HTMLButtonElement | null;

    const formatTime = (sec: number) => {
      const m = Math.floor(sec / 60);
      const s = sec % 60;
      return `${m}:${s < 10 ? '0' : ''}${s.toFixed(1)}`;
    };

    const formatMoney = (amount: number) => {
      const abs = Math.abs(amount).toFixed(2);
      return amount < 0 ? `-$${abs}` : `$${abs}`;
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
    gameScene.setHUDCallbacks({
      onTelemetry: t => {
        if (dayLoopEl) dayLoopEl.textContent = `Day Loop #${t.dayLoop}`;
        if (clockEl) clockEl.textContent = formatTime(t.elapsedSec);
        if (tipEl) tipEl.textContent = `$${t.liveTip.toFixed(2)}`;
        if (crossingsEl) {
          crossingsEl.textContent = String(t.avenueCrossings);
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
        if (condBar) condBar.style.width = `${t.packageCondition}%`;
        if (condVal) condVal.textContent = `${t.packageCondition}%`;
        if (finesEl) {
          finesEl.textContent = t.trafficFines > 0 ? `-$${t.trafficFines.toFixed(2)}` : '$0.00';
          finesEl.classList.toggle('has-fines', t.trafficFines > 0);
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

        const formatFines = (fines: number) => (fines > 0 ? `-${formatMoney(fines)}` : '$0.00');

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
            // 1. Expected vs Actual Delivery Duration section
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

            // 2. Payment Breakdown section: base fee - condition penalty + tip - fines = total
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
            equationLine.textContent = `${formatMoney(p.baseFee)} + ${formatMoney(p.tip)} − ${formatMoney(p.conditionPenalty)} − ${formatMoney(p.fines)} = ${formatMoney(p.total)}`;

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

        dialogueActions.innerHTML = '';
        for (const action of payload.actions) {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = `pt-btn${action.primary ? ' pt-btn-primary' : ''}`;
          btn.textContent = action.label;
          btn.addEventListener('click', () => action.callback());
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
      gameScene.restartDay(true);
    });

    clearBestBtn?.addEventListener('click', () => {
      gameScene.clearBestRecord();
    });

    return {
      phaserGame,
      destroy() {
        phaserGame.destroy(true);
      }
    };
  }
};
