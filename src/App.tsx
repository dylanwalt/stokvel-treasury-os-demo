import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import {
  AppShell,
  PrimaryButton,
  SecondaryButton,
  SectionCard,
  StatusChip,
  ToastBanner,
  ProgressStepper,
} from './components/ui';
import { formatCount, formatRand } from './lib/format';
import {
  getActivePayout,
  getDashboardCounts,
  getMemberById,
  getPendingPayments,
} from './lib/selectors';
import { useDemo } from './state/demoStore';
import type { AppRole, DemoGroup, Dispute, Member, PayoutApproval, PayoutRequest, Screen } from './types';

const DEMO_OTP = '2468';

const fieldClass =
  'w-full rounded-2xl border border-border bg-white px-4 py-3 text-base text-text outline-none placeholder:text-mutedText focus:border-primary focus:ring-2 focus:ring-primary/10';

const textAreaClass = `${fieldClass} min-h-28 resize-none`;

function App() {
  const {
    state,
    setScreen,
    setSetupStep,
    setPublicMember,
    login,
    completeSetup,
    showToast,
    clearToast,
    submitPayoutRequest,
    recordPayoutDecision,
    markTransferDone,
    addDisputeEvidence,
    resolveDispute,
    raiseDispute,
    resetDemo,
  } = useDemo();

  const counts = getDashboardCounts(state.group);
  const payout = getActivePayout(state.group);
  const pendingPayments = getPendingPayments(state.group);
  const loggedInMember = state.session ? getMemberById(state.group, state.session.memberId) : undefined;
  const publicMember = getMemberById(state.group, state.publicMemberId) ?? state.group.members[0];
  const selectedDispute =
    state.group.disputes.find((item) => item.id === state.selectedDisputeId) ?? state.group.disputes[0] ?? null;
  const visibleScreen = resolveScreen(state);
  const setScreenRef = useRef(setScreen);
  const setPublicMemberRef = useRef(setPublicMember);
  setScreenRef.current = setScreen;
  setPublicMemberRef.current = setPublicMember;

  useEffect(() => {
    const applyHash = () => {
      const memberId = parseMemberHash(window.location.hash);
      if (!memberId) {
        return;
      }

      setPublicMemberRef.current(memberId);
      setScreenRef.current('member-link');
    };

    applyHash();
    window.addEventListener('hashchange', applyHash);

    return () => window.removeEventListener('hashchange', applyHash);
  }, []);

  useEffect(() => {
    if (!state.toast) {
      return;
    }

    const timer = window.setTimeout(() => {
      clearToast();
    }, 1800);

    return () => window.clearTimeout(timer);
  }, [state.toast, clearToast]);

  const copyToClipboard = async (text: string, successMessage: string) => {
    try {
      await navigator.clipboard.writeText(text);
      showToast(successMessage, 'success');
    } catch {
      showToast('Copy not available here.', 'warning');
    }
  };

  const handleResetDemo = () => {
    window.location.hash = '';
    resetDemo();
  };

  const renderLanding = () => (
    <LandingScreen onEnter={() => setScreen('login')} onReset={handleResetDemo} />
  );

  const renderLogin = () => (
    <LoginScreen
      group={state.group}
      onBack={() => setScreen('landing')}
      onLogin={login}
      onReset={handleResetDemo}
    />
  );

  const renderSetup = () => (
    <SetupScreen
      group={state.group}
      setupComplete={state.setupComplete}
      setupStep={state.setupStep}
      setSetupStep={setSetupStep}
      completeSetup={completeSetup}
      onBack={state.setupComplete ? () => setScreen('treasurer-dashboard') : undefined}
      onReset={handleResetDemo}
    />
  );

  const renderDashboard = () => (
    <TreasurerDashboardScreen
      group={state.group}
      counts={counts}
      pendingPaymentCount={pendingPayments.length}
      payout={payout}
      openDisputes={state.group.disputes.filter((item) => item.status === 'open')}
      onOpenPayout={() => setScreen('payout-approval')}
      onEditGroup={() => setScreen('setup')}
      onReset={handleResetDemo}
      showEditGroup={state.setupComplete}
    />
  );

  const renderMemberStatus = (member: Member, publicView: boolean) => (
    <MemberViewScreen
      group={state.group}
      member={member}
      publicView={publicView}
      onCopyReference={() => copyToClipboard(member.reference, 'Reference copied.')}
      onRaiseQuestion={() => {
        raiseDispute(member.id);
      }}
      onReset={handleResetDemo}
    />
  );

  const renderPayout = () => (
    <PayoutApprovalScreen
      payout={payout}
      sessionRole={state.session?.role}
      sessionTitle={state.session?.title}
      onRequest={() => submitPayoutRequest()}
      onDecision={(decision, note) => {
        if (!state.session?.title) {
          return;
        }

        recordPayoutDecision(state.session.title, decision, note);
      }}
      onMarkDone={markTransferDone}
      onReset={handleResetDemo}
    />
  );

  const renderDispute = () => {
    if (!selectedDispute) {
      return renderLanding();
    }

    return (
      <DisputeScreen
        dispute={selectedDispute}
        sessionRole={state.session?.role}
        sessionMemberId={state.session?.memberId}
        publicMemberId={state.publicMemberId}
        onAddEvidence={(text) => addDisputeEvidence(text)}
        onResolve={() => resolveDispute()}
        onReset={handleResetDemo}
      />
    );
  };

  return (
    <AppShell>
      <div className="flex h-full flex-col">
        {visibleScreen === 'landing'
          ? renderLanding()
          : visibleScreen === 'login'
            ? renderLogin()
            : visibleScreen === 'setup'
              ? renderSetup()
              : visibleScreen === 'treasurer-dashboard'
                ? renderDashboard()
                : visibleScreen === 'member-status'
                  ? renderMemberStatus(loggedInMember ?? publicMember, false)
                  : visibleScreen === 'member-link'
                    ? renderMemberStatus(publicMember, true)
                    : visibleScreen === 'payout-approval'
                      ? renderPayout()
                      : selectedDispute
                        ? renderDispute()
                        : renderLanding()}
        <ToastBanner toast={state.toast} />
      </div>
    </AppShell>
  );
}

