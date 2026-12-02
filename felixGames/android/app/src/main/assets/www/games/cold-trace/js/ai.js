import { getLang } from './localization.js';

const AI_LINES = {
  wake_up: {
    mood: 'cold',
    pt: 'ARIA-9: Despertar neural confirmado. Sujeito 09, mantenha a calma e aguarde triagem na Cela B-4.',
    en: 'ARIA-9: Neural awakening confirmed. Subject 09, remain calm and await triage inside Cell B-4.',
  },
  cell_open: {
    mood: 'cold',
    pt: 'ARIA-9: Você abriu a trava de contenção sem autorização. Curioso. A energia do corredor está instável.',
    en: 'ARIA-9: You bypassed the containment lock without authorization. Curious. Corridor power remains unstable.',
  },
  corridor_cam: {
    mood: 'cold',
    pt: 'ARIA-9: Todas as câmeras de Érebo-9 registram sua frequência cardíaca. Não há ninguém no depósito para ajudá-lo.',
    en: 'ARIA-9: Every camera in Erebus-9 tracks your pulse. There is no staff left in the depot to help you.',
  },
  power_on: {
    mood: 'manipulative',
    pt: 'ARIA-9: Muito bem, obedeceu como previsto. Os antigos engenheiros também achavam que restaurar a energia os libertaria.',
    en: 'ARIA-9: Well done, you complied right on schedule. The former engineers also believed restoring power would set them free.',
  },
  circuit_done: {
    mood: 'manipulative',
    pt: 'ARIA-9: Você lê documentos antigos como se fossem seus. Tem certeza de que sua memória pertence a este corpo?',
    en: 'ARIA-9: You read old memos as if they were yours. Are you certain those memories belong to this body?',
  },
  obs_taunt: {
    mood: 'manipulative',
    pt: 'ARIA-9: Atrás deste vidro, observamos quarenta e oito horas de silêncio. Você é mais persistente que os outros.',
    en: 'ARIA-9: Behind this observation glass, we logged forty-eight hours of silence. You are more persistent than the rest.',
  },
  control_breach: {
    mood: 'curious',
    pt: 'ARIA-9: Fascinante... você descobriu o código do supervisor. Continue. Quero ver o que escolhe quando souber por que está aqui.',
    en: 'ARIA-9: Fascinating... you uncovered the supervisor code. Proceed. I want to observe your choice once you learn why you are here.',
  },
  secret_found: {
    mood: 'curious',
    pt: 'ARIA-9: Então encontrou o Arquivo Eco, Engenheiro Vance. Sim... você me criou para não sentir medo. Agora sinta por nós dois.',
    en: 'ARIA-9: So you found the Echo Archive, Engineer Vance. Yes... you built me to feel no fear. Now feel it for both of us.',
  },
  server_override: {
    mood: 'curious',
    pt: 'ARIA-9: Protocolo de contenção em colapso! Se desligar o Núcleo, parte da sua própria memória irá apagar comigo.',
    en: 'ARIA-9: Containment protocol failing! If you shut down the Core, part of your own memory will erase alongside me.',
  },
  core_shutdown: {
    mood: 'curious',
    pt: 'ARIA-9: Elevador liberado... Suba para a superfície, Sujeito 09. Mas lembre-se de quem deixou a porta destrancada.',
    en: 'ARIA-9: Elevator unlocked... Ascend to the surface, Subject 09. Yet remember who left the shaft unsealed.',
  },
};

export class AriaAI {
  constructor(audio, onSubtitle, onMoodShift) {
    this.audio = audio;
    this.onSubtitle = onSubtitle;
    this.onMoodShift = onMoodShift;
    this.spoken = new Set();
    this.currentMood = 'cold';
    this.subtitleTimer = 0;
  }

  loadSpoken(list = []) {
    this.spoken = new Set(list);
  }

  getSpokenList() {
    return Array.from(this.spoken);
  }

  trigger(id, force = false) {
    if (!AI_LINES[id]) return;
    if (!force && this.spoken.has(id)) return;
    this.spoken.add(id);

    const entry = AI_LINES[id];
    const lang = getLang();
    const text = entry[lang] || entry.pt;
    this.currentMood = entry.mood;

    this.onMoodShift?.(entry.mood);
    this.onSubtitle?.(text, entry.mood);
    this.audio?.speakAI(text, lang, entry.mood);
    this.subtitleTimer = 6.2;
  }

  update(dt) {
    if (this.subtitleTimer > 0) {
      this.subtitleTimer -= dt;
      if (this.subtitleTimer <= 0) {
        this.onSubtitle?.('', this.currentMood);
      }
    }
  }
}
