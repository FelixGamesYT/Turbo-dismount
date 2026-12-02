import * as THREE from '../../../lib/three.module.js';
import { getLang, t } from './localization.js';
import { DOCUMENTS } from './narrative.js';

export class InteractionManager {
  constructor(player, facility, ai, puzzles, audio, state, callbacks) {
    this.player = player;
    this.facility = facility;
    this.ai = ai;
    this.puzzles = puzzles;
    this.audio = audio;
    this.state = state; // { flags, chapter }
    this.cb = callbacks || {};
    this.currentTarget = null;
  }

  findTarget() {
    const pPos = this.player.position;
    const fwd = new THREE.Vector3(0, 0, -1).applyEuler(
      new THREE.Euler(this.player.pitch, this.player.yaw, 0, 'YXZ')
    );

    let best = null;
    let bestScore = Infinity;
    for (let i = 0; i < this.facility.interactables.length; i++) {
      const it = this.facility.interactables[i];
      if (!it.active) continue;
      const toObj = it.pos.clone().sub(pPos);
      const dist = toObj.length();
      if (dist > it.radius) continue;
      const dot = toObj.normalize().dot(fwd);
      if (dot < 0.35) continue;
      const score = dist - dot;
      if (score < bestScore) {
        bestScore = score;
        best = it;
      }
    }
    this.currentTarget = best;
    return best;
  }

  getPromptLabel() {
    if (!this.currentTarget) return '';
    return getLang() === 'en' ? this.currentTarget.labelEn : this.currentTarget.labelPt;
  }