function LandingScreen({
  onEnter,
  onReset,
}: {
  onEnter: () => void;
  onReset: () => void;
}) {
  return (
    <div className="flex h-full flex-col px-4 pb-6 pt-8">
      <div className="flex-1 space-y-6">
        <div className="space-y-3">
          <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-primary">
            Stokvel Treasury OS
          </p>
          <h1 className="max-w-[20ch] text-4xl font-semibold tracking-tight text-text">
            Your group&apos;s money never leaves your bank.
          </h1>
          <p className="max-w-[28rem] text-sm leading-6 text-mutedText">
            We help stokvel treasurers keep clean records, match payments, and approve payouts without
            changing how the group banks.
          </p>
        </div>

        <SectionCard className="space-y-3 bg-white/95">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-mutedText">
            How it works
          </p>
          <div className="space-y-2 text-sm leading-6 text-text">
            <p>We do not hold your money.</p>
            <p>We do not access your bank account.</p>
            <p>We do not sell member information.</p>
          </div>
        </SectionCard>

        <div className="rounded-3xl border border-primary/15 bg-white px-4 py-4 shadow-soft">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-primary">
            Need help?
          </p>
          <p className="mt-2 text-sm leading-6 text-text">WhatsApp Benny Rufaro / Founder.</p>
        </div>
      </div>

      <PrimaryButton onClick={onEnter} className="w-full">
        See the demo
      </PrimaryButton>
      <p className="mt-3 text-xs leading-5 text-mutedText">
        Built for grocery stokvels and savings clubs.
      </p>
      <div className="mt-4 flex items-center justify-between gap-3 text-[11px] leading-5 text-mutedText">
        <span>Need help? WhatsApp Benny Rufaro.</span>
        <button type="button" onClick={onReset} className="font-semibold text-primary">
          Reset demo
        </button>
      </div>
    </div>
  );
}

function LoginScreen({
  group,
  onBack,
  onLogin,
  onReset,
}: {
  group: DemoGroup;
  onBack: () => void;
  onLogin: (phone: string, otp: string) => { ok: boolean; message?: string; role?: AppRole };
  onReset: () => void;
}) {
  const defaultPhone = group.members.find((member) => member.id === group.treasurerMemberId)?.phone ?? '';
  const [phone, setPhone] = useState(defaultPhone);
  const [otp, setOtp] = useState(DEMO_OTP);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setPhone(defaultPhone);
    setOtp(DEMO_OTP);
    setError(null);
  }, [defaultPhone]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const result = onLogin(phone, otp);

    if (!result.ok) {
      setError(result.message ?? 'Check the details.');
      return;
    }

    setError(null);
  };

  return (
    <PageShell
      eyebrow="Stokvel Treasury OS"
      title="Log in"
      subtitle="Phone number and OTP. Same screen for everyone."
      onBack={onBack}
      onReset={onReset}
    >
      <form className="space-y-4" onSubmit={handleSubmit}>
        <SectionCard className="space-y-4 bg-white">
          <div className="space-y-2">
            <label className="text-sm font-semibold text-text" htmlFor="phone">
              Phone number
            </label>
            <input
              id="phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              className={fieldClass}
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              placeholder="082 555 1001"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-semibold text-text" htmlFor="otp">
              OTP code
            </label>
            <input
              id="otp"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              className={fieldClass}
              value={otp}
              onChange={(event) => setOtp(event.target.value)}
              placeholder="2468"
            />
          </div>
          <p className="text-xs leading-5 text-mutedText">Use code 2468.</p>
          {error ? <p className="text-sm font-medium text-danger">{error}</p> : null}
        </SectionCard>

        <PrimaryButton type="submit" className="w-full">
          Enter
        </PrimaryButton>
      </form>
      <p className="mt-3 text-xs leading-5 text-mutedText">
        The system knows your role once you are in.
      </p>
    </PageShell>
  );
}

