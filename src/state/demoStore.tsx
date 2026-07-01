/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useEffect, useReducer } from 'react';
import type { ReactNode } from 'react';
import { groupPresets } from '../data/demoGroup';
import type {
  AppRole,
  ContributionHistoryItem,
  DemoGroup,
  DemoState,
  Dispute,
  Member,
  MemberStatus,
  PaymentMethod,
  PaymentEvent,
  PayoutRequest,
  Screen,
  SessionUser,
  SetupDraft,
  LeaderTimelineItem,
} from '../types';
import { getMemberById } from '../lib/selectors';

const STORAGE_KEY = 'stokvel-treasury-os-demo-v4';
const DEMO_OTP = '2468';

type PersistedState = Omit<DemoState, 'toast' | 'helpOpen'>;

type Action =
  | { type: 'SET_SCREEN'; screen: Screen }
  | { type: 'SET_SESSION'; session: SessionUser | null }
  | { type: 'SET_SETUP_COMPLETE'; value: boolean }
  | { type: 'SET_SETUP_STEP'; step: number }
  | { type: 'SET_SELECTED_MEMBER'; memberId: string }
  | { type: 'SET_SELECTED_DISPUTE'; disputeId: string }
  | { type: 'SET_PUBLIC_MEMBER'; memberId: string }
  | { type: 'SET_TOAST'; toast: DemoState['toast'] }
  | { type: 'COMPLETE_SETUP'; draft: SetupDraft }
  | { type: 'ADD_MEMBER'; draft: { name: string; amount: number; method: PaymentMethod } }
  | { type: 'REMOVE_MEMBER'; memberId: string }
  | { type: 'MARK_MEMBER_PAID'; memberId: string; method: PaymentMethod }
  | { type: 'SEND_REMINDER'; memberId: string }
  | { type: 'RAISE_DISPUTE'; memberId?: string }
  | { type: 'MATCH_PAYMENT' }
  | { type: 'SUBMIT_PAYOUT_REQUEST' }
  | { type: 'RECORD_PAYOUT_DECISION'; role: string; decision: 'approved' | 'rejected'; note?: string }
  | { type: 'MARK_TRANSFER_DONE' }
  | { type: 'ADD_DISPUTE_EVIDENCE'; text: string }
  | { type: 'RESOLVE_DISPUTE' }
  | { type: 'RESET_DEMO' };

interface DemoContextValue {
  state: DemoState;
  login: (phone: string, otp: string) => { ok: boolean; message?: string; role?: AppRole };
  setScreen: (screen: Screen) => void;
  setSetupStep: (step: number) => void;
  setSelectedMember: (memberId: string) => void;
  setSelectedDispute: (disputeId: string) => void;
  setPublicMember: (memberId: string) => void;
  completeSetup: (draft: SetupDraft) => void;
  showToast: (message: string, tone?: NonNullable<DemoState['toast']>['tone']) => void;
  clearToast: () => void;
  addMember: (draft: { name: string; amount: number; method: PaymentMethod }) => void;
  removeMember: (memberId: string) => void;
  markMemberPaid: (memberId: string, method: PaymentMethod) => void;
  sendReminder: (memberId: string) => void;
  raiseDispute: (memberId?: string) => void;
  matchPayment: () => void;
  submitPayoutRequest: () => void;
  recordPayoutDecision: (role: string, decision: 'approved' | 'rejected', note?: string) => void;
  markTransferDone: () => void;
  addDisputeEvidence: (text: string) => void;
  resolveDispute: () => void;
  resetDemo: () => void;
}

const DemoContext = createContext<DemoContextValue | null>(null);

function cloneGroup(group: DemoGroup): DemoGroup {
  return JSON.parse(JSON.stringify(group)) as DemoGroup;
}

function firstMemberId(group: DemoGroup): string {
  return group.members[0]?.id ?? '';
}

function defaultSelectedMember(group: DemoGroup): string {
  return group.memberLinkMemberId || firstMemberId(group);
}

function memberRoleForId(group: DemoGroup, memberId: string): AppRole {
  if (memberId === group.treasurerMemberId) {
    return 'treasurer';
  }

  if (group.signatoryMemberIds.includes(memberId)) {
    return 'signatory';
  }

  return 'member';
}

