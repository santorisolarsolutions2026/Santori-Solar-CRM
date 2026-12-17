'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import { Sun, ArrowLeft, Loader2, Sparkles, AlertCircle, ChevronDown } from 'lucide-react';
import Link from 'next/link';

const LEAD_SOURCE_OPTIONS = [
  { value: 'meta', label: 'Meta' },
  { value: 'discom', label: 'Discom' },
  { value: 'offline_campaign', label: 'Offline Campaign' },
  { value: 'inbound', label: 'Inbound' },
  { value: 'whatsapp', label: 'WhatsApp' },
  { value: 'cold_call', label: 'Cold Call' },
];

const CONNECTION_TYPE_OPTIONS = [
  { value: 'residential', label: 'Residential' },
  { value: 'commercial', label: 'Commercial' },
  { value: 'industrial', label: 'Industrial' },
];

function CustomSelect({
  value,
  onChange,
  options,
}: {
  value: string;
  onChange: (val: string) => void;
  options: { value: string; label: string }[];
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (ref.current && !ref.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    if (open) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [open]);

  const selected = options.find((o) => o.value === value) || options[0];

  return (
    <div className="relative w-full" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="lead-field w-full px-3 py-2 bg-[var(--bg-main)] border border-black dark:border-[var(--border-color)] rounded-lg text-[var(--text-primary)] text-xs focus:border-[#4F7D32] focus:outline-none flex items-center justify-between text-left cursor-pointer"
      >
        <span className="truncate">{selected?.label}</span>
        <ChevronDown className={`w-3.5 h-3.5 text-black dark:text-white transition-transform duration-150 ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="absolute z-50 mt-1 w-full bg-white dark:bg-[#0D1117] border border-black dark:border-[var(--border-color)] rounded-lg shadow-xl overflow-hidden py-1 max-h-60 overflow-y-auto">
          {options.map((opt) => {
            const isSelected = opt.value === value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={`w-full px-3 py-2 text-left text-xs transition-colors cursor-pointer select-none hover:bg-[#B8CFB3] hover:text-black dark:hover:bg-slate-800 dark:hover:text-white ${
                  isSelected
                    ? 'font-bold text-black dark:text-white'
                    : 'font-normal text-black dark:text-gray-300'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function NewLeadPage() {
  const { user, hasPermission } = useAuth();
  const router = useRouter();

  const [form, setForm] = useState({
    customerName: '',
    mobile: '',
    mobileAlt: '',
    connectionType: 'residential',
    sanctionedLoadKw: '',
    address: '',
    pinCode: '',
    city: '',
    division: '',
    state: '',
    leadSource: 'meta',
    assignedManagerId: '',
    assignedTlId: '',
    assignedConsultantId: '',
    notes: '',
    discomName: '',
    connectionNumber: '',
  });

  const [loading, setLoading] = useState(false);
  const [checkingDuplicate, setCheckingDuplicate] = useState(false);
  const [duplicateWarning, setDuplicateWarning] = useState('');
  const [showOverride, setShowOverride] = useState(false);
  const [overrideDuplicate, setOverrideDuplicate] = useState(false);
  const [isDataLoaded, setIsDataLoaded] = useState(false);
  const [employees, setEmployees] = useState<any[]>([]);
  const [selectedAssigneeId, setSelectedAssigneeId] = useState('');

  const canAddLead = hasPermission('sales:lead_add') || hasPermission('leads:create');

  useEffect(() => {
    if (user && !canAddLead) {
      router.push('/leads');
    }
  }, [user, canAddLead, router]);

  useEffect(() => {
    const val = form.assignedConsultantId || form.assignedTlId || form.assignedManagerId;
    if (val) {
      setSelectedAssigneeId(val);
    }
  }, [form.assignedConsultantId, form.assignedTlId, form.assignedManagerId]);

  const handleSelectAssignee = (userIdStr: string) => {
    setSelectedAssigneeId(userIdStr);
    if (!userIdStr) {
      setForm((prev) => ({
        ...prev,
        assignedManagerId: '',
        assignedTlId: '',
        assignedConsultantId: '',
      }));
      return;
    }

    const userId = parseInt(userIdStr, 10);
    const targetUser = employees.find(u => u.id === userId);
    if (!targetUser) return;

    const level = targetUser.designation?.level ?? 6;
    if (level <= 3) {
      setForm((prev) => ({
        ...prev,
        assignedManagerId: userIdStr,
        assignedTlId: '',
        assignedConsultantId: '',
      }));
    } else if (level === 4) {
      setForm((prev) => ({
        ...prev,
        assignedManagerId: '',
        assignedTlId: userIdStr,
        assignedConsultantId: '',
      }));
    } else {
      setForm((prev) => ({
        ...prev,
        assignedManagerId: '',
        assignedTlId: '',
        assignedConsultantId: userIdStr,
      }));
    }
  };

  // Filter Sales & Marketing department users (and admin)
  const isSalesOrAdmin = (emp: any) => {
    const deptName = emp.department?.name || '';
    const isSales = deptName === 'Sales' || deptName === 'Sales & Marketing';
    const isAdmin = emp.role === 'admin' || emp.designation?.name === 'Admin';
    return isSales || isAdmin;
  };

  const managers = employees.filter((emp) => {
    if (!isSalesOrAdmin(emp)) return false;
    const desName = emp.designation?.name || '';
    const roleLower = emp.role.toLowerCase();
    return desName.includes('Manager') || desName.includes('Head') || desName.includes('Admin') || roleLower === 'admin';
  });

  const tls = employees.filter((emp) => {
    if (!isSalesOrAdmin(emp)) return false;
    const desName = emp.designation?.name || '';
    const roleLower = emp.role.toLowerCase();
    return desName.includes('TL') || desName.includes('Team Leader') || desName.includes('Manager') || desName.includes('Head') || desName.includes('Admin') || roleLower === 'admin';
  });

  const consultants = employees.filter((emp) => {
    if (!isSalesOrAdmin(emp)) return false;
    const desName = emp.designation?.name || '';
    const roleLower = emp.role.toLowerCase();
    return desName.includes('Consultant') || desName.includes('TL') || desName.includes('Team Leader') || desName.includes('Manager') || desName.includes('Head') || desName.includes('Admin') || roleLower === 'admin';
  });

  // Load draft from localStorage on mount
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const savedDraft = localStorage.getItem('solar_crm_new_lead_draft');
      if (savedDraft) {
        try {
          const parsed = JSON.parse(savedDraft);
          setForm((prev) => ({
            ...prev,
            ...parsed,
          }));
        } catch (e) {
          console.error('Error parsing lead draft:', e);
        }
      }
      setIsDataLoaded(true);
    }
  }, []);

  // Save form changes to localStorage
  useEffect(() => {
    if (isDataLoaded && typeof window !== 'undefined') {
      localStorage.setItem('solar_crm_new_lead_draft', JSON.stringify(form));
    }
  }, [form, isDataLoaded]);

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const res = await fetch('/api/v1/users');
        const data = await res.json();
        if (data.success) {
          const activeEmployees = data.data.filter((u: any) => u.isActive);
          setEmployees(activeEmployees);
        }
      } catch (err) {
        console.error(err);
      }
    };
    if (user) fetchUsers();
  }, [user]);

  // Inline Duplicate Check on phone entry (debounced or blur)
  const handlePhoneBlur = async () => {
    const cleanPhone = form.mobile.replace(/[\s-]/g, '');
    if (cleanPhone.length !== 10) {
      setDuplicateWarning('');
      setShowOverride(false);
      return;
    }

    setCheckingDuplicate(true);
    setDuplicateWarning('');
    setShowOverride(false);

    try {
      // Query database if lead with phone number exists
      const res = await fetch(`/api/v1/leads?search=${cleanPhone}`);
      const data = await res.json();
      if (data.success && data.data?.leads.length > 0) {
        const existing = data.data.leads[0];
        const assignedName = existing.consultant?.name || 'Unassigned';
        setDuplicateWarning(
          `A lead with this number already exists. Lead ID: #${existing.leadCode} — assigned to ${assignedName}.`
        );
        if (hasPermission('leads:edit') || user?.role === 'admin') {
          setShowOverride(true);
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setCheckingDuplicate(false);
    }
  };

  // Auto pincode loader
  const handlePincodeChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const pin = e.target.value;
    setForm({ ...form, pinCode: pin });

    if (pin.length === 6 && /^\d+$/.test(pin)) {
      try {
        // Fetch city/state from postoffices API (or mock for speed)
        const res = await fetch(`https://api.postalpincode.in/pincode/${pin}`);
        const contentType = res.headers.get('content-type');
        if (res.ok && contentType && contentType.includes('application/json')) {
          const data = await res.json();
          if (data && data[0]?.Status === 'Success') {
            const postOffice = data[0].PostOffice[0];
            setForm((prev) => ({
              ...prev,
              pinCode: pin,
              city: postOffice.District,
              state: postOffice.State,
            }));
          }
        }
      } catch (err) {
        console.error('Pincode fetch error:', err);
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (duplicateWarning && !overrideDuplicate) {
      alert('Cannot create duplicate lead. Check warning.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/v1/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          overrideDuplicate,
        }),
      });

      const data = await res.json();
      if (data.success && data.data) {
        if (typeof window !== 'undefined') {
          localStorage.removeItem('solar_crm_new_lead_draft');
        }
        alert('Lead added successfully!');
        router.push(`/leads/${data.data.id}`);
      } else {
        alert(data.message || 'Failed to create lead.');
      }
    } catch (err) {
      console.error(err);
      alert('Internal server error.');
    } finally {
      setLoading(false);
    }
  };

  if (user && !canAddLead) {
    return (
      <div className="p-8 text-center bg-[var(--bg-card)] border border-[var(--border-color)] rounded-xl space-y-4 max-w-lg mx-auto mt-12">
        <AlertCircle className="w-12 h-12 text-red-500 mx-auto" />
        <h2 className="text-lg font-bold text-white">Access Restricted</h2>
        <p className="text-xs text-emerald-400">
          You do not have custom access permission to add new leads to the pipeline.
        </p>
        <Link
          href="/leads"
          className="inline-block py-2 px-4 bg-emerald-800 hovering-emerald-500 text-white rounded-lg font-semibold text-xs transition-all"
        >
          Return to Leads Pipeline
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-4 sm:space-y-6">
      {/* Header back anchor */}
      <div className="flex items-center gap-3">
        <Link
          href="/leads"
          style={{ backgroundColor: '#4F7D32', color: '#FFFFFF' }}
          className="p-2 rounded-lg border border-[#4F7D32] hover:brightness-95 transition-all focus:outline-none flex items-center justify-center cursor-pointer shrink-0"
        >
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] mb-0.5 sm:mb-1">
            <Link href="/leads" className="hover:text-[#4F7D32] transition-colors">Leads</Link>
            <span>/</span>
            <span className="text-[var(--text-secondary)]">Create Lead</span>
          </div>
          <h1 className="text-base sm:text-xl font-bold text-white tracking-wide truncate">Create New Sales Lead</h1>
          <p className="text-[11px] sm:text-xs mt-0.5 sm:mt-1" style={{ color: '#4F7D32' }}>Form A: Add Lead details and assign team pool.</p>
        </div>
      </div>

      {/* Scoped style for lead form fields outline & dark headings in light mode */}
      <style>{`
        .light .lead-field {
          border-color: #000000 !important;
        }
        .light form label,
        .light form h3 {
          color: #000000 !important;
          font-weight: 700 !important;
        }
        .light select {
          accent-color: #B8CFB3 !important;
        }
        .light select option:checked,
        .light select option:hover,
        .light select option:focus,
        .light select option:active {
          background-color: #B8CFB3 !important;
          background: #B8CFB3 linear-gradient(0deg, #B8CFB3 0%, #B8CFB3 100%) !important;
          color: #000000 !important;
          box-shadow: 0 0 10px 100px #B8CFB3 inset !important;
        }
      `}</style>

      {/* Main card */}
      <div className="bg-[var(--bg-card)] border border-[var(--border-color)] rounded-xl p-3.5 sm:p-6 shadow-xl relative overflow-hidden">
        <form onSubmit={handleSubmit} className="space-y-3.5 sm:space-y-6 relative">
          {/* Customer name and phone */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 sm:gap-4">
            <div>
              <label className="block text-[11px] sm:text-xs font-bold uppercase tracking-wider text-black dark:text-[#4F7D32] mb-1 sm:mb-2">
                Customer Full Name *
              </label>
              <input
                type="text"
                required
                value={form.customerName}
                onChange={(e) => setForm({ ...form, customerName: e.target.value })}
                placeholder="e.g. Rajesh Singhania"
                className="lead-field block w-full px-3 py-2 bg-[var(--bg-main)] border border-black dark:border-[var(--border-color)] rounded-lg text-white text-xs focus:border-[#4F7D32] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] sm:text-xs font-bold uppercase tracking-wider text-black dark:text-[#4F7D32] mb-1 sm:mb-2">
                Mobile Number *
              </label>
              <div className="relative">
                <input
                  type="text"
                  required
                  value={form.mobile}
                  onChange={(e) => setForm({ ...form, mobile: e.target.value })}
                  onBlur={handlePhoneBlur}
                  placeholder="10-digit number"
                  className="lead-field block w-full px-3 py-2 bg-[var(--bg-main)] border border-black dark:border-[var(--border-color)] rounded-lg text-white text-xs focus:border-[#4F7D32] focus:outline-none font-mono"
                />
                {checkingDuplicate && (
                  <span className="absolute right-3 top-2.5">
                    <Loader2 className="w-4 h-4 animate-spin" style={{ color: '#4F7D32' }} />
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Duplicate warnings alerts */}
          {duplicateWarning && (
            <div className="p-4 bg-red-50 dark:bg-red-950/40 border border-red-300 dark:border-[#4F7D32] rounded-lg text-red-800 dark:text-red-200 text-xs flex flex-col gap-2.5">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0" />
                <span className="font-semibold">{duplicateWarning}</span>
              </div>
              {showOverride && (
                <label className="flex items-center gap-2 mt-1 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={overrideDuplicate}
                    onChange={(e) => setOverrideDuplicate(e.target.checked)}
                    className="lead-field w-3.5 h-3.5 bg-white dark:bg-[var(--bg-main)] border border-black dark:border-[var(--border-color)] text-red-600 focus:ring-0 rounded"
                  />
                  <span className="font-bold text-[11px] text-red-900 dark:text-red-300">
                    Admin Override: Create this duplicate lead anyway.
                  </span>
                </label>
              )}
            </div>
          )}

          {/* Alternate Mobile and Source */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 sm:gap-4">
            <div>
              <label className="block text-[11px] sm:text-xs font-bold uppercase tracking-wider text-black dark:text-[var(--text-secondary)] mb-1 sm:mb-2">
                Alternate Mobile
              </label>
              <input
                type="text"
                value={form.mobileAlt}
                onChange={(e) => setForm({ ...form, mobileAlt: e.target.value })}
                placeholder="Alternate phone"
                className="lead-field block w-full px-3 py-2 bg-[var(--bg-main)] border border-black dark:border-[var(--border-color)] rounded-lg text-white text-xs focus:border-[#4F7D32] focus:outline-none font-mono"
              />
            </div>
            <div>
              <label className="block text-[11px] sm:text-xs font-bold uppercase tracking-wider text-black dark:text-[var(--text-secondary)] mb-1 sm:mb-2">
                Lead Source
              </label>
              <CustomSelect
                value={form.leadSource}
                onChange={(val) => setForm({ ...form, leadSource: val })}
                options={LEAD_SOURCE_OPTIONS}
              />
            </div>
          </div>

          {/* Connection and Load */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 sm:gap-4">
            <div>
              <label className="block text-[11px] sm:text-xs font-bold uppercase tracking-wider text-black dark:text-[var(--text-secondary)] mb-1 sm:mb-2">
                Connection Type
              </label>
              <CustomSelect
                value={form.connectionType}
                onChange={(val) => setForm({ ...form, connectionType: val })}
                options={CONNECTION_TYPE_OPTIONS}
              />
            </div>
            <div>
              <label className="block text-[11px] sm:text-xs font-bold uppercase tracking-wider text-black dark:text-[var(--text-secondary)] mb-1 sm:mb-2">
                Sanctioned Load (kW)
              </label>
              <input
                type="number"
                step="0.1"
                value={form.sanctionedLoadKw}
                onChange={(e) => setForm({ ...form, sanctionedLoadKw: e.target.value })}
                placeholder="kW from electricity bill"
                className="lead-field block w-full px-3 py-2 bg-[var(--bg-main)] border border-black dark:border-[var(--border-color)] rounded-lg text-white text-xs focus:border-[#4F7D32] focus:outline-none"
              />
            </div>
          </div>

          {/* DisCom Name and Connection Number */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 sm:gap-4">
            <div>
              <label className="block text-[11px] sm:text-xs font-bold uppercase tracking-wider text-black dark:text-[var(--text-secondary)] mb-1 sm:mb-2">
                DisCom Name
              </label>
              <input
                type="text"
                value={form.discomName}
                onChange={(e) => setForm({ ...form, discomName: e.target.value })}
                placeholder="e.g. UPPCL"
                className="lead-field block w-full px-3 py-2 bg-[var(--bg-main)] border border-black dark:border-[var(--border-color)] rounded-lg text-white text-xs focus:border-[#4F7D32] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] sm:text-xs font-bold uppercase tracking-wider text-black dark:text-[var(--text-secondary)] mb-1 sm:mb-2">
                Account ID / Connection No / Consumer No
              </label>
              <input
                type="text"
                value={form.connectionNumber}
                onChange={(e) => setForm({ ...form, connectionNumber: e.target.value })}
                placeholder="e.g. 7419012345 / CA Number"
                className="lead-field block w-full px-3 py-2 bg-[var(--bg-main)] border border-black dark:border-[var(--border-color)] rounded-lg text-white text-xs focus:border-[#4F7D32] focus:outline-none font-mono"
              />
            </div>
          </div>

          {/* Address details */}
          <div className="space-y-3 sm:space-y-4 border-t border-[var(--border-color)]/80 pt-4 sm:pt-6">
            <h3 className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-black dark:text-[var(--text-primary)]">Site Location Details</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5 sm:gap-4">
              <div className="col-span-2 md:col-span-4">
                <label className="block text-[11px] sm:text-xs font-bold uppercase tracking-wider text-black dark:text-[var(--text-secondary)] mb-1 sm:mb-2">
                  Full Street Address
                </label>
                <textarea
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  placeholder="House number, flat, apartment, street address details..."
                  className="lead-field block w-full px-3 py-2 bg-[var(--bg-main)] border border-black dark:border-[var(--border-color)] rounded-lg text-white text-xs h-14 sm:h-16 focus:border-[#4F7D32] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] sm:text-xs font-bold uppercase tracking-wider text-black dark:text-[var(--text-secondary)] mb-1 sm:mb-2">
                  Pincode
                </label>
                <input
                  type="text"
                  value={form.pinCode}
                  onChange={handlePincodeChange}
                  placeholder="6-digit pincode"
                  className="lead-field block w-full px-3 py-2 bg-[var(--bg-main)] border border-black dark:border-[var(--border-color)] rounded-lg text-white text-xs focus:border-[#4F7D32] focus:outline-none font-mono"
                />
              </div>
              <div>
                <label className="block text-[11px] sm:text-xs font-bold uppercase tracking-wider text-black dark:text-[var(--text-secondary)] mb-1 sm:mb-2">
                  City
                </label>
                <input
                  type="text"
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                  placeholder="e.g. Varanasi"
                  className="lead-field block w-full px-3 py-2 bg-[var(--bg-main)] border border-black dark:border-[var(--border-color)] rounded-lg text-white text-xs focus:border-[#4F7D32] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] sm:text-xs font-bold uppercase tracking-wider text-black dark:text-[var(--text-secondary)] mb-1 sm:mb-2">
                  Division / Area
                </label>
                <input
                  type="text"
                  value={form.division}
                  onChange={(e) => setForm({ ...form, division: e.target.value })}
                  placeholder="e.g. Bhelupur, Sigra, Naini"
                  className="lead-field block w-full px-3 py-2 bg-[var(--bg-main)] border border-black dark:border-[var(--border-color)] rounded-lg text-white text-xs focus:border-[#4F7D32] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] sm:text-xs font-bold uppercase tracking-wider text-black dark:text-[var(--text-secondary)] mb-1 sm:mb-2">
                  State
                </label>
                <input
                  type="text"
                  value={form.state}
                  onChange={(e) => setForm({ ...form, state: e.target.value })}
                  placeholder="e.g. Uttar Pradesh"
                  className="lead-field block w-full px-3 py-2 bg-[var(--bg-main)] border border-black dark:border-[var(--border-color)] rounded-lg text-white text-xs focus:border-[#4F7D32] focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Initial remark */}
          <div>
            <label className="block text-[11px] sm:text-xs font-bold uppercase tracking-wider text-black dark:text-[var(--text-secondary)] mb-1 sm:mb-2">
              Initial Remarks / Caller Notes
            </label>
            <textarea
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Initial details about client requirements..."
              className="lead-field block w-full px-3 py-2 bg-[var(--bg-main)] border border-black dark:border-[var(--border-color)] rounded-lg text-white text-xs h-16 sm:h-20 focus:border-[#4F7D32] focus:outline-none"
            />
          </div>

          {/* Submit */}
          <div className="flex gap-2.5 sm:gap-4 pt-3 sm:pt-4 border-t border-[var(--border-color)]/80">
            <button
              type="submit"
              disabled={loading}
              style={{ backgroundColor: '#4F7D32', color: '#FFFFFF' }}
              className="py-2.5 px-4 sm:py-3 sm:px-6 hover:brightness-95 text-white rounded-lg font-bold text-xs shadow-lg disabled:opacity-50 flex items-center gap-2 cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" style={{ color: '#ffffff' }} />
                  <span>Creating Lead Opportunity...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" style={{ color: '#ffffff' }} />
                  <span>Register Lead Opportunity</span>
                </>
              )}
            </button>
            <Link
              href="/leads"
              className="py-2.5 px-4 sm:py-3 sm:px-6 bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-secondary)] rounded-lg font-bold text-xs hover:text-white flex items-center justify-center transition-all"
            >
              Cancel
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}
