import type { Dispute } from '../types';

export const groceryDisputes: Dispute[] = [
  {
    id: 'grocery-dispute-october-reference',
    memberId: 'lerato',
    title: 'Payment said to be missing',
    memberName: 'Lerato Khumalo',
    claim: 'I paid on the 8th but it was showing under the wrong reference.',
    systemNote: 'No exact match was found when the bank notification arrived.',
    evidence: ['Bank notification screenshot', 'Status history', 'Payment reference log'],
    treasurerResponse: 'I checked the bank note and the reference was shortened before it reached the ledger.',
    resolution: 'Payment matched to wrong reference and corrected',
    status: 'open',
    acknowledgements: {
      member: false,
      treasurer: true,
    },
    updatedAt: '14 Nov',
  },
];

export const rotatingDisputes: Dispute[] = [
  {
    id: 'rotating-dispute-order',
    memberId: 'rot-sandile',
    title: 'Payout order question',
    memberName: 'Sandile Khumalo',
    claim: 'I thought my turn was next in the cycle.',
    systemNote: 'The cycle sheet shows one more member before this turn.',
    evidence: ['Payout order snapshot', 'Group rules', 'Member history'],
    treasurerResponse: 'We checked the order and kept the original sequence.',
    resolution: 'Payout order confirmed and acknowledged',
    status: 'resolved',
    acknowledgements: {
      member: true,
      treasurer: true,
    },
    updatedAt: '13 Nov',
  },
];

export const funeralDisputes: Dispute[] = [
  {
    id: 'funeral-dispute-cover',
    memberId: 'fun-kabelo',
    title: 'Cover amount question',
    memberName: 'Kabelo Jacobs',
    claim: 'I want to know whether my payment was logged before the policy deadline.',
    systemNote: 'The leader still needs to confirm the cash slip.',
    evidence: ['WhatsApp message screenshot', 'Cash slip photo', 'Group rule excerpt'],
    treasurerResponse: 'We are checking the ledger and the cash confirmation from the leader.',
    resolution: 'Cover will be confirmed once the leader approves the record',
    status: 'open',
    acknowledgements: {
      member: false,
      treasurer: false,
    },
    updatedAt: '14 Nov',
  },
];
