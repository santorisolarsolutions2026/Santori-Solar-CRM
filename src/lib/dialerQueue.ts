export interface DialerLead {
  id: number;
  leadCode: string;
  customerName: string;
  mobile: string;
  mobileAlt?: string | null;
  city: string;
  division?: string | null;
  state: string;
  connectionType: string;
  sanctionedLoadKw?: number | null;
  status: number;
  statusSub?: string | null;
  followupAt?: string | null;
  lastRemark?: string | null;
}

export interface DialerCompletedItem {
  lead: DialerLead;
  outcomeStatus: number;
  outcomeLabel: string;
  callDurationSec: number;
  remark: string;
  completedAt: string;
}

export interface UserDialerQueue {
  toCall: DialerLead[];
  completed: DialerCompletedItem[];
}

/** Temporary rollout guard: restrict Power Dialer visibility to Deepak Pandey (Admin). */
export function canAccessPowerDialer(
  user?: { name?: string | null; role?: string | null; employeeCode?: string | null } | null
): boolean {
  if (!user) return false;
  const isAdminRole = user.role === 'admin' || user.role?.startsWith('admin:');
  const isDeepakPandey =
    user.name?.trim().toLowerCase() === 'deepak pandey' ||
    user.employeeCode?.trim().toUpperCase() === 'SSS25001';
  return Boolean(isAdminRole && isDeepakPandey);
}

const EMPTY_QUEUE: UserDialerQueue = { toCall: [], completed: [] };

function getStorageKey(userId: number): string {
  return `santori_dialer_queue_${userId}`;
}

export function getDialerQueue(userId: number): UserDialerQueue {
  if (typeof window === 'undefined' || !userId) return { toCall: [], completed: [] };
  try {
    const raw = localStorage.getItem(getStorageKey(userId));
    if (!raw) return { toCall: [], completed: [] };
    const parsed = JSON.parse(raw) as Partial<UserDialerQueue>;
    return {
      toCall: Array.isArray(parsed.toCall) ? parsed.toCall : [],
      completed: Array.isArray(parsed.completed) ? parsed.completed : [],
    };
  } catch {
    return { ...EMPTY_QUEUE, toCall: [], completed: [] };
  }
}

export function saveDialerQueue(userId: number, queue: UserDialerQueue): void {
  if (typeof window === 'undefined' || !userId) return;
  try {
    localStorage.setItem(getStorageKey(userId), JSON.stringify(queue));
  } catch {
    // Ignore storage quota errors
  }
}

export function addLeadsToDialerQueue(
  userId: number,
  newLeads: DialerLead[]
): { added: number; skippedDuplicates: number; queue: UserDialerQueue } {
  const current = getDialerQueue(userId);
  const existingToCallIds = new Set(current.toCall.map((l) => l.id));

  let added = 0;
  let skippedDuplicates = 0;
  const appended: DialerLead[] = [];

  for (const lead of newLeads) {
    if (existingToCallIds.has(lead.id)) {
      skippedDuplicates += 1;
      continue;
    }
    existingToCallIds.add(lead.id);
    appended.push(lead);
    added += 1;
  }

  const next: UserDialerQueue = {
    toCall: [...current.toCall, ...appended],
    completed: current.completed,
  };
  saveDialerQueue(userId, next);
  return { added, skippedDuplicates, queue: next };
}

export function moveLeadToCompleted(
  userId: number,
  leadId: number,
  details: Omit<DialerCompletedItem, 'lead' | 'completedAt'>
): UserDialerQueue {
  const current = getDialerQueue(userId);
  const lead = current.toCall.find((l) => l.id === leadId);
  if (!lead) return current;

  const updatedLead: DialerLead = {
    ...lead,
    status: details.outcomeStatus,
    lastRemark: details.remark || lead.lastRemark,
  };

  const completedItem: DialerCompletedItem = {
    lead: updatedLead,
    outcomeStatus: details.outcomeStatus,
    outcomeLabel: details.outcomeLabel,
    callDurationSec: details.callDurationSec,
    remark: details.remark,
    completedAt: new Date().toISOString(),
  };

  const next: UserDialerQueue = {
    toCall: current.toCall.filter((l) => l.id !== leadId),
    completed: [completedItem, ...current.completed.filter((c) => c.lead.id !== leadId)],
  };
  saveDialerQueue(userId, next);
  return next;
}

export function requeueCompletedLead(userId: number, leadId: number): UserDialerQueue {
  const current = getDialerQueue(userId);
  const item = current.completed.find((c) => c.lead.id === leadId);
  if (!item) return current;

  const alreadyInToCall = current.toCall.some((l) => l.id === leadId);
  const next: UserDialerQueue = {
    toCall: alreadyInToCall ? current.toCall : [...current.toCall, item.lead],
    completed: current.completed.filter((c) => c.lead.id !== leadId),
  };
  saveDialerQueue(userId, next);
  return next;
}

export function removeLeadFromToCall(userId: number, leadId: number): UserDialerQueue {
  const current = getDialerQueue(userId);
  const next: UserDialerQueue = {
    toCall: current.toCall.filter((l) => l.id !== leadId),
    completed: current.completed,
  };
  saveDialerQueue(userId, next);
  return next;
}

export function clearCompletedQueue(userId: number): UserDialerQueue {
  const current = getDialerQueue(userId);
  const next: UserDialerQueue = {
    toCall: current.toCall,
    completed: [],
  };
  saveDialerQueue(userId, next);
  return next;
}

export function clearAllDialerQueue(userId: number): UserDialerQueue {
  const next: UserDialerQueue = { toCall: [], completed: [] };
  saveDialerQueue(userId, next);
  return next;
}
