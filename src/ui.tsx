import type { ReactNode } from 'react';
import {
  dayAt,
  dateLabel,
  languageLabels,
  num,
  parties,
  sentimentLabels,
  type Mention,
} from './data';
import type { UserRole } from './tenant';

export type Scope = { party: number; days: number; tenantId: string; role: UserRole };

export function Panel({
  title,
  meta,
  children,
  actions,
  className = '',
}: {
  title: string;
  meta?: string;
  children: ReactNode;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <section className={`panel ${className}`}>
      <header className="panel-header">
        <div>
          <h2>{title}</h2>
          {meta && <p>{meta}</p>}
        </div>
        {actions}
      </header>
      {children}
    </section>
  );
}

export function Badge({
  children,
  tone = 'info',
}: {
  children: ReactNode;
  tone?: 'info' | 'ok' | 'warn' | 'danger' | 'neutral';
}) {
  return <span className={`badge badge-${tone}`}>{children}</span>;
}

export function Callout({
  title,
  children,
  tone = 'info',
}: {
  title: string;
  children: ReactNode;
  tone?: 'info' | 'ok' | 'warn' | 'danger';
}) {
  return (
    <div className={`callout callout-${tone}`} role="note">
      <strong>{title}</strong>
      <p>{children}</p>
    </div>
  );
}

export function PartyPicker({
  value,
  onChange,
  showAll = false,
}: {
  value: number | null;
  onChange: (id: number | null) => void;
  showAll?: boolean;
}) {
  return (
    <label className="context-control">
      <span>Partai / Organisasi</span>
      <select
        value={value ?? ''}
        onChange={event => onChange(event.target.value ? Number(event.target.value) : null)}
      >
        {showAll && <option value="">Semua partai</option>}
        {parties.map(p => (
          <option key={p.id} value={p.id}>
            {p.name}
          </option>
        ))}
      </select>
    </label>
  );
}

export function Mentions({ items }: { items: Mention[] }) {
  return (
    <div className="records">
      {items.map(row => (
        <details key={row.id}>
          <summary>
            {row.medium} · {dateLabel(dayAt(row.day))} · {sentimentLabels[row.sentiment]} ·{' '}
            {languageLabels[row.language]}
          </summary>
          <p>{row.text}</p>
          <small>
            {row.authorHandle ? `${row.authorHandle} · ` : 'Username tidak tersedia (tagar IG API) · '}
            {row.interaction} · Estimasi jangkauan {num(row.reach)} · Interaksi {num(row.engagement)} ·{' '}
            {row.id}
          </small>
        </details>
      ))}
      {!items.length && <p>Belum ada mention dalam cakupan ini.</p>}
    </div>
  );
}

export function formatWib(iso: string) {
  return `${new Date(iso).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' })} WIB`;
}