function SetupScreen({
  group,
  setupComplete,
  setupStep,
  setSetupStep,
  completeSetup,
  onBack,
  onReset,
}: {
  group: DemoGroup;
  setupComplete: boolean;
  setupStep: number;
  setSetupStep: (step: number) => void;
  completeSetup: (draft: {
    groupName: string;
    groupType: DemoGroup['type'];
    monthlyContribution: number;
    dueDay: number;
    treasuryBank: string;
    treasuryBranch: string;
    treasuryAccountNumber: string;
  }) => void;
  onBack?: () => void;
  onReset: () => void;
}) {
  const [groupName, setGroupName] = useState(group.name);
  const [groupType, setGroupType] = useState<DemoGroup['type']>(group.type);
  const [monthlyContribution, setMonthlyContribution] = useState(String(group.monthlyContribution));
  const [dueDay, setDueDay] = useState(String(group.dueDay));
  const [bank, setBank] = useState(group.treasuryBank);
  const [branch, setBranch] = useState(group.treasuryBranch);
  const [account, setAccount] = useState(group.treasuryAccountNumber);

  useEffect(() => {
    setGroupName(group.name);
    setGroupType(group.type);
    setMonthlyContribution(String(group.monthlyContribution));
    setDueDay(String(group.dueDay));
    setBank(group.treasuryBank);
    setBranch(group.treasuryBranch);
    setAccount(group.treasuryAccountNumber);
  }, [group]);

  const step = setupStep < 1 ? 1 : setupStep > 5 ? 5 : setupStep;

  const handleNext = () => {
    if (step < 5) {
      setSetupStep(step + 1);
      return;
    }

    completeSetup({
      groupName: groupName.trim() || group.name,
      groupType,
      monthlyContribution: Number(monthlyContribution) || group.monthlyContribution,
      dueDay: Number(dueDay) || group.dueDay,
      treasuryBank: bank.trim() || group.treasuryBank,
      treasuryBranch: branch.trim() || group.treasuryBranch,
      treasuryAccountNumber: account.trim() || group.treasuryAccountNumber,
    });
  };

  const title =
    step === 1
      ? 'Group name'
      : step === 2
        ? 'Group type'
        : step === 3
          ? 'Contribution'
          : step === 4
            ? 'Due date'
            : 'Bank details';

  const subtitle = setupComplete
    ? 'Change the details if you need to.'
    : 'Five quick steps. Keep it simple.';

  return (
    <PageShell
      eyebrow="Treasurer only"
      title="Group setup"
      subtitle={subtitle}
      onBack={onBack}
      onReset={onReset}
    >
      <div className="space-y-4">
        <ProgressStepper
          steps={['Name', 'Type', 'Amount', 'Due', 'Bank']}
          current={step}
        />

        <SectionCard className="space-y-4 bg-white">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-mutedText">
            Step {step}
          </p>
          <h2 className="text-2xl font-semibold tracking-tight text-text">{title}</h2>

          {step === 1 ? (
            <div className="space-y-2">
              <label className="text-sm font-semibold text-text" htmlFor="group-name">
                Group name
              </label>
              <input
                id="group-name"
                className={fieldClass}
                value={groupName}
                onChange={(event) => setGroupName(event.target.value)}
              />
            </div>
          ) : null}

          {step === 2 ? (
            <div className="space-y-3">
              <button
                type="button"
                onClick={() => setGroupType('grocery')}
                className={`flex w-full items-center justify-between rounded-2xl border px-4 py-4 text-left transition ${
                  groupType === 'grocery'
                    ? 'border-primary bg-primary text-white'
                    : 'border-border bg-white text-text'
                }`}
              >
                <span className="text-base font-semibold">Grocery stokvel</span>
                <span className={`text-xs font-medium ${groupType === 'grocery' ? 'text-white/80' : 'text-mutedText'}`}>
                  Groceries
                </span>
              </button>
              <button
                type="button"
                onClick={() => setGroupType('rotating')}
                className={`flex w-full items-center justify-between rounded-2xl border px-4 py-4 text-left transition ${
                  groupType === 'rotating'
                    ? 'border-primary bg-primary text-white'
                    : 'border-border bg-white text-text'
                }`}
              >
                <span className="text-base font-semibold">Savings club</span>
                <span className={`text-xs font-medium ${groupType === 'rotating' ? 'text-white/80' : 'text-mutedText'}`}>
                  Rotating
                </span>
              </button>
            </div>
          ) : null}

          {step === 3 ? (
            <div className="space-y-2">
              <label className="text-sm font-semibold text-text" htmlFor="contribution">
                Monthly contribution
              </label>
              <div className="flex items-center gap-3 rounded-2xl border border-border bg-white px-4">
                <span className="text-base font-semibold text-mutedText">R</span>
                <input
                  id="contribution"
                  className="w-full border-0 bg-transparent px-0 py-3 text-base text-text outline-none"
                  inputMode="numeric"
                  value={monthlyContribution}
                  onChange={(event) => setMonthlyContribution(event.target.value)}
                />
              </div>
            </div>
          ) : null}

          {step === 4 ? (
            <div className="space-y-2">
              <label className="text-sm font-semibold text-text" htmlFor="due-day">
                Due date
              </label>
              <input
                id="due-day"
                className={fieldClass}
                inputMode="numeric"
                value={dueDay}
                onChange={(event) => setDueDay(event.target.value)}
                placeholder="25"
              />
            </div>
          ) : null}

          {step === 5 ? (
            <div className="space-y-3">
              <div className="space-y-2">
                <label className="text-sm font-semibold text-text" htmlFor="bank-name">
                  Bank
                </label>
                <input
                  id="bank-name"
                  className={fieldClass}
                  value={bank}
                  onChange={(event) => setBank(event.target.value)}
                  placeholder="Standard Bank"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold text-text" htmlFor="branch-code">
                  Branch code
                </label>
                <input
                  id="branch-code"
                  className={fieldClass}
                  value={branch}
                  onChange={(event) => setBranch(event.target.value)}
                  placeholder="051001"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold text-text" htmlFor="account-number">
                  Account number
                </label>
                <input
                  id="account-number"
                  className={fieldClass}
                  value={account}
                  onChange={(event) => setAccount(event.target.value)}
                  placeholder="123 456 789"
                />
              </div>
            </div>
          ) : null}

          <p className="text-xs leading-5 text-mutedText">You can change this later.</p>
        </SectionCard>

        <div className="grid grid-cols-2 gap-3">
          {step > 1 && onBack ? (
            <SecondaryButton onClick={onBack}>Back</SecondaryButton>
          ) : (
            <div />
          )}
          <PrimaryButton onClick={handleNext}>{step === 5 ? 'Finish setup' : 'Next'}</PrimaryButton>
        </div>
      </div>
    </PageShell>
  );
}

