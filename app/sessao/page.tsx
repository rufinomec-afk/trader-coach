'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { Operacao } from '@/lib/storage';

export default function RegistrarSessao() {
  const router = useRouter();
  const [operacoes, setOperacoes] = useState<Operacao[]>([]);
  const [relato, setRelato] = useState('');
  const [analisando, setAnalisando] = useState(false);
  const [lendoPrint, setLendoPrint] = useState(false);
  const [novaOp, setNovaOp] = useState({ tipo: 'Buy', lote: 1, preco: 0, resultado: 0 });

  async function lerPrint(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setLendoPrint(true);
    try {
      const form = new FormData();
      form.append('print', file);
      const res = await fetch('/api/print', { method: 'POST', body: form });
      const data = await res.json();
      if (data.error) { alert('Erro ao ler print: ' + data.error); return; }
      const ops = data.operacoes.map((o: { tipo: string; lote: number; preco: number; resultado: number; hora: string }) => ({
        ...o,
        id: Date.now().toString() + Math.random(),
      }));
      setOperacoes(ops);
    } catch {
      alert('Erro ao processar o print.');
    } finally {
      setLendoPrint(false);
      e.target.value = '';
    }
  }

  function adicionarOperacao() {
    if (!novaOp.preco) return;
    setOperacoes(prev => [...prev, {
      ...novaOp,
      tipo: novaOp.tipo as 'Buy' | 'Sell',
      id: Date.now().toString(),
      hora: new Date().toLocaleTimeString(),
    }]);
    setNovaOp({ tipo: 'Buy', lote: 1, preco: 0, resultado: 0 });
  }

  function removerOperacao(id: string) {
    setOperacoes(prev => prev.filter(o => o.id !== id));
  }

  const totalDia = operacoes.reduce((acc, o) => acc + o.resultado, 0);

  async function analisarSessao() {
    if (!relato.trim() || operacoes.length === 0) return;
    setAnalisando(true);
    try {
      const res = await fetch('/api/agente', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ relato, operacoes }),
      });
      await res.json();
      router.push('/historico');
    } catch {
      alert('Erro ao analisar. Tente novamente.');
    } finally {
      setAnalisando(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#0a0a12] text-white">
      <div className="max-w-lg mx-auto p-5 pb-10">

        {/* Header */}
        <div className="flex items-center gap-3 mb-7 pt-2">
          <button
            onClick={() => router.push('/')}
            className="w-9 h-9 rounded-xl bg-[#1a1a2e] border border-[#ffffff0f] flex items-center justify-center text-[#5b5b7b] hover:text-white transition-colors"
          >
            ←
          </button>
          <div>
            <p className="text-[#5b5b7b] text-xs uppercase tracking-widest">Nova sessão</p>
            <h1 className="text-xl font-bold tracking-tight">Registrar</h1>
          </div>
        </div>

        {/* Card operações */}
        <div className="bg-[#12121f] border border-[#ffffff08] rounded-2xl p-5 mb-3">
          <div className="flex items-center justify-between mb-4">
            <p className="text-[#5b5b7b] text-xs uppercase tracking-widest">Operações</p>
            <label className={`flex items-center gap-2 text-xs px-3 py-1.5 rounded-xl cursor-pointer font-medium transition-all active:scale-95 ${lendoPrint ? 'bg-blue-500/20 text-blue-400' : 'bg-blue-500/10 text-blue-400 hover:bg-blue-500/20'}`}>
              {lendoPrint ? (
                <>
                  <span className="w-3 h-3 border border-blue-400 border-t-transparent rounded-full animate-spin" />
                  Lendo...
                </>
              ) : (
                <>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/></svg>
                  Importar print
                </>
              )}
              <input type="file" accept="image/*,.pdf" className="hidden" onChange={lerPrint} disabled={lendoPrint} />
            </label>
          </div>

          {/* Lista de operações */}
          {operacoes.length > 0 && (
            <div className="mb-4 space-y-1.5">
              {operacoes.map(op => (
                <div key={op.id} className="flex items-center gap-2 bg-[#1a1a2e] rounded-xl px-3 py-2.5 text-sm">
                  <span className={`font-semibold w-8 ${op.tipo === 'Buy' ? 'text-green-400' : 'text-red-400'}`}>
                    {op.tipo === 'Buy' ? '▲' : '▼'}
                  </span>
                  <span className="text-[#8b8ba7] flex-1">{op.lote}x · {op.preco.toLocaleString('pt-BR')}</span>
                  <span className={`font-semibold ${op.resultado >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                    {op.resultado > 0 ? '+' : ''}{op.resultado.toFixed(2)}
                  </span>
                  <button onClick={() => removerOperacao(op.id)} className="text-[#3a3a5a] hover:text-red-400 transition-colors ml-1">×</button>
                </div>
              ))}
              <div className="flex justify-between text-sm pt-2 border-t border-[#1e1e2e] mt-2">
                <span className="text-[#5b5b7b]">Total do dia</span>
                <span className={`font-bold ${totalDia >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                  {totalDia > 0 ? '+' : ''}{totalDia.toFixed(2)} USD
                </span>
              </div>
            </div>
          )}

          {/* Form nova operação */}
          <div className="grid grid-cols-2 gap-2 mb-2">
            <select
              value={novaOp.tipo}
              onChange={e => setNovaOp(p => ({ ...p, tipo: e.target.value }))}
              className="bg-[#1a1a2e] border border-[#ffffff08] rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-blue-500/50"
            >
              <option value="Buy">▲ Buy</option>
              <option value="Sell">▼ Sell</option>
            </select>
            <input
              type="number"
              placeholder="Lote"
              value={novaOp.lote || ''}
              onChange={e => setNovaOp(p => ({ ...p, lote: parseFloat(e.target.value) }))}
              className="bg-[#1a1a2e] border border-[#ffffff08] rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-blue-500/50"
            />
            <input
              type="number"
              placeholder="Preço de entrada"
              value={novaOp.preco || ''}
              onChange={e => setNovaOp(p => ({ ...p, preco: parseFloat(e.target.value) }))}
              className="bg-[#1a1a2e] border border-[#ffffff08] rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-blue-500/50"
            />
            <input
              type="number"
              placeholder="Resultado (USD)"
              value={novaOp.resultado || ''}
              onChange={e => setNovaOp(p => ({ ...p, resultado: parseFloat(e.target.value) }))}
              className="bg-[#1a1a2e] border border-[#ffffff08] rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-blue-500/50"
            />
          </div>
          <button
            onClick={adicionarOperacao}
            className="w-full bg-[#1a1a2e] hover:bg-[#1e1e38] border border-[#ffffff08] rounded-xl py-2.5 text-sm text-[#8b8ba7] hover:text-white transition-colors"
          >
            + Adicionar operação
          </button>
        </div>

        {/* Relato */}
        <div className="bg-[#12121f] border border-[#ffffff08] rounded-2xl p-5 mb-3">
          <p className="text-[#5b5b7b] text-xs uppercase tracking-widest mb-1">Relato da sessão</p>
          <p className="text-[#5b5b7b] text-xs mb-3">Foque no comportamento — o resultado financeiro já está registrado acima.</p>
          <textarea
            value={relato}
            onChange={e => setRelato(e.target.value)}
            placeholder="Como foi? Seguiu o plano? Entrou fora da zona? Sentiu ansiedade?"
            rows={5}
            className="w-full bg-[#1a1a2e] border border-[#ffffff08] rounded-xl px-4 py-3 text-sm resize-none focus:outline-none focus:border-blue-500/50 placeholder-[#3a3a5a]"
          />
        </div>

        {/* Botão analisar */}
        <button
          onClick={analisarSessao}
          disabled={analisando || !relato.trim() || operacoes.length === 0}
          className="w-full rounded-2xl py-4 font-semibold text-sm transition-all active:scale-95 disabled:opacity-30 disabled:cursor-not-allowed"
          style={{ background: analisando || !relato.trim() || operacoes.length === 0 ? '#1a1a2e' : '#3b82f6' }}
        >
          {analisando ? (
            <span className="flex items-center justify-center gap-2">
              <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              Analisando com o agente...
            </span>
          ) : 'Enviar para análise'}
        </button>
      </div>
    </div>
  );
}
