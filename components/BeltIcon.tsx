interface BeltIconProps {
  faixa: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const COR: Record<string, { belt: string; dark: string; tip: string }> = {
  branca:  { belt: '#d1d5db', dark: '#9ca3af', tip: '#1f2937' },
  amarela: { belt: '#eab308', dark: '#a16207', tip: '#1f2937' },
  laranja: { belt: '#f97316', dark: '#c2410c', tip: '#1f2937' },
  verde:   { belt: '#22c55e', dark: '#15803d', tip: '#1f2937' },
  azul:    { belt: '#3b82f6', dark: '#1d4ed8', tip: '#1f2937' },
  roxa:    { belt: '#a855f7', dark: '#7e22ce', tip: '#1f2937' },
  marrom:  { belt: '#a16207', dark: '#713f12', tip: '#1f2937' },
  preta:   { belt: '#374151', dark: '#111827', tip: '#dc2626' },
};

export default function BeltIcon({ faixa, size = 'md', className = '' }: BeltIconProps) {
  const cor = COR[faixa] ?? COR.branca;

  if (size === 'sm') {
    return (
      <svg width="60" height="18" viewBox="0 0 60 18" className={className}>
        {/* Corpo */}
        <rect x="0" y="4" width="52" height="10" rx="3" fill={cor.belt} />
        {/* Ponta */}
        <rect x="52" y="4" width="8" height="10" rx="2" fill={cor.tip} />
        {/* Nó */}
        <rect x="22" y="1" width="16" height="16" rx="3" fill={cor.belt} stroke={cor.dark} strokeWidth="1.5" />
        <line x1="24" y1="9" x2="36" y2="9" stroke={cor.dark} strokeWidth="1" opacity="0.5" />
      </svg>
    );
  }

  if (size === 'lg') {
    return (
      <svg width="160" height="52" viewBox="0 0 160 52" className={className}>
        {/* Corpo */}
        <rect x="0" y="14" width="138" height="24" rx="6" fill={cor.belt} />
        {/* Ponta */}
        <rect x="138" y="14" width="22" height="24" rx="4" fill={cor.tip} />
        {/* Nó */}
        <rect x="60" y="4" width="40" height="44" rx="6" fill={cor.belt} stroke={cor.dark} strokeWidth="2" />
        <line x1="65" y1="26" x2="95" y2="26" stroke={cor.dark} strokeWidth="1.5" opacity="0.5" />
        <line x1="65" y1="32" x2="95" y2="32" stroke={cor.dark} strokeWidth="1" opacity="0.3" />
      </svg>
    );
  }

  // md
  return (
    <svg width="100" height="32" viewBox="0 0 100 32" className={className}>
      <rect x="0" y="8" width="86" height="16" rx="4" fill={cor.belt} />
      <rect x="86" y="8" width="14" height="16" rx="3" fill={cor.tip} />
      <rect x="38" y="2" width="24" height="28" rx="4" fill={cor.belt} stroke={cor.dark} strokeWidth="1.5" />
      <line x1="42" y1="16" x2="58" y2="16" stroke={cor.dark} strokeWidth="1" opacity="0.5" />
    </svg>
  );
}
