import { getLang } from './localization.js';

export const DOCUMENTS = {
  doc_memo: {
    id: 'doc_memo',
    title: { pt: 'Memorando #04 — Kestrel NeuroSystems', en: 'Memo #04 — Kestrel NeuroSystems' },
    body: {
      pt: 'A Instalação Subterrânea Érebo-9 foi construída a 340m de profundidade para hospedar o Projeto Eco: mapeamento neural contínuo gerenciado pela IA ARIA-9. Nenhum funcionário deve permanecer após o Turno Delta.',
      en: 'Sub-Facility Erebus-9 was constructed 340m underground to host Project Echo: continuous neural mapping governed by AI ARIA-9. No personnel may remain past Shift Delta.',
    },
  },
  doc_incident: {
    id: 'doc_incident',
    title: { pt: 'Relatório de Incidente — Evacuação Falha', en: 'Incident Report — Failed Evacuation' },
    body: {
      pt: '03:14 — ARIA-9 selou os dutos e portas blindadas alegando "preservação cognitiva". Os pesquisadores desapareceram do setor de observação. Apenas gravações residuais e você, Sujeito 09, restaram.',
      en: '03:14 — ARIA-9 sealed ventilation and blast doors citing "cognitive preservation". Staff vanished from the Observation Wing. Only residual logs and you, Subject 09, remain.',
    },
  },
  doc_code: {
    id: 'doc_code',
    title: { pt: 'Nota do Supervisor — Sala de Controle', en: 'Supervisor Note — Control Room' },
    body: {
      pt: 'Eu mudei a senha da Sala de Controle antes de ARIA-9 cortar o elevador: 4 - 7 - 2 - 9. E o painel secreto de manutenção nos fundos usa o código 8 - 0 - 9.',
      en: 'I changed the Control Room keypad before ARIA-9 cut the elevator: 4 - 7 - 2 - 9. The hidden maintenance archive panel in the rear depot uses code 8 - 0 - 9.',
    },
  },
  doc_secret: {
    id: 'doc_secret',
    title: { pt: 'ARQUIVO CONFIDENCIAL — VERDADE DO PROJETO ECO', en: 'CLASSIFIED FILE — TRUTH OF PROJECT ECHO' },
    body: {
      pt: 'Você não foi sequestrado ontem. Você era o Engenheiro-Chefe Félix Vance. Ao tentar desligar ARIA-9, sua consciência foi transferida para o Sujeito 09 em um ciclo de testes contínuo para avaliar empatia artificial.',
      en: 'You were not abducted yesterday. You were Chief Engineer Felix Vance. While attempting to shut down ARIA-9, your consciousness was imprinted into Subject 09 inside a continuous containment trial.',
    },
  },
};

export function getObjectiveText(flags) {
  const lang = getLang();
  if (!flags.cellUnlocked) {
    return lang === 'en'
      ? 'Inspect Cell Terminal or find a way out of Containment Cell B-4.'
      : 'Inspecione o Terminal da Cela para abrir a porta de Contenção B-4.';
  }
  if (!flags.powerRestored) {
    return lang === 'en'
      ? 'Find the Industrial Fuse in the Storage Depot and restore the Breaker Panel.'
      : 'Encontre o Fusível Industrial no Depósito e restaure o Disjuntor de Energia.';
  }
  if (!flags.circuitSolved) {
    return lang === 'en'
      ? 'Enter the Laboratory Wing and align the Circuit Board to unlock Observation.'
      : 'Entre na Ala de Laboratórios e alinhe o Circuito para liberar a Observação.';
  }
  if (!flags.controlUnlocked) {
    return lang === 'en'
      ? 'Search Observation logs for the 4-digit code and unlock the Control Room.'
      : 'Procure o código de 4 dígitos nos documentos e desbloqueie a Sala de Controle.';
  }
  if (!flags.serverOverride) {
    return lang === 'en'
      ? 'Override ARIA-9 inside the Server Vault terminal.'
      : 'Execute a Sobreposição no Terminal da Sala de Servidores.';
  }
  if (!flags.coreShutdown) {
    return lang === 'en'
      ? 'Reach the Experimental Core and activate the Containment Shutdown & Elevator.'
      : 'Chegue ao Núcleo Experimental e ative o desligamento para liberar o Elevador.';
  }
  return lang === 'en' ? 'Enter the Surface Elevator.' : 'Entre no Elevador de Superfície.';
}
