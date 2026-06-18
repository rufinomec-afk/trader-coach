const BASE_URL = 'https://live.tradovate.com/v1';

interface TradovateToken {
  accessToken: string;
  expirationTime: string;
}

let cachedToken: TradovateToken | null = null;

export async function getTradovateToken(): Promise<string> {
  if (cachedToken && new Date(cachedToken.expirationTime) > new Date()) {
    return cachedToken.accessToken;
  }

  const res = await fetch(`${BASE_URL}/auth/accesstokenrequest`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: process.env.TRADOVATE_USER,
      password: process.env.TRADOVATE_PASS,
      appId: 'TraderCoach',
      appVersion: '1.0',
      cid: 8,
      sec: '',
    }),
  });

  const rawText = await res.text();
  console.log('Tradovate raw response:', rawText.substring(0, 500));

  let data: Record<string, unknown>;
  try {
    data = JSON.parse(rawText);
  } catch {
    throw new Error(`Resposta não é JSON (status ${res.status}): ${rawText.substring(0, 200)}`);
  }

  if (!res.ok || data['p-ticket']) {
    throw new Error(`Auth falhou: ${JSON.stringify(data)}`);
  }

  cachedToken = {
    accessToken: data.accessToken,
    expirationTime: data.expirationTime,
  };

  return cachedToken.accessToken;
}

export interface OrdemTradovate {
  id: number;
  accountId: number;
  contractId: number;
  timestamp: string;
  action: 'Buy' | 'Sell';
  ordStatus: string;
  filledQty: number;
  avgPx: number;
}

export async function getOrdensHoje(): Promise<OrdemTradovate[]> {
  const token = await getTradovateToken();
  const res = await fetch(`${BASE_URL}/order/list`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error('Falha ao buscar ordens');
  const ordens: OrdemTradovate[] = await res.json();

  const hoje = new Date().toISOString().split('T')[0];
  return ordens.filter(o =>
    o.timestamp?.startsWith(hoje) && o.ordStatus === 'Filled'
  );
}
