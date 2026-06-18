'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { PreTrading } from '@/lib/storage';

const CHECKLIST = [
  { key: 'contexto',     label: 'Estudei o contexto do mercado no 2400 delta' },
  { key: 'zonas',        label: 'Marquei as zonas de demanda e oferta do dia' },
  { key: 'stop_definido',label: 'Sei onde fica o stop estrutural antes de entrar' },
  { key: 'limite_perda', label: 'Defini meu limite de perda para hoje (máx 400)' },
] as const;

const SCORES_CONFIG = [
  { key: 'sono',      label: 'Como você dormiu?',              icon: '🌙' },
  { key: 'emocional', label: 'Estado emocional agora',          icon: '🧠' },
  { key: 'foco',      label: 'Nível de foco',                   icon: '🎯' },
  { key: 'confianca', label: 'Confiança no método hoje',        icon: '⚡' },
] as const;

function DotRating({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  return (
    <div className="flex gap-1">
      {Array.from({ length: 10 }, (_, i) => i + 1).map(n => (
        <button
          key={n}
          onClick={() => onChange(n)}
          className={`w-6 h-6 rounded-full transition-all text-[10px] font-bold ${
            n <= value
              ? n <= 4 ? 'bg-red-500 text-white'
              : n <= 7 ? 'bg-yellow-500 text-black'
              : 'bg-green-500 text-white'
              : 'bg-[#1e1e2e] text-[#3a3a5a] hover:bg-[#2a2a3e]'
          }`}
        >
          {n}
        </button>
      ))}
    </div>
  );
}

export default function PreTradingPage() {
  const router = useRouter();
  const [jaFez, setJaFez] = useState<PreTrading | null>(null);
  const [salvando, setSalvando] = useState(false);

  const [checklist, setChecklist] = useState({
    contexto: false,
    zonas: false,
    stop_definido: false,
    limite_perda: false,
  });
  const [scores, setScores] = useState({
    sono: 0,
    emocional: 0,
    foco: 0,
    confianca: 0,
  });

  useEffect(() => {
    fetch('/api/pre-trading').then(r => r.json()).then(d => {
      if (d.pre_trading_hoje) setJaFez(d.pre_trading_hoje);
    });
  }, []);

  const checklistOk = Object.values(checklist).every(Boolean);
  const scoresPreenchidos = Object.values(scores).every(v => v > 0);
  const mediaScores = scoresPreenchidos
    ? Object.values(scores).reduce((a, b) => a + b, 0) / 4
    : 0;
  const scoreTotal = checklistOk
    ? mediaScores
    : mediaScores * (Object.values(checklist).filter(Boolean).length / 4);

  const liberado = checklistOk && mediaScores >= 6;
  const pronto = checklistOk && scoresPreenchidos;

  async function salvar() {
    if (!pronto) return;
    setSalvando(true);
    try {
      await fetch('/api/pre-trading', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ checklist, scores, score_total: scoreTotal, liberado }),
      });
      const d = await fetch('/api/pre-trading').then(r => r.json());
      setJaFez(d.pre_trading_hoje);
    } finally {
      setSalvando(false);
    }
  }

  // Exibe resultado do dia se já fez
  if (jaFez) {
    const media = Object.values(jaFez.scores).reduce((a, b) => a + b, 0) / 4;
    return (
      <div className="min-h-screen bg-[#0a0a12] text-white">
        <div className="max-w-lg mx-auto px-4 pb-12 pt-6">
          <div className="flex items-center gap-3 mb-8">
            <button onClick={() => router.push('/')} className="w-9 h-9 rounded-xl bg-[#1a1a2e] border border-[#ffffff0f] flex items-center justify-center text-[#5b5b7b] hover:text-white transition-colors">←</button>
            <div>
              <p className="text-[#5b5b7b] text-xs uppercase tracking-widest">Pré-trading</p>
              <h1 className="text-xl font-bold">Avaliação de hoje</h1>
            </div>
          </div>

          {/* Status principal */}
          <div className={`rounded-2xl p-6 mb-4 border text-center ${
            jaFez.liberado
              ? 'bg-green-500/5 border-green-500/20'
              : 'bg-red-500/5 border-red-500/20'
          }`}>
            <div className={`text-5xl mb-3 ${jaFez.liberado ? '' : 'grayscale'}`}>
              {jaFez.liberado ? '✅' : '⚠️'}
            </div>
            <p className={`text-xl font-bold ${jaFez.liberado ? 'text-green-400' : 'text-red-400'}`}>
              {jaFez.liberado ? 'Liberado para operar' : 'Atenção: condições desfavoráveis'}
            </p>
            <p className="text-[#8b8ba7] text-sm mt-1">
              {jaFez.liberado
                ? 'Checklist completo. Bom trade.'
                : 'Revise seu estado antes de abrir posição.'}
            </p>
            <div className="mt-4 flex justify-center">
              <div className="bg-[#12121f] rounded-xl px-6 py-3">
                <p className="text-[#5b5b7b] text-xs mb-1">Score do dia</p>
                <p className="text-3xl font-bold">{media.toFixed(1)}<span className="text-[#5b5b7b] text-lg">/10</span></p>
              </div>
            </div>
          </div>

          {/* Scores detalhados */}
          <div className="bg-[#12121f] border border-[#ffffff08] rounded-2xl p-5 mb-4">
            <p className="text-[#5b5b7b] text-xs uppercase tracking-widest mb-4">Autoavaliação</p>
            <div className="space-y-3">
              {SCORES_CONFIG.map(s => (
                <div key={s.key} className="flex items-center justify-between">
                  <span className="text-sm text-[#8b8ba7]">{s.icon} {s.label}</span>
                  <div className="flex items-center gap-2">
                    <div className="flex gap-0.5">
                      {Array.from({ length: 10 }, (_, i) => (
                        <div key={i} className={`w-2 h-2 rounded-full ${
                          i < jaFez.scores[s.key]
                            ? jaFez.scores[s.key] <= 4 ? 'bg-red-500'
                            : jaFez.scores[s.key] <= 7 ? 'bg-yellow-500'
                            : 'bg-green-500'
                            : 'bg-[#1e1e2e]'
                        }`} />
                      ))}
                    </div>
                    <span className="text-white text-sm font-bold w-4 text-right">{jaFez.scores[s.key]}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Checklist */}
          <div className="bg-[#12121f] border border-[#ffffff08] rounded-2xl p-5 mb-6">
            <p className="text-[#5b5b7b] text-xs uppercase tracking-widest mb-4">Verificações</p>
            <div className="space-y-2">
              {CHECKLIST.map(c => (
                <div key={c.key} className="flex items-center gap-3">
                  <div className={`w-4 h-4 rounded flex-shrink-0 flex items-center justify-center text-[10px] ${jaFez.checklist[c.key] ? 'bg-green-500' : 'bg-red-500/30'}`}>
                    {jaFez.checklist[c.key] ? '✓' : '×'}
                  </div>
                  <span className={`text-sm ${jaFez.checklist[c.key] ? 'text-[#c0c0d0]' : 'text-[#5b5b7b]'}`}>{c.label}</span>
                </div>
              ))}
            </div>
          </div>

          <button
            onClick={() => setJaFez(null)}
            className="w-full bg-[#1a1a2e] border border-[#ffffff08] rounded-2xl py-3 text-[#8b8ba7] text-sm transition-colors hover:text-white"
          >
            Refazer avaliação
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0a12] text-white">
      <div className="max-w-lg mx-auto px-4 pb-12 pt-6">

        {/* Header */}
        <div className="flex items-center gap-3 mb-7">
          <button onClick={() => router.push('/')} className="w-9 h-9 rounded-xl bg-[#1a1a2e] border border-[#ffffff0f] flex items-center justify-center text-[#5b5b7b] hover:text-white transition-colors">←</button>
          <div>
            <p className="text-[#5b5b7b] text-xs uppercase tracking-widest">Pré-trading</p>
            <h1 className="text-xl font-bold">Avaliação de abertura</h1>
          </div>
        </div>

        {/* Score em tempo real */}
        {scoresPreenchidos && (
          <div className={`rounded-2xl p-4 mb-4 border flex items-center justify-between ${
            liberado ? 'bg-green-500/5 border-green-500/20' : 'bg-yellow-500/5 border-yellow-500/20'
          }`}>
            <div>
              <p className={`font-bold ${liberado ? 'text-green-400' : 'text-yellow-400'}`}>
                {liberado ? '✅ Liberado para operar' : '⚠️ Condições abaixo do ideal'}
              </p>
              <p className="text-[#8b8ba7] text-xs mt-0.5">
                {liberado ? 'Continue para confirmar.' : 'Avalie se vale a pena operar hoje.'}
              </p>
            </div>
            <div className="text-right">
              <p className="text-2xl font-bold">{mediaScores.toFixed(1)}</p>
              <p className="text-[#5b5b7b] text-xs">/ 10</p>
            </div>
          </div>
        )}

        {/* Checklist */}
        <div className="bg-[#12121f] border border-[#ffffff08] rounded-2xl p-5 mb-3">
          <p className="text-[#5b5b7b] text-xs uppercase tracking-widest mb-4">Verificações</p>
          <div className="space-y-3">
            {CHECKLIST.map(item => (
              <button
                key={item.key}
                onClick={() => setChecklist(p => ({ ...p, [item.key]: !p[item.key] }))}
                className="w-full flex items-center gap-3 text-left group"
              >
                <div className={`w-5 h-5 rounded-md border flex-shrink-0 flex items-center justify-center transition-all ${
                  checklist[item.key]
                    ? 'bg-green-500 border-green-500 text-white'
                    : 'border-[#2a2a3a] group-hover:border-[#3a3a5a]'
                }`}>
                  {checklist[item.key] && <span className="text-[11px]">✓</span>}
                </div>
                <span className={`text-sm transition-colors ${checklist[item.key] ? 'text-white' : 'text-[#8b8ba7]'}`}>
                  {item.label}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Autoavaliação */}
        <div className="bg-[#12121f] border border-[#ffffff08] rounded-2xl p-5 mb-5">
          <p className="text-[#5b5b7b] text-xs uppercase tracking-widest mb-4">Autoavaliação</p>
          <div className="space-y-5">
            {SCORES_CONFIG.map(s => (
              <div key={s.key}>
                <div className="flex items-center justify-between mb-2">
                  <p className="text-sm text-[#c0c0d0]">{s.icon} {s.label}</p>
                  <span className={`text-sm font-bold ${
                    scores[s.key] === 0 ? 'text-[#3a3a5a]' :
                    scores[s.key] <= 4 ? 'text-red-400' :
                    scores[s.key] <= 7 ? 'text-yellow-400' :
                    'text-green-400'
                  }`}>
                    {scores[s.key] === 0 ? '—' : scores[s.key]}
                  </span>
                </div>
                <DotRating value={scores[s.key]} onChange={v => setScores(p => ({ ...p, [s.key]: v }))} />
              </div>
            ))}
          </div>
        </div>

        {/* Botão salvar */}
        <button
          onClick={salvar}
          disabled={!pronto || salvando}
          className="w-full rounded-2xl py-4 font-semibold text-sm transition-all active:scale-95 disabled:opacity-30 disabled:cursor-not-allowed"
          style={{ background: pronto ? '#3b82f6' : '#1a1a2e' }}
        >
          {salvando
            ? <span className="flex items-center justify-center gap-2"><span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> Salvando...</span>
            : 'Confirmar avaliação'}
        </button>
      </div>
    </div>
  );
}
