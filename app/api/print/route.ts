import Anthropic from '@anthropic-ai/sdk';
import { NextRequest, NextResponse } from 'next/server';

const client = new Anthropic();

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get('print') as File;
    if (!file) return NextResponse.json({ error: 'Sem imagem' }, { status: 400 });

    const bytes = await file.arrayBuffer();
    const base64 = Buffer.from(bytes).toString('base64');
    const isPdf = file.type === 'application/pdf';

    const fileContent = isPdf
      ? { type: 'document' as const, source: { type: 'base64' as const, media_type: 'application/pdf' as const, data: base64 } }
      : { type: 'image' as const, source: { type: 'base64' as const, media_type: file.type as 'image/png' | 'image/jpeg' | 'image/webp', data: base64 } };

    const response = await client.messages.create({
      model: 'claude-opus-4-8',
      max_tokens: 4096,
      messages: [{
        role: 'user',
        content: [
          fileContent,
          {
            type: 'text',
            text: `Analise essa tabela de operações de trading e extraia os dados em JSON.

REGRA IMPORTANTE - CONSOLIDE FILLS PARCIAIS:
Quando houver múltiplas linhas com o mesmo "Buy Time" (horário de entrada idêntico), elas são fills da MESMA ordem e devem ser consolidadas em UMA única entrada:
- some todos os resultados (P&L)
- some todas as quantidades (Qty)
- calcule a média ponderada dos preços de entrada
- use o horário em comum

Retorne APENAS um array JSON válido, sem markdown, sem explicação, no formato:
[
  {"tipo": "Buy" ou "Sell", "lote": número, "preco": número, "resultado": número, "hora": "HH:MM:SS"},
  ...
]

Regras:
- "tipo": Buy se for compra, Sell se for venda (coluna Buy Price = compra, Sell Price = venda)
- "lote": quantidade/volume total da operação (após consolidar fills)
- "preco": preço médio de entrada
- "resultado": soma do lucro/prejuízo em USD (negativo se loss)
- "hora": horário de entrada (Buy Time) no formato HH:MM:SS
- Ignore linhas de total ou cabeçalho
- Se um campo não estiver visível, use 0`
          }
        ]
      }]
    });

    const texto = response.content
      .filter(b => b.type === 'text')
      .map(b => (b as { type: 'text'; text: string }).text)
      .join('');

    console.log('Claude resposta raw:', JSON.stringify(texto));
    // Remove markdown code blocks se presentes
    const limpo = texto.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    console.log('Claude resposta limpa:', limpo);
    const operacoes = JSON.parse(limpo);
    return NextResponse.json({ operacoes });
  } catch (err) {
    console.error('Erro ao processar print:', err);
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
