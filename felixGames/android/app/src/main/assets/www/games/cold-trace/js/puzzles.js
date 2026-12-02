import { t, getLang } from './localization.js';

export class PuzzleOverlay {
  constructor(audio, onClose) {
    this.audio = audio;
    this.onClose = onClose;
    this.modal = document.getElementById('puzzle-modal');
    this.titleEl = document.getElementById('puzzle-title');
    this.bodyEl = document.getElementById('puzzle-body');
    document.getElementById('puzzle-close').addEventListener('click', () => this.close());
  }

  close() {
    this.modal.classList.add('hidden');
    this.onClose?.();
  }

  openKeypad(expectedCode, hintText, onSolved) {
    this.titleEl.textContent = t('keypadTitle');
    let entered = '';
    this.bodyEl.innerHTML = `
      <p class="puzzle-hint">${hintText}</p>
      <div class="keypad-display" id="kp-disp">----</div>
      <div class="keypad-grid">
        ${['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', 'OK']
          .map((k) => `<button type="button" class="kp-btn" data-k="${k}">${k}</button>`)
          .join('')}
      </div>
    `;
    const disp = this.bodyEl.querySelector('#kp-disp');
    const refresh = () => {
      disp.textContent = entered.padEnd(expectedCode.length, '-');
    };
    refresh();

    this.bodyEl.querySelectorAll('.kp-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const k = btn.dataset.k;
        this.audio.playBeep(680, 0.05);
        if (k === 'C') {
          entered = '';
        } else if (k === 'OK') {
          if (entered === expectedCode) {
            this.audio.playBeep(1040, 0.14);
            this.close();
            onSolved();
            return;
          } else {
            this.audio.playBeep(220, 0.2);
            disp.classList.add('error');
            setTimeout(() => disp.classList.remove('error'), 350);
            entered = '';
          }
        } else if (entered.length < expectedCode.length) {
          entered += k;
        }
        refresh();
      });
    });
    this.modal.classList.remove('hidden');
  }

  openCircuit(onSolved) {
    this.titleEl.textContent = t('circuitTitle');
    const lang = getLang();
    // 4 rotating conduit nodes; target alignment is all 0 (horizontal flow -> 0 deg)
    const nodes = [1, 2, 3, 1]; // quarters of 90 deg
    this.bodyEl.innerHTML = `
      <p class="puzzle-hint">${
        lang === 'en'
          ? 'Rotate all 4 power conduits to align horizontal energy flow (0°).'
          : 'Gire os 4 condutores até alinhar o fluxo horizontal de energia (0°).'
      }</p>
      <div class="circuit-row" id="circuit-row"></div>
    `;
    const row = this.bodyEl.querySelector('#circuit-row');
    const render = () => {
      row.innerHTML = '';
      nodes.forEach((rot, idx) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'circuit-node' + (rot % 2 === 0 ? ' aligned' : '');
        b.innerHTML = `<span style="transform:rotate(${rot * 90}deg)">━━</span>`;
        b.addEventListener('click', () => {
          this.audio.playBeep(520 + idx * 90, 0.06);
          nodes[idx] = (nodes[idx] + 1) % 4;
          render();
          if (nodes.every((n) => n % 2 === 0)) {
            this.audio.playBeep(980, 0.18);
            setTimeout(() => {
              this.close();
              onSolved();
            }, 220);
          }
        });
        row.appendChild(b);
      });
    };
    render();
    this.modal.classList.remove('hidden');
  }

  openTerminal(title, logText, actionLabel, onConfirm) {
    this.titleEl.textContent = title || t('terminalTitle');
    this.bodyEl.innerHTML = `
      <div class="terminal-screen">${logText}</div>
      ${actionLabel ? `<button type="button" id="term-action-btn" class="btn-cyan">${actionLabel}</button>` : ''}
    `;
    const btn = this.bodyEl.querySelector('#term-action-btn');
    if (btn) {
      btn.addEventListener('click', () => {
        this.audio.playBeep(880, 0.12);
        this.close();
        onConfirm?.();
      });
    }
    this.modal.classList.remove('hidden');
  }
}
