/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useEffect, useReducer } from 'react';
import type { ReactNode } from 'react';
import { groupPresets } from '../data/demoGroup';
import type {
  AppRole,
  DemoGroup,
  DemoState,
  Dispute,
  Member,
  PaymentEvent,
  PayoutRequest,
  Screen,
  SessionUser,
  SetupDraft,
} from '../types';

const STORAGE_KEY = 'stokvel-treasury-os-demo-v3';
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

  return {
    screen: isScreen(raw.screen) ? raw.screen : 'landing',
    session: raw.session ?? null,
    setupComplete: raw.setupComplete ?? false,
    setupStep: raw.setupStep ?? 1,
    selectedMemberId: raw.selectedMemberId ?? defaultSelectedMember(raw.group),
    selectedDisputeId: raw.selectedDisputeId ?? raw.group.disputes[0]?.id ?? '',
    selectedPayoutId: raw.selectedPayoutId ?? raw.group.payout.id,
    publicMemberId: raw.publicMemberId ?? raw.group.memberLinkMemberId,
    helpOpen: false,
    toast: null,
    activePreset: raw.activePreset ?? 'grocery',
    group: raw.group,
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

function statusForMember(member: Member): 'Paid' | 'Not yet confirmed' | 'In arrears' {
  if (member.status === 'paid') {
    return 'Paid';
  }

  if (member.status === 'waiting') {
    return 'Not yet confirmed';
  }

  return 'In arrears';
}

function updateMemberStatus(
  group: DemoGroup,
  memberId: string,
  nextStatus: Member['status'],
  confirmedOn: string,
  paymentReference: string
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
        history: member.history.map((item) =>
          item.month === 'November'
            ? {
                ...item,
                status: statusForMember({ ...member, status: nextStatus }),
                confirmedOn: nextStatus === 'paid' ? confirmedOn : undefined,
                reference: nextStatus === 'paid' ? paymentReference : undefined,
              }
            : item
        ),
      };
    }),
  };
}

function updatePaymentStatus(
  group: DemoGroup,
  paymentId: string,
  memberId: string,
  evidenceId?: string
): DemoGroup {
  return {
    ...group,
    payments: group.payments.map((payment) =>
      payment.id === paymentId
        ? {
            ...payment,
            status: 'matched',
            memberId,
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
      const nextGroup = updateEvidenceByKeyword(
        updateMemberStatus(state.group, memberId, 'paid', '14 Nov', pending.reference),
        'payment'
      );

      return {
        ...state,
        group: updatePaymentStatus(nextGroup, pending.id, memberId, getPaymentEvidenceId(nextGroup)),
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
