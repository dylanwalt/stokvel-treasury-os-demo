import type { ReactNode } from 'react';
import type { EvidenceItem, Member, ToastState } from '../types';
import { formatRand } from '../lib/format';

function cn(...classes: Array<string | false | undefined | null>): string {
  return classes.filter(Boolean).join(' ');
}

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top_left,_rgba(183,255,42,0.20),_transparent_34%),radial-gradient(circle_at_top_right,_rgba(255,212,0,0.14),_transparent_28%),linear-gradient(180deg,_#0d100d_0%,_#060806_100%)] px-0 md:px-6 md:py-6">
      <div className="mx-auto max-w-[430px] md:max-w-[470px]">
        <MobileFrame>{children}</MobileFrame>
      </div>
    </div>
  );
}

export function MobileFrame({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-[100svh] flex-col overflow-hidden bg-background text-text shadow-frame md:min-h-[calc(100vh-3rem)] md:rounded-[34px] md:border md:border-border/80 md:shadow-[0_30px_90px_rgba(0,0,0,0.45)]">
      {children}
    </div>
  );
}

export function Header({
  title,
  subtitle,
  onHelp,
  eyebrow,
}: {
  title: string;
  subtitle?: string;
  onHelp?: () => void;
  eyebrow?: string;
}) {
  return (
    <header className="border-b border-border/80 bg-background/95 px-5 pb-4 pt-5 backdrop-blur">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          {eyebrow ? (
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-primary">
              {eyebrow}
            </p>
          ) : null}
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-text">{title}</h1>
          {subtitle ? (
            <p className="mt-2 max-w-[30rem] text-sm leading-6 text-mutedText">{subtitle}</p>
          ) : null}
        </div>
        {onHelp ? (
          <button
            type="button"
            onClick={onHelp}
            className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-full border border-primary/30 bg-surface px-4 py-2 text-xs font-semibold text-primary shadow-sm transition active:scale-[0.98]"
          >
            Help
          </button>
        ) : null}
      </div>
    </header>
  );
}

export function SectionCard({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn('rounded-3xl border border-border/90 bg-surface p-4 shadow-soft', className)}>
      {children}
    </section>
  );
}

export function TrustNotice({ children }: { children: ReactNode }) {
  return (
    <SectionCard className="border-primary/20 bg-surface/90">
      <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-primary">
        Trust note
      </p>
      <div className="mt-2 text-sm leading-6 text-text">{children}</div>
    </SectionCard>
  );
}

export function StatusChip({
  status,
  className,
}: {
  status: string;
  className?: string;
}) {
  const value = status.toLowerCase();
  const styles =
    value.includes('paid') ||
    value.includes('approved') ||
    value.includes('authorised') ||
    value.includes('matched') ||
    value.includes('completed') ||
    value.includes('resolved') ||
    value.includes('live')
      ? 'bg-success/10 text-success border-success/30'
      : value.includes('waiting') ||
        value.includes('not yet confirmed') ||
        value.includes('pending') ||
        value.includes('draft') ||
        value.includes('open') ||
        value.includes('scheduled') ||
        value.includes('queued') ||
        value.includes('follow up')
        ? 'bg-warning/10 text-warning border-warning/30'
        : value.includes('grocery') ||
            value.includes('savings') ||
            value.includes('funeral') ||
            value.includes('neutral')
          ? 'bg-primary/10 text-primary border-primary/30'
          : 'bg-danger/10 text-danger border-danger/30';

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.12em]',
        styles,
        className
      )}
    >
      {status}
    </span>
  );
}

export function MoneyCard({
  label,
  amount,
  hint,
  tone = 'primary',
}: {
  label: string;
  amount: number | string;
  hint?: string;
  tone?: 'primary' | 'success' | 'warning' | 'danger';
}) {
  const toneClass =
    tone === 'success'
      ? 'border-success/20 bg-success/10'
      : tone === 'warning'
        ? 'border-warning/20 bg-warning/10'
        : tone === 'danger'
          ? 'border-danger/20 bg-danger/10'
          : 'border-primary/20 bg-surface';

  return (
    <SectionCard className={cn('overflow-hidden', toneClass)}>
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-mutedText">{label}</p>
      <p className="mt-2 text-3xl font-semibold tracking-tight text-text">
        {typeof amount === 'number' ? formatRand(amount) : amount}
      </p>
      {hint ? <p className="mt-1 text-sm leading-6 text-mutedText">{hint}</p> : null}
    </SectionCard>
  );
}

