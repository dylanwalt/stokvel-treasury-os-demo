import type { ContributionHistoryItem, Member, MemberStatus, PaymentMethod } from '../types';

interface MemberBlueprint {
  id: string;
  name: string;
  role: string;
  status: MemberStatus;
  lastPaymentDate?: string;
  lastPaymentMethod?: PaymentMethod;
  note?: string;
  reminderCount?: number;
}

const monthOrder = ['August', 'September', 'October', 'November'];
const previousMonthDates = ['25 Aug', '25 Sep', '25 Oct'];

function makeReference(groupPrefix: string, name: string, index: number): string {
  const short = name.split(' ')[0].slice(0, 3).toUpperCase();
  return `${groupPrefix}${short}${String(index).padStart(3, '0')}`;
}

function statusLabel(status: MemberStatus): ContributionHistoryItem['status'] {
  if (status === 'paid') {
    return 'Paid';
  }

  if (status === 'waiting') {
    return 'Not yet confirmed';
  }

  return 'In arrears';
}

function makeHistory(
  reference: string,
  currentStatus: MemberStatus,
  lastPaymentDate?: string,
  amount = 500
): ContributionHistoryItem[] {
  return monthOrder.map((month, monthIndex) => {
    if (month !== 'November') {
      return {
        month,
        status: 'Paid' as const,
        amount,
        confirmedOn: previousMonthDates[monthIndex],
        reference,
      };
    }

    return {
      month,
      status: statusLabel(currentStatus),
      amount,
      confirmedOn: currentStatus === 'paid' ? lastPaymentDate : undefined,
      reference: currentStatus === 'paid' ? reference : undefined,
    };
  });
}

function makePhone(index: number): string {
  return `082 555 ${String(1000 + index).slice(-4)}`;
}

function buildMember(
  groupPrefix: string,
  blueprint: MemberBlueprint,
  index: number,
  amount: number
): Member {
  const reference = makeReference(groupPrefix, blueprint.name, index);
  const lastPaymentMethod = blueprint.lastPaymentMethod ?? (blueprint.status === 'paid' ? 'cash' : undefined);

  return {
    id: blueprint.id,
    name: blueprint.name,
    role: blueprint.role,
    phone: makePhone(index),
    reference,
    amount,
    status: blueprint.status,
    lastPaymentDate: blueprint.lastPaymentDate,
    lastPaymentMethod,
    history: makeHistory(reference, blueprint.status, blueprint.lastPaymentDate, amount),
    reminderCount: blueprint.reminderCount ?? (blueprint.status === 'waiting' ? 1 : 0),
    note: blueprint.note,
  };
}

const groceryBlueprints: MemberBlueprint[] = [
  {
    id: 'nomsa',
    name: 'Nomsa Mokoena',
    role: 'Treasurer',
    status: 'waiting',
    note: 'Primary treasurer',
  },
  {
    id: 'zanele',
    name: 'Zanele Dlamini',
    role: 'Chairperson',
    status: 'paid',
    lastPaymentDate: '13 Nov',
  },
  {
    id: 'thabo',
    name: 'Thabo Mokoena',
    role: 'Member',
    status: 'waiting',
    note: 'Member link demo',
  },
  {
    id: 'lerato',
    name: 'Lerato Khumalo',
    role: 'Secretary',
    status: 'paid',
    lastPaymentDate: '12 Nov',
  },
  {
    id: 'palesa',
    name: 'Palesa Maseko',
    role: 'Member',
    status: 'paid',
    lastPaymentDate: '11 Nov',
  },
  {
    id: 'sibusiso',
    name: 'Sibusiso Mthembu',
    role: 'Member',
    status: 'paid',
    lastPaymentDate: '10 Nov',
  },
  {
    id: 'nomvula',
    name: 'Nomvula Ndlovu',
    role: 'Member',
    status: 'paid',
    lastPaymentDate: '9 Nov',
  },
  {
    id: 'kabelo',
    name: 'Kabelo Jacobs',
    role: 'Member',
    status: 'paid',
    lastPaymentDate: '8 Nov',
  },
  {
    id: 'ayanda',
    name: 'Ayanda Gasa',
    role: 'Member',
    status: 'paid',
    lastPaymentDate: '7 Nov',
  },
  {
    id: 'busisiwe',
    name: 'Busisiwe Nkosi',
    role: 'Member',
    status: 'paid',
    lastPaymentDate: '6 Nov',
  },
  {
    id: 'sandile',
    name: 'Sandile Khumalo',
    role: 'Member',
    status: 'paid',
    lastPaymentDate: '5 Nov',
  },
  {
    id: 'puleng',
    name: 'Puleng Sefatsa',
    role: 'Member',
    status: 'paid',
    lastPaymentDate: '4 Nov',
  },
  {
    id: 'lindiwe',
    name: 'Lindiwe Ncube',
    role: 'Member',
    status: 'paid',
    lastPaymentDate: '3 Nov',
  },
  {
    id: 'lebogang',
    name: 'Lebogang Maseko',
    role: 'Member',
    status: 'paid',
    lastPaymentDate: '2 Nov',
  },
  {
    id: 'rhandzu',
    name: 'Rhandzu Sithole',
    role: 'Member',
    status: 'paid',
    lastPaymentDate: '1 Nov',
  },
  {
    id: 'themba',
    name: 'Themba Molefe',
    role: 'Member',
    status: 'arrears',
    lastPaymentDate: '21 Oct',
    note: 'One missed contribution',
  },
];

