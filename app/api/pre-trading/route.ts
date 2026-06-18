import { NextRequest, NextResponse } from 'next/server';
import { lerDados, salvarDados } from '@/lib/storage';
import type { PreTrading } from '@/lib/storage';

export async function GET() {
  const dados = lerDados();
  const hoje = new Date().toISOString().split('T')[0];
  const hoje_pt = dados.pre_tradings?.find(p => p.data === hoje) ?? null;
  return NextResponse.json({ pre_trading_hoje: hoje_pt });
}

export async function POST(req: NextRequest) {
  const body: Omit<PreTrading, 'id' | 'data'> = await req.json();
  const dados = lerDados();
  if (!dados.pre_tradings) dados.pre_tradings = [];

  const hoje = new Date().toISOString().split('T')[0];
  // Substitui se já existir um para hoje
  dados.pre_tradings = dados.pre_tradings.filter(p => p.data !== hoje);

  const registro: PreTrading = {
    id: Date.now().toString(),
    data: hoje,
    ...body,
  };

  dados.pre_tradings.push(registro);
  salvarDados(dados);
  return NextResponse.json({ ok: true, registro });
}