export function ActionCard({
  title,
  description,
  cta,
  onClick,
  secondary,
  tone = 'primary',
}: {
  title: string;
  description: string;
  cta: string;
  onClick: () => void;
  secondary?: string;
  tone?: 'primary' | 'warning' | 'success';
}) {
  const toneClass =
    tone === 'warning'
      ? 'border-warning/20 bg-warning/10'
      : tone === 'success'
        ? 'border-success/20 bg-success/10'
        : 'border-primary/20 bg-primary/10';

  return (
    <SectionCard className={cn('border', toneClass)}>
      <p className="text-sm font-semibold text-text">{title}</p>
      <p className="mt-2 text-sm leading-6 text-mutedText">{description}</p>
      <div className="mt-4 flex flex-col gap-2">
        <PrimaryButton onClick={onClick}>{cta}</PrimaryButton>
        {secondary ? <p className="text-xs leading-5 text-mutedText">{secondary}</p> : null}
      </div>
    </SectionCard>
  );
}

export function PrimaryButton({
  children,
  onClick,
  className,
  type = 'button',
  disabled = false,
}: {
  children: ReactNode;
  onClick?: () => void;
  className?: string;
  type?: 'button' | 'submit';
  disabled?: boolean;
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={cn(
        'inline-flex min-h-11 items-center justify-center rounded-2xl bg-primary px-4 py-3 text-sm font-semibold text-black shadow-sm transition active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50',
        className
      )}
    >
      {children}
    </button>
  );
}

export function SecondaryButton({
  children,
  onClick,
  className,
  type = 'button',
  disabled = false,
}: {
  children: ReactNode;
  onClick?: () => void;
  className?: string;
  type?: 'button' | 'submit';
  disabled?: boolean;
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={cn(
        'inline-flex min-h-11 items-center justify-center rounded-2xl border border-border bg-surface px-4 py-3 text-sm font-semibold text-text transition active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50',
        className
      )}
    >
      {children}
    </button>
  );
}

export function ProgressStepper({
  steps,
  current,
}: {
  steps: string[];
  current: number;
}) {
  return (
    <div className="flex gap-2 overflow-x-auto pb-1">
      {steps.map((step, index) => {
        const active = index + 1 === current;
        const complete = index + 1 < current;

        return (
          <div
            key={step}
            className={cn(
              'min-w-[7rem] rounded-2xl border px-3 py-2 text-xs leading-5',
              active
                ? 'border-primary bg-primary text-black'
                : complete
                  ? 'border-success/20 bg-success/10 text-success'
                  : 'border-border bg-surface text-mutedText'
            )}
          >
            <p className="font-semibold uppercase tracking-[0.16em]">Step {index + 1}</p>
            <p className="mt-1 font-medium">{step}</p>
          </div>
        );
      })}
    </div>
  );
}

export function MemberRow({
  member,
  onClick,
  compact = false,
}: {
  member: Member;
  onClick: () => void;
  compact?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'flex w-full items-start justify-between gap-3 rounded-2xl border border-border bg-surface px-4 py-3 text-left transition active:scale-[0.99]',
        compact ? 'min-h-[66px]' : 'min-h-[78px]'
      )}
    >
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p className="truncate font-semibold text-text">{member.name}</p>
          <StatusChip status={member.status === 'paid' ? 'Paid' : member.status === 'waiting' ? 'Not yet confirmed' : 'In arrears'} />
        </div>
        <div className="mt-1 grid gap-0.5 text-sm text-mutedText">
          <p>{member.reference}</p>
          <p>
            {formatRand(member.amount)} - Last payment {member.lastPaymentDate ?? 'waiting'}
          </p>
        </div>
      </div>
      <div className="text-right text-xs text-mutedText">
        <p className="font-semibold text-text">{member.role}</p>
        <p>{member.phone}</p>
      </div>
    </button>
  );
}

