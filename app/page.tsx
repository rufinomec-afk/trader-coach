'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import type { DadosApp, Sessao } from '@/lib/storage';
import BeltIcon from '@/components/BeltIcon';

const FAIXAS = [
  { id: 'branca',  nome: 'Branca',  desc: 'Conhece as regras',                              cor: '#d1d5db', glow: 'rgba(209,213,219,0.06)' },
  { id: 'amarela', nome: 'Amarela', desc: '5 sessões com checklist completo',               cor: '#eab308', glow: 'rgba(234,179,8,0.06)'   },
  { id: 'laranja', nome: 'Laranja', desc: 'Para de operar em lateral automaticamente',      cor: '#f97316', glow: 'rgba(249,115,22,0.06)'  },
  { id: 'verde',   nome: 'Verde',   desc: 'TP e stop marcados em 100% das entradas',        cor: '#22c55e', glow: 'rgba(34,197,94,0.06)'   },
  { id: 'azul',    nome: 'Azul',    desc: 'Cataloga o erro na mesma sessão',                cor: '#3b82f6', glow: 'rgba(59,130,246,0.06)'  },
  { id: 'roxa',    nome: 'Roxa',    desc: '10 sessões seguidas dentro do plano',            cor: '#a855f7', glow: 'rgba(168,85,247,0.06)'  },
  { id: 'marrom',  nome: 'Marrom',  desc: '20 sessões, drawdown controlado',                cor: '#a16207', glow: 'rgba(161,98,7,0.06)'    },
  { id: 'preta',   nome: 'Preta',   desc: 'Replica com lote maior sem mudar comportamento', cor: '#374151', glow: 'rgba(55,65,81,0.06)'    },
];

function PLChart({ sessoes }: { sessoes: Sessao[] }) {
  const data = sessoes.slice(-12);
  if (data.length === 0) return <div className="h-16 flex items-center justify-center text-[#3a3a5a] text-xs">Sem dados ainda</div>;
  const maxAbs = Math.max(...data.map(s => Math.abs(s.resultado_total)), 1);
  const W = 100, H = 52, barW = W / data.length - 1.5;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-14" preserveAspectRatio="none">
      <line x1={0} y1={H / 2} x2={W} y2={H / 2} stroke="#2a2a3a" strokeWidth={0.5} />
      {data.map((s, i) => {
        const pct = (Math.abs(s.resultado_total) / maxAbs) * (H / 2 - 3);
        const pos = s.resultado_total >= 0;
        const x = i * (W / data.length);
        return (
          <rect
            key={s.id}
            x={x + 0.5} y={pos ? H / 2 - pct : H / 2}
            width={barW} height={Math.max(pct, 1.5)}
            rx={1}
            fill={pos ? '#22c55e' : '#ef4444'}
            opacity={0.85}
          />
        );
      })}
    </svg>
  );
}

function WinRateRing({ pct, cor }: { pct: number; cor: string }) {
  const r = 28, circ = 2 * Math.PI * r;
  const dash = (pct / 100) * circ;
  return (
    <svg width={72} height={72} viewBox="0 0 72 72">
      <circle cx={36} cy={36} r={r} fill="none" stroke="#1e1e2e" strokeWidth={6} />
      <circle
        cx={36} cy={36} r={r} fill="none"
        stroke={cor} strokeWidth={6}
        strokeDasharray={`${dash} ${circ - dash}`}
        strokeDashoffset={circ / 4}
        strokeLinecap="round"
        style={{ transition: 'stroke-dasharray 0.6s ease' }}
      />
      <text x={36} y={40} textAnchor="middle" fill="white" fontSize={13} fontWeight={700}>
        {pct}%
      </text>
    </svg>
  );
}

const HORA = () => {
  const h = new Date().getHours();
  if (h < 12) return 'Bom dia';
  if (h < 18) return 'Boa tarde';
  return 'Boa noite';
};

