import { NextRequest, NextResponse } from 'next/server';
import { lerDados, salvarDados } from '@/lib/storage';
import type { MsgChat } from '@/lib/storage';

export async function GET() {
  const dados = lerDados();
  return NextResponse.json(dados);
}

export async function PATCH(req: NextRequest) {
  const { id, chat_historico }: { id: string; chat_historico: MsgChat[] } = await req.json();
  const dados = lerDados();
  const sessao = dados.sessoes.find(s => s.id === id);
  if (!sessao) return NextResponse.json({ error: 'Sessão não encontrada' }, { status: 404 });
  sessao.chat_historico = chat_historico;
  salvarDados(dados);
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: NextRequest) {
  const { id } = await req.json();
  const dados = lerDados();
  const idx = dados.sessoes.findIndex(s => s.id === id);
  if (idx === -1) return NextResponse.json({ error: 'Sessão não encontrada' }, { status: 404 });

  const removida = dados.sessoes[idx];
  dados.sessoes.splice(idx, 1);

  // Reverter faixa se a sessão removida foi a responsável por avançar
  if (removida.faixa_antes !== removida.faixa_depois) {
    dados.faixa_atual = removida.faixa_antes;
  }

  salvarDados(dados);
  return NextResponse.json({ ok: true });
}
