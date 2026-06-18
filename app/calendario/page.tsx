'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { DadosApp, Sessao } from '@/lib/storage';

const DIAS_SEMANA = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const MESES = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];

function DayCell({ sessoes, dia }: { sessoes: Sessao[]; dia: number }) {
  const total = sessoes.reduce((acc, s) => acc + s.resultado_total, 0);
  const nOps = sessoes.reduce((acc, s) => acc + s.operacoes.length, 0);
  const pos = total >= 0;
  const temDados = sessoes.length > 0;
  const todasNoPlano = sessoes.every(s => s.classificacao === 'DENTRO DO PLANO');
  const algumFora = sessoes.some(s => s.classificacao === 'FORA DO PLANO');

  return (
    <div
      className={`relative rounded-xl p-2 min-h-[72px] border transition-all ${
        temDados
          ? pos
            ? 'bg-green-500/5 border-green-500/20 hover:border-green-500/40'
            : 'bg-red-500/5 border-red-500/20 hover:border-red-500/40'
          : 'bg-[#0f0f1a] border-[#ffffff05]'
      }`}
    >
      <div className="flex items-start justify-between">
        <span className={`text-xs font-medium ${temDados ? 'text-white' : 'text-[#3a3a5a]'}`}>
          {dia}
        </span>
        {temDados && (
          <div className={`w-1.5 h-1.5 rounded-full mt-0.5 ${
            todasNoPlano ? 'bg-green-400' :
            algumFora ? 'bg-red-400' :
            'bg-yellow-400'
          }`} />
        )}
      </div>

      {temDados && (
        <div className="mt-1">
          <p className={`text-sm font-bold leading-none ${pos ? 'text-green-400' : 'text-red-400'}`}>
            {total > 0 ? '+' : ''}{total.toFixed(0)}
          </p>
          <p className="text-[#5b5b7b] text-[10px] mt-1">{nOps} op{nOps !== 1 ? 's' : ''}</p>
        </div>
      )}
    </div>
  );
}