export default function Dashboard() {
  const [dados, setDados] = useState<DadosApp | null>(null);
  const [preTrading, setPreTrading] = useState<{ liberado?: boolean; score_total?: number } | null>(null);

  useEffect(() => {
    fetch('/api/sessao').then(r => r.json()).then(setDados);
    fetch('/api/pre-trading').then(r => r.json()).then(d => setPreTrading(d.pre_trading_hoje));
  }, []);

  if (!dados) return (
    <div className="min-h-screen bg-[#0a0a12] flex items-center justify-center">
      <div className="w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
    </div>
  );

  const faixaAtual = FAIXAS.find(f => f.id === dados.faixa_atual) ?? FAIXAS[4];
  const idxAtual = FAIXAS.findIndex(f => f.id === dados.faixa_atual);
  const sessoes = dados.sessoes;
  const totalSessoes = sessoes.length + 19;
  const ultimaSessao = sessoes[sessoes.length - 1];

  const dentroDoPLano = sessoes.filter(s => s.classificacao === 'DENTRO DO PLANO').length;
  const winRate = sessoes.length > 0 ? Math.round((dentroDoPLano / sessoes.length) * 100) : 0;

  const resultadoTotal = sessoes.reduce((acc, s) => acc + s.resultado_total, 0);
  const resultadoUlt5 = sessoes.slice(-5).reduce((acc, s) => acc + s.resultado_total, 0);

  // Sequência atual de sessões dentro do plano
  let streak = 0;
  for (let i = sessoes.length - 1; i >= 0; i--) {
    if (sessoes[i].classificacao === 'DENTRO DO PLANO') streak++;
    else break;
  }

  const hoje = new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });

  const clsColor = (c: string) =>
    c === 'DENTRO DO PLANO' ? 'text-green-400 bg-green-500/10' :
    c === 'PARCIAL' ? 'text-yellow-400 bg-yellow-500/10' :
    'text-red-400 bg-red-500/10';

  return (
    <div className="min-h-screen bg-[#0a0a12] text-white">
      <div className="max-w-lg mx-auto px-4 pb-12 pt-6">

        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <p className="text-[#5b5b7b] text-xs capitalize mb-0.5">{hoje}</p>
            <h1 className="text-2xl font-bold tracking-tight">{HORA()}, Jorge</h1>
          </div>
          <div className="w-10 h-10 rounded-2xl bg-[#1a1a2e] border border-[#ffffff0a] flex items-center justify-center font-bold text-[#5b5b7b]">
            JR
          </div>
        </div>

        {/* Faixa + Win Rate */}
        <div
          className="rounded-2xl p-5 mb-3 border border-[#ffffff08] relative overflow-hidden"
          style={{ background: `linear-gradient(140deg, #13131f 0%, ${faixaAtual.glow} 100%)` }}
        >
          <div className="absolute inset-0 pointer-events-none" style={{
            background: `radial-gradient(circle at 90% 10%, ${faixaAtual.cor}18 0%, transparent 60%)`
          }} />

          <div className="flex items-center justify-between relative">
            <div className="flex items-center gap-3">
              <BeltIcon faixa={faixaAtual.id} size="lg" />
              <div>
                <p className="text-[#5b5b7b] text-xs uppercase tracking-widest">Faixa atual</p>
                <p className="text-xl font-bold">{faixaAtual.nome}</p>
                <p className="text-[#8b8ba7] text-xs mt-0.5">{faixaAtual.desc}</p>
              </div>
            </div>
            <div className="text-center flex-shrink-0">
              <WinRateRing pct={winRate} cor={faixaAtual.cor} />
              <p className="text-[#5b5b7b] text-[10px] mt-1">no plano</p>
            </div>
          </div>

          {/* Progresso faixas */}
          <div className="flex gap-1 mt-4">
            {FAIXAS.map((f, i) => (
              <div
                key={f.id}
                title={f.nome}
                className="flex-1 h-1 rounded-full transition-all"
                style={{ background: i <= idxAtual ? faixaAtual.cor : '#1e1e2e' }}
              />
            ))}
          </div>
          <p className="text-[#5b5b7b] text-[10px] mt-1.5">{idxAtual + 1} / {FAIXAS.length} faixas</p>
        </div>

        {/* Stats 4 cartões */}
        <div className="grid grid-cols-2 gap-2.5 mb-3">
          {[
            {
              label: 'Sessões totais',
              value: totalSessoes,
              sub: `${sessoes.length} nesta fase`,
              color: 'white',
            },
            {
              label: 'Sequência atual',
              value: streak,
              sub: streak === 0 ? 'Nenhuma seguida' : streak === 1 ? '1 sessão seguida' : `${streak} sessões seguidas`,
              color: streak >= 3 ? '#22c55e' : streak >= 1 ? '#eab308' : '#5b5b7b',
            },
            {
              label: 'Resultado total',
              value: `${resultadoTotal > 0 ? '+' : ''}${resultadoTotal.toFixed(0)}`,
              sub: 'todas as sessões',
              color: resultadoTotal >= 0 ? '#22c55e' : '#ef4444',
            },
            {
              label: 'Últimas 5',
              value: `${resultadoUlt5 > 0 ? '+' : ''}${resultadoUlt5.toFixed(0)}`,
              sub: 'USD',
              color: resultadoUlt5 >= 0 ? '#22c55e' : '#ef4444',
            },
          ].map(stat => (
            <div key={stat.label} className="bg-[#12121f] border border-[#ffffff08] rounded-2xl p-4">
              <p className="text-[#5b5b7b] text-xs mb-2">{stat.label}</p>
              <p className="text-2xl font-bold leading-none" style={{ color: stat.color }}>{stat.value}</p>
              <p className="text-[#5b5b7b] text-[10px] mt-1.5">{stat.sub}</p>
            </div>
          ))}
        </div>

        {/* Card pré-trading */}
        <Link href="/pre-trading" className="block mb-3">
          {!preTrading ? (
            <div className="bg-blue-500/10 border border-blue-500/30 rounded-2xl p-4 flex items-center justify-between hover:border-blue-500/50 transition-colors">
              <div>
                <p className="text-blue-400 font-semibold text-sm">Avaliação de abertura</p>
                <p className="text-[#8b8ba7] text-xs mt-0.5">Faça o checklist antes de operar</p>
              </div>
              <span className="text-2xl">→</span>
            </div>
          ) : (
            <div className={`border rounded-2xl p-4 flex items-center justify-between transition-colors ${
              preTrading.liberado
                ? 'bg-green-500/5 border-green-500/20 hover:border-green-500/30'
                : 'bg-yellow-500/5 border-yellow-500/20 hover:border-yellow-500/30'
            }`}>
              <div>
                <p className={`font-semibold text-sm ${preTrading.liberado ? 'text-green-400' : 'text-yellow-400'}`}>
                  {preTrading.liberado ? '✅ Liberado para operar' : '⚠️ Condições desfavoráveis'}
                </p>
                <p className="text-[#8b8ba7] text-xs mt-0.5">Score {(preTrading.score_total ?? 0).toFixed(1)}/10 · ver detalhes</p>
              </div>
              <span className="text-lg text-[#5b5b7b]">→</span>
            </div>
          )}
        </Link>

        {/* Gráfico P&L */}
        <div className="bg-[#12121f] border border-[#ffffff08] rounded-2xl p-4 mb-3">
          <div className="flex items-center justify-between mb-3">
            <p className="text-[#5b5b7b] text-xs uppercase tracking-widest">P&L · últimas sessões</p>
            <p className="text-[#5b5b7b] text-xs">{Math.min(sessoes.length, 12)} sessões</p>
          </div>
          <PLChart sessoes={sessoes} />
          {sessoes.length > 0 && (
            <div className="flex justify-between text-[10px] text-[#3a3a5a] mt-1.5">
              <span>mais antigas</span>
              <span>mais recentes</span>
            </div>
          )}
        </div>

        {/* Últimas sessões */}
        {sessoes.length > 0 && (
          <div className="bg-[#12121f] border border-[#ffffff08] rounded-2xl p-4 mb-4">
            <div className="flex items-center justify-between mb-3">
              <p className="text-[#5b5b7b] text-xs uppercase tracking-widest">Recentes</p>
              <Link href="/historico" className="text-[#5b5b7b] text-xs hover:text-white transition-colors">ver tudo →</Link>
            </div>
            <div className="space-y-2">
              {[...sessoes].reverse().slice(0, 3).map(s => (
                <div key={s.id} className="flex items-center gap-3">
                  <div className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{
                    background: s.classificacao === 'DENTRO DO PLANO' ? '#22c55e' :
                                s.classificacao === 'PARCIAL' ? '#eab308' : '#ef4444'
                  }} />
                  <span className="text-[#8b8ba7] text-sm flex-1">Sessão {s.numero}</span>
                  <span className={`text-xs px-2 py-0.5 rounded-lg ${clsColor(s.classificacao)}`}>
                    {s.classificacao === 'DENTRO DO PLANO' ? 'No plano' :
                     s.classificacao === 'PARCIAL' ? 'Parcial' : 'Fora'}
                  </span>
                  <span className={`text-sm font-semibold w-16 text-right ${s.resultado_total >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                    {s.resultado_total > 0 ? '+' : ''}{s.resultado_total.toFixed(0)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Ações */}
        <div className="grid grid-cols-3 gap-2.5">
          <Link
            href="/sessao"
            className="col-span-1 rounded-2xl py-4 text-center font-semibold text-sm transition-all active:scale-95 text-white"
            style={{ background: faixaAtual.cor }}
          >
            + Sessão
          </Link>
          <Link
            href="/historico"
            className="bg-[#1a1a2e] hover:bg-[#1f1f38] border border-[#ffffff08] rounded-2xl py-4 text-center font-semibold text-sm transition-all active:scale-95"
          >
            Histórico
          </Link>
          <Link
            href="/calendario"
            className="bg-[#1a1a2e] hover:bg-[#1f1f38] border border-[#ffffff08] rounded-2xl py-4 text-center font-semibold text-sm transition-all active:scale-95"
          >
            Calendário
          </Link>
        </div>

      </div>
    </div>
  );
}
