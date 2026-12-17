import type { ReactNode } from 'react';

export function StatusPill({
  tone,
  children,
}: {
  tone: 'safe' | 'medium' | 'high' | 'blocked';
  children: ReactNode;
}) {
  return (
    <span className={`pill-${tone} px-2.5 py-0.5 rounded-full text-[11px] font-medium`}>
      {children}
    </span>
  );
}
