export type GroupType = 'grocery' | 'rotating' | 'funeral';

export type PaymentMethod = 'cash' | 'eft' | 'e-wallet';

export type TimelineChannel = 'WhatsApp' | 'Ledger' | 'Bank';

export type TimelineTone = 'success' | 'warning' | 'neutral';

export type AppRole = 'treasurer' | 'member' | 'signatory';

export type MemberStatus = 'paid' | 'waiting' | 'arrears';

export type MemberFilter = 'all' | 'waiting' | 'arrears';

export type PaymentStatus = 'matched' | 'pending';

export type PayoutApprovalState = 'approved' | 'pending' | 'rejected';

export type PayoutStatus = 'draft' | 'pending' | 'authorised' | 'completed' | 'rejected';

export type DisputeStatus = 'open' | 'resolved';

export type EvidenceStatus = 'locked' | 'live';

export interface ContributionHistoryItem {
  month: string;
  status: 'Paid' | 'Not yet confirmed' | 'In arrears';
  amount: number;
  confirmedOn?: string;
  reference?: string;
}

export interface SetupDraft {
  groupName: string;
  groupType: GroupType;
  monthlyContribution: number;
  dueDay: number;
  treasuryBank: string;
  treasuryBranch: string;
  treasuryAccountNumber: string;
}

export interface Member {
  id: string;
  name: string;
  role: string;
  phone: string;
  reference: string;
  amount: number;
  status: MemberStatus;
  lastPaymentDate?: string;
  lastPaymentMethod?: PaymentMethod;
  history: ContributionHistoryItem[];
  reminderCount: number;
  note?: string;
}

export interface PaymentEvent {
  id: string;
  amount: number;
  reference: string;
  date: string;
  source: string;
  bank: string;
  status: PaymentStatus;
  method?: PaymentMethod;
  memberId?: string;
  suggestedMemberId?: string;
  confidence?: string;
  note?: string;
  evidenceId?: string;
}

export interface LeaderTimelineItem {
  id: string;
  date: string;
  title: string;
  detail: string;
  channel: TimelineChannel;
  tone: TimelineTone;
  memberId?: string;
}

export interface PayoutApproval {
  role: string;
  name: string;
  status: PayoutApprovalState;
  at?: string;
  note?: string;
}

export interface PayoutRequest {
  id: string;
  title: string;
  amount: number;
  recipient: string;
  status: PayoutStatus;
  requiredApprovals: string[];
  approvals: PayoutApproval[];
  evidenceIds: string[];
  requestedBy: string;
  requestDate: string;
  bankTransferDoneAt?: string;
}

export interface Dispute {
  id: string;
  memberId: string;
  title: string;
  memberName: string;
  claim: string;
  systemNote: string;
  evidence: string[];
  treasurerResponse: string;
  resolution: string;
  status: DisputeStatus;
  acknowledgements: {
    member: boolean;
    treasurer: boolean;
  };
  updatedAt?: string;
}

export interface EvidenceItem {
  id: string;
  title: string;
  category: string;
  description: string;
  date: string;
  status: EvidenceStatus;
}

export interface DemoGroup {
  id: string;
  name: string;
  type: GroupType;
  month: string;
  monthlyContribution: number;
  dueDay: number;
  treasuryBank: string;
  treasuryBranch: string;
  treasuryAccountNumber: string;
  expectedThisMonth: number;
  nextEvent: string;
  messageReferencePrefix: string;
  treasuryContact: string;
  members: Member[];
  payments: PaymentEvent[];
  payout: PayoutRequest;
  disputes: Dispute[];
  evidence: EvidenceItem[];
  groupNote: string;
  leaderTimeline: LeaderTimelineItem[];
  shortfallPlaybook: string[];
  treasurerMemberId: string;
  signatoryMemberIds: string[];
  memberLinkMemberId: string;
}

export type Screen =
  | 'landing'
  | 'login'
  | 'setup'
  | 'treasurer-dashboard'
  | 'member-status'
  | 'member-link'
  | 'payout-approval'
  | 'dispute';

export interface SessionUser {
  phone: string;
  role: AppRole;
  memberId: string;
  name: string;
  title: string;
}

export interface ToastState {
  id: number;
  message: string;
  tone: 'success' | 'warning' | 'neutral';
}

export interface DemoState {
  screen: Screen;
  session: SessionUser | null;
  setupComplete: boolean;
  setupStep: number;
  selectedMemberId: string;
  selectedDisputeId: string;
  selectedPayoutId: string;
  publicMemberId: string;
  helpOpen: boolean;
  toast: ToastState | null;
  activePreset: 'grocery' | 'rotating' | 'funeral';
  group: DemoGroup;
}