  interact() {
    const item = this.currentTarget;
    if (!item) return false;
    const lang = getLang();
    const flags = this.state.flags;

    if (item.type === 'terminal') {
      // Cell B-4 Terminal
      this.cb.onOpenPuzzle?.();
      this.puzzles.openTerminal(
        'ÉREBO-9 // CELA B-4',
        lang === 'en'
          ? 'SUBJECT: 09\nSTATUS: UNINDEXED\nCONTAINMENT LOCK: ACTIVE\n\n[EMERGENCY OVERRIDE AVAILABLE]'
          : 'SUJEITO: 09\nSTATUS: NÃO INDEXADO\nTRAVA DE CONTENÇÃO: ATIVA\n\n[LIBERAÇÃO DE EMERGÊNCIA DISPONÍVEL]',
        flags.cellUnlocked ? null : lang === 'en' ? 'UNLOCK CELL DOOR' : 'DESTRANCAR PORTA DA CELA',
        () => {
          flags.cellUnlocked = true;
          this.state.chapter = Math.max(this.state.chapter, 2);
          this.facility.openDoor('door_cell');
          this.audio.playDoorSlide();
          this.ai.trigger('cell_open');
          this.cb.onProgress?.();
        }
      );
      return true;
    }

    if (item.type === 'pickup') {
      item.active = false;
      item.mesh.visible = false;
      this.player.addItem('fuse');
      this.audio.playBeep(920, 0.1);
      this.cb.onNotify?.(lang === 'en' ? 'Picked up: Industrial Fuse' : 'Coletado: Fusível Industrial');
      this.cb.onProgress?.();
      return true;
    }

    if (item.type === 'breaker') {
      if (flags.powerRestored) {
        this.cb.onNotify?.(t('powerRestored'));
        return true;
      }
      if (!this.player.hasItem('fuse')) {
        this.audio.playBeep(240, 0.15);
        this.cb.onNotify?.(t('needFuse'));
        return true;
      }
      flags.powerRestored = true;
      this.state.chapter = Math.max(this.state.chapter, 3);
      this.facility.openDoor('door_lab');
      this.audio.playDoorSlide();
      this.cb.onNotify?.(t('powerRestored'));
      this.ai.trigger('power_on');
      this.cb.onProgress?.();
      return true;
    }

    if (item.type === 'circuit') {
      if (flags.circuitSolved) {
        this.cb.onNotify?.(t('doorUnlocked'));
        return true;
      }
      this.cb.onOpenPuzzle?.();
      this.puzzles.openCircuit(() => {
        flags.circuitSolved = true;
        this.state.chapter = Math.max(this.state.chapter, 4);
        this.facility.openDoor('door_obs');
        this.audio.playDoorSlide();
        this.cb.onNotify?.(t('doorUnlocked'));
        this.ai.trigger('circuit_done');
        this.cb.onProgress?.();
      });
      return true;
    }

    if (item.type === 'document') {
      const doc = DOCUMENTS[item.id];
      if (!doc) return false;
      this.player.addDoc(item.id);
      this.cb.onOpenPuzzle?.();
      this.puzzles.openTerminal(doc.title[lang], doc.body[lang], null);
      this.cb.onProgress?.();
      return true;
    }

    if (item.type === 'keypad_control') {
      if (flags.controlUnlocked) return true;
      this.cb.onOpenPuzzle?.();
      this.puzzles.openKeypad(
        '4729',
        lang === 'en'
          ? 'Enter the 4-digit Control Room access code (check Supervisor Note).'
          : 'Digite o código de 4 dígitos da Sala de Controle (ver Nota do Supervisor).',
        () => {
          flags.controlUnlocked = true;
          this.state.chapter = Math.max(this.state.chapter, 5);
          this.facility.openDoor('door_control');
          this.audio.playDoorSlide();
          this.ai.trigger('control_breach');
          this.cb.onNotify?.(t('doorUnlocked'));
          this.cb.onProgress?.();
        }
      );
      return true;
    }

    if (item.type === 'keypad_secret') {
      if (flags.secretUnlocked) return true;
      this.cb.onOpenPuzzle?.();
      this.puzzles.openKeypad(
        '809',
        lang === 'en'
          ? 'Hidden Maintenance Panel: Enter 3-digit archive code.'
          : 'Painel Oculto de Manutenção: Digite o código de 3 dígitos.',
        () => {
          flags.secretUnlocked = true;
          this.facility.openDoor('door_secret');
          this.audio.playDoorSlide();
          this.ai.trigger('secret_found');
          this.cb.onNotify?.(t('secretFound'));
          this.cb.onProgress?.();
        }
      );
      return true;
    }

    if (item.type === 'terminal_server') {
      this.cb.onOpenPuzzle?.();
      this.puzzles.openTerminal(
        'ARIA-9 // ROOT VAULT',
        lang === 'en'
          ? 'PROJECT ECHO CORE STATUS: ACTIVE\nWARNING: Overriding ARIA-9 will unlock the Core Chamber and trigger emergency lockdown.'
          : 'NÚCLEO PROJETO ECO: ATIVO\nAVISO: Sobrepor ARIA-9 abrirá a Câmara do Núcleo e iniciará protocolo de emergência.',
        flags.serverOverride ? null : lang === 'en' ? 'EXECUTE OVERRIDE' : 'EXECUTAR SOBREPOSIÇÃO',
        () => {
          flags.serverOverride = true;
          this.state.chapter = Math.max(this.state.chapter, 6);
          this.facility.openDoor('door_core');
          this.audio.playAlarmPulse();
          this.audio.playDoorSlide();
          this.ai.trigger('server_override');
          this.cb.onProgress?.();
        }
      );
      return true;
    }

    if (item.type === 'core_shutdown') {
      if (flags.coreShutdown) return true;
      flags.coreShutdown = true;
      this.state.chapter = 7;
      this.audio.playAlarmPulse();
      this.ai.trigger('core_shutdown');
      this.cb.onNotify?.(lang === 'en' ? 'Core Shut Down! Surface Elevator Unlocked!' : 'Núcleo Desligado! Elevador Liberado!');
      this.cb.onProgress?.();
      return true;
    }

    if (item.type === 'elevator') {
      if (!flags.coreShutdown) {
        this.audio.playBeep(210, 0.2);
        this.cb.onNotify?.(
          lang === 'en'
            ? 'Elevator locked by Containment Core. Shut down the Core first.'
            : 'Elevador bloqueado pelo Núcleo. Desative o Núcleo primeiro.'
        );
        return true;
      }
      this.cb.onEnding?.();
      return true;
    }

    return false;
  }
}