const ALLOWED_SCREENS: Screen[] = [
  'landing',
  'login',
  'setup',
  'treasurer-dashboard',
  'member-status',
  'member-link',
  'payout-approval',
  'dispute',
];

function isScreen(value: unknown): value is Screen {
  return typeof value === 'string' && ALLOWED_SCREENS.includes(value as Screen);
}

function memberByPhone(group: DemoGroup, phone: string): Member | undefined {
  const normalized = phone.replace(/\D/g, '');
  return group.members.find((member) => member.phone.replace(/\D/g, '') === normalized);
}

function createDefaultState(preset: DemoState['activePreset'] = 'grocery'): DemoState {
  const group = cloneGroup(groupPresets[preset]);

  return {
    screen: 'landing',
    session: null,
    setupComplete: false,
    setupStep: 1,
    selectedMemberId: defaultSelectedMember(group),
    selectedDisputeId: group.disputes[0]?.id ?? '',
    selectedPayoutId: group.payout.id,
    publicMemberId: group.memberLinkMemberId,
    helpOpen: false,
    toast: null,
    activePreset: preset,
    group,
  };
}

function createStateFromPersisted(raw: Partial<PersistedState> | null): DemoState {
  if (!raw?.group) {
    return createDefaultState();
  }

  const preset = (raw.activePreset && raw.activePreset in groupPresets ? raw.activePreset : 'grocery') as keyof typeof groupPresets;
  const defaultGroup = cloneGroup(groupPresets[preset]);
  const group = {
    ...defaultGroup,
    ...raw.group,
    members: raw.group.members ?? defaultGroup.members,
    payments: raw.group.payments ?? defaultGroup.payments,
    payout: raw.group.payout ?? defaultGroup.payout,
    disputes: raw.group.disputes ?? defaultGroup.disputes,
    evidence: raw.group.evidence ?? defaultGroup.evidence,
    leaderTimeline: raw.group.leaderTimeline ?? defaultGroup.leaderTimeline,
    shortfallPlaybook: raw.group.shortfallPlaybook ?? defaultGroup.shortfallPlaybook,
  } as DemoGroup;

  return {
    screen: isScreen(raw.screen) ? raw.screen : 'landing',
    session: raw.session ?? null,
    setupComplete: raw.setupComplete ?? false,
    setupStep: raw.setupStep ?? 1,
    selectedMemberId: raw.selectedMemberId ?? defaultSelectedMember(group),
    selectedDisputeId: raw.selectedDisputeId ?? group.disputes[0]?.id ?? '',
    selectedPayoutId: raw.selectedPayoutId ?? group.payout.id,
    publicMemberId: raw.publicMemberId ?? group.memberLinkMemberId,
    helpOpen: false,
    toast: null,
    activePreset: preset,
    group,
  };
}

function loadInitialState(): DemoState {
  if (typeof window === 'undefined') {
    return createDefaultState();
  }

  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (!stored) {
      return createDefaultState();
    }

    return createStateFromPersisted(JSON.parse(stored) as Partial<PersistedState>);
  } catch {
    return createDefaultState();
  }
}

function persistableState(state: DemoState): PersistedState {
  return {
    screen: state.screen,
    session: state.session,
    setupComplete: state.setupComplete,
    setupStep: state.setupStep,
    selectedMemberId: state.selectedMemberId,
    selectedDisputeId: state.selectedDisputeId,
    selectedPayoutId: state.selectedPayoutId,
    publicMemberId: state.publicMemberId,
    activePreset: state.activePreset,
    group: state.group,
  };
}

const HISTORY_MONTHS = ['August', 'September', 'October', 'November'] as const;
const HISTORY_CONFIRMED_DATES = ['25 Aug', '25 Sep', '25 Oct'] as const;
const CURRENT_CONFIRMATION_DATE = '14 Nov';

function makeReference(groupPrefix: string, name: string, index: number): string {
  const short = name.split(' ')[0].slice(0, 3).toUpperCase();
  return `${groupPrefix}${short}${String(index).padStart(3, '0')}`;
}

function makePhone(index: number): string {
  return `082 555 ${String(1000 + index).slice(-4)}`;
}

function statusForMemberStatus(status: MemberStatus): 'Paid' | 'Not yet confirmed' | 'In arrears' {
  if (status === 'paid') {
    return 'Paid';
  }

  if (status === 'waiting') {
    return 'Not yet confirmed';
  }

  return 'In arrears';
}

