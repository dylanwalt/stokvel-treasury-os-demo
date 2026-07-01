import type { PayoutRequest } from '../types';

export const groceryPayout: PayoutRequest = {
  id: 'grocery-december-purchase',
  title: 'December grocery purchase',
  amount: 8000,
  recipient: 'Makro / Shoprite',
  status: 'draft',
  requiredApprovals: ['Chairperson', 'Secretary'],
  approvals: [
    {
      role: 'Chairperson',
      name: 'Zanele Dlamini',
      status: 'pending',
    },
    {
      role: 'Secretary',
      name: 'Lerato Khumalo',
      status: 'pending',
    },
  ],
  evidenceIds: [
    'evidence-payout-request',
    'evidence-payout-authorised',
    'evidence-payout-completed',
  ],
  requestedBy: 'Nomsa Mokoena',
  requestDate: '14 Nov',
};

export const rotatingPayout: PayoutRequest = {
  id: 'rotating-monthly-turn',
  title: 'Rotating club monthly turn',
  amount: 10000,
  recipient: 'Lerato Khumalo',
  status: 'draft',
  requiredApprovals: ['Chairperson', 'Secretary'],
  approvals: [
    {
      role: 'Chairperson',
      name: 'Thabo Mokoena',
      status: 'pending',
    },
    {
      role: 'Secretary',
      name: 'Zanele Dlamini',
      status: 'pending',
    },
  ],
  evidenceIds: [
    'rotating-evidence-payout-request',
    'rotating-evidence-payout-authorised',
    'rotating-evidence-payout-completed',
  ],
  requestedBy: 'Nomsa Mokoena',
  requestDate: '14 Nov',
};

export const funeralPayout: PayoutRequest = {
  id: 'funeral-cover-payout',
  title: 'Funeral cover payout',
  amount: 4500,
  recipient: 'Dignity Funeral Home',
  status: 'draft',
  requiredApprovals: ['Chairperson', 'Secretary'],
  approvals: [
    {
      role: 'Chairperson',
      name: 'Thabo Mokoena',
      status: 'pending',
    },
    {
      role: 'Secretary',
      name: 'Zanele Dlamini',
      status: 'pending',
    },
  ],
  evidenceIds: [
    'funeral-evidence-payout-request',
    'funeral-evidence-payout-authorised',
    'funeral-evidence-payout-completed',
  ],
  requestedBy: 'Nomsa Mokoena',
  requestDate: '14 Nov',
};