function TreasurerDashboardScreen({
  group,
  counts,
  pendingPaymentCount,
  payout,
  openDisputes,
  onOpenPayout,
  onEditGroup,
  onReset,
  showEditGroup,
}: {
  group: DemoGroup;
  counts: ReturnType<typeof getDashboardCounts>;
  pendingPaymentCount: number;
  payout: PayoutRequest;
  openDisputes: Dispute[];
  onOpenPayout: () => void;
  onEditGroup: () => void;
  onReset: () => void;
  showEditGroup: boolean;
}) {
  const paidMembers = group.members.filter((member) => member.status === 'paid');
  const waitingMembers = group.members.filter((member) => member.status === 'waiting');
  const arrearsMembers = group.members.filter((member) => member.status === 'arrears');
  const attentionText =
    payout.status === 'draft'
      ? 'Payout request still needs to be sent.'
      : payout.status === 'pending'
        ? 'Waiting for signatories.'
        : payout.status === 'authorised'
          ? 'Ready for the bank app transfer.'
          : payout.status === 'completed'
            ? 'Transfer marked done.'
            : 'Payout was rejected.';

  return (
    <PageShell
      eyebrow="Treasurer dashboard"
      title={group.name}
      subtitle={`${group.month} · ${formatCount(counts.totalMembers, 'member')} · Due on the ${group.dueDay}th`}
      onReset={onReset}
    >
      <div className="space-y-4">
        <SectionCard className="space-y-4 bg-white">
          <div className="space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-mutedText">
              This month
            </p>
            <h2 className="text-4xl font-semibold tracking-tight text-text">
              {counts.paidCount} of {counts.totalMembers} paid
            </h2>
            <p className="text-sm leading-6 text-mutedText">
              Expected {formatRand(counts.expectedThisMonth)} · Received {formatRand(counts.receivedThisMonth)} · Still waiting {formatRand(counts.stillWaiting)}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <StatusChip status="Paid" />
            <StatusChip status="Not yet confirmed" />
            <StatusChip status="In arrears" />
            <StatusChip status={payout.status} />
          </div>

          <div className="rounded-3xl border border-border bg-background p-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-mutedText">
              Next payout
            </p>
            <p className="mt-2 text-lg font-semibold text-text">{group.nextEvent}</p>
            <p className="mt-1 text-sm leading-6 text-mutedText">Bank details stay read only.</p>
          </div>

          {showEditGroup ? (
            <SecondaryButton onClick={onEditGroup} className="w-full">
              Edit group
            </SecondaryButton>
          ) : null}
        </SectionCard>

        <SectionCard className="space-y-3 bg-white">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-mutedText">Members</p>
          <div className="space-y-2">
            {group.members.map((member) => (
              <CompactMemberRow key={member.id} member={member} />
            ))}
          </div>
          <p className="text-xs leading-5 text-mutedText">
            {formatCount(paidMembers.length, 'paid')} · {formatCount(waitingMembers.length, 'waiting')} · {formatCount(arrearsMembers.length, 'arrears')}
          </p>
        </SectionCard>

        <SectionCard className="space-y-3 bg-white">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-mutedText">
            Attention
          </p>
          <div className="space-y-2 text-sm leading-6 text-text">
            <p>{formatCount(pendingPaymentCount, 'payment')} need checking.</p>
            <p>{attentionText}</p>
            <p>{formatCount(openDisputes.length, 'open dispute')}</p>
          </div>
        </SectionCard>

        <PrimaryButton onClick={onOpenPayout} className="w-full">
          Open payout
        </PrimaryButton>
      </div>
    </PageShell>
  );
}