function createContributionHistory(
  reference: string,
  currentStatus: MemberStatus,
  amount: number,
  confirmedOn?: string
): ContributionHistoryItem[] {
  return HISTORY_MONTHS.map((month, index) => {
    if (month !== 'November') {
      return {
        month,
        status: 'Paid',
        amount,
        confirmedOn: HISTORY_CONFIRMED_DATES[index],
        reference,
      };
    }

    const status = statusForMemberStatus(currentStatus);
    return {
      month,
      status,
      amount,
      confirmedOn: currentStatus === 'paid' ? confirmedOn : undefined,
      reference: currentStatus === 'paid' ? reference : undefined,
    };
  });
}

function createTimelineEntry(
  title: string,
  detail: string,
  channel: LeaderTimelineItem['channel'],
  tone: LeaderTimelineItem['tone'],
  memberId?: string,
  date = CURRENT_CONFIRMATION_DATE
): LeaderTimelineItem {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    date,
    title,
    detail,
    channel,
    tone,
    memberId,
  };
}

function appendTimeline(group: DemoGroup, item: LeaderTimelineItem): DemoGroup {
  return {
    ...group,
    leaderTimeline: [...group.leaderTimeline, item],
  };
}

function createMemberRecord(
  group: DemoGroup,
  name: string,
  amount: number,
  method: PaymentMethod
): Member {
  const index = group.members.length + 1;
  const reference = makeReference(group.messageReferencePrefix, name, index);

  return {
    id: `member-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name,
    role: 'Member',
    phone: makePhone(index),
    reference,
    amount,
    status: 'waiting',
    lastPaymentMethod: method,
    history: createContributionHistory(reference, 'waiting', amount),
    reminderCount: 0,
    note: 'Added by the leader',
  };
}

function updateMemberStatus(
  group: DemoGroup,
  memberId: string,
  nextStatus: Member['status'],
  confirmedOn: string,
  paymentReference: string,
  paymentMethod?: PaymentMethod
): DemoGroup {
  return {
    ...group,
    members: group.members.map((member) => {
      if (member.id !== memberId) {
        return member;
      }

      return {
        ...member,
        status: nextStatus,
        lastPaymentDate: confirmedOn,
        lastPaymentMethod: nextStatus === 'paid' ? paymentMethod ?? member.lastPaymentMethod : member.lastPaymentMethod,
        history: createContributionHistory(
          paymentReference,
          nextStatus,
          member.amount,
          confirmedOn
        ),
      };
    }),
  };
}

function updatePaymentStatus(
  group: DemoGroup,
  paymentId: string,
  memberId: string,
  evidenceId?: string,
  method?: PaymentMethod
): DemoGroup {
  return {
    ...group,
    payments: group.payments.map((payment) =>
      payment.id === paymentId
        ? {
            ...payment,
            status: 'matched',
            memberId,
            method: method ?? payment.method,
            evidenceId: evidenceId ?? payment.evidenceId,
          }
        : payment
    ),
  };
}

function updateEvidence(group: DemoGroup, evidenceIds: string[]): DemoGroup {
  return {
    ...group,
    evidence: group.evidence.map((item) =>
      evidenceIds.includes(item.id) ? { ...item, status: 'live' } : item
    ),
  };
}

function updateEvidenceByKeyword(group: DemoGroup, keyword: string): DemoGroup {
  const evidenceIds = group.evidence.filter((item) => item.id.includes(keyword)).map((item) => item.id);
  return updateEvidence(group, evidenceIds);
}

function getFirstPendingPayment(group: DemoGroup): PaymentEvent | undefined {
  return group.payments.find((payment) => payment.status === 'pending');
}

function getMemberIdForPayment(group: DemoGroup, payment: PaymentEvent): string {
  return (
    payment.suggestedMemberId ??
    payment.memberId ??
    group.members.find((member) => member.reference === payment.reference)?.id ??
    group.members[0]?.id ??
    ''
  );
}

function getPaymentEvidenceId(group: DemoGroup): string | undefined {
  return group.evidence.find((item) => item.id.includes('payment'))?.id;
}

function updatePayoutApproval(
  payout: PayoutRequest,
  role: string,
  decision: 'approved' | 'rejected',
  note?: string
): PayoutRequest {
  const approvals = payout.approvals.map((approval) =>
    approval.role.toLowerCase() === role.toLowerCase()
      ? {
          ...approval,
          status: decision,
          at: '14 Nov',
          note: note?.trim() || approval.note,
        }
      : approval
  );

  const hasRejected = approvals.some((approval) => approval.status === 'rejected');
  const allApproved = approvals.every((approval) => approval.status === 'approved');

  return {
    ...payout,
    approvals,
    status: hasRejected
      ? 'rejected'
      : allApproved
        ? 'authorised'
        : payout.status === 'draft'
          ? 'pending'
          : payout.status,
  };
}

function createDisputeForMember(group: DemoGroup, memberId: string): Dispute | null {
  const member = group.members.find((item) => item.id === memberId);

  if (!member) {
    return null;
  }

  return {
    id: `dispute-${memberId}-${Date.now()}`,
    memberId,
    title: 'Payment question',
    memberName: member.name,
    claim: 'I need someone to check my record.',
    systemNote: 'Waiting for more information.',
    evidence: [],
    treasurerResponse: 'The treasurer is checking the record.',
    resolution: 'Open',
    status: 'open',
    acknowledgements: {
      member: false,
      treasurer: false,
    },
    updatedAt: 'Now',
  };
}

function reducer(state: DemoState, action: Action): DemoState {
  switch (action.type) {
    case 'SET_SCREEN':
      return { ...state, screen: action.screen };
    case 'SET_SESSION':
      return { ...state, session: action.session };
    case 'SET_SETUP_COMPLETE':
      return { ...state, setupComplete: action.value };
    case 'SET_SETUP_STEP':
      return { ...state, setupStep: action.step };
    case 'SET_SELECTED_MEMBER':
      return { ...state, selectedMemberId: action.memberId };
    case 'SET_SELECTED_DISPUTE':
      return { ...state, selectedDisputeId: action.disputeId };
    case 'SET_PUBLIC_MEMBER':
      return { ...state, publicMemberId: action.memberId, selectedMemberId: action.memberId };
    case 'SET_TOAST':
      return { ...state, toast: action.toast };
    case 'COMPLETE_SETUP': {
      const groupPreset = groupPresets[action.draft.groupType];
      const group = cloneGroup(groupPreset);

      return {
        ...state,
        setupComplete: true,
        activePreset: action.draft.groupType,
        group: {
          ...group,
          name: action.draft.groupName.trim() || group.name,
          monthlyContribution: action.draft.monthlyContribution,
          dueDay: action.draft.dueDay,
          treasuryBank: action.draft.treasuryBank.trim() || group.treasuryBank,
          treasuryBranch: action.draft.treasuryBranch.trim() || group.treasuryBranch,
          treasuryAccountNumber: action.draft.treasuryAccountNumber.trim() || group.treasuryAccountNumber,
        },
        selectedMemberId: group.memberLinkMemberId,
        selectedDisputeId: group.disputes[0]?.id ?? '',
        publicMemberId: group.memberLinkMemberId,
      };
    }
    case 'ADD_MEMBER': {
      const member = createMemberRecord(state.group, action.draft.name.trim(), action.draft.amount, action.draft.method);
      const nextGroup = appendTimeline(
        {
          ...state.group,
          members: [...state.group.members, member],
          expectedThisMonth: state.group.expectedThisMonth + action.draft.amount,
        },
        createTimelineEntry(
          `${member.name} added`,
          `The leader added ${member.reference} and set the record to follow the existing group rules.`,
          'Ledger',
          'neutral',
          member.id
        )
      );

      return {
        ...state,
        group: nextGroup,
        selectedMemberId: member.id,
        toast: {
          id: Date.now(),
          message: 'Member added.',
          tone: 'success',
        },
      };
    }
    case 'REMOVE_MEMBER': {
      const member = state.group.members.find((item) => item.id === action.memberId);
      if (!member || member.id === state.group.treasurerMemberId) {
        return state;
      }

      const remainingMembers = state.group.members.filter((item) => item.id !== action.memberId);
      const nextDisputes = state.group.disputes.filter((item) => item.memberId !== action.memberId);
      const nextPayments = state.group.payments.filter(
        (payment) => payment.memberId !== action.memberId && payment.suggestedMemberId !== action.memberId
      );
      const fallbackMemberId = remainingMembers[0]?.id ?? '';

      const nextGroup = appendTimeline(
        {
          ...state.group,
          members: remainingMembers,
          disputes: nextDisputes,
          payments: nextPayments,
          expectedThisMonth: Math.max(state.group.expectedThisMonth - member.amount, 0),
        },
        createTimelineEntry(
          `${member.name} removed`,
          `The leader removed ${member.reference} from the list.`,
          'Ledger',
          'warning',
          member.id
        )
      );

      return {
        ...state,
        group: nextGroup,
        selectedMemberId: state.selectedMemberId === member.id ? fallbackMemberId : state.selectedMemberId,
        publicMemberId: state.publicMemberId === member.id ? fallbackMemberId : state.publicMemberId,
        selectedDisputeId: nextDisputes[0]?.id ?? '',
        toast: {
          id: Date.now(),
          message: 'Member removed.',
          tone: 'warning',
        },
      };
    }
    case 'MARK_MEMBER_PAID': {
      const member = state.group.members.find((item) => item.id === action.memberId);
      if (!member) {
        return state;
      }

      const confirmedOn = CURRENT_CONFIRMATION_DATE;
      const nextGroupWithMember = updateMemberStatus(
        state.group,
        member.id,
        'paid',
        confirmedOn,
        member.reference,
        action.method
      );
      const pendingPayment = nextGroupWithMember.payments.find(
        (payment) =>
          payment.status === 'pending' &&
          (payment.suggestedMemberId === member.id ||
            payment.memberId === member.id ||
            payment.reference === member.reference)
      );

      const withPayment =
        pendingPayment && pendingPayment.id
          ? updatePaymentStatus(
              nextGroupWithMember,
              pendingPayment.id,
              member.id,
              getPaymentEvidenceId(nextGroupWithMember),
              action.method
            )
          : {
              ...nextGroupWithMember,
              payments: [
                {
                  id: `manual-payment-${member.id}-${Date.now()}`,
                  amount: member.amount,
                  reference: member.reference,
                  date: confirmedOn,
                  source: `${action.method} confirmation`,
                  bank: state.group.treasuryBank,
                  status: 'matched' as const,
                  memberId: member.id,
                  method: action.method,
                } satisfies PaymentEvent,
                ...nextGroupWithMember.payments,
              ],
            };

      const nextGroup = appendTimeline(
        withPayment,
        createTimelineEntry(
          `${member.name} confirmed`,
          `The leader logged ${action.method} and sent the WhatsApp acknowledgement.`,
          'WhatsApp',
          'success',
          member.id
        )
      );

      return {
        ...state,
        group: nextGroup,
        selectedMemberId: member.id,
        toast: {
          id: Date.now(),
          message: 'Payment confirmed.',
          tone: 'success',
        },
      };
    }
    case 'SEND_REMINDER': {
      const member = state.group.members.find((item) => item.id === action.memberId);
      if (!member) {
        return state;
      }

      const nextGroup = appendTimeline(
        {
          ...state.group,
          members: state.group.members.map((item) =>
            item.id === member.id ? { ...item, reminderCount: item.reminderCount + 1 } : item
          ),
        },
        createTimelineEntry(
          `${member.name} reminder sent`,
          `A WhatsApp reminder was queued for ${member.reference}.`,
          'WhatsApp',
          'warning',
          member.id
        )
      );

      return {
        ...state,
        group: nextGroup,
        toast: {
          id: Date.now(),
          message: 'Reminder sent.',
          tone: 'neutral',
        },
      };
    }
    case 'RAISE_DISPUTE': {
      const targetMemberId = action.memberId ?? state.session?.memberId ?? state.publicMemberId;
      const existingDispute = state.group.disputes.find((dispute) => dispute.memberId === targetMemberId);

      if (existingDispute) {
        return {
          ...state,
          selectedDisputeId: existingDispute.id,
          screen: 'dispute',
          toast: {
            id: Date.now(),
            message: 'Question opened.',
            tone: 'neutral',
          },
        };
      }

      const newDispute = createDisputeForMember(state.group, targetMemberId);
      if (!newDispute) {
        return state;
      }

      return {
        ...state,
        group: {
          ...state.group,
          disputes: [newDispute, ...state.group.disputes],
        },
        selectedDisputeId: newDispute.id,
        screen: 'dispute',
        toast: {
          id: Date.now(),
          message: 'Question opened.',
          tone: 'neutral',
        },
      };
    }
    case 'MATCH_PAYMENT': {
      const pending = getFirstPendingPayment(state.group);
      if (!pending) {
        return state;
      }

      const memberId = getMemberIdForPayment(state.group, pending);
      const nextGroupWithMember = updateEvidenceByKeyword(
        updateMemberStatus(state.group, memberId, 'paid', CURRENT_CONFIRMATION_DATE, pending.reference, pending.method),
        'payment'
      );
      const nextGroup = appendTimeline(
        updatePaymentStatus(
          nextGroupWithMember,
          pending.id,
          memberId,
          getPaymentEvidenceId(nextGroupWithMember),
          pending.method
        ),
        createTimelineEntry(
          `${getMemberById(state.group, memberId)?.name ?? 'Member'} matched`,
          'A bank notification was matched to the ledger and saved by the leader.',
          'Bank',
          'success',
          memberId
        )
      );

      return {
        ...state,
        group: nextGroup,
        selectedMemberId: memberId,
        toast: {
          id: Date.now(),
          message:
            memberId === state.group.memberLinkMemberId
              ? 'Payment matched and saved.'
              : 'Payment matched and saved.',
          tone: 'success',
        },
      };
    }
    case 'SUBMIT_PAYOUT_REQUEST':
      return {
        ...state,
        group: updateEvidenceByKeyword(
          {
            ...state.group,
            payout: {
              ...state.group.payout,
              status: 'pending',
            },
          },
          'payout'
        ),
        toast: {
          id: Date.now(),
          message: 'Payout request sent.',
          tone: 'success',
        },
      };
    case 'RECORD_PAYOUT_DECISION':
      return {
        ...state,
        group: updateEvidenceByKeyword(
          {
            ...state.group,
            payout: updatePayoutApproval(state.group.payout, action.role, action.decision, action.note),
          },
          'payout'
        ),
        toast: {
          id: Date.now(),
          message:
            action.decision === 'approved' ? 'Approval saved.' : 'Rejection saved.',
          tone: action.decision === 'approved' ? 'success' : 'warning',
        },
      };
    case 'MARK_TRANSFER_DONE':
      return {
        ...state,
        group: updateEvidenceByKeyword(
          {
            ...state.group,
            payout: {
              ...state.group.payout,
              status: 'completed',
              bankTransferDoneAt: '14 Nov',
            },
          },
          'payout'
        ),
        toast: {
          id: Date.now(),
          message: 'Transfer recorded.',
          tone: 'success',
        },
      };
    case 'ADD_DISPUTE_EVIDENCE': {
      const selectedDisputeId = state.selectedDisputeId || state.group.disputes[0]?.id;
      if (!selectedDisputeId) {
        return state;
      }

      return {
        ...state,
        group: updateEvidenceByKeyword(
          {
            ...state.group,
            disputes: state.group.disputes.map((dispute) =>
              dispute.id === selectedDisputeId
                ? {
                    ...dispute,
                    evidence: [...dispute.evidence, action.text],
                  }
                : dispute
            ),
          },
          'dispute'
        ),
        toast: {
          id: Date.now(),
          message: 'Evidence added.',
          tone: 'success',
        },
      };
    }
    case 'RESOLVE_DISPUTE': {
      const selectedDisputeId = state.selectedDisputeId || state.group.disputes[0]?.id;
      if (!selectedDisputeId) {
        return state;
      }

      return {
        ...state,
        group: updateEvidenceByKeyword(
          {
            ...state.group,
            disputes: state.group.disputes.map((dispute) =>
              dispute.id === selectedDisputeId
                ? {
                    ...dispute,
                    status: 'resolved',
                    acknowledgements: {
                      member: true,
                      treasurer: true,
                    },
                    updatedAt: '14 Nov',
                  }
                : dispute
            ),
          },
          'dispute'
        ),
        toast: {
          id: Date.now(),
          message: 'Dispute resolved.',
          tone: 'success',
        },
      };
    }
    case 'RESET_DEMO':
      if (typeof window !== 'undefined') {
        window.localStorage.removeItem(STORAGE_KEY);
      }
      return createDefaultState();
    default:
      return state;
  }
}

export function DemoProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, loadInitialState);

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }

    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(persistableState(state)));
  }, [state]);

  const value: DemoContextValue = {
    state,
    login: (phone, otp) => {
      const member = memberByPhone(state.group, phone);

      if (!member) {
        return { ok: false, message: 'Phone not found.' };
      }

      if (otp.replace(/\s/g, '') !== DEMO_OTP) {
        return { ok: false, message: 'Wrong code.' };
      }

      const role = memberRoleForId(state.group, member.id);
      const session: SessionUser = {
        phone: member.phone,
        role,
        memberId: member.id,
        name: member.name,
        title: member.role,
      };

      dispatch({ type: 'SET_SESSION', session });
      dispatch({ type: 'SET_SELECTED_MEMBER', memberId: member.id });
      dispatch({
        type: 'SET_SELECTED_DISPUTE',
        disputeId:
          state.group.disputes.find((dispute) => dispute.memberId === member.id)?.id ??
          state.group.disputes[0]?.id ??
          '',
      });
      dispatch({ type: 'SET_PUBLIC_MEMBER', memberId: state.group.memberLinkMemberId });
      dispatch({ type: 'SET_SETUP_STEP', step: 1 });
      dispatch({
        type: 'SET_SCREEN',
        screen:
          role === 'treasurer'
            ? state.setupComplete
              ? 'treasurer-dashboard'
              : 'setup'
            : role === 'signatory'
              ? 'payout-approval'
              : 'member-status',
      });

      return { ok: true, role };
    },
    setScreen: (screen) => dispatch({ type: 'SET_SCREEN', screen }),
    setSetupStep: (step) => dispatch({ type: 'SET_SETUP_STEP', step }),
    setSelectedMember: (memberId) => dispatch({ type: 'SET_SELECTED_MEMBER', memberId }),
    setSelectedDispute: (disputeId) => dispatch({ type: 'SET_SELECTED_DISPUTE', disputeId }),
    setPublicMember: (memberId) => dispatch({ type: 'SET_PUBLIC_MEMBER', memberId }),
    completeSetup: (draft) => {
      dispatch({ type: 'COMPLETE_SETUP', draft });
      dispatch({ type: 'SET_SETUP_STEP', step: 1 });
      dispatch({ type: 'SET_SCREEN', screen: 'treasurer-dashboard' });
    },
    showToast: (message, tone = 'neutral') =>
      dispatch({
        type: 'SET_TOAST',
        toast: { id: Date.now(), message, tone },
    }),
    clearToast: () => dispatch({ type: 'SET_TOAST', toast: null }),
    addMember: (draft) => dispatch({ type: 'ADD_MEMBER', draft }),
    removeMember: (memberId) => dispatch({ type: 'REMOVE_MEMBER', memberId }),
    markMemberPaid: (memberId, method) =>
      dispatch({ type: 'MARK_MEMBER_PAID', memberId, method }),
    sendReminder: (memberId) => dispatch({ type: 'SEND_REMINDER', memberId }),
    raiseDispute: (memberId) => dispatch({ type: 'RAISE_DISPUTE', memberId }),
    matchPayment: () => dispatch({ type: 'MATCH_PAYMENT' }),
    submitPayoutRequest: () => dispatch({ type: 'SUBMIT_PAYOUT_REQUEST' }),
    recordPayoutDecision: (role, decision, note) =>
      dispatch({ type: 'RECORD_PAYOUT_DECISION', role, decision, note }),
    markTransferDone: () => dispatch({ type: 'MARK_TRANSFER_DONE' }),
    addDisputeEvidence: (text) => dispatch({ type: 'ADD_DISPUTE_EVIDENCE', text }),
    resolveDispute: () => dispatch({ type: 'RESOLVE_DISPUTE' }),
    resetDemo: () => dispatch({ type: 'RESET_DEMO' }),
  };

  return <DemoContext.Provider value={value}>{children}</DemoContext.Provider>;
}

export function useDemo() {
  const context = useContext(DemoContext);

  if (!context) {
    throw new Error('useDemo must be used inside DemoProvider');
  }

  return context;
}
