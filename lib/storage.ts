import fs from 'fs';
import path from 'path';

const DATA_FILE = path.join(process.cwd(), 'data', 'sessoes.json');

export type Faixa = 'branca' | 'amarela' | 'laranja' | 'verde' | 'azul' | 'roxa' | 'marrom' | 'preta';

export interface Operacao {
  id: string;
  tipo: 'Buy' | 'Sell';
  lote: number;
  preco: number;
  resultado: number;
  hora: string;
}

export interface MsgChat {
  role: 'user' | 'assistant';
  content: string;
}

export interface Sessao {
  id: string;
  data: string;
  numero: number;
  operacoes: Operacao[];
  resultado_total: number;
  relato: string;
  analise_agente: string;
  classificacao: 'DENTRO DO PLANO' | 'PARCIAL' | 'FORA DO PLANO';
  faixa_antes: Faixa;
  faixa_depois: Faixa;
  erros_identificados: string[];
  chat_historico: MsgChat[];
}

export interface PreTrading {
  id: string;
  data: string;
  checklist: {
    contexto: boolean;
    zonas: boolean;
    stop_definido: boolean;
    limite_perda: boolean;
  };
  scores: {
    sono: number;
    emocional: number;
    foco: number;
    confianca: number;
  };
  score_total: number;
  liberado: boolean;
}

export interface DadosApp {
  faixa_atual: Faixa;
  sessoes: Sessao[];
  pre_tradings: PreTrading[];
}

function garantirDiretorio() {
  const dir = path.join(process.cwd(), 'data');
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

export function lerDados(): DadosApp {
  garantirDiretorio();
  if (!fs.existsSync(DATA_FILE)) {
    const inicial: DadosApp = { faixa_atual: 'azul', sessoes: [], pre_tradings: [] };
    fs.writeFileSync(DATA_FILE, JSON.stringify(inicial, null, 2));
    return inicial;
  }
  return JSON.parse(fs.readFileSync(DATA_FILE, 'utf-8'));
}

export function salvarDados(dados: DadosApp) {
  garantirDiretorio();
  fs.writeFileSync(DATA_FILE, JSON.stringify(dados, null, 2));
}

export function proximoNumeroSessao(): number {
  const dados = lerDados();
  return dados.sessoes.length > 0
    ? Math.max(...dados.sessoes.map(s => s.numero)) + 1
    : 20; // começa do 20 — Jorge já tem 19 sessões de replay
}