function MemberViewScreen({
  group,
  member,
  publicView,
  onCopyReference,
  onRaiseQuestion,
  onReset,
}: {
  group: DemoGroup;
  member: Member;
  publicView: boolean;
  onCopyReference: () => void;
  onRaiseQuestion: () => void;
  onReset: () => void;
}) {
  const firstName = member.name.split(' ')[0];

  return (
    <PageShell
      eyebrow={publicView ? 'Member link' : 'Member status'}
      title={`Hi ${firstName}`}
      subtitle={publicView ? 'No login needed.' : 'Only your record is shown here.'}
      onReset={onReset}
    >
      <div className="space-y-4">
        <SectionCard className="space-y-3 bg-white">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-mutedText">
            Your contribution
          </p>
          <h2 className="text-4xl font-semibold tracking-tight text-text">
            {memberStatusLabel(member.status)}
          </h2>
          <p className="text-sm leading-6 text-mutedText">
            {formatRand(member.amount)} · {member.lastPaymentDate ? `Confirmed ${member.lastPaymentDate}` : 'Waiting for confirmation'}
          </p>
        </SectionCard>

        <SectionCard className="space-y-3 bg-white">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-mutedText">
            Reference
          </p>
          <p className="text-2xl font-semibold tracking-tight text-text">{member.reference}</p>
          <SecondaryButton onClick={onCopyReference} className="w-full">
            Copy reference
          </SecondaryButton>
        </SectionCard>

        <SectionCard className="space-y-3 bg-white">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-mutedText">
            Bank details
          </p>
          <div className="space-y-1 text-sm leading-6 text-text">
            <p>{group.treasuryBank}</p>
            <p>{group.treasuryBranch}</p>
            <p>{group.treasuryAccountNumber}</p>
          </div>
        </SectionCard>

        <SectionCard className="space-y-3 bg-white">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-mutedText">
            Next payout
          </p>
          <p className="text-lg font-semibold text-text">{group.nextEvent}</p>
          <p className="text-sm leading-6 text-mutedText">
            You only see your own record.
          </p>
        </SectionCard>

        <SectionCard className="space-y-3 bg-white">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-mutedText">
            History
          </p>
          <div className="space-y-2">
            {member.history.map((item) => (
              <div
                key={`${member.id}-${item.month}`}
                className="flex items-start justify-between gap-3 rounded-2xl border border-border bg-background px-4 py-3"
              >
                <div>
                  <p className="text-sm font-semibold text-text">{item.month}</p>
                  <p className="mt-1 text-xs text-mutedText">{formatRand(item.amount)}</p>
                </div>
                <StatusChip status={item.status} />
              </div>
            ))}
          </div>
        </SectionCard>

        <PrimaryButton onClick={onRaiseQuestion} className="w-full">
          Raise a question
        </PrimaryButton>
      </div>
    </PageShell>
  );
}

