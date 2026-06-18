import Anthropic from '@anthropic-ai/sdk';
import { NextRequest, NextResponse } from 'next/server';
import { SYSTEM_PROMPT } from '@/lib/playbook-context';
import type { Sessao } from '@/lib/storage';

const client = new Anthropic();

export async function POST(req: NextRequest) {
  try {
    const { sessao, messages }: { sessao: Sessao; messages: { role: 'user' | 'assistant'; content: string }[] } = await req.json();

    const contexto = `
## SESSÃO EM ANÁLISE: Sessão ${sessao.numero} — ${sessao.data}

**Classificação registrada:** ${sessao.classificacao}
**Resultado:** ${sessao.resultado_total >= 0 ? '+' : ''}${sessao.resultado_total.toFixed(2)} USD
**Faixa:** ${sessao.faixa_antes} → ${sessao.faixa_depois}
**Erros identificados:** ${sessao.erros_identificados.length > 0 ? sessao.erros_identificados.join(', ') : 'nenhum'}

**Operações:**
${sessao.operacoes.map(o => `- ${o.tipo} ${o.lote}x @ ${o.preco} → ${o.resultado >= 0 ? '+' : ''}${o.resultado.toFixed(2)} USD (${o.hora})`).join('\n')}

**Relato do trader:**
${sessao.relato}

**Análise inicial do agente:**
${sessao.analise_agente}
`;

    const systemChat = `${SYSTEM_PROMPT}

---

Você está em modo de DIAGNÓSTICO INTERATIVO com o trader. O trader quer aprofundar a análise de uma sessão específica.

${contexto}

Seu papel agora é agir como um coach: faça perguntas cirúrgicas para entender melhor o que aconteceu por dentro (estado emocional, decisões no momento, o que o trader estava pensando). Quando tiver o diagnóstico completo, feche com insights práticos e objetivos para a próxima sessão.

Seja direto. Sem enrolação. Uma pergunta por vez quando precisar de mais informação.`;

    const response = await client.messages.create({
      model: 'claude-opus-4-8',
      max_tokens: 1024,
      thinking: { type: 'adaptive' },
      system: systemChat,
      messages,
    });

    const texto = response.content
      .filter(b => b.type === 'text')
      .map(b => (b as { type: 'text'; text: string }).text)
      .join('');

    return NextResponse.json({ resposta: texto });
  } catch (err) {
    console.error('Erro no chat:', err);
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
