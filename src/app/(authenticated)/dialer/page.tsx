'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import {
  Phone,
  PhoneOff,
  SkipForward,
  CheckCircle2,
  MapPin,
  Zap,
  X,
  Loader2,
  ExternalLink,
  RotateCcw,
  MessageSquare,
  Trash2,
  ListChecks,
  ArrowRight,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import {
  DialerLead,
  DialerCompletedItem,
  UserDialerQueue,
  canAccessPowerDialer,
} from '@/lib/dialerQueue';

const STAGE_LABELS: Record<number, { name: string; badge: string }> = {
  1: { name: 'Fresh Lead', badge: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300' },
  2: { name: 'DNP', badge: 'bg-slate-200 text-slate-800 dark:bg-slate-800 dark:text-slate-300' },
  3: { name: 'Follow Up', badge: 'bg-teal-100 text-teal-800 dark:bg-teal-950/70 dark:text-teal-300' },
  4: { name: 'Not Interested', badge: 'bg-red-100 text-red-800 dark:bg-red-950/70 dark:text-red-300' },
  5: { name: 'Call Later', badge: 'bg-purple-100 text-purple-800 dark:bg-purple-950/70 dark:text-purple-300' },
  6: { name: 'Already Installed', badge: 'bg-slate-200 text-slate-800 dark:bg-slate-800 dark:text-slate-300' },
  10: { name: 'Disconnected', badge: 'bg-slate-200 text-slate-800 dark:bg-slate-800 dark:text-slate-300' },
  11: { name: 'Switch Off', badge: 'bg-slate-200 text-slate-800 dark:bg-slate-800 dark:text-slate-300' },
  16: { name: 'Prospect', badge: 'bg-sky-100 text-sky-800 dark:bg-sky-950/70 dark:text-sky-300' },
};

const OUTCOMES = [
  { status: 2, label: 'DNP', defaultRemark: 'Did not pick up (Power Dialer)' },
  { status: 11, label: 'Switch Off', defaultRemark: 'Phone switched off (Power Dialer)' },
  { status: 10, label: 'Disconnected', defaultRemark: 'Call disconnected / unreachable (Power Dialer)' },
  { status: 5, label: 'Call Later', defaultRemark: 'Customer asked to call later' },
  { status: 3, label: 'Follow Up', defaultRemark: 'Follow-up scheduled after call' },
  { status: 4, label: 'Not Interested', defaultRemark: 'Customer not interested' },
  { status: 6, label: 'Already Installed', defaultRemark: 'Solar already installed' },
];

function getDefaultFollowupInput(): string {
  const d = new Date(Date.now() + 24 * 60 * 60 * 1000);
  d.setHours(11, 0, 0, 0);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function PowerDialerPage() {
  const { user, hasPermission } = useAuth();
  const canViewLeads = hasPermission('leads:view') && canAccessPowerDialer(user);

  const [queue, setQueue] = useState<UserDialerQueue>({ toCall: [], completed: [] });
  const [loadingQueue, setLoadingQueue] = useState(true);
  const [activeTab, setActiveTab] = useState<'to_call' | 'completed'>('to_call');
  const [checkedIds, setCheckedIds] = useState<number[]>([]);
  const [activeLeadId, setActiveLeadId] = useState<number | null>(null);

  // Disposition form
  const [selectedOutcome, setSelectedOutcome] = useState<number | null>(null);
  const [subStatus, setSubStatus] = useState<'warm' | 'hot'>('warm');
  const [followupAt, setFollowupAt] = useState<string>(getDefaultFollowupInput);
  const [remark, setRemark] = useState('');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Load per-user queue from database
  useEffect(() => {
    if (!user?.id) return;
    let cancelled = false;
    const loadQueue = async () => {
      setLoadingQueue(true);
      try {
        const token = localStorage.getItem('token');
        const res = await fetch('/api/v1/dialer-queue', {
          headers: { Authorization: `Bearer ${token}` },
        });
        const json = await res.json();
        if (!cancelled && res.ok && json.success && json.data) {
          const loaded: UserDialerQueue = {
            toCall: Array.isArray(json.data.toCall) ? json.data.toCall : [],
            completed: Array.isArray(json.data.completed) ? json.data.completed : [],
          };
          setQueue(loaded);
          setCheckedIds(loaded.toCall.map((l) => l.id));
          setActiveLeadId(loaded.toCall[0]?.id ?? null);
        }
      } catch {
        // Ignore load error
      } finally {
        if (!cancelled) setLoadingQueue(false);
      }
    };
    loadQueue();
    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  const activeLead: DialerLead | null = useMemo(() => {
    if (queue.toCall.length === 0) return null;
    if (activeLeadId !== null) {
      const found = queue.toCall.find((l) => l.id === activeLeadId);
      if (found) return found;
    }
    const firstChecked = queue.toCall.find((l) => checkedIds.includes(l.id));
    return firstChecked ?? queue.toCall[0];
  }, [queue.toCall, activeLeadId, checkedIds]);

  const resetCallForm = () => {
    setSelectedOutcome(null);
    setSubStatus('warm');
    setFollowupAt(getDefaultFollowupInput());
    setRemark('');
    setErrorMsg(null);
  };

  const selectLead = (leadId: number) => {
    setActiveLeadId(leadId);
    resetCallForm();
  };

  const toggleCheck = (leadId: number) => {
    setCheckedIds((prev) =>
      prev.includes(leadId) ? prev.filter((id) => id !== leadId) : [...prev, leadId]
    );
  };

  const toggleAllChecked = () => {
    if (checkedIds.length === queue.toCall.length) {
      setCheckedIds([]);
    } else {
      setCheckedIds(queue.toCall.map((l) => l.id));
    }
  };

  const handleRemoveFromToCall = async (leadId: number) => {
    if (!user?.id) return;
    const next: UserDialerQueue = {
      toCall: queue.toCall.filter((l) => l.id !== leadId),
      completed: queue.completed,
    };
    setQueue(next);
    setCheckedIds((prev) => prev.filter((id) => id !== leadId));
    if (activeLeadId === leadId) {
      const nextChecked = next.toCall.find((l) => l.id !== leadId && checkedIds.includes(l.id));
      setActiveLeadId(nextChecked?.id ?? next.toCall[0]?.id ?? null);
      resetCallForm();
    }
    try {
      const token = localStorage.getItem('token');
      await fetch(`/api/v1/dialer-queue?leadId=${leadId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
    } catch {
      // Ignore delete error
    }
  };

  const handleClearToCall = async () => {
    if (!user?.id) return;
    setQueue({ toCall: [], completed: queue.completed });
    setCheckedIds([]);
    setActiveLeadId(null);
    resetCallForm();
    try {
      const token = localStorage.getItem('token');
      await fetch('/api/v1/dialer-queue?bucket=to_call', {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
    } catch {
      // Ignore delete error
    }
  };

  const handleClearCompleted = async () => {
    if (!user?.id) return;
    setQueue({ toCall: queue.toCall, completed: [] });
    try {
      const token = localStorage.getItem('token');
      await fetch('/api/v1/dialer-queue?bucket=completed', {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
    } catch {
      // Ignore delete error
    }
  };

  const handleRequeue = async (leadId: number) => {
    if (!user?.id) return;
    const item = queue.completed.find((c) => c.lead.id === leadId);
    if (!item) return;
    const alreadyInToCall = queue.toCall.some((l) => l.id === leadId);
    const next: UserDialerQueue = {
      toCall: alreadyInToCall ? queue.toCall : [...queue.toCall, item.lead],
      completed: queue.completed.filter((c) => c.lead.id !== leadId),
    };
    setQueue(next);
    setCheckedIds((prev) => (prev.includes(leadId) ? prev : [...prev, leadId]));
    if (!activeLeadId) {
      setActiveLeadId(leadId);
    }
    try {
      const token = localStorage.getItem('token');
      await fetch('/api/v1/dialer-queue', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ action: 'requeue', leadId }),
      });
    } catch {
      // Ignore requeue error
    }
  };

  const handleSkip = () => {
    if (queue.toCall.length <= 1 || !activeLead) return;
    const pool = checkedIds.length > 0
      ? queue.toCall.filter((l) => checkedIds.includes(l.id))
      : queue.toCall;
    if (pool.length === 0) return;
    const idx = pool.findIndex((l) => l.id === activeLead.id);
    const nextLead = pool[(idx + 1) % pool.length];
    selectLead(nextLead.id);
  };

  const handleSaveAndNext = async () => {
    if (!user?.id || !activeLead || selectedOutcome === null) return;
    const outcomeMeta = OUTCOMES.find((o) => o.status === selectedOutcome);
    if (!outcomeMeta) return;

    if ((selectedOutcome === 3 || selectedOutcome === 5) && !followupAt) {
      setErrorMsg('Please select a follow-up date and time.');
      return;
    }

    setSaving(true);
    setErrorMsg(null);
    try {
      const token = localStorage.getItem('token');
      const finalRemark = remark.trim() || outcomeMeta.defaultRemark;
      const bodyPayload: Record<string, unknown> = {
        to_status: selectedOutcome,
        remark: finalRemark,
        isDialerCall: true,
      };
      if (selectedOutcome === 3 || selectedOutcome === 5) {
        bodyPayload.sub_status = subStatus;
        bodyPayload.followup_at = new Date(followupAt).toISOString();
      }

      const res = await fetch(`/api/v1/leads/${activeLead.id}/status`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(bodyPayload),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setErrorMsg(data.message || 'Failed to update lead status.');
        setSaving(false);
        return;
      }

      const currentIdxInToCall = queue.toCall.findIndex((l) => l.id === activeLead.id);
      const remainingToCall = queue.toCall.filter((l) => l.id !== activeLead.id);
      const nextCheckedIds = checkedIds.filter((id) => id !== activeLead.id);

      const completedItem: DialerCompletedItem = {
        lead: {
          ...activeLead,
          status: selectedOutcome,
          lastRemark: finalRemark,
        },
        outcomeStatus: selectedOutcome,
        outcomeLabel: outcomeMeta.label,
        callDurationSec: 0,
        remark: finalRemark,
        completedAt: new Date().toISOString(),
      };

      setQueue({
        toCall: remainingToCall,
        completed: [completedItem, ...queue.completed.filter((c) => c.lead.id !== activeLead.id)],
      });
      setCheckedIds(nextCheckedIds);

      await fetch('/api/v1/dialer-queue', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          action: 'complete',
          leadId: activeLead.id,
          outcomeStatus: selectedOutcome,
          outcomeLabel: outcomeMeta.label,
          remark: finalRemark,
        }),
      });

      // Pick next checked lead (preferring the one after the current position)
      const checkedPool = remainingToCall.filter((l) => nextCheckedIds.includes(l.id));
      let nextCandidate: DialerLead | undefined =
        checkedPool.find((_, idx) => idx >= currentIdxInToCall) ?? checkedPool[0];
      if (!nextCandidate) {
        nextCandidate = remainingToCall[currentIdxInToCall] ?? remainingToCall[0];
      }
      setActiveLeadId(nextCandidate?.id ?? null);
      resetCallForm();
    } catch {
      setErrorMsg('Network error while saving call outcome.');
    } finally {
      setSaving(false);
    }
  };

  if (!canViewLeads) {
    return (
      <div className="p-6 max-w-2xl mx-auto">
        <div className="bg-[var(--bg-card)] border border-[var(--border-color)] rounded-xl p-6 text-center">
          <p className="text-sm font-semibold text-[var(--text-primary)]">
            You do not have permission to access Power Dialer.
          </p>
        </div>
      </div>
    );
  }

  const stageInfo = activeLead
    ? STAGE_LABELS[activeLead.status] || {
        name: `Stage ${activeLead.status}`,
        badge: 'bg-slate-200 text-slate-800 dark:bg-slate-800 dark:text-slate-300',
      }
    : null;

  const needsFollowup = selectedOutcome === 3 || selectedOutcome === 5;
  const checkedCount = checkedIds.filter((id) => queue.toCall.some((l) => l.id === id)).length;

  return (
    <div className="space-y-4">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[var(--text-primary)] tracking-tight flex items-center gap-2">
            <Phone className="w-5 h-5 text-[#4F7D32]" />
            <span>Power Dialer</span>
          </h1>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">
            Personal calling queue for {user?.name || 'your account'} — select leads from Leads Pipeline to fill your queue.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/leads"
            className="py-2 px-3.5 rounded-lg border border-[var(--border-color)] bg-[var(--bg-card)] hover:bg-[var(--bg-main)] text-xs font-semibold text-[var(--text-primary)] flex items-center gap-1.5 transition-colors"
          >
            <ListChecks className="w-3.5 h-3.5 text-[#4F7D32]" />
            <span>Fill from Leads Pipeline</span>
          </Link>
        </div>
      </div>

      {/* Main 2-Column Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* LEFT COLUMN: Queue Control (To Call & Completed Buckets) */}
        <div className="lg:col-span-5 bg-[var(--bg-card)] border border-[var(--border-color)] rounded-xl overflow-hidden shadow-sm">
          {/* Bucket Tabs */}
          <div className="grid grid-cols-2 border-b border-[var(--border-color)] bg-[var(--bg-main)]/40">
            <button
              type="button"
              onClick={() => setActiveTab('to_call')}
              className={`py-3 px-4 text-xs font-bold flex items-center justify-center gap-2 border-b-2 transition-colors cursor-pointer ${
                activeTab === 'to_call'
                  ? 'border-[#4F7D32] text-[#4F7D32] dark:text-[#7bb05c] bg-[var(--bg-card)]'
                  : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <span>To Call</span>
              <span className="px-2 py-0.5 rounded-full text-[11px] font-sans tabular-nums bg-[#4F7D32]/15 text-[#4F7D32] dark:text-[#7bb05c]">
                {queue.toCall.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('completed')}
              className={`py-3 px-4 text-xs font-bold flex items-center justify-center gap-2 border-b-2 transition-colors cursor-pointer ${
                activeTab === 'completed'
                  ? 'border-[#4F7D32] text-[#4F7D32] dark:text-[#7bb05c] bg-[var(--bg-card)]'
                  : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <span>Completed</span>
              <span className="px-2 py-0.5 rounded-full text-[11px] font-sans tabular-nums bg-slate-500/15 text-[var(--text-secondary)]">
                {queue.completed.length}
              </span>
            </button>
          </div>

          {/* TO CALL TAB */}
          {activeTab === 'to_call' && (
            <div>
              {queue.toCall.length > 0 && (
                <div className="px-3.5 py-2.5 border-b border-[var(--border-color)] flex items-center justify-between gap-2 bg-[var(--bg-main)]/20">
                  <label className="flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)] cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={checkedCount === queue.toCall.length && queue.toCall.length > 0}
                      onChange={toggleAllChecked}
                      className="rounded border-[var(--border-color)] text-[#4F7D32] focus:ring-[#4F7D32]"
                    />
                    <span className="font-sans tabular-nums">
                      Selected ({checkedCount}/{queue.toCall.length})
                    </span>
                  </label>
                  <button
                    type="button"
                    onClick={handleClearToCall}
                    className="text-[11px] font-semibold text-red-600 dark:text-red-400 hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>Clear Queue</span>
                  </button>
                </div>
              )}

              <div className="max-h-[540px] overflow-y-auto divide-y divide-[var(--border-color)]">
                {loadingQueue ? (
                  <div className="p-8 text-center text-xs text-[var(--text-secondary)] flex items-center justify-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin text-[#4F7D32]" />
                    <span>Loading your queue...</span>
                  </div>
                ) : queue.toCall.length === 0 ? (
                  <div className="p-8 text-center space-y-3">
                    <p className="text-sm font-semibold text-[var(--text-primary)]">
                      To Call queue is empty
                    </p>
                    <p className="text-xs text-[var(--text-secondary)]">
                      Go to Leads Pipeline, tick the leads you want to call, and click <strong>Send to Dialer</strong>.
                    </p>
                    <Link
                      href="/leads"
                      className="inline-flex items-center gap-1.5 py-2 px-4 rounded-lg bg-[#4F7D32] hover:bg-[#436A2B] text-white text-xs font-bold transition-colors"
                    >
                      <span>Open Leads Pipeline</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                ) : (
                  queue.toCall.map((lead, idx) => {
                    const isActive = activeLead?.id === lead.id;
                    const isChecked = checkedIds.includes(lead.id);
                    const badge = STAGE_LABELS[lead.status] || {
                      name: `Stage ${lead.status}`,
                      badge: 'bg-slate-200 text-slate-800 dark:bg-slate-800 dark:text-slate-300',
                    };

                    return (
                      <div
                        key={lead.id}
                        className={`px-3.5 py-2.5 flex items-center gap-2.5 transition-colors ${
                          isActive
                            ? 'bg-[#4F7D32]/10 border-l-4 border-l-[#4F7D32]'
                            : 'hover:bg-[var(--bg-main)]/40'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => toggleCheck(lead.id)}
                          className="rounded border-[var(--border-color)] text-[#4F7D32] focus:ring-[#4F7D32] shrink-0 cursor-pointer"
                          title="Include/exclude lead in dialing session"
                        />

                        <button
                          type="button"
                          onClick={() => selectLead(lead.id)}
                          className="flex-1 min-w-0 text-left cursor-pointer"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-[var(--text-primary)] truncate">
                              <span className="text-[var(--text-secondary)] font-sans tabular-nums mr-1.5">
                                #{idx + 1}
                              </span>
                              {lead.customerName}
                            </span>
                            <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold shrink-0 ${badge.badge}`}>
                              {badge.name}
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-2 mt-0.5 text-[11px] text-[var(--text-secondary)] font-sans tabular-nums">
                            <span>{lead.mobile}</span>
                            <span className="truncate">{lead.city || lead.state}</span>
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleRemoveFromToCall(lead.id)}
                          className="p-1 rounded text-[var(--text-secondary)] hover:text-red-500 hover:bg-red-500/10 transition-colors cursor-pointer shrink-0"
                          title="Remove from queue"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* COMPLETED TAB */}
          {activeTab === 'completed' && (
            <div>
              {queue.completed.length > 0 && (
                <div className="px-3.5 py-2.5 border-b border-[var(--border-color)] flex items-center justify-between gap-2 bg-[var(--bg-main)]/20">
                  <span className="text-xs font-semibold text-[var(--text-secondary)] font-sans tabular-nums">
                    {queue.completed.length} lead{queue.completed.length > 1 ? 's' : ''} completed
                  </span>
                  <button
                    type="button"
                    onClick={handleClearCompleted}
                    className="text-[11px] font-semibold text-red-600 dark:text-red-400 hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>Clear Completed</span>
                  </button>
                </div>
              )}

              <div className="max-h-[540px] overflow-y-auto divide-y divide-[var(--border-color)]">
                {queue.completed.length === 0 ? (
                  <div className="p-8 text-center text-xs text-[var(--text-secondary)]">
                    Completed calls will appear here automatically as you save dispositions.
                  </div>
                ) : (
                  queue.completed.map((item: DialerCompletedItem) => (
                    <div
                      key={`${item.lead.id}-${item.completedAt}`}
                      className="px-3.5 py-2.5 flex items-start justify-between gap-2"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#4F7D32] shrink-0" />
                          <span className="text-xs font-bold text-[var(--text-primary)] truncate">
                            {item.lead.customerName}
                          </span>
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-[#4F7D32]/15 text-[#4F7D32] dark:text-[#7bb05c]">
                            {item.outcomeLabel}
                          </span>
                        </div>
                        <p className="text-[11px] text-[var(--text-secondary)] mt-0.5 truncate">
                          {item.lead.mobile} • {item.remark}
                        </p>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleRequeue(item.lead.id)}
                          className="p-1.5 rounded border border-[var(--border-color)] hover:bg-[var(--bg-main)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                          title="Move back to To Call queue"
                        >
                          <RotateCcw className="w-3 h-3" />
                        </button>
                        <Link
                          href={`/leads/${item.lead.id}`}
                          className="p-1.5 rounded border border-[var(--border-color)] hover:bg-[var(--bg-main)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                          title="Open lead profile"
                        >
                          <ExternalLink className="w-3 h-3" />
                        </Link>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* RIGHT COLUMN: Active Lead & 1-Tap Calling */}
        <div className="lg:col-span-7 bg-[var(--bg-card)] border border-[var(--border-color)] rounded-xl p-5 shadow-sm">
          {!activeLead ? (
            <div className="py-12 text-center space-y-3">
              <div className="w-12 h-12 rounded-full bg-[#4F7D32]/15 text-[#4F7D32] flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h2 className="text-base font-bold text-[var(--text-primary)]">
                {queue.completed.length > 0 ? 'All Queued Calls Completed!' : 'Ready to Start Calling'}
              </h2>
              <p className="text-xs text-[var(--text-secondary)] max-w-md mx-auto">
                {queue.completed.length > 0
                  ? `You completed ${queue.completed.length} call${queue.completed.length > 1 ? 's' : ''} in this queue. Go to Leads Pipeline to fill more leads whenever ready.`
                  : 'Select leads from Leads Pipeline using checkboxes and click "Send to Dialer" to load your personal queue.'}
              </p>
              <Link
                href="/leads"
                className="inline-flex items-center gap-1.5 py-2.5 px-4 rounded-lg bg-[#4F7D32] hover:bg-[#436A2B] text-white text-xs font-bold transition-colors"
              >
                <span>Go to Leads Pipeline</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Lead Header Card */}
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-4 border-b border-[var(--border-color)]">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-lg font-bold text-[var(--text-primary)]">
                      {activeLead.customerName}
                    </h2>
                    <span className="text-xs font-semibold text-[var(--text-secondary)] font-sans tabular-nums">
                      ({activeLead.leadCode})
                    </span>
                    {stageInfo && (
                      <span className={`px-2 py-0.5 rounded text-[11px] font-bold ${stageInfo.badge}`}>
                        {stageInfo.name}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-3 mt-1.5 text-xs text-[var(--text-secondary)]">
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5" />
                      {[activeLead.city, activeLead.division, activeLead.state].filter(Boolean).join(', ')}
                    </span>
                    <span className="flex items-center gap-1">
                      <Zap className="w-3.5 h-3.5" />
                      {activeLead.connectionType}
                      {activeLead.sanctionedLoadKw ? ` • ${activeLead.sanctionedLoadKw} kW` : ''}
                    </span>
                  </div>
                </div>

                <Link
                  href={`/leads/${activeLead.id}`}
                  target="_blank"
                  className="py-1.5 px-3 rounded-lg border border-[var(--border-color)] hover:bg-[var(--bg-main)] text-xs font-semibold text-[var(--text-primary)] flex items-center gap-1.5 shrink-0"
                >
                  <span>Full Lead</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </Link>
              </div>

              {/* Previous Remark */}
              {activeLead.lastRemark && (
                <div className="p-3 rounded-lg bg-[var(--bg-main)]/50 border border-[var(--border-color)] flex items-start gap-2">
                  <MessageSquare className="w-4 h-4 text-[var(--text-secondary)] shrink-0 mt-0.5" />
                  <div className="text-xs">
                    <span className="font-bold text-[var(--text-primary)]">Last Remark: </span>
                    <span className="text-[var(--text-secondary)]">{activeLead.lastRemark}</span>
                  </div>
                </div>
              )}

              {/* 1-Tap Call Bar */}
              <div className="p-4 rounded-xl bg-[var(--bg-main)]/40 border border-[var(--border-color)] flex flex-wrap items-center gap-3">
                <a
                  href={`tel:${activeLead.mobile}`}
                  className="py-2.5 px-5 rounded-lg bg-[#4F7D32] hover:bg-[#436A2B] text-white font-bold text-sm flex items-center gap-2 shadow-sm transition-colors font-sans tabular-nums"
                >
                  <Phone className="w-4 h-4" />
                  <span>Call {activeLead.mobile}</span>
                </a>

                {activeLead.mobileAlt && (
                  <a
                    href={`tel:${activeLead.mobileAlt}`}
                    className="py-2.5 px-3.5 rounded-lg border border-[var(--border-color)] bg-[var(--bg-card)] hover:bg-[var(--bg-main)] text-xs font-bold text-[var(--text-primary)] font-sans tabular-nums flex items-center gap-1.5"
                  >
                    <Phone className="w-3.5 h-3.5 text-[#4F7D32]" />
                    <span>Alt: {activeLead.mobileAlt}</span>
                  </a>
                )}
              </div>

              {/* Disposition Buttons */}
              <div className="space-y-2">
                <label className="block text-xs font-bold text-[var(--text-primary)]">
                  Call Outcome (1-Tap Mark)
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {OUTCOMES.map((o) => {
                    const isSelected = selectedOutcome === o.status;
                    return (
                      <button
                        key={o.status}
                        type="button"
                        onClick={() => {
                          setSelectedOutcome(o.status);
                          setErrorMsg(null);
                        }}
                        className={`py-2 px-3 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-[#4F7D32] text-white border-[#4F7D32] shadow-sm'
                            : 'bg-[var(--bg-main)]/40 text-[var(--text-primary)] border-[var(--border-color)] hover:border-[#4F7D32]/60'
                        }`}
                      >
                        {o.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Follow-Up / Call Later Fields */}
              {needsFollowup && (
                <div className="p-3.5 rounded-lg border border-[var(--border-color)] bg-[var(--bg-main)]/30 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-[var(--text-secondary)] mb-1">
                      Lead Temperature
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      {(['warm', 'hot'] as const).map((temp) => (
                        <button
                          key={temp}
                          type="button"
                          onClick={() => setSubStatus(temp)}
                          className={`py-1.5 px-3 rounded-lg text-xs font-bold border capitalize cursor-pointer ${
                            subStatus === temp
                              ? 'bg-[#4F7D32] text-white border-[#4F7D32]'
                              : 'bg-[var(--bg-card)] text-[var(--text-primary)] border-[var(--border-color)]'
                          }`}
                        >
                          {temp}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-[var(--text-secondary)] mb-1">
                      Next Follow-Up Date & Time
                    </label>
                    <input
                      type="datetime-local"
                      value={followupAt}
                      onChange={(e) => setFollowupAt(e.target.value)}
                      className="w-full py-1.5 px-2.5 rounded-lg border border-[var(--border-color)] bg-[var(--bg-card)] text-xs text-[var(--text-primary)] font-sans tabular-nums"
                    />
                  </div>
                </div>
              )}

              {/* Remark Input */}
              <div>
                <label className="block text-xs font-bold text-[var(--text-primary)] mb-1">
                  Call Remark <span className="font-normal text-[var(--text-secondary)]">(optional — auto-fills default if empty)</span>
                </label>
                <textarea
                  rows={2}
                  value={remark}
                  onChange={(e) => setRemark(e.target.value)}
                  placeholder="Write what happened on the call..."
                  className="w-full p-2.5 rounded-lg border border-[var(--border-color)] bg-[var(--bg-main)]/30 text-xs text-[var(--text-primary)] focus:outline-none focus:ring-1 focus:ring-[#4F7D32]"
                />
              </div>

              {errorMsg && (
                <div className="p-2.5 rounded-lg bg-red-500/10 border border-red-500/30 text-xs font-semibold text-red-600 dark:text-red-400 flex items-center gap-2">
                  <PhoneOff className="w-4 h-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {/* Bottom Action Buttons */}
              <div className="flex items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleSkip}
                  disabled={queue.toCall.length <= 1 || saving}
                  className="py-2.5 px-4 rounded-lg border border-[var(--border-color)] bg-[var(--bg-card)] hover:bg-[var(--bg-main)] text-xs font-bold text-[var(--text-primary)] flex items-center gap-1.5 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                >
                  <SkipForward className="w-3.5 h-3.5" />
                  <span>Skip for Now</span>
                </button>

                <button
                  type="button"
                  onClick={handleSaveAndNext}
                  disabled={selectedOutcome === null || saving}
                  className="py-2.5 px-5 rounded-lg bg-[#4F7D32] hover:bg-[#436A2B] text-white text-xs font-bold flex items-center gap-2 shadow-sm disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                >
                  {saving ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4" />
                  )}
                  <span>Save & Next</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