export function EvidenceItemRow({
  item,
  onClick,
}: {
  item: EvidenceItem;
  onClick?: () => void;
}) {
  const content = (
    <div className="flex items-start gap-3 rounded-2xl border border-border bg-surface px-4 py-3">
      <div className="mt-0.5 h-9 w-9 rounded-2xl bg-primary/15" />
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-3">
          <p className="truncate font-semibold text-text">{item.title}</p>
          <StatusChip status={item.status === 'locked' ? 'Locked' : 'Live'} />
        </div>
        <p className="mt-1 text-xs font-semibold uppercase tracking-[0.16em] text-primary">
          {item.category}
        </p>
        <p className="mt-1 text-sm leading-6 text-mutedText">{item.description}</p>
        <p className="mt-2 text-xs text-mutedText">{item.date}</p>
      </div>
    </div>
  );

  if (!onClick) {
    return content;
  }

  return (
    <button type="button" onClick={onClick} className="w-full text-left">
      {content}
    </button>
  );
}

export function BottomNav({
  current,
  onSelect,
}: {
  current: string;
  onSelect: (screen: string) => void;
}) {
  const items: Array<{ screen: string; label: string; subtitle: string }> = [
    { screen: 'today', label: 'Today', subtitle: 'What needs attention' },
    { screen: 'members', label: 'Members', subtitle: 'People and status' },
    { screen: 'records', label: 'Records', subtitle: 'Evidence and export' },
  ];

  return (
    <nav className="border-t border-border bg-surface/95 px-2 py-2 backdrop-blur">
      <div className="grid grid-cols-3 gap-2">
        {items.map((item) => {
          const active = current === item.screen;

          return (
            <button
              key={item.screen}
              type="button"
              onClick={() => onSelect(item.screen)}
              className={cn(
                'min-h-14 rounded-2xl px-3 py-2 text-left transition active:scale-[0.99]',
                active ? 'bg-primary text-black' : 'bg-background text-text'
              )}
            >
              <p className="text-sm font-semibold">{item.label}</p>
            <p className={cn('mt-0.5 text-[11px] leading-4', active ? 'text-black/80' : 'text-mutedText')}>
                {item.subtitle}
              </p>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

export function ToastBanner({ toast }: { toast: ToastState | null }) {
  if (!toast) {
    return null;
  }

  const toneClass =
    toast.tone === 'success'
      ? 'border-success/20 bg-success text-black'
      : toast.tone === 'warning'
        ? 'border-warning/20 bg-warning text-black'
        : 'border-primary/20 bg-primary text-black';

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-20 z-40 px-4 md:bottom-8">
      <div className={cn('mx-auto max-w-[430px] rounded-2xl border px-4 py-3 text-sm font-medium shadow-frame', toneClass)}>
        {toast.message}
      </div>
    </div>
  );
}

export function HelpModal({
  open,
  onClose,
  onCopy,
}: {
  open: boolean;
  onClose: () => void;
  onCopy: () => void;
}) {
  if (!open) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/35 px-4 pb-4 pt-12 md:items-center">
      <div className="w-full max-w-[430px] rounded-[28px] border border-border bg-surface p-5 shadow-frame">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-primary">Need help?</p>
            <h2 className="mt-1 text-xl font-semibold text-text">WhatsApp Benny Rufaro</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-11 items-center justify-center rounded-full border border-border bg-background px-4 py-2 text-xs font-semibold text-text"
          >
            Close
          </button>
        </div>
        <div className="mt-4 rounded-3xl border border-border bg-background p-4">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-mutedText">Message</p>
          <p className="mt-2 text-sm leading-6 text-text">Hi, I need help with my stokvel.</p>
        </div>
        <div className="mt-4 flex gap-2">
          <SecondaryButton onClick={onCopy} className="flex-1">
            Copy
          </SecondaryButton>
          <PrimaryButton
            onClick={() => {
              onCopy();
              onClose();
            }}
            className="flex-1"
          >
            Open
          </PrimaryButton>
        </div>
      </div>
    </div>
  );
}

export function InlineHelpLink({
  onClick,
  children = 'Need help? WhatsApp a founder.',
}: {
  onClick: () => void;
  children?: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex min-h-11 items-center text-left text-xs font-medium leading-5 text-primary underline decoration-primary/30 underline-offset-4"
    >
      {children}
    </button>
  );
}
