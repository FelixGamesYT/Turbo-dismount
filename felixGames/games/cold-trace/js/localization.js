import { loadGlobalSettings } from '../../../shared/settings.js';

export const TEXTS = {
  pt: {
    subtitleTag: 'TERROR PSICOLÓGICO • COMPLEXO ÉREBO-9',
    newGame: 'NOVO JOGO',
    continueGame: 'CONTINUAR',
    settings: 'CONFIGURAÇÕES',
    fullscreen: 'TELA CHEIA',
    backHub: 'VOLTAR AO FELIXGAMES',
    langLabel: 'Idioma',
    resume: 'Continuar',
    saveNow: 'Salvar Progresso',
    restart: 'Reiniciar',
    mainMenu: 'Menu Principal',
    paused: 'PAUSA',
    interact: 'INTERAGIR',
    sprint: 'CORRER',
    flashlight: 'LANTERNA',
    inventory: 'INVENTÁRIO',
    objectives: 'OBJETIVO ATUAL',
    emptyInv: 'Nenhum item coletado ainda.',
    emptyDocs: 'Nenhum documento encontrado ainda.',
    docsTab: 'Documentos & Logs',
    itemsTab: 'Itens',
    close: 'Fechar',
    keypadTitle: 'PAINEL DE SEGURANÇA',
    circuitTitle: 'ALINHAMENTO DE CIRCUITO',
    terminalTitle: 'TERMINAL ÉREBO-9',
    pointerHint: 'Clique na tela para travar o mouse (ESC para pausar)',
    savedToast: 'Progresso salvo!',
    lockedMsg: 'Trancado. Verifique energia ou código de acesso.',
    needFuse: 'Precisa de um Fusível Industrial para restaurar o disjuntor.',
    powerRestored: 'Energia do Setor Leste restaurada!',
    doorUnlocked: 'Porta desbloqueada!',
    secretFound: 'SALA SECRETA DESCOBERTA: Arquivo Oculto do Projeto Eco!',
    endingTitle: 'PROTOCOLO CONCLUÍDO',
    endingText:
      'Você rompeu a contenção do Núcleo ARIA-9 e acessou o elevador de superfície. Mas nos alto-falantes do poço, um último eco sussurra: "Sujeito 09... nós nunca saímos de Érebo-9."',
  },
  en: {
    subtitleTag: 'PSYCHOLOGICAL HORROR • FACILITY EREBUS-9',
    newGame: 'NEW GAME',
    continueGame: 'CONTINUE',
    settings: 'SETTINGS',
    fullscreen: 'FULLSCREEN',
    backHub: 'BACK TO FELIXGAMES',
    langLabel: 'Language',
    resume: 'Resume',
    saveNow: 'Save Progress',
    restart: 'Restart',
    mainMenu: 'Main Menu',
    paused: 'PAUSED',
    interact: 'INTERACT',
    sprint: 'SPRINT',
    flashlight: 'FLASHLIGHT',
    inventory: 'INVENTORY',
    objectives: 'CURRENT OBJECTIVE',
    emptyInv: 'No items collected yet.',
    emptyDocs: 'No documents discovered yet.',
    docsTab: 'Documents & Logs',
    itemsTab: 'Items',
    close: 'Close',
    keypadTitle: 'SECURITY KEYPAD',
    circuitTitle: 'CIRCUIT ROUTING ALIGNMENT',
    terminalTitle: 'EREBUS-9 TERMINAL',
    pointerHint: 'Click view to lock mouse (ESC to pause)',
    savedToast: 'Progress saved!',
    lockedMsg: 'Locked. Check power or security keycode.',
    needFuse: 'Requires an Industrial Fuse to restore the breaker.',
    powerRestored: 'East Sector power restored!',
    doorUnlocked: 'Door unlocked!',
    secretFound: 'SECRET ROOM DISCOVERED: Hidden Project Echo Archive!',
    endingTitle: 'PROTOCOL COMPLETE',
    endingText:
      'You breached ARIA-9 Core containment and reached the surface elevator. Yet from the shaft intercom, one final echo whispers: "Subject 09... none of us ever left Erebus-9."',
  },
};

export function getLang() {
  return loadGlobalSettings().language === 'en' ? 'en' : 'pt';
}

export function t(key) {
  const lang = getLang();
  return TEXTS[lang]?.[key] || TEXTS.pt[key] || key;
}