function PayoutApprovalScreen({
  payout,
  sessionRole,
  sessionTitle,
  onRequest,
  onDecision,
  onMarkDone,
  onReset,
}: {
  payout: PayoutRequest;
  sessionRole: AppRole | undefined;
  sessionTitle: string | undefined;
  onRequest: () => void;
  onDecision: (decision: 'approved' | 'rejected', note?: string) => void;
  onMarkDone: () => void;
  onReset: () => void;
}) {
  const [decision, setDecision] = useState<'approved' | 'rejected'>('approved');
  const [note, setNote] = useState('');

  const approval = sessionTitle
    ? payout.approvals.find((item) => item.role.toLowerCase() === sessionTitle.toLowerCase())
    : undefined;

  useEffect(() => {
    setDecision(approval?.status === 'rejected' ? 'rejected' : 'approved');
    setNote(approval?.note ?? '');
  }, [approval?.note, approval?.status, payout.id, sessionTitle]);

  const title =
    payout.status === 'draft'
      ? 'Draft'
      : payout.status === 'pending'
        ? 'Waiting'
        : payout.status === 'authorised'
          ? 'Approved'
          : payout.status === 'completed'
            ? 'Done'
            : 'Rejected';

  const statusHelp =
    payout.status === 'draft'
      ? 'Treasurer sends the request first.'
      : payout.status === 'pending'
        ? 'Signatories can approve or reject.'
        : payout.status === 'authorised'
          ? 'Make the transfer in your bank app, then mark it done.'
          : payout.status === 'completed'
            ? 'Transfer recorded.'
            : 'A signatory rejected this request.';

  return (
    <PageShell
      eyebrow="Payout approval"
      title={payout.title}
      subtitle={`${formatRand(payout.amount)} · ${payout.recipient}`}
      onReset={onReset}
    >
      <div className="space-y-4">
        <SectionCard className="space-y-3 bg-white">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-mutedText">
            Request
          </p>
          <div className="space-y-1">
            <p className="text-2xl font-semibold tracking-tight text-text">{payout.title}</p>
            <p className="text-sm leading-6 text-mutedText">Amount {formatRand(payout.amount)}</p>
            <p className="text-sm leading-6 text-mutedText">To {payout.recipient}</p>
            <p className="text-sm leading-6 text-mutedText">Requested by {payout.requestedBy}</p>
          </div>

          <div className="rounded-3xl border border-border bg-background p-4">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-mutedText">
              Status
            </p>
            <p className="mt-2 text-lg font-semibold text-text">{title}</p>
            <p className="mt-1 text-sm leading-6 text-mutedText">{statusHelp}</p>
          </div>
        </SectionCard>

        <SectionCard className="space-y-3 bg-white">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-mutedText">
            Approvals
          </p>
          <div className="space-y-2">
            {payout.approvals.map((item) => (
              <ApprovalRow key={item.role} approval={item} />
            ))}
          </div>
        </SectionCard>

        {sessionRole === 'signatory' && approval?.status === 'pending' ? (
          <SectionCard className="space-y-3 bg-white">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-mutedText">
              Your decision
            </p>
            <select
              value={decision}
              onChange={(event) => setDecision(event.target.value as 'approved' | 'rejected')}
              className={fieldClass}
            >
              <option value="approved">Approve</option>
              <option value="rejected">Reject</option>
            </select>
            <textarea
              value={note}
              onChange={(event) => setNote(event.target.value)}
              className={textAreaClass}
              placeholder="Short note"
            />
            <PrimaryButton
              onClick={() => onDecision(decision, note.trim() || undefined)}
              className="w-full"
            >
              Save decision
            </PrimaryButton>
          </SectionCard>
        ) : null}

        {sessionRole === 'signatory' && approval && approval.status !== 'pending' ? (
          <SectionCard className="space-y-2 bg-white">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-mutedText">
              Your slot
            </p>
            <p className="text-sm leading-6 text-text">
              {approval.status === 'approved' ? 'Approved' : 'Rejected'}
              {approval.at ? ` · ${approval.at}` : ''}
            </p>
            {approval.note ? <p className="text-sm leading-6 text-mutedText">{approval.note}</p> : null}
          </SectionCard>
        ) : null}

        {sessionRole === 'treasurer' ? (
          payout.status === 'draft' ? (
            <PrimaryButton onClick={onRequest} className="w-full">
              Request payout
            </PrimaryButton>
          ) : payout.status === 'authorised' && !payout.bankTransferDoneAt ? (
            <PrimaryButton onClick={onMarkDone} className="w-full">
              Mark transfer done
            </PrimaryButton>
          ) : payout.status === 'pending' ? (
            <div className="rounded-3xl border border-border bg-white px-4 py-4 text-sm leading-6 text-mutedText">
              Waiting for signatories.
            </div>
          ) : (
            <div className="rounded-3xl border border-border bg-white px-4 py-4 text-sm leading-6 text-mutedText">
              The request is closed.
            </div>
          )
        ) : null}

        {sessionRole === 'signatory' ? (
          <div className="rounded-3xl border border-border bg-white px-4 py-4 text-sm leading-6 text-mutedText">
            You still make the transfer in your own bank app.
          </div>
        ) : null}
      </div>
    </PageShell>
  );
}

