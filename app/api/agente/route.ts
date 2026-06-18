import Anthropic from '@anthropic-ai/sdk';
import { NextRequest, NextResponse } from 'next/server';
import { SYSTEM_PROMPT } from '@/lib/playbook-context';
import { lerDados, salvarDados, proximoNumeroSessao, Faixa } from '@/lib/storage';
import type { Sessao, Operacao } from '@/lib/storage';

const client = new Anthropic();

function extrairClassificacao(texto: string): 'DENTRO DO PLANO' | 'PARCIAL' | 'FORA DO PLANO' {
  if (texto.includes('DENTRO DO PLANO')) return 'DENTRO DO PLANO';
  if (texto.includes('FORA DO PLANO')) return 'FORA DO PLANO';
  return 'PARCIAL';
}

function extrairErros(texto: string): string[] {
  const problemas = [
    'Operar para recuperar',
    'Overtrading',
    'Loss técnico virando emocional',
    'Antecipação',
    'Gerenciar pelo P&L',
    'Mudar bias',
    'Operar sem propósito',
  ];
  return problemas.filter(p => texto.toLowerCase().includes(p.toLowerCase()));
}

export async function POST(req: NextRequest) {
  try {
    const { relato, operacoes } = await req.json();
    const dados = lerDados();

    const resumoOperacoes = operacoes
      .map((o: Operacao) => `${o.tipo} ${o.lote}x @ ${o.preco} → ${o.resultado > 0 ? '+' : ''}${o.resultado.toFixed(2)}`)
      .join('\n');

    const resultado_total = operacoes.reduce((acc: number, o: Operacao) => acc + o.resultado, 0);

    const mensagem = `## Sessão de hoje
**Resultado:** ${resultado_total > 0 ? '+' : ''}${resultado_total.toFixed(2)} USD
**Faixa atual:** ${dados.faixa_atual}

**Operações:**
${resumoOperacoes}

**Relato do trader:**
${relato}`;

    const response = await client.messages.create({
      model: 'claude-opus-4-8',
      max_tokens: 1024,
      thinking: { type: 'adaptive' },
      system: SYSTEM_PROMPT,
      messages: [{ role: 'user', content: mensagem }],
    });

    const analise = response.content
      .filter(b => b.type === 'text')
      .map(b => (b as { type: 'text'; text: string }).text)
      .join('');

    const classificacao = extrairClassificacao(analise);
    const erros = extrairErros(analise);

    const faixas: Faixa[] = ['branca', 'amarela', 'laranja', 'verde', 'azul', 'roxa', 'marrom', 'preta'];
    const idxAtual = faixas.indexOf(dados.faixa_atual);
    const avanca = classificacao === 'DENTRO DO PLANO' && analise.toLowerCase().includes('avança');
    const faixa_depois: Faixa = avanca && idxAtual < faixas.length - 1
      ? faixas[idxAtual + 1]
      : dados.faixa_atual;

    const sessao: Sessao = {
      id: Date.now().toString(),
      data: new Date().toISOString().split('T')[0],
      numero: proximoNumeroSessao(),
      operacoes,
      resultado_total,
      relato,
      analise_agente: analise,
      classificacao,
      faixa_antes: dados.faixa_atual,
      faixa_depois,
      erros_identificados: erros,
      chat_historico: [],
    };

    dados.sessoes.push(sessao);
    dados.faixa_atual = faixa_depois;
    salvarDados(dados);

    return NextResponse.json({ sessao, analise });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Erro ao analisar sessão' }, { status: 500 });
  }
}