export default function Calendario() {
  const router = useRouter();
  const [dados, setDados] = useState<DadosApp | null>(null);
  const now = new Date();
  const [mes, setMes] = useState(now.getMonth());
  const [ano, setAno] = useState(now.getFullYear());

  useEffect(() => {
    fetch('/api/sessao').then(r => r.json()).then(setDados);
  }, []);

  if (!dados) return (
    <div className="min-h-screen bg-[#0a0a12] flex items-center justify-center">
      <div className="w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
    </div>
  );

  // Agrupa sessões por data
  const porData: Record<string, Sessao[]> = {};
  dados.sessoes.forEach(s => {
    if (!porData[s.data]) porData[s.data] = [];
    porData[s.data].push(s);
  });

  const diasNoMes = new Date(ano, mes + 1, 0).getDate();
  const primeiroDia = new Date(ano, mes, 1).getDay();
  const celulas = Array.from({ length: primeiroDia + diasNoMes }, (_, i) =>
    i < primeiroDia ? null : i - primeiroDia + 1
  );
  // Preenche até múltiplo de 7
  while (celulas.length % 7 !== 0) celulas.push(null);

  // Stats do mês
  const sessoesMes = dados.sessoes.filter(s => {
    const [y, m] = s.data.split('-').map(Number);
    return y === ano && m - 1 === mes;
  });
  const plMes = sessoesMes.reduce((acc, s) => acc + s.resultado_total, 0);
  const diasGain = sessoesMes.filter(s => s.resultado_total > 0).length;
  const diasLoss = sessoesMes.filter(s => s.resultado_total < 0).length;
  const winRateMes = sessoesMes.length > 0 ? Math.round((sessoesMes.filter(s => s.classificacao === 'DENTRO DO PLANO').length / sessoesMes.length) * 100) : 0;

  function navMes(dir: number) {
    let m = mes + dir, a = ano;
    if (m < 0) { m = 11; a--; }
    if (m > 11) { m = 0; a++; }
    setMes(m); setAno(a);
  }

  return (
    <div className="min-h-screen bg-[#0a0a12] text-white">
      <div className="max-w-lg mx-auto px-4 pb-12 pt-6">

        {/* Header */}
        <div className="flex items-center gap-3 mb-6">
          <button
            onClick={() => router.push('/')}
            className="w-9 h-9 rounded-xl bg-[#1a1a2e] border border-[#ffffff0f] flex items-center justify-center text-[#5b5b7b] hover:text-white transition-colors"
          >
            ←
          </button>
          <div>
            <p className="text-[#5b5b7b] text-xs uppercase tracking-widest">Calendário</p>
            <h1 className="text-xl font-bold tracking-tight">Histórico mensal</h1>
          </div>
        </div>

        {/* Navegação mês */}
        <div className="flex items-center justify-between mb-4">
          <button onClick={() => navMes(-1)} className="w-9 h-9 rounded-xl bg-[#1a1a2e] border border-[#ffffff08] flex items-center justify-center text-[#8b8ba7] hover:text-white transition-colors">
            ‹
          </button>
          <h2 className="text-lg font-bold">{MESES[mes]} {ano}</h2>
          <button onClick={() => navMes(1)} className="w-9 h-9 rounded-xl bg-[#1a1a2e] border border-[#ffffff08] flex items-center justify-center text-[#8b8ba7] hover:text-white transition-colors">
            ›
          </button>
        </div>

        {/* Stats do mês */}
        {sessoesMes.length > 0 && (
          <div className="grid grid-cols-4 gap-2 mb-4">
            {[
              { label: 'P&L', value: `${plMes > 0 ? '+' : ''}${plMes.toFixed(0)}`, color: plMes >= 0 ? '#22c55e' : '#ef4444' },
              { label: 'Gain', value: String(diasGain), color: '#22c55e' },
              { label: 'Loss', value: String(diasLoss), color: '#ef4444' },
              { label: 'No plano', value: `${winRateMes}%`, color: '#3b82f6' },
            ].map(s => (
              <div key={s.label} className="bg-[#12121f] border border-[#ffffff08] rounded-xl p-3 text-center">
                <p className="text-[#5b5b7b] text-[10px] mb-1">{s.label}</p>
                <p className="text-base font-bold" style={{ color: s.color }}>{s.value}</p>
              </div>
            ))}
          </div>
        )}

        {/* Calendário */}
        <div className="bg-[#12121f] border border-[#ffffff08] rounded-2xl p-3">
          {/* Cabeçalho dias da semana */}
          <div className="grid grid-cols-7 gap-1 mb-2">
            {DIAS_SEMANA.map(d => (
              <div key={d} className="text-center text-[#3a3a5a] text-[10px] uppercase tracking-wide py-1">
                {d}
              </div>
            ))}
          </div>

          {/* Grid */}
          <div className="grid grid-cols-7 gap-1">
            {celulas.map((dia, i) => {
              if (!dia) return <div key={`empty-${i}`} className="min-h-[72px]" />;
              const dataStr = `${ano}-${String(mes + 1).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;
              const sessoesDia = porData[dataStr] ?? [];
              return <DayCell key={dataStr} sessoes={sessoesDia} dia={dia} />;
            })}
          </div>

          {/* Legenda */}
          <div className="flex items-center gap-4 justify-center mt-3 pt-3 border-t border-[#ffffff08]">
            {[
              { cor: 'bg-green-400', label: 'No plano' },
              { cor: 'bg-yellow-400', label: 'Parcial' },
              { cor: 'bg-red-400', label: 'Fora do plano' },
            ].map(l => (
              <div key={l.label} className="flex items-center gap-1.5">
                <div className={`w-1.5 h-1.5 rounded-full ${l.cor}`} />
                <span className="text-[#5b5b7b] text-[10px]">{l.label}</span>
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}
