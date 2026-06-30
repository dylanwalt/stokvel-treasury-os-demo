import type {
  DemoGroup,
  EvidenceItem,
  Member,
  MemberFilter,
  PaymentEvent,
  PayoutRequest,
} from '../types';

export function getMemberById(group: DemoGroup, memberId: string): Member | undefined {
  return group.members.find((member) => member.id === memberId);
}

export function getSelectedMemberOrFallback(group: DemoGroup, memberId: string): Member {
  return getMemberById(group, memberId) ?? group.members[0];
}

export function getMembersByFilter(group: DemoGroup, filter: MemberFilter): Member[] {
  if (filter === 'waiting') {
    return group.members.filter((member) => member.status === 'waiting');
  }

  if (filter === 'arrears') {
    return group.members.filter((member) => member.status === 'arrears');
  }

  return group.members;
}

export function getPaidMembers(group: DemoGroup): Member[] {
  return group.members.filter((member) => member.status === 'paid');
}

export function getWaitingMembers(group: DemoGroup): Member[] {
  return group.members.filter((member) => member.status === 'waiting');
}

export function getArrearsMembers(group: DemoGroup): Member[] {
  return group.members.filter((member) => member.status === 'arrears');
}

export function getPendingPayments(group: DemoGroup): PaymentEvent[] {
  return group.payments.filter((payment) => payment.status === 'pending');
}

export function getMatchedPayments(group: DemoGroup): PaymentEvent[] {
  return group.payments.filter((payment) => payment.status === 'matched');
}

export function getDashboardCounts(group: DemoGroup) {
  const paidMembers = getPaidMembers(group);
  const waitingMembers = getWaitingMembers(group);
  const arrearsMembers = getArrearsMembers(group);
  const pendingPayments = getPendingPayments(group);
  const totalMembers = group.members.length;
  const receivedThisMonth = paidMembers.length * group.monthlyContribution;

  return {
    totalMembers,
    paidCount: paidMembers.length,
    waitingCount: waitingMembers.length,
    arrearsCount: arrearsMembers.length,
    pendingPaymentCount: pendingPayments.length,
    expectedThisMonth: group.expectedThisMonth,
    receivedThisMonth,
    stillWaiting: Math.max(group.expectedThisMonth - receivedThisMonth, 0),
  };
}

export function getLatestEvidence(group: DemoGroup): EvidenceItem[] {
  return [...group.evidence].sort((a, b) => b.date.localeCompare(a.date));
}

export function getOpenDispute(group: DemoGroup) {
  return group.disputes.find((dispute) => dispute.status === 'open') ?? group.disputes[0];
}

export function getActivePayout(group: DemoGroup): PayoutRequest {
  return group.payout;
}
