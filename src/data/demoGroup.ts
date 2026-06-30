import { groceryMembers, rotatingMembers } from './demoMembers';
import { groceryPayments, rotatingPayments } from './demoPayments';
import { groceryPayout, rotatingPayout } from './demoPayouts';
import { groceryDisputes, rotatingDisputes } from './demoDisputes';
import { groceryEvidence, rotatingEvidence } from './demoEvidence';
import type { DemoGroup } from '../types';

export const groceryDemoGroup: DemoGroup = {
  id: 'grp-0042',
  name: 'Diepkloof Grocery Stokvel',
  type: 'grocery',
  month: 'November',
  monthlyContribution: 500,
  dueDay: 25,
  treasuryBank: 'Standard Bank',
  treasuryBranch: '051001',
  treasuryAccountNumber: '123 456 789',
  expectedThisMonth: 8000,
  nextEvent: 'December grocery payout',
  messageReferencePrefix: 'GRP0042',
  treasuryContact: 'Nomsa Mokoena',
  members: groceryMembers,
  payments: groceryPayments,
  payout: groceryPayout,
  disputes: groceryDisputes,
  evidence: groceryEvidence,
  groupNote: 'Money stays in your bank.',
  treasurerMemberId: 'nomsa',
  signatoryMemberIds: ['zanele', 'lerato'],
  memberLinkMemberId: 'thabo',
};

export const rotatingDemoGroup: DemoGroup = {
  id: 'grp-0177',
  name: 'Mamelodi Savings Circle',
  type: 'rotating',
  month: 'November',
  monthlyContribution: 1000,
  dueDay: 5,
  treasuryBank: 'Capitec',
  treasuryBranch: '470010',
  treasuryAccountNumber: '202 555 018',
  expectedThisMonth: 10000,
  nextEvent: 'Lerato gets the pool this month',
  messageReferencePrefix: 'GRP0177',
  treasuryContact: 'Nomsa Mokoena',
  members: rotatingMembers,
  payments: rotatingPayments,
  payout: rotatingPayout,
  disputes: rotatingDisputes,
  evidence: rotatingEvidence,
  groupNote: 'Money stays in your bank.',
  treasurerMemberId: 'rot-nomsa',
  signatoryMemberIds: ['rot-zanele', 'rot-thabo'],
  memberLinkMemberId: 'rot-lerato',
};

export const groupPresets = {
  grocery: groceryDemoGroup,
  rotating: rotatingDemoGroup,
} as const;