const rotatingBlueprints: MemberBlueprint[] = [
  {
    id: 'rot-nomsa',
    name: 'Nomsa Mokoena',
    role: 'Treasurer',
    status: 'paid',
    lastPaymentDate: '9 Nov',
  },
  {
    id: 'rot-thabo',
    name: 'Thabo Mokoena',
    role: 'Member',
    status: 'paid',
    lastPaymentDate: '8 Nov',
  },
  {
    id: 'rot-zanele',
    name: 'Zanele Dlamini',
    role: 'Member',
    status: 'paid',
    lastPaymentDate: '7 Nov',
  },
  {
    id: 'rot-lerato',
    name: 'Lerato Khumalo',
    role: 'Member',
    status: 'paid',
    lastPaymentDate: '6 Nov',
    note: 'Next payout turn',
  },
  {
    id: 'rot-palesa',
    name: 'Palesa Maseko',
    role: 'Member',
    status: 'paid',
    lastPaymentDate: '5 Nov',
  },
  {
    id: 'rot-kabelo',
    name: 'Kabelo Jacobs',
    role: 'Member',
    status: 'paid',
    lastPaymentDate: '4 Nov',
  },
  {
    id: 'rot-ayanda',
    name: 'Ayanda Gasa',
    role: 'Member',
    status: 'paid',
    lastPaymentDate: '3 Nov',
  },
  {
    id: 'rot-busi',
    name: 'Busisiwe Nkosi',
    role: 'Member',
    status: 'paid',
    lastPaymentDate: '2 Nov',
  },
  {
    id: 'rot-sandile',
    name: 'Sandile Khumalo',
    role: 'Member',
    status: 'waiting',
    note: 'Waiting for confirmation',
  },
  {
    id: 'rot-rhandzu',
    name: 'Rhandzu Sithole',
    role: 'Member',
    status: 'arrears',
    lastPaymentDate: '21 Oct',
  },
];

const funeralBlueprints: MemberBlueprint[] = [
  {
    id: 'fun-nomsa',
    name: 'Nomsa Mokoena',
    role: 'Treasurer',
    status: 'paid',
    lastPaymentDate: '12 Nov',
    lastPaymentMethod: 'eft',
  },
  {
    id: 'fun-thabo',
    name: 'Thabo Mokoena',
    role: 'Chairperson',
    status: 'paid',
    lastPaymentDate: '11 Nov',
    lastPaymentMethod: 'cash',
  },
  {
    id: 'fun-zanele',
    name: 'Zanele Dlamini',
    role: 'Secretary',
    status: 'waiting',
    lastPaymentMethod: 'e-wallet',
    note: 'Waiting for confirmation',
  },
  {
    id: 'fun-lerato',
    name: 'Lerato Khumalo',
    role: 'Member',
    status: 'paid',
    lastPaymentDate: '10 Nov',
    lastPaymentMethod: 'e-wallet',
  },
  {
    id: 'fun-palesa',
    name: 'Palesa Maseko',
    role: 'Member',
    status: 'paid',
    lastPaymentDate: '9 Nov',
    lastPaymentMethod: 'cash',
  },
  {
    id: 'fun-kabelo',
    name: 'Kabelo Jacobs',
    role: 'Member',
    status: 'waiting',
    lastPaymentMethod: 'eft',
    note: 'Cash and EFT accepted',
  },
  {
    id: 'fun-ayanda',
    name: 'Ayanda Gasa',
    role: 'Member',
    status: 'paid',
    lastPaymentDate: '7 Nov',
    lastPaymentMethod: 'cash',
  },
  {
    id: 'fun-sandile',
    name: 'Sandile Khumalo',
    role: 'Member',
    status: 'arrears',
    lastPaymentDate: '28 Oct',
    lastPaymentMethod: 'cash',
    note: 'Cover lapse needs follow-up',
  },
];

export const groceryMembers = groceryBlueprints.map((blueprint, index) =>
  buildMember('GRP0042', blueprint, index + 1, 500)
);

export const rotatingMembers = rotatingBlueprints.map((blueprint, index) =>
  buildMember('GRP0177', blueprint, index + 1, 1000)
);

export const funeralMembers = funeralBlueprints.map((blueprint, index) =>
  buildMember('GRP0601', blueprint, index + 1, 750)
);