function DisputeScreen({
  dispute,
  sessionRole,
  sessionMemberId,
  publicMemberId,
  onAddEvidence,
  onResolve,
  onReset,
}: {
  dispute: Dispute;
  sessionRole: AppRole | undefined;
  sessionMemberId: string | undefined;
  publicMemberId: string;
  onAddEvidence: (text: string) => void;
  onResolve: () => void;
  onReset: () => void;
}) {
  const [mode, setMode] = useState<'evidence' | 'resolve'>('evidence');
  const [note, setNote] = useState('');
  const viewerMemberId = sessionMemberId ?? publicMemberId;
  const canSee = sessionRole === 'treasurer' || viewerMemberId === dispute.memberId;

  useEffect(() => {
    setMode(dispute.status === 'resolved' ? 'resolve' : 'evidence');
    setNote('');
  }, [dispute.id, dispute.status]);

  if (!canSee) {
    return (
      <PageShell eyebrow="Dispute" title="Hidden" subtitle="This record is not yours." onReset={onReset}>
        <SectionCard className="bg-white">
          <p className="text-sm leading-6 text-mutedText">
            Only the treasurer and the people involved in this dispute can see it.
          </p>
        </SectionCard>
      </PageShell>
    );
  }

  const handleSave = () => {
    if (mode === 'evidence') {
      if (note.trim()) {
        onAddEvidence(note.trim());
      }
      setNote('');
      return;
    }

    if (note.trim()) {
      onAddEvidence(note.trim());
    }

    onResolve();
    setNote('');
  };

  return (
    <PageShell
      eyebrow="Dispute"
      title={dispute.title}
      subtitle={dispute.memberName}
      onReset={onReset}
    >
      <div className="space-y-4">
        <SectionCard className="space-y-3 bg-white">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-mutedText">
            Issue
          </p>
          <p className="text-sm leading-6 text-text">{dispute.claim}</p>
          <div className="rounded-3xl border border-border bg-background p-4">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-mutedText">
              Status
            </p>
            <p className="mt-2 text-lg font-semibold text-text">
              {dispute.status === 'open' ? 'Open' : 'Resolved'}
            </p>
            <p className="mt-1 text-sm leading-6 text-mutedText">{dispute.systemNote}</p>
          </div>
        </SectionCard>

        <SectionCard className="space-y-3 bg-white">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-mutedText">
            Evidence
          </p>
          <div className="space-y-2">
            {dispute.evidence.length > 0 ? (
              dispute.evidence.map((item) => (
                <div
                  key={item}
                  className="rounded-2xl border border-border bg-background px-4 py-3 text-sm leading-6 text-text"
                >
                  {item}
                </div>
              ))
            ) : (
              <p className="text-sm leading-6 text-mutedText">No evidence yet.</p>
            )}
          </div>
        </SectionCard>

        <SectionCard className="space-y-3 bg-white">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-mutedText">
            Resolution
          </p>
          <p className="text-sm leading-6 text-text">{dispute.treasurerResponse}</p>
          <p className="text-sm leading-6 text-mutedText">{dispute.resolution}</p>
          {dispute.status === 'resolved' ? (
            <div className="rounded-3xl border border-border bg-background px-4 py-4 text-sm leading-6 text-text">
              {dispute.acknowledgements.member && dispute.acknowledgements.treasurer
                ? 'Both sides confirmed.'
                : 'Waiting for confirmation.'}
            </div>
          ) : null}
        </SectionCard>

        {dispute.status === 'open' ? (
          <SectionCard className="space-y-3 bg-white">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-mutedText">
              Your step
            </p>
            <select
              value={mode}
              onChange={(event) => setMode(event.target.value as 'evidence' | 'resolve')}
              className={fieldClass}
            >
              <option value="evidence">Add evidence</option>
              <option value="resolve">Confirm resolution</option>
            </select>
            <textarea
              value={note}
              onChange={(event) => setNote(event.target.value)}
              className={textAreaClass}
              placeholder="Short note or proof"
            />
            <PrimaryButton
              onClick={handleSave}
              className="w-full"
              disabled={mode === 'evidence' && !note.trim()}
            >
              Save
            </PrimaryButton>
          </SectionCard>
        ) : null}
      </div>
    </PageShell>
  );
}

function CompactMemberRow({ member }: { member: Member }) {
  return (
    <div className="flex items-start justify-between gap-3 rounded-2xl border border-border bg-background px-4 py-3">
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold text-text">{member.name}</p>
        <p className="mt-1 text-xs text-mutedText">{member.reference}</p>
      </div>
      <div className="text-right">
        <StatusChip status={memberStatusLabel(member.status)} />
        <p className="mt-2 text-xs text-mutedText">{formatRand(member.amount)}</p>
      </div>
    </div>
  );
}

