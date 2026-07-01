import type { PaymentEvent, PaymentMethod } from '../types';
import { funeralMembers, groceryMembers, rotatingMembers } from './demoMembers';

function matchedPayment(
  id: string,
  memberId: string,
  amount: number,
  reference: string,
  date: string,
  bank: string,
  evidenceId: string,
  method?: PaymentMethod
): PaymentEvent {
  return {
    id,
    memberId,
    amount,
    reference,
    date,
    source: `${bank} notification`,
    bank,
    status: 'matched',
    evidenceId,
    method,
  };
}

function pendingPayment(
  id: string,
  amount: number,
  reference: string,
  date: string,
  bank: string,
  suggestedMemberId: string,
  confidence: string,
  note: string,
  method?: PaymentMethod
): PaymentEvent {
  return {
    id,
    amount,
    reference,
    date,
    source: `${bank} notification`,
    bank,
    status: 'pending',
    suggestedMemberId,
    confidence,
    note,
    method,
  };
}

const groceryPaidMembers = groceryMembers.filter((member) => member.status === 'paid');

export const groceryPayments: PaymentEvent[] = [
  ...groceryPaidMembers.map((member) =>
    matchedPayment(
      `grocery-payment-${member.id}`,
      member.id,
      member.amount,
      member.reference,
      member.lastPaymentDate ?? '14 Nov',
      'Standard Bank',
      'evidence-payment-matched',
      member.lastPaymentMethod
    )
  ),
  pendingPayment(
    'grocery-payment-thabo',
    500,
    'GRP0042THA003',
    '14 Nov',
    'Standard Bank',
    'thabo',
    'Best suggestion',
    'Payment received and waiting for one-tap confirmation.',
    'eft'
  ),
  pendingPayment(
    'grocery-payment-nomsa',
    500,
    'NOMSA NOV',
    '14 Nov',
    'Standard Bank',
    'nomsa',
    'Best suggestion',
    'Reference was shortened before it reached the ledger.',
    'cash'
  ),
];

const rotatingPaidMembers = rotatingMembers.filter((member) => member.status === 'paid');

export const rotatingPayments: PaymentEvent[] = [
  ...rotatingPaidMembers.map((member, index) =>
    matchedPayment(
      `rotating-payment-${member.id}`,
      member.id,
      member.amount,
      member.reference,
      member.lastPaymentDate ?? '14 Nov',
      'Capitec',
      `rotating-evidence-${index + 1}`,
      member.lastPaymentMethod
    )
  ),
  pendingPayment(
    'rotating-payment-sandile',
    1000,
    'GRP0177SAN009',
    '14 Nov',
    'Capitec',
    'rot-sandile',
    'Best suggestion',
    'Waiting for confirmation from the rotating club line.',
    'eft'
  ),
];

const funeralPaidMembers = funeralMembers.filter((member) => member.status === 'paid');

export const funeralPayments: PaymentEvent[] = [
  ...funeralPaidMembers.map((member, index) =>
    matchedPayment(
      `funeral-payment-${member.id}`,
      member.id,
      member.amount,
      member.reference,
      member.lastPaymentDate ?? '14 Nov',
      'FNB',
      `funeral-evidence-${index + 1}`,
      member.lastPaymentMethod
    )
  ),
  pendingPayment(
    'funeral-payment-zanele',
    750,
    'GRP0601ZAN003',
    '14 Nov',
    'FNB',
    'fun-zanele',
    'Best suggestion',
    'Waiting for the WhatsApp confirmation from the secretary.',
    'e-wallet'
  ),
];
