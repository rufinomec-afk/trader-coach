'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { DadosApp, MsgChat, Sessao } from '@/lib/storage';

type Msg = MsgChat;

const CLS_COLOR = {
  'DENTRO DO PLANO': { bg: 'bg-green-500/10', text: 'text-green-400', border: '#22c55e' },
  'PARCIAL':         { bg: 'bg-yellow-500/10', text: 'text-yellow-400', border: '#eab308' },
  'FORA DO PLANO':   { bg: 'bg-red-500/10',   text: 'text-red-400',   border: '#ef4444' },
};

export default function Historico() {
  const router = useRouter();
  const [dados, setDados] = useState<DadosApp | null>(null);
  const [selecionada, setSelecionada] = useState<Sessao | null>(null);
  const [excluindo, setExcluindo] = useState<string | null>(null);
  const [chatMsgs, setChatMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState('');
  const [enviando, setEnviando] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch('/api/sessao').then(r => r.json()).then(setDados);
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMsgs]);

  async function excluirSessao(id: string, e: React.MouseEvent) {
    e.stopPropagation();
    if (!confirm('Excluir essa sessão?')) return;
    setExcluindo(id);
    try {
      await fetch('/api/sessao', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id }) });
      const atualizado = await fetch('/api/sessao').then(r => r.json());
      setDados(atualizado);
      if (selecionada?.id === id) { setSelecionada(null); setChatMsgs([]); }
    } finally {
      setExcluindo(null);
    }
  }

  function abrirSessao(s: Sessao) {
    if (selecionada?.id === s.id) {
      setSelecionada(null);
      setChatMsgs([]);
    } else {
      setSelecionada(s);
      setChatMsgs(s.chat_historico ?? []);
    }
  }

  async function enviarMensagem() {
    if (!input.trim() || !selecionada || enviando) return;
    const novaMsgs: Msg[] = [...chatMsgs, { role: 'user', content: input.trim() }];
    setChatMsgs(novaMsgs);
    setInput('');
    setEnviando(true);
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessao: selecionada, messages: novaMsgs }),
      });
      const data = await res.json();
      if (data.resposta) {
        const atualizado: Msg[] = [...novaMsgs, { role: 'assistant', content: data.resposta }];
        setChatMsgs(atualizado);
        await fetch('/api/sessao', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: selecionada.id, chat_historico: atualizado }),
        });
      }
    } catch {
      setChatMsgs(prev => [...prev, { role: 'assistant', content: 'Erro ao conectar. Tente novamente.' }]);
    } finally {
      setEnviando(false);
    }
  }

  if (!dados) return (
    <div className="min-h-screen bg-[#0a0a12] flex items-center justify-center">
      <div className="w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
    </div>
  );

  const sessoes = [...dados.sessoes].reverse();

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
            <p className="text-[#5b5b7b] text-xs uppercase tracking-widest">Histórico</p>
            <h1 className="text-xl font-bold tracking-tight">{dados.sessoes.length + 19} sessões</h1>
          </div>
        </div>

        {sessoes.length === 0 ? (
          <div className="text-center text-[#3a3a5a] py-20 text-sm">
            Nenhuma sessão registrada ainda.
          </div>
        ) : (
          <div className="space-y-2.5">
            {sessoes.map(s => {
              const cls = CLS_COLOR[s.classificacao] ?? CLS_COLOR['PARCIAL'];
              const aberta = selecionada?.id === s.id;
              return (
                <div
                  key={s.id}
                  className="bg-[#12121f] border border-[#ffffff08] rounded-2xl overflow-hidden transition-all"
                  style={aberta ? { borderColor: cls.border + '30' } : {}}
                >
                  {/* Linha esquerda colorida */}
                  <div className="flex">
                    <div className="w-1 flex-shrink-0 rounded-l-2xl" style={{ background: cls.border }} />
                    <div className="flex-1">

                      {/* Header do card */}
                      <button
                        onClick={() => abrirSessao(s)}
                        className="w-full p-4 text-left hover:bg-[#ffffff03] transition-colors"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-sm">Sessão {s.numero}</span>
                            <span className={`text-xs px-2 py-0.5 rounded-lg font-medium ${cls.bg} ${cls.text}`}>
                              {s.classificacao}
                            </span>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className={`font-bold ${s.resultado_total >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                              {s.resultado_total > 0 ? '+' : ''}{s.resultado_total.toFixed(2)}
                            </span>
                            <button
                              onClick={(e) => excluirSessao(s.id, e)}
                              className={`text-[#3a3a5a] hover:text-red-400 transition-colors text-lg leading-none ${excluindo === s.id ? 'opacity-40' : ''}`}
                            >
                              ×
                            </button>
                          </div>
                        </div>
                        <p className="text-[#5b5b7b] text-xs mt-1">{s.data} · {s.faixa_antes} → {s.faixa_depois}</p>
                      </button>

                      {/* Painel expandido */}
                      {aberta && (
                        <div className="border-t border-[#ffffff08]">

                          {/* Análise */}
                          <div className="p-4">
                            {s.erros_identificados.length > 0 && (
                              <div className="mb-3">
                                <p className="text-[#5b5b7b] text-xs mb-2">Padrões identificados</p>
                                <div className="flex flex-wrap gap-1.5">
                                  {s.erros_identificados.map(e => (
                                    <span key={e} className="text-xs bg-red-500/10 text-red-400 px-2 py-0.5 rounded-lg">{e}</span>
                                  ))}
                                </div>
                              </div>
                            )}
                            <p className="text-[#5b5b7b] text-xs mb-2">Análise do agente</p>
                            <p className="text-[#c0c0d0] text-sm leading-relaxed whitespace-pre-wrap">{s.analise_agente}</p>
                          </div>

                          {/* Chat */}
                          <div className="border-t border-[#ffffff08] p-4">
                            <p className="text-[#5b5b7b] text-xs uppercase tracking-widest mb-3">Diagnóstico interativo</p>

                            {chatMsgs.length > 0 && (
                              <div className="space-y-2.5 mb-3 max-h-72 overflow-y-auto pr-1">
                                {chatMsgs.map((m, i) => (
                                  <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                                    <div className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap ${
                                      m.role === 'user'
                                        ? 'bg-blue-500/20 text-blue-100'
                                        : 'bg-[#1a1a2e] text-[#c0c0d0]'
                                    }`}>
                                      {m.content}
                                    </div>
                                  </div>
                                ))}
                                {enviando && (
                                  <div className="flex justify-start">
                                    <div className="bg-[#1a1a2e] rounded-2xl px-3.5 py-2.5">
                                      <span className="flex gap-1">
                                        <span className="w-1.5 h-1.5 bg-[#5b5b7b] rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                                        <span className="w-1.5 h-1.5 bg-[#5b5b7b] rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                                        <span className="w-1.5 h-1.5 bg-[#5b5b7b] rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                                      </span>
                                    </div>
                                  </div>
                                )}
                                <div ref={chatEndRef} />
                              </div>
                            )}

                            <div className="flex gap-2">
                              <input
                                type="text"
                                value={input}
                                onChange={e => setInput(e.target.value)}
                                onKeyDown={e => e.key === 'Enter' && !e.shiftKey && enviarMensagem()}
                                placeholder="Pergunte ou explique o que aconteceu..."
                                className="flex-1 bg-[#1a1a2e] border border-[#ffffff08] rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-blue-500/40 placeholder-[#3a3a5a]"
                                disabled={enviando}
                              />
                              <button
                                onClick={enviarMensagem}
                                disabled={enviando || !input.trim()}
                                className="bg-blue-500/20 hover:bg-blue-500/30 disabled:opacity-30 text-blue-400 rounded-xl px-4 py-2.5 text-sm font-medium transition-colors"
                              >
                                →
                              </button>
                            </div>
                          </div>

                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