function ApprovalRow({ approval }: { approval: PayoutApproval }) {
  const label =
    approval.status === 'approved'
      ? 'Approved'
      : approval.status === 'rejected'
        ? 'Rejected'
        : 'Pending';

  return (
    <div className="flex items-start justify-between gap-3 rounded-2xl border border-border bg-background px-4 py-3">
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold text-text">{approval.name}</p>
        <p className="mt-1 text-xs text-mutedText">{approval.role}</p>
        {approval.note ? <p className="mt-2 text-xs leading-5 text-text">{approval.note}</p> : null}
      </div>
      <div className="text-right">
        <StatusChip status={label} />
        <p className="mt-2 text-xs text-mutedText">{approval.at ?? 'Waiting'}</p>
      </div>
    </div>
  );
}

function PageShell({
  eyebrow,
  title,
  subtitle,
  onBack,
  backLabel = 'Back',
  onReset,
  children,
}: {
  eyebrow: string;
  title: string;
  subtitle?: string;
  onBack?: () => void;
  backLabel?: string;
  onReset: () => void;
  children: ReactNode;
}) {
  return (
    <div className="flex h-full flex-col">
      <header className="border-b border-border/80 bg-background/95 px-5 pb-4 pt-5 backdrop-blur">
        <div className="space-y-2">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-primary">{eyebrow}</p>
          {onBack ? (
            <SecondaryButton onClick={onBack} className="w-fit px-3 py-2 text-xs">
              {backLabel}
            </SecondaryButton>
          ) : null}
          <h1 className={onBack ? 'mt-1 text-3xl font-semibold tracking-tight text-text' : 'mt-2 text-3xl font-semibold tracking-tight text-text'}>
            {title}
          </h1>
          {subtitle ? <p className="max-w-[30rem] text-sm leading-6 text-mutedText">{subtitle}</p> : null}
        </div>
      </header>
      <main className="flex-1 space-y-4 overflow-y-auto px-4 pb-5 pt-4">
        {children}
        <SupportFooter onReset={onReset} />
      </main>
    </div>
  );
}

function SupportFooter({ onReset }: { onReset: () => void }) {
  return (
    <div className="flex items-center justify-between gap-3 pt-2 text-[11px] leading-5 text-mutedText">
      <span>Need help? WhatsApp Benny Rufaro.</span>
      <button type="button" onClick={onReset} className="font-semibold text-primary">
        Reset demo
      </button>
    </div>
  );
}

function memberStatusLabel(status: Member['status']) {
  if (status === 'paid') {
    return 'Paid';
  }

  if (status === 'waiting') {
    return 'Not yet confirmed';
  }

  return 'In arrears';
}

function parseMemberHash(hash: string): string | null {
  const value = hash.replace(/^#/, '').trim();
  if (!value) {
    return null;
  }

  const [prefix, ...rest] = value.split('/');
  if (prefix === 'member' && rest.length > 0) {
    return decodeURIComponent(rest.join('/'));
  }

  if (value.startsWith('member=')) {
    return decodeURIComponent(value.slice('member='.length));
  }

  return null;
}

function defaultAuthenticatedScreen(state: {
  session: { role: AppRole } | null;
  setupComplete: boolean;
}): Screen {
  if (!state.session) {
    return 'landing';
  }

  if (state.session.role === 'treasurer') {
    return state.setupComplete ? 'treasurer-dashboard' : 'setup';
  }

  if (state.session.role === 'signatory') {
    return 'payout-approval';
  }

  return 'member-status';
}

function resolveScreen(state: {
  screen: Screen;
  session: { role: AppRole; memberId: string } | null;
  setupComplete: boolean;
  selectedDisputeId: string;
  group: DemoGroup;
  publicMemberId: string;
}): Screen {
  if (state.screen === 'landing' || state.screen === 'login' || state.screen === 'member-link') {
    return state.screen;
  }

  if (state.screen === 'setup') {
    return state.session?.role === 'treasurer' ? 'setup' : defaultAuthenticatedScreen(state);
  }

  if (state.screen === 'treasurer-dashboard') {
    return state.session?.role === 'treasurer'
      ? state.setupComplete
        ? 'treasurer-dashboard'
        : 'setup'
      : defaultAuthenticatedScreen(state);
  }

  if (state.screen === 'member-status') {
    return state.session?.role === 'member'
      ? 'member-status'
      : state.session
        ? defaultAuthenticatedScreen(state)
        : 'member-link';
  }

  if (state.screen === 'payout-approval') {
    return state.session?.role === 'treasurer' || state.session?.role === 'signatory'
      ? 'payout-approval'
      : state.session
        ? defaultAuthenticatedScreen(state)
        : 'member-link';
  }

  if (state.screen === 'dispute') {
    const selectedDispute = state.group.disputes.find((item) => item.id === state.selectedDisputeId);
    const viewerMemberId = state.session?.memberId ?? state.publicMemberId;

    if (state.session?.role === 'treasurer') {
      return 'dispute';
    }

    if (selectedDispute?.memberId === viewerMemberId) {
      return 'dispute';
    }

    return state.session ? defaultAuthenticatedScreen(state) : 'member-link';
  }

  return 'landing';
}

export default App;
