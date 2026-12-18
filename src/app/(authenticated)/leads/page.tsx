'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { useAuth } from '@/context/AuthContext';
import {
  Layers,
  Search,
  Filter,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Eye,
  Edit2,
  Trash2,
  AlertCircle,
  Plus,
  Upload,
  X,
  Check,
  UserCheck,
  Users,
  Loader2,
  SlidersHorizontal,
  Calendar,
  MapPin,
  Sparkles,
  Tag,
  Zap,
  Star,
  ExternalLink,
  Truck,
  RotateCcw,
  Lock,
  Settings,
  Download,
  Phone,
  MoreVertical,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import UserSelect from '@/components/UserSelect';
import CustomSelect from '@/components/CustomSelect';
import { LeadTrackingTimeline } from '@/components/LeadTrackingTimeline';
import { getLeadAssignedDisplay } from '@/lib/permissions';
import ConfirmationModal from '@/components/ConfirmationModal';
import AdvancedQueryBuilder, { Group } from '@/components/AdvancedQueryBuilder';
import { canAccessPowerDialer } from '@/lib/dialerQueue';

interface Lead {
  id: number;
  leadCode: string;
  customerName: string;
  starredBy?: { priority: 'high' | 'medium' | 'low'; reason?: string | null }[];
  mobile: string;
  mobileAlt: string | null;
  connectionType: string;
  city: string;
  division?: string | null;
  state: string;
  status: number;
  statusSub: string | null;
  leadSource: string | null;
  createdAt: string;
  updatedAt: string;
  isUnreachable: boolean;
  isActive: boolean;
  otherData?: string | null;
  connectionNumber?: string | null;
  consultant: { id: number; name: string } | null;
  tl: { id: number; name: string } | null;
  manager: { id: number; name: string } | null;
  order?: {
    id: number;
    status: string;
    rejectionReason?: string | null;
    deliveryDate?: string | null;
    isDelivered?: boolean;
    installationDate?: string | null;
    isInstalled?: boolean;
    isMeterInstalled?: boolean;
    isCommissioned?: boolean;
    isSubsidyApplied?: boolean;
    subsidyApplicable?: boolean;
    installationImages?: { id: number; status: string }[];
  } | null;
}

const STAGE_BADGES: Record<string | number, { name: string; class: string }> = {
  0: { name: 'Uninitiated', class: 'bg-stone-200 text-stone-800 dark:bg-stone-900/80 dark:text-stone-300 font-extrabold' },
  1: { name: 'Fresh Lead', class: 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950/70 dark:text-emerald-300 font-extrabold' },
  2: { name: 'DNP', class: 'bg-slate-200 text-slate-800 dark:bg-slate-900/80 dark:text-slate-300 font-extrabold' },
  3: { name: 'Follow Up', class: 'bg-teal-100 text-teal-900 dark:bg-teal-950/70 dark:text-teal-300 font-extrabold' },
  4: { name: 'Not Interested', class: 'bg-red-100 text-red-900 dark:bg-red-950/70 dark:text-red-300 font-extrabold' },
  5: { name: 'Call Later', class: 'bg-purple-100 text-purple-900 dark:bg-purple-950/70 dark:text-purple-300 font-extrabold' },
  6: { name: 'Already Installed', class: 'bg-slate-200 text-slate-800 dark:bg-slate-900/80 dark:text-slate-400 font-extrabold' },
  7: { name: 'Decision Pending', class: 'bg-purple-100 text-purple-900 dark:bg-purple-950/70 dark:text-purple-300 font-extrabold' },
  8: { name: 'Meeting Booked', class: 'bg-teal-100 text-teal-900 dark:bg-teal-950/70 dark:text-teal-300 font-extrabold' },
  9: { name: 'Meeting Done', class: 'bg-cyan-100 text-cyan-900 dark:bg-cyan-950/70 dark:text-cyan-300 font-extrabold' },
  10: { name: 'Disconnected', class: 'bg-slate-200 text-slate-800 dark:bg-slate-900/80 dark:text-slate-300 font-extrabold' },
  11: { name: 'Switch Off', class: 'bg-slate-200 text-slate-800 dark:bg-slate-900/80 dark:text-slate-300 font-extrabold' },
  12: { name: 'Can\'t Fit Solar', class: 'bg-stone-200 text-stone-800 dark:bg-stone-900/80 dark:text-stone-300 font-extrabold' },
  13: { name: 'Sale Done', class: 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950/70 dark:text-emerald-300 font-extrabold' },
  14: { name: 'Meeting Cancelled', class: 'bg-red-100 text-red-900 dark:bg-red-950/70 dark:text-red-300 font-extrabold' },
  16: { name: 'Prospect', class: 'bg-sky-100 text-sky-900 dark:bg-sky-950/70 dark:text-sky-300 font-extrabold' },
  'order_punched': { name: 'Order Punched', class: 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950/70 dark:text-emerald-300 font-extrabold' },
  'awaiting_verification': { name: 'Awaiting Verification', class: 'bg-amber-100 text-amber-900 dark:bg-amber-950/70 dark:text-amber-300 font-extrabold' },
  'finance_verified': { name: 'Finance Verified', class: 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950/70 dark:text-emerald-300 font-extrabold' },
  'delivery_scheduled': { name: 'Delivery Scheduled', class: 'bg-blue-100 text-blue-900 dark:bg-blue-950/70 dark:text-blue-300 font-extrabold' },
  'delivered': { name: 'Materials Delivered', class: 'bg-indigo-100 text-indigo-900 dark:bg-indigo-950/70 dark:text-indigo-300 font-extrabold' },
  'installation_scheduled': { name: 'Installation Scheduled', class: 'bg-cyan-100 text-cyan-900 dark:bg-cyan-950/70 dark:text-cyan-300 font-extrabold' },
  'installed': { name: 'Solar Installed', class: 'bg-teal-100 text-teal-900 dark:bg-teal-950/70 dark:text-teal-300 font-extrabold' },
  'meter_installed': { name: 'Net Meter Installed', class: 'bg-yellow-100 text-yellow-900 dark:bg-yellow-950/70 dark:text-yellow-300 font-extrabold' },
  'commissioned': { name: 'Plant Commissioned', class: 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950/70 dark:text-emerald-300 font-extrabold' },
  'subsidy_applied': { name: 'Subsidy Applied', class: 'bg-purple-100 text-purple-900 dark:bg-purple-950/70 dark:text-purple-300 font-extrabold' },
};

function getLeadEffectiveStage(lead: Lead): { key: string; name: string; class: string } {
  if (lead.status === 13 && lead.order) {
    if (lead.order.status === 'draft' && lead.order.rejectionReason) {
      return { key: 'rejected', name: 'Order Rejected ⚠️', class: 'bg-rose-100 text-rose-900 dark:bg-rose-950/70 dark:text-rose-300 font-extrabold' };
    }
    if (lead.order.isSubsidyApplied) {
      return { key: 'subsidy_applied', name: 'Subsidy Applied', class: STAGE_BADGES['subsidy_applied']?.class || 'bg-purple-100 text-purple-900 dark:bg-purple-950/70 dark:text-purple-300 font-extrabold' };
    }
    if (lead.order.isCommissioned) {
      return { key: 'commissioned', name: 'Plant Commissioned', class: STAGE_BADGES['commissioned']?.class || 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950/70 dark:text-emerald-300 font-extrabold' };
    }
    if (lead.order.isMeterInstalled) {
      return { key: 'meter_installed', name: 'Net Meter Installed', class: STAGE_BADGES['meter_installed']?.class || 'bg-yellow-100 text-yellow-900 dark:bg-yellow-950/70 dark:text-yellow-300 font-extrabold' };
    }
    if (lead.order.isInstalled) {
      return { key: 'installed', name: 'Solar Installed', class: STAGE_BADGES['installed']?.class || 'bg-teal-100 text-teal-900 dark:bg-teal-950/70 dark:text-teal-300 font-extrabold' };
    }
    if (lead.order.installationDate && !lead.order.isInstalled) {
      return { key: 'installation_scheduled', name: 'Installation Scheduled', class: STAGE_BADGES['installation_scheduled']?.class || 'bg-cyan-100 text-cyan-900 dark:bg-cyan-950/70 dark:text-cyan-300 font-extrabold' };
    }
    if (lead.order.isDelivered) {
      return { key: 'delivered', name: 'Materials Delivered', class: STAGE_BADGES['delivered']?.class || 'bg-indigo-100 text-indigo-900 dark:bg-indigo-950/70 dark:text-indigo-300 font-extrabold' };
    }
    if (lead.order.deliveryDate && !lead.order.isDelivered) {
      return { key: 'delivery_scheduled', name: 'Delivery Scheduled', class: STAGE_BADGES['delivery_scheduled']?.class || 'bg-blue-100 text-blue-900 dark:bg-blue-950/70 dark:text-blue-300 font-extrabold' };
    }
    if (lead.order.status === 'finance_verified') {
      return { key: 'finance_verified', name: 'Finance Verified', class: STAGE_BADGES['finance_verified']?.class || 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950/70 dark:text-emerald-300 font-extrabold' };
    }
    if (lead.order.status === 'submitted') {
      return { key: 'awaiting_verification', name: 'Awaiting Verification', class: STAGE_BADGES['awaiting_verification']?.class || 'bg-amber-100 text-amber-900 dark:bg-amber-950/70 dark:text-amber-300 font-extrabold' };
    }
    return { key: 'order_punched', name: 'Order Punched', class: STAGE_BADGES['order_punched']?.class || 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950/70 dark:text-emerald-300 font-extrabold' };
  }
  return STAGE_BADGES[lead.status] ? { key: String(lead.status), ...STAGE_BADGES[lead.status] } : { key: String(lead.status), name: `Stage ${lead.status}`, class: 'bg-slate-200 text-slate-800 dark:bg-slate-900/80 dark:text-slate-300 font-extrabold' };
}

const CONNECTION_BADGES: Record<string, string> = {
  residential: 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950/70 dark:text-emerald-300 font-extrabold',
  commercial: 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950/70 dark:text-emerald-300 font-extrabold',
  industrial: 'bg-purple-100 text-purple-900 dark:bg-purple-950/70 dark:text-purple-300 font-extrabold',
};

// Client-side CSV Parser function
function parseCSV(text: string): string[][] {
  const lines: string[][] = [];
  let row: string[] = [];
  let inQuotes = false;
  let currentVal = '';

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    const nextChar = text[i + 1];

    if (char === '"') {
      if (inQuotes && nextChar === '"') {
        currentVal += '"';
        i++; // skip next quote
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === ',' && !inQuotes) {
      row.push(currentVal.trim());
      currentVal = '';
    } else if ((char === '\r' || char === '\n') && !inQuotes) {
      row.push(currentVal.trim());
      currentVal = '';
      if (row.length > 0 && row.some(cell => cell !== '')) {
        lines.push(row);
      }
      row = [];
      if (char === '\r' && nextChar === '\n') {
        i++; // skip \n
      }
    } else {
      currentVal += char;
    }
  }
  if (currentVal || row.length > 0) {
    row.push(currentVal.trim());
    if (row.some(cell => cell !== '')) {
      lines.push(row);
    }
  }
  return lines;
}

function CustomMappingSelect({
  value,
  onChange,
  options,
  placeholder = '-- Ignore / Unmapped --',
}: {
  value: string;
  onChange: (val: string) => void;
  options: string[];
  placeholder?: string;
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

  return (
    <div className={`relative w-full ${open ? 'z-30' : 'z-0'}`} ref={ref}>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="w-full px-3 py-2 bg-[var(--bg-main)] border border-black dark:border-[var(--border-color)] rounded-lg text-[var(--text-primary)] text-xs focus:border-[#4F7D32] focus:outline-none flex items-center justify-between text-left cursor-pointer transition-colors shadow-xs"
      >
        <span className="truncate">{value || placeholder}</span>
        <ChevronDown className={`w-3.5 h-3.5 text-black dark:text-white transition-transform duration-150 shrink-0 ml-1.5 ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="absolute z-50 mt-1 w-full bg-white dark:bg-[#0D1117] border border-black dark:border-[var(--border-color)] rounded-lg shadow-xl overflow-hidden py-1 max-h-60 overflow-y-auto">
          <button
            type="button"
            onClick={() => {
              onChange('');
              setOpen(false);
            }}
            className={`w-full px-3 py-2 text-left text-xs transition-colors cursor-pointer select-none hover:bg-[#B8CFB3] hover:text-black dark:hover:bg-[#B8CFB3] dark:hover:text-black ${
              !value
                ? 'font-bold text-black dark:text-white'
                : 'font-normal text-black dark:text-gray-300'
            }`}
          >
            {placeholder}
          </button>
          {options.map((header) => {
            const isSelected = header === value;
            return (
              <button
                key={header}
                type="button"
                onClick={() => {
                  onChange(header);
                  setOpen(false);
                }}
                className={`w-full px-3 py-2 text-left text-xs transition-colors cursor-pointer select-none hover:bg-[#B8CFB3] hover:text-black dark:hover:bg-[#B8CFB3] dark:hover:text-black ${
                  isSelected
                    ? 'font-bold text-black dark:text-white'
                    : 'font-normal text-black dark:text-gray-300'
                }`}
              >
                {header}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function LeadsPage() {
  const router = useRouter();
  const { user, loading: authLoading, hasPermission } = useAuth();
  const isAdmin = user?.role === 'admin' || user?.role === 'director' || user?.role?.startsWith('admin:');

  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="animate-spin rounded-full h-6 w-6 sm:h-8 sm:w-8 border-b-2 border-emerald-500"></div>
      </div>
    );
  }

  if (!hasPermission('leads:view')) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] p-8 text-center bg-[var(--bg-card)] border border-[var(--border-color)] rounded-xl shadow-lg mt-6">
        <div className="w-16 h-16 bg-red-500/10 border border-red-500/20 text-red-500 rounded-full flex items-center justify-center mb-4 animate-pulse">
          <AlertCircle className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold text-white mb-2">Access Denied</h2>
        <p className="text-sm text-[var(--text-secondary)] max-w-md">
          You do not have the required permissions to view the Sales Leads Pipeline. Please contact your administrator if you believe this is in error.
        </p>
      </div>
    );
  }
  
  // State for leads list
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);

  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [consultantFilter, setConsultantFilter] = useState('');
  const [tlFilter, setTlFilter] = useState('');
  const [managerFilter, setManagerFilter] = useState('');
  const [connectionFilter, setConnectionFilter] = useState('');
  const [sourceFilter, setSourceFilter] = useState('');
  const [cityFilter, setCityFilter] = useState('');
  const [divisionFilter, setDivisionFilter] = useState('');
  const [stateFilter, setStateFilter] = useState('');
  const [dateFromFilter, setDateFromFilter] = useState('');
  const [dateToFilter, setDateToFilter] = useState('');
  const [unassignedFilter, setUnassignedFilter] = useState(false);
  const [prospectPoolFilter, setProspectPoolFilter] = useState(false);
  const [starredFilter, setStarredFilter] = useState(false);
  const [starModalLead, setStarModalLead] = useState<any | null>(null);
  const [starPriority, setStarPriority] = useState<'high' | 'medium' | 'low'>('medium');
  const [starReason, setStarReason] = useState('');
  const [starSaving, setStarSaving] = useState(false);
  const [showStarredDrawer, setShowStarredDrawer] = useState(false);
  const [starredDrawerLeads, setStarredDrawerLeads] = useState<any[]>([]);
  const [starredDrawerLoading, setStarredDrawerLoading] = useState(false);
  const [starredDrawerSearch, setStarredDrawerSearch] = useState('');
  const [starredDrawerPriority, setStarredDrawerPriority] = useState<'all' | 'high' | 'medium' | 'low'>('all');
  const [starredDrawerCity, setStarredDrawerCity] = useState('all');
  const [starredCityDropdownOpen, setStarredCityDropdownOpen] = useState(false);
  const starredCityRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (starredCityRef.current && !starredCityRef.current.contains(event.target as Node)) {
        setStarredCityDropdownOpen(false);
      }
    }
    if (starredCityDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [starredCityDropdownOpen]);

  const starredDrawerCities = useMemo(() => {
    const set = new Set<string>();
    starredDrawerLeads.forEach((lead) => {
      if (lead.city && lead.city.trim()) {
        set.add(lead.city.trim());
      }
    });
    return Array.from(set).sort();
  }, [starredDrawerLeads]);

  const filteredStarredDrawerLeads = useMemo(() => {
    return starredDrawerLeads.filter((item) => {
      // 1. Priority filter
      const userStar = item.starredBy && item.starredBy.length > 0 ? item.starredBy[0] : null;
      const priority = userStar?.priority || 'medium';
      if (starredDrawerPriority !== 'all' && priority !== starredDrawerPriority) {
        return false;
      }

      // 2. City filter
      if (starredDrawerCity !== 'all') {
        const itemCity = (item.city || '').trim().toLowerCase();
        if (itemCity !== starredDrawerCity.toLowerCase()) {
          return false;
        }
      }

      // 3. Search: name, SL no (leadCode), phone number (mobile / mobileAlt)
      if (starredDrawerSearch.trim()) {
        const q = starredDrawerSearch.trim().toLowerCase();
        const matchesName = (item.customerName || '').toLowerCase().includes(q);
        const matchesCode = (item.leadCode || '').toLowerCase().includes(q);
        const matchesMobile = (item.mobile || '').includes(q) || (item.mobileAlt || '').includes(q);
        if (!matchesName && !matchesCode && !matchesMobile) {
          return false;
        }
      }

      return true;
    });
  }, [starredDrawerLeads, starredDrawerPriority, starredDrawerCity, starredDrawerSearch]);
  const [localitiesFilter, setLocalitiesFilter] = useState('');
  const [isAdvancedFilterActive, setIsAdvancedFilterActive] = useState(false);
  const [advancedQueryObj, setAdvancedQueryObj] = useState<Group | null>(null);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(25);
  const [filtersLoaded, setFiltersLoaded] = useState(false);
  const abortControllerRef = useRef<AbortController | null>(null);

  // Detailed Filter Modal states
  const [showDetailedFilterModal, setShowDetailedFilterModal] = useState(false);
  const [activeFilterTab, setActiveFilterTab] = useState<'stages' | 'connection' | 'sources' | 'location' | 'team' | 'dates'>('stages');
  const [mounted, setMounted] = useState(false);

  const searchParams = useSearchParams();

  useEffect(() => {
    setMounted(true);
  }, []);

  // Handle incoming geo query parameters from Territory Map
  useEffect(() => {
    if (!searchParams) return;
    const isAdvancedNav = searchParams.get('advanced') === 'true';
    if (isAdvancedNav) {
      setIsAdvancedFilterActive(true);
      return;
    }
    const geoCity = searchParams.get('city');
    const geoLocalities = searchParams.get('localities');
    const geoUnassigned = searchParams.get('unassigned');

    if (geoLocalities || geoCity) {
      if (geoCity) setCityFilter(geoCity);
      if (geoLocalities) setLocalitiesFilter(geoLocalities);
      if (geoUnassigned === 'true') setUnassignedFilter(true);
      setIsAdvancedFilterActive(false);
      setAdvancedQueryObj(null);
      setPage(1);
    }
  }, [searchParams]);

  // Track Lead Modal State
  const [trackingLead, setTrackingLead] = useState<any | null>(null);
  const [trackingLoading, setTrackingLoading] = useState(false);

  const fetchStarredDrawerLeads = async (silent = false) => {
    if (!silent && starredDrawerLeads.length === 0) {
      setStarredDrawerLoading(true);
    }
    try {
      const res = await fetch('/api/v1/leads/starred');
      const contentType = res.headers.get('content-type');
      if (res.ok && contentType && contentType.includes('application/json')) {
        const data = await res.json();
        if (data.success && data.data && data.data.leads) {
          setStarredDrawerLeads(data.data.leads);
        }
      }
    } catch (err) {
      console.error('Error fetching starred drawer leads:', err);
    } finally {
      setStarredDrawerLoading(false);
    }
  };

  // Prefetch starred leads on initial page load for instant 0ms drawer opening
  useEffect(() => {
    fetchStarredDrawerLeads(true);
  }, []);

  useEffect(() => {
    if (showStarredDrawer) {
      fetchStarredDrawerLeads(starredDrawerLeads.length > 0);
    }
  }, [showStarredDrawer]);

  const handleOpenStarModal = (lead: any, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const userStar = lead.starredBy && lead.starredBy.length > 0 ? lead.starredBy[0] : null;
    setStarModalLead(lead);
    setStarPriority(userStar?.priority || 'medium');
    setStarReason(userStar?.reason || '');
  };

  const handleSaveStar = async () => {
    if (!starModalLead) return;
    setStarSaving(true);
    try {
      const res = await fetch(`/api/v1/leads/${starModalLead.id}/star`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ priority: starPriority, reason: starReason }),
      });
      const contentType = res.headers.get('content-type');
      if (contentType && contentType.includes('application/json')) {
        const data = await res.json();
        if (data.success) {
          setLeads((prev) =>
            prev.map((l) =>
              l.id === starModalLead.id
                ? { ...l, starredBy: [{ priority: starPriority, reason: starReason }] }
                : l
            )
          );
          setStarredDrawerLeads((prev) => {
            const exists = prev.some((l) => l.id === starModalLead.id);
            if (exists) {
              return prev.map((l) =>
                l.id === starModalLead.id
                  ? { ...l, starredBy: [{ priority: starPriority, reason: starReason }] }
                  : l
              );
            }
            return [{ ...starModalLead, starredBy: [{ priority: starPriority, reason: starReason }] }, ...prev];
          });
          setStarModalLead(null);
        } else {
          alert(data.message || 'Failed to update star');
        }
      } else {
        alert(res.status === 404 ? 'Dev server routes are stale. Please restart "npm run dev" in terminal.' : 'Server returned invalid response');
      }
    } catch (err) {
      console.error('Error saving star:', err);
      alert('Failed to star lead. Please restart dev server.');
    } finally {
      setStarSaving(false);
    }
  };

  const handleRemoveStar = async () => {
    if (!starModalLead) return;
    setStarSaving(true);
    try {
      const res = await fetch(`/api/v1/leads/${starModalLead.id}/star`, {
        method: 'DELETE',
      });
      const contentType = res.headers.get('content-type');
      if (contentType && contentType.includes('application/json')) {
        const data = await res.json();
        if (data.success) {
          setLeads((prev) =>
            prev.map((l) =>
              l.id === starModalLead.id
                ? { ...l, starredBy: [] }
                : l
            )
          );
          setStarredDrawerLeads((prev) => prev.filter((l) => l.id !== starModalLead.id));
          setStarModalLead(null);
        } else {
          alert(data.message || 'Failed to remove star');
        }
      } else {
        alert(res.status === 404 ? 'Dev server routes are stale. Please restart "npm run dev" in terminal.' : 'Server returned invalid response');
      }
    } catch (err) {
      console.error('Error removing star:', err);
      alert('Failed to remove star');
    } finally {
      setStarSaving(false);
    }
  };

  const handleOpenTracker = async (lead: any) => {
    const isUnassigned = !lead.consultant?.id && !lead.tl?.id && !lead.manager?.id && !lead.consultant && !lead.tl && !lead.manager;
    if (isUnassigned) {
      alert('This lead is unassigned and locked. Progress tracking is unavailable until assigned.');
      return;
    }
    setTrackingLead(lead);
    setTrackingLoading(true);
    try {
      const res = await fetch(`/api/v1/leads/${lead.id}`);
      const data = await res.json();
      if (data.success && data.data) {
        setTrackingLead(data.data);
      }
    } catch (err) {
      console.error('Error fetching lead tracker details:', err);
    } finally {
      setTrackingLoading(false);
    }
  };

  // Dropdown lists
  const [consultants, setConsultants] = useState<{ id: number; name: string }[]>([]);
  const [teamMembers, setTeamMembers] = useState<{ id: number; name: string; role: string; designation?: { name: string; level?: number } }[]>([]);

  // Multiple selection and bulk actions states
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [customSelectVal, setCustomSelectVal] = useState('');
  const [sendingToDialer, setSendingToDialer] = useState(false);
  const [showMobileMoreMenu, setShowMobileMoreMenu] = useState(false);
  const [showMobileFilters, setShowMobileFilters] = useState(false);

  const handleSendToDialer = async () => {
    if (!user?.id || selectedIds.length === 0 || sendingToDialer) return;
    setSendingToDialer(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/v1/dialer-queue', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ leadIds: selectedIds }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Failed to queue leads for Power Dialer');
      }

      const added = Number(data.added || 0);
      const skippedDuplicates = Number(data.skippedDuplicates || 0);
      const nonCallableCount = Number(data.nonCallableCount || 0);

      if (added === 0 && skippedDuplicates === 0 && nonCallableCount > 0) {
        const msg = 'No callable leads found in your selection (closed/won leads cannot be queued).';
        if ((window as any).showToast) (window as any).showToast(msg, 'warning');
        else alert(msg);
        return;
      }

      const parts: string[] = [];
      if (added > 0) parts.push(`${added} lead${added > 1 ? 's' : ''} added to Power Dialer (Tools → Power Dialer)`);
      if (skippedDuplicates > 0) parts.push(`${skippedDuplicates} already in queue`);
      if (nonCallableCount > 0) parts.push(`${nonCallableCount} non-callable skipped`);

      const summaryMsg = parts.join(' • ') || 'Queue updated';
      if ((window as any).showToast) (window as any).showToast(summaryMsg, added > 0 ? 'success' : 'info');
      else alert(summaryMsg);
      setSelectedIds([]);
    } catch (err: any) {
      const msg = err?.message || 'Failed to send leads to Power Dialer';
      if ((window as any).showToast) (window as any).showToast(msg, 'error');
      else alert(msg);
    } finally {
      setSendingToDialer(false);
    }
  };

  // Bulk Reassignment States
  const [showBulkAssignModal, setShowBulkAssignModal] = useState(false);
  const [showBulkStageModal, setShowBulkStageModal] = useState(false);
  const [bulkAssigneeId, setBulkAssigneeId] = useState('UNCHANGED');
  const [bulkAssignStage, setBulkAssignStage] = useState('UNCHANGED');
  const [bulkStage, setBulkStage] = useState('UNCHANGED');
  const [bulkAssigning, setBulkAssigning] = useState(false);
  const [bulkConfirmModal, setBulkConfirmModal] = useState<{ isOpen: boolean; step: 1 | 2 } | null>(null);

  // Bulk Revert to Fresh States
  const [showBulkRevertFreshModal, setShowBulkRevertFreshModal] = useState(false);
  const [bulkRevertClearHistory, setBulkRevertClearHistory] = useState(true);
  const [bulkRevertRemark, setBulkRevertRemark] = useState('');

  // PDF Export States
  const [showPdfExportDropdown, setShowPdfExportDropdown] = useState(false);
  const [pdfExporting, setPdfExporting] = useState(false);
  const pdfDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (pdfDropdownRef.current && !pdfDropdownRef.current.contains(event.target as Node)) {
        setShowPdfExportDropdown(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleExportPdf = async (options: { mode: 'selected' | '50' | '100' | 'all' }) => {
    try {
      setPdfExporting(true);
      setShowPdfExportDropdown(false);

      let payload: any = {};
      if (options.mode === 'selected') {
        if (selectedIds.length === 0) {
          alert('Please select at least one lead from the checkboxes.');
          setPdfExporting(false);
          return;
        }
        payload.leadIds = selectedIds;
      } else {
        const limitNum = options.mode === '50' ? 50 : (options.mode === '100' ? 100 : Math.min(total, 250));
        payload.limit = limitNum;
        payload.filters = {
          search: debouncedSearch || search,
          status: statusFilter,
          city: cityFilter,
          division: divisionFilter,
          unassigned: unassignedFilter,
          prospect_pool: prospectPoolFilter,
          connectionType: connectionFilter,
          leadSource: sourceFilter,
          consultantId: consultantFilter,
        };
      }

      const res = await fetch('/api/v1/leads/export-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.message || 'Failed to generate PDF');
      }

      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Santori_Leads_Pipeline_${new Date().toISOString().slice(0, 10)}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch (err: any) {
      console.error('Export PDF error:', err);
      alert(err.message || 'Failed to download PDF.');
    } finally {
      setPdfExporting(false);
    }
  };

  const shouldSelectAllOnNextFetchRef = useRef(false);

  const handleArbitrarySelectSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const count = parseInt(customSelectVal, 10);
    if (isNaN(count) || count <= 0) {
      alert('Please enter a valid positive number of leads.');
      return;
    }
    const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;
    const maxLimit = isMobile ? 100 : 500;
    if (count > maxLimit) {
      alert(
        isMobile
          ? 'On mobile, you can load up to 100 leads at a time.'
          : 'You can load up to 500 leads at a time.'
      );
      return;
    }
    shouldSelectAllOnNextFetchRef.current = true;
    if (limit === count && page === 1) {
      fetchLeads();
    } else {
      setLimit(count);
      setPage(1);
    }
  };

  // Keep track of the last active filters to clear selected IDs only when filters change
  const lastFiltersRef = useRef({
    search: '',
    statusFilter: '',
    consultantFilter: '',
    connectionFilter: '',
    sourceFilter: '',
    cityFilter: '',
    divisionFilter: ''
  });

  useEffect(() => {
    const filtersChanged =
      lastFiltersRef.current.search.trim() !== search.trim() ||
      lastFiltersRef.current.statusFilter !== statusFilter ||
      lastFiltersRef.current.consultantFilter !== consultantFilter ||
      lastFiltersRef.current.connectionFilter !== connectionFilter ||
      lastFiltersRef.current.sourceFilter !== sourceFilter ||
      lastFiltersRef.current.cityFilter.trim() !== cityFilter.trim() ||
      lastFiltersRef.current.divisionFilter.trim() !== divisionFilter.trim();

    if (filtersChanged) {
      setSelectedIds([]);
      lastFiltersRef.current = {
        search: search.trim(),
        statusFilter,
        consultantFilter,
        connectionFilter,
        sourceFilter,
        cityFilter,
        divisionFilter
      };
    }
  }, [search, statusFilter, consultantFilter, connectionFilter, sourceFilter, cityFilter, divisionFilter]);

  const handleSelectToggle = (id: number) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  // Drag-select & Row Navigation handlers
  const [dragStartIndex, setDragStartIndex] = useState<number | null>(null);
  const [isDragSelecting, setIsDragSelecting] = useState(false);
  const baseSelectedIdsRef = useRef<number[]>([]);

  useEffect(() => {
    const handleMouseUp = () => {
      if (isDragSelecting) {
        setIsDragSelecting(false);
        setDragStartIndex(null);
      }
    };
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragSelecting]);

  const handleRowMouseDown = (index: number, leadId: number, e: React.MouseEvent) => {
    const target = e.target as HTMLElement;
    if (target.closest('a') || target.closest('button') || target.closest('input')) {
      return;
    }

    // On double click hold (e.detail >= 2), initiate dynamic range drag selection
    if (e.detail >= 2) {
      e.preventDefault();
      setDragStartIndex(index);
      setIsDragSelecting(true);

      const alreadySelected = selectedIds.includes(leadId);
      const base = alreadySelected 
        ? selectedIds.filter((id) => id !== leadId)
        : selectedIds;

      baseSelectedIdsRef.current = base;
      setSelectedIds([...base, leadId]);
    }
  };

  const handleRowDoubleClick = (index: number, leadId: number, e: React.MouseEvent) => {
    const target = e.target as HTMLElement;
    if (target.closest('a') || target.closest('button') || target.closest('input')) {
      return;
    }
    e.preventDefault();
    setSelectedIds((prev) =>
      prev.includes(leadId) ? prev.filter((id) => id !== leadId) : [...prev, leadId]
    );
  };

  const handleRowMouseEnter = (index: number) => {
    if (isDragSelecting && dragStartIndex !== null) {
      const start = Math.min(dragStartIndex, index);
      const end = Math.max(dragStartIndex, index);
      const activeRangeIds = leads.slice(start, end + 1).map((l) => l.id);
      
      // Dynamic range: moving mouse backwards shrinks the range and unselects rows!
      setSelectedIds(Array.from(new Set([...baseSelectedIdsRef.current, ...activeRangeIds])));
    }
  };

  const handleNavigateToLead = (leadId: number, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const userBaseRole = user?.role ? (user.role.includes(':') ? user.role.split(':')[0] : user.role) : '';
    const canViewLeadDetails = 
      hasPermission('sales:lead_edit') || 
      hasPermission('leads:edit') || 
      hasPermission('sales:lead_add') || 
      hasPermission('leads:create') || 
      hasPermission('sales:stage_change') || 
      hasPermission('leads:change_status') || 
      hasPermission('sales:meeting_done') || 
      hasPermission('leads:meeting_done') || 
      hasPermission('sales:order_punch') || 
      hasPermission('orders:create') || 
      hasPermission('sales:lead_track') || 
      hasPermission('leads:track') || 
      hasPermission('sales:lead_assign') || 
      hasPermission('leads:assign') || 
      hasPermission('sales:lead_delete') || 
      hasPermission('leads:delete') || 
      hasPermission('sales:lead_view_all') || 
      hasPermission('leads:view_all') || 
      hasPermission('leads:view') ||
      ['admin', 'director'].includes(userBaseRole) || 
      user?.department?.name === 'IT';

    if (!canViewLeadDetails) {
      alert('Access Restricted: You do not have permission to view detailed lead information.');
      return;
    }
    router.push(`/leads/${leadId}`);
  };

  const handleSelectAllToggle = async () => {
    const visibleIds = leads.map((l) => l.id);
    const allSelected = visibleIds.length > 0 && visibleIds.every((id) => selectedIds.includes(id));
    if (allSelected) {
      setSelectedIds([]);
      setCustomSelectVal('');
      if (limit !== 25 || page !== 1) {
        setLimit(25);
        setPage(1);
      }
    } else {
      setLoading(true);
      try {
        if (isAdvancedFilterActive) {
          const res = await fetch('/api/v1/leads/advanced-query', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              queryObj: advancedQueryObj,
              search: debouncedSearch.trim(),
              ids_only: true
            })
          });
          const contentType = res.headers.get('content-type');
          if (res.ok && contentType && contentType.includes('application/json')) {
            const data = await res.json();
            if (data.success && Array.isArray(data.data)) {
              setSelectedIds(data.data);
            }
          }
        } else {
          const params = new URLSearchParams({
            ids_only: 'true',
            search: debouncedSearch.trim(),
            status: statusFilter,
            consultant_id: consultantFilter,
            connection_type: connectionFilter,
            lead_source: sourceFilter,
            city: cityFilter.trim(),
            division: divisionFilter.trim(),
          });
          const res = await fetch(`/api/v1/leads?${params.toString()}`);
          const contentType = res.headers.get('content-type');
          if (res.ok && contentType && contentType.includes('application/json')) {
            const data = await res.json();
            if (data.success && Array.isArray(data.data)) {
              setSelectedIds(data.data);
            }
          }
        }
      } catch (err) {
        console.error('Failed to select all leads across pages:', err);
      } finally {
        setLoading(false);
      }
    }
  };

  const handleBulkDelete = async () => {
    if (selectedIds.length === 0) return;
    
    const proceed = async () => {
      try {
        const res = await fetch(`/api/v1/leads?ids=${selectedIds.join(',')}`, {
          method: 'DELETE',
        });
        const data = await res.json();
        if (data.success) {
          alert(data.message || 'Leads deleted successfully.');
          setSelectedIds([]);
          setCustomSelectVal('');
          if (limit === 25 && page === 1) {
            fetchLeads();
          } else {
            setLimit(25);
            setPage(1);
          }
        } else {
          alert(data.message || 'Failed to delete leads.');
        }
      } catch (err) {
        console.error(err);
      }
    };

    if ((window as any).showConfirm) {
      (window as any).showConfirm(`Are you sure you want to permanently delete the ${selectedIds.length} selected leads from the database? This action cannot be undone.`, proceed);
    } else if (window.confirm(`Are you sure you want to permanently delete the ${selectedIds.length} selected leads from the database? This action cannot be undone.`)) {
      proceed();
    }
  };

  // CSV Import States
  const [showImportModal, setShowImportModal] = useState(false);
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [csvHeaders, setCsvHeaders] = useState<string[]>([]);
  const [csvRows, setCsvRows] = useState<string[][]>([]);
  const [columnMapping, setColumnMapping] = useState<Record<string, string>>({
    customerName: '',
    mobile: '',
    mobileAlt: '',
    connectionType: '',
    sanctionedLoadKw: '',
    address: '',
    pinCode: '',
    city: '',
    division: '',
    state: '',
    leadSource: '',
    discomName: '',
    connectionNumber: '',
  });
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState<{
    success: boolean;
    importedCount: number;
    skippedCount: number;
    skipped: { mobile: string; customerName: string; reason: string }[];
  } | null>(null);
  const [importProgress, setImportProgress] = useState<{
    total: number;
    current: number;
    percent: number;
    importedCount: number;
    skippedCount: number;
    statusText: string;
  } | null>(null);
  const [importCancelRequested, setImportCancelRequested] = useState(false);
  const cancelRef = useRef(false);

  // Fetch consultants list for filter
  const fetchConsultants = async () => {
    try {
      const res = await fetch('/api/v1/users?role=consultant,psa');
      const contentType = res.headers.get('content-type');
      if (res.ok && contentType && contentType.includes('application/json')) {
        const data = await res.json();
        if (data.success && data.data) {
          setConsultants(data.data);
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Fetch all team members for bulk reassignments
  const fetchTeamMembers = async () => {
    try {
      const res = await fetch('/api/v1/users', { cache: 'no-store' });
      const contentType = res.headers.get('content-type');
      if (res.ok && contentType && contentType.includes('application/json')) {
        const data = await res.json();
        if (data.success && data.data) {
          const cleanData = data.data.map((u: any) => ({
            ...u,
            designation: u.designation || undefined
          }));
          setTeamMembers(cleanData);
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchConsultants();
    fetchTeamMembers();
  }, []);

  const handleBulkAssignSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedIds.length === 0) return;

    if (bulkAssigneeId === 'UNCHANGED') {
      alert('Please select a team member to assign.');
      return;
    }

    setBulkConfirmModal({ isOpen: true, step: 1 });
  };

  const executeBulkAssign = async () => {
    try {
      setBulkAssigning(true);
      const payload: any = {
        leadIds: selectedIds,
        targetUserId: bulkAssigneeId === 'UNASSIGN' ? null : Number(bulkAssigneeId),
        status: bulkAssignStage !== 'UNCHANGED' ? Number(bulkAssignStage) : 'UNCHANGED',
      };

      const res = await fetch('/api/v1/leads/bulk-assign', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      alert(data.message || 'Leads reassigned successfully.');

      if (data.success) {
        setShowBulkAssignModal(false);
        setSelectedIds([]);
        setBulkAssigneeId('UNCHANGED');
        setBulkAssignStage('UNCHANGED');
        setCustomSelectVal('');
        if (limit === 25 && page === 1) {
          fetchLeads();
        } else {
          setLimit(25);
          setPage(1);
        }
      }
    } catch (err) {
      console.error(err);
      alert('An error occurred during bulk assignment.');
    } finally {
      setBulkAssigning(false);
    }
  };

  const handleBulkStageSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedIds.length === 0) return;

    if (bulkStage === 'UNCHANGED') {
      alert('Please select a pipeline stage to apply.');
      return;
    }

    if (Number(bulkStage) === 1) {
      setShowBulkStageModal(false);
      setBulkRevertRemark('');
      setShowBulkRevertFreshModal(true);
      return;
    }

    try {
      setBulkAssigning(true);
      const payload: any = {
        leadIds: selectedIds,
        status: Number(bulkStage)
      };

      const res = await fetch('/api/v1/leads/bulk-assign', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      alert(data.message || 'Leads status updated successfully.');

      if (data.success) {
        setShowBulkStageModal(false);
        setSelectedIds([]);
        setCustomSelectVal('');
        if (limit === 25 && page === 1) {
          fetchLeads();
        } else {
          setLimit(25);
          setPage(1);
        }
      }
    } catch (err) {
      console.error(err);
      alert('An error occurred during bulk status update.');
    } finally {
      setBulkAssigning(false);
    }
  };

  const handleBulkRevertSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedIds.length === 0) return;
    if (!bulkRevertRemark.trim()) {
      alert('Please provide a remark / reason for reverting selected lead(s) to Fresh.');
      return;
    }

    try {
      setBulkAssigning(true);
      const payload: any = {
        leadIds: selectedIds,
        status: 1, // Stage 1 is Fresh Lead
        clearHistory: bulkRevertClearHistory,
        remark: bulkRevertRemark,
      };

      const res = await fetch('/api/v1/leads/bulk-assign', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (data.success) {
        alert(data.message || 'Selected lead(s) successfully reverted to Fresh Lead.');
        setShowBulkRevertFreshModal(false);
        setBulkRevertRemark('');
        setSelectedIds([]);
        setCustomSelectVal('');
        if (limit === 25 && page === 1) {
          fetchLeads();
        } else {
          setLimit(25);
          setPage(1);
        }
      } else {
        alert(data.message || 'Failed to revert selected leads.');
      }
    } catch (err) {
      console.error(err);
      alert('An error occurred while reverting leads.');
    } finally {
      setBulkAssigning(false);
    }
  };

  // Active Filter Count Calculation
  const getActiveFilterCount = () => {
    let count = 0;
    if (statusFilter) count += statusFilter.split(',').filter(Boolean).length;
    if (connectionFilter) count += connectionFilter.split(',').filter(Boolean).length;
    if (sourceFilter) count += sourceFilter.split(',').filter(Boolean).length;
    if (consultantFilter) count += consultantFilter.split(',').filter(Boolean).length;
    if (tlFilter) count += tlFilter.split(',').filter(Boolean).length;
    if (managerFilter) count += managerFilter.split(',').filter(Boolean).length;
    if (cityFilter) count++;
    if (divisionFilter) count++;
    if (stateFilter) count++;
    if (dateFromFilter) count++;
    if (dateToFilter) count++;
    if (unassignedFilter) count++;
    if (prospectPoolFilter) count++;
    if (starredFilter) count++;
    if (localitiesFilter) count++;
    return count;
  };

  // Debounce search state
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(search);
    }, 400);
    return () => clearTimeout(handler);
  }, [search]);

  // Fetch leads based on filters
  const fetchLeads = async () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    const controller = new AbortController();
    abortControllerRef.current = controller;

    setLoading(true);
    try {
      if (isAdvancedFilterActive) {
        const res = await fetch('/api/v1/leads/advanced-query', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            queryObj: advancedQueryObj,
            search: debouncedSearch.trim(),
            page,
            limit,
            prospect_pool: prospectPoolFilter,
            starred: starredFilter
          }),
          signal: controller.signal
        });
        const contentType = res.headers.get('content-type');
        if (res.ok && contentType && contentType.includes('application/json')) {
          const data = await res.json();
          if (data.success && data.data) {
            setLeads(data.data);
            setTotal(data.pagination.total);
            if (shouldSelectAllOnNextFetchRef.current) {
              const fetchedIds = data.data.map((l: any) => l.id);
              setSelectedIds(fetchedIds);
              shouldSelectAllOnNextFetchRef.current = false;
            }
          }
        }
      } else {
        const params = new URLSearchParams({
          page: page.toString(),
          limit: limit.toString(),
          search: debouncedSearch.trim(),
          status: statusFilter,
          consultant_id: consultantFilter,
          tl_id: tlFilter,
          manager_id: managerFilter,
          connection_type: connectionFilter,
          lead_source: sourceFilter,
          city: cityFilter.trim(),
          division: divisionFilter.trim(),
          state: stateFilter.trim(),
          date_from: dateFromFilter,
          date_to: dateToFilter,
          unassigned: unassignedFilter ? 'true' : 'false',
          prospect_pool: prospectPoolFilter ? 'true' : 'false',
          starred: starredFilter ? 'true' : 'false',
        });

        if (localitiesFilter.trim()) {
          params.append('localities', localitiesFilter.trim());
        }

        const res = await fetch(`/api/v1/leads?${params.toString()}`, {
          signal: controller.signal
        });
        const contentType = res.headers.get('content-type');
        if (res.ok && contentType && contentType.includes('application/json')) {
          const data = await res.json();
          if (data.success && data.data) {
            setLeads(data.data.leads);
            setTotal(data.data.pagination.total);
            if (shouldSelectAllOnNextFetchRef.current) {
              const fetchedIds = data.data.leads.map((l: any) => l.id);
              setSelectedIds(fetchedIds);
              shouldSelectAllOnNextFetchRef.current = false;
            }
          }
        }
      }
    } catch (err: any) {
      if (err.name === 'AbortError') {
        return;
      }
      shouldSelectAllOnNextFetchRef.current = false;
      console.error('Fetch leads error:', err);
    } finally {
      if (abortControllerRef.current === controller) {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    if (user) {
      fetchConsultants();
      fetchTeamMembers();
    }
  }, [user]);

  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  // Load saved filters on client-side mount
  // Load saved filters on client-side mount when user is available
  useEffect(() => {
    if (typeof window !== 'undefined' && user && !filtersLoaded) {
      const userId = user.id;
      const isAdvancedNav = searchParams?.get('advanced') === 'true';
      const geoCity = searchParams?.get('city');
      const geoLocalities = searchParams?.get('localities');
      const geoUnassigned = searchParams?.get('unassigned');
      const hasGeoNav = Boolean((geoLocalities || geoCity) && !isAdvancedNav);

      const savedSearch = localStorage.getItem(`leads_filter_${userId}_search`);
      const savedStatus = localStorage.getItem(`leads_filter_${userId}_status`);
      const savedConsultant = localStorage.getItem(`leads_filter_${userId}_consultant`);
      const savedTl = localStorage.getItem(`leads_filter_${userId}_tl`);
      const savedManager = localStorage.getItem(`leads_filter_${userId}_manager`);
      const savedConnection = localStorage.getItem(`leads_filter_${userId}_connection`);
      const savedSource = localStorage.getItem(`leads_filter_${userId}_source`);
      const savedCity = localStorage.getItem(`leads_filter_${userId}_city`);
      const savedLocalities = localStorage.getItem(`leads_filter_${userId}_localities`);
      const savedDivision = localStorage.getItem(`leads_filter_${userId}_division`);
      const savedState = localStorage.getItem(`leads_filter_${userId}_state`);
      const savedDateFrom = localStorage.getItem(`leads_filter_${userId}_dateFrom`);
      const savedDateTo = localStorage.getItem(`leads_filter_${userId}_dateTo`);
      const savedUnassigned = localStorage.getItem(`leads_filter_${userId}_unassigned`);
      const savedProspectPool = localStorage.getItem(`leads_filter_${userId}_prospectPool`);
      const savedStarred = localStorage.getItem(`leads_filter_${userId}_starred`);
      const savedPage = localStorage.getItem(`leads_filter_${userId}_page`);
      const savedAdvancedActive = localStorage.getItem(`leads_filter_${userId}_isAdvancedActive`);
      const savedAdvancedQuery = localStorage.getItem(`leads_filter_${userId}_advancedQueryObj`);

      if (hasGeoNav) {
        if (geoCity) setCityFilter(geoCity);
        if (geoLocalities) setLocalitiesFilter(geoLocalities);
        if (geoUnassigned === 'true') setUnassignedFilter(true);
        setIsAdvancedFilterActive(false);
        setAdvancedQueryObj(null);
        setPage(1);
      } else {
        if (savedSearch !== null) setSearch(savedSearch);
        if (savedStatus !== null) setStatusFilter(savedStatus);
        if (savedConsultant !== null) setConsultantFilter(savedConsultant);
        if (savedTl !== null) setTlFilter(savedTl);
        if (savedManager !== null) setManagerFilter(savedManager);
        if (savedConnection !== null) setConnectionFilter(savedConnection);
        if (savedSource !== null) setSourceFilter(savedSource);
        if (savedCity !== null) setCityFilter(savedCity);
        if (savedLocalities !== null) setLocalitiesFilter(savedLocalities);
        if (savedDivision !== null) setDivisionFilter(savedDivision);
        if (savedState !== null) setStateFilter(savedState);
        if (savedDateFrom !== null) setDateFromFilter(savedDateFrom);
        if (savedDateTo !== null) setDateToFilter(savedDateTo);
        if (savedUnassigned !== null) setUnassignedFilter(savedUnassigned === 'true');
        if (savedProspectPool !== null) setProspectPoolFilter(savedProspectPool === 'true');
        if (savedStarred !== null) setStarredFilter(savedStarred === 'true');
        if (savedPage !== null) setPage(Number(savedPage));
        if (isAdvancedNav) {
          setIsAdvancedFilterActive(true);
        } else if (savedAdvancedActive !== null) {
          setIsAdvancedFilterActive(savedAdvancedActive === 'true');
        }
        if (savedAdvancedQuery !== null && savedAdvancedQuery.trim() !== '') {
          try {
            setAdvancedQueryObj(JSON.parse(savedAdvancedQuery));
          } catch (e) {
            console.error('Error parsing advanced query from localStorage:', e);
          }
        }
      }
      
      setFiltersLoaded(true);
    }
  }, [user, filtersLoaded, searchParams]);

  // Save filters to localStorage when they change
  useEffect(() => {
    if (!filtersLoaded || !user) return;
    if (typeof window !== 'undefined') {
      const userId = user.id;
      localStorage.setItem(`leads_filter_${userId}_search`, search);
      localStorage.setItem(`leads_filter_${userId}_status`, statusFilter);
      localStorage.setItem(`leads_filter_${userId}_consultant`, consultantFilter);
      localStorage.setItem(`leads_filter_${userId}_tl`, tlFilter);
      localStorage.setItem(`leads_filter_${userId}_manager`, managerFilter);
      localStorage.setItem(`leads_filter_${userId}_connection`, connectionFilter);
      localStorage.setItem(`leads_filter_${userId}_source`, sourceFilter);
      localStorage.setItem(`leads_filter_${userId}_city`, cityFilter);
      localStorage.setItem(`leads_filter_${userId}_localities`, localitiesFilter);
      localStorage.setItem(`leads_filter_${userId}_division`, divisionFilter);
      localStorage.setItem(`leads_filter_${userId}_state`, stateFilter);
      localStorage.setItem(`leads_filter_${userId}_dateFrom`, dateFromFilter);
      localStorage.setItem(`leads_filter_${userId}_dateTo`, dateToFilter);
      localStorage.setItem(`leads_filter_${userId}_unassigned`, unassignedFilter ? 'true' : 'false');
      localStorage.setItem(`leads_filter_${userId}_prospectPool`, prospectPoolFilter ? 'true' : 'false');
      localStorage.setItem(`leads_filter_${userId}_starred`, starredFilter ? 'true' : 'false');
      localStorage.setItem(`leads_filter_${userId}_page`, page.toString());
      localStorage.setItem(`leads_filter_${userId}_isAdvancedActive`, isAdvancedFilterActive ? 'true' : 'false');
      localStorage.setItem(`leads_filter_${userId}_advancedQueryObj`, advancedQueryObj ? JSON.stringify(advancedQueryObj) : '');
    }
  }, [search, statusFilter, consultantFilter, tlFilter, managerFilter, connectionFilter, sourceFilter, cityFilter, localitiesFilter, divisionFilter, stateFilter, dateFromFilter, dateToFilter, unassignedFilter, prospectPoolFilter, starredFilter, page, filtersLoaded, user, isAdvancedFilterActive, advancedQueryObj]);

  // Refetch leads when filters change
  useEffect(() => {
    if (user && filtersLoaded) {
      fetchLeads();
    }
  }, [page, limit, statusFilter, consultantFilter, tlFilter, managerFilter, connectionFilter, sourceFilter, cityFilter, localitiesFilter, divisionFilter, stateFilter, dateFromFilter, dateToFilter, unassignedFilter, prospectPoolFilter, starredFilter, user, filtersLoaded, debouncedSearch, isAdvancedFilterActive, advancedQueryObj]);

  // Handle Search Input (with manual or debounce enter)
  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    if (debouncedSearch === search) {
      fetchLeads();
    } else {
      setDebouncedSearch(search);
    }
  };

  const handleClearFilters = () => {
    setSearch('');
    setStatusFilter('');
    setConsultantFilter('');
    setTlFilter('');
    setManagerFilter('');
    setConnectionFilter('');
    setSourceFilter('');
    setCityFilter('');
    setLocalitiesFilter('');
    setDivisionFilter('');
    setStateFilter('');
    setDateFromFilter('');
    setDateToFilter('');
    setUnassignedFilter(false);
    setProspectPoolFilter(false);
    setStarredFilter(false);
    setIsAdvancedFilterActive(false);
    setAdvancedQueryObj(null);
    setPage(1);
  };

  const handleDeleteLead = async (leadId: number) => {
    const proceed = async () => {
      try {
        const res = await fetch(`/api/v1/leads/${leadId}`, { method: 'DELETE' });
        const data = await res.json();
        if (data.success) {
          alert(data.message || 'Lead deleted successfully.');
          fetchLeads();
        } else {
          alert(data.message || 'Failed to delete lead.');
        }
      } catch (err) {
        console.error(err);
      }
    };

    if ((window as any).showConfirm) {
      (window as any).showConfirm('Are you sure you want to delete this lead permanently? This action cannot be undone.', proceed);
    } else if (window.confirm('Are you sure you want to delete this lead permanently? This action cannot be undone.')) {
      proceed();
    }
  };

  const handleActivateLead = async (leadId: number) => {
    const proceed = async () => {
      try {
        const res = await fetch(`/api/v1/leads/${leadId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ isActive: true }),
        });
        const data = await res.json();
        if (data.success) {
          alert('Lead reactivated successfully.');
          fetchLeads();
        } else {
          alert(data.message || 'Failed to reactivate lead.');
        }
      } catch (err) {
        console.error(err);
      }
    };

    if ((window as any).showConfirm) {
      (window as any).showConfirm('Are you sure you want to reactivate this lead?', proceed);
    } else if (window.confirm('Are you sure you want to reactivate this lead?')) {
      proceed();
    }
  };

  // Handle CSV File Selection and Read
  const handleCSVFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    const file = e.target.files[0];
    setCsvFile(file);
    setImportResult(null);

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      if (!text) return;
      const parsed = parseCSV(text);
      if (parsed.length > 0) {
        const headers = parsed[0];
        setCsvHeaders(headers);
        setCsvRows(parsed.slice(1));

        // Auto-mapping heuristics
        const initialMapping: Record<string, string> = {};
        const headerLower = headers.map(h => h.toLowerCase());

        // Simple match finder helper
        const findBestHeader = (keys: string[]): string => {
          const clean = (s: string) => s.toLowerCase().replace(/[\s_-]/g, '');
          const cleanHeaders = headers.map(clean);
          const cleanKeys = keys.map(clean);

          // 1. Try exact match on clean strings first
          let idx = cleanHeaders.findIndex(ch => cleanKeys.some(ck => ch === ck));
          if (idx !== -1) return headers[idx];

          // 2. Try partial match, guarding 'name' from matching 'discom'
          idx = cleanHeaders.findIndex((ch, i) => {
            return cleanKeys.some(ck => {
              if (ck === 'name') {
                // For customer name field, only match if it really refers to a customer name, client name or name
                return ch === 'name' || ch === 'customername' || ch === 'clientname' || ch === 'fullname';
              }
              return ch.includes(ck);
            });
          });
          return idx !== -1 ? headers[idx] : '';
        };

        initialMapping.customerName = findBestHeader(['customer name', 'client name', 'name', 'buyer']);
        initialMapping.mobile = findBestHeader(['contact number', 'mobile', 'phone', 'contact', 'phone number']);
        initialMapping.mobileAlt = findBestHeader(['alternate', 'alt mobile', 'alt phone']);
        initialMapping.address = findBestHeader(['complete address', 'address', 'location', 'site address']);
        initialMapping.pinCode = findBestHeader(['pin code', 'pincode', 'zip', 'zipcode', 'postal code']);
        initialMapping.city = findBestHeader(['city', 'town', 'district']);
        initialMapping.state = findBestHeader(['state', 'province']);
        initialMapping.sanctionedLoadKw = findBestHeader(['pv capacity', 'capacity', 'load', 'kw', 'system size']);
        initialMapping.connectionType = findBestHeader(['connection type', 'type']);
        initialMapping.leadSource = findBestHeader(['source', 'lead source']);
        initialMapping.discomName = findBestHeader(['discom name', 'discom', 'utility', 'electricity board']);
        initialMapping.connectionNumber = findBestHeader([
          'acct id', 'acct_id', 'acctid', 'account id', 'account_id', 'accountid',
          'connection number', 'connection no', 'connection_no', 'connectionno', 'conn no', 'conn_no', 'conn number',
          'consumer number', 'consumer no', 'consumer_no', 'consumerno', 'consumer id', 'consumer_id', 'consumerid',
          'ca number', 'ca no', 'ca_no', 'cano', 'canumber',
          'k number', 'k no', 'k_no', 'kno', 'knumber'
        ]);

        setColumnMapping(initialMapping);
      }
    };
    reader.readAsText(file);
  };

  // Execute CSV Import (Client-side Chunking)
  const handleExecuteImport = async () => {
    if (!hasPermission('leads:import') && !hasPermission('sales:lead_import')) {
      alert("Forbidden. You do not have permission to import bulk leads.");
      return;
    }
    if (csvRows.length === 0) return;

    if (!columnMapping.customerName || (!columnMapping.mobile && !columnMapping.connectionNumber)) {
      alert("Please map Customer Name and at least Contact Number (Mobile) or Account ID / Connection Number.");
      return;
    }

    setImporting(true);
    setImportResult(null);
    setImportCancelRequested(false);
    cancelRef.current = false;

    setImportProgress({
      total: csvRows.length,
      current: 0,
      percent: 0,
      importedCount: 0,
      skippedCount: 0,
      statusText: 'Preparing leads for import...',
    });

    try {
      // Build the list of mapped items
      const leadsToImport = csvRows.map((row) => {
        const item: Record<string, any> = {};
        const otherFields: Record<string, any> = {};

        // Helper to get value from mapped header index
        const getRowVal = (fieldName: string) => {
          const headerName = columnMapping[fieldName];
          if (!headerName) return undefined;
          const idx = csvHeaders.indexOf(headerName);
          return idx !== -1 ? row[idx] : undefined;
        };

        // Helper to clean mobile values client-side (e.g. stripping +91, 0 prefixes, spaces, dashes, brackets, scientific notation, float .0)
        const cleanPhoneClient = (val: any) => {
          if (!val && val !== 0) return undefined;
          let str = String(val).trim();
          if (/[eE][+-]?\d+/.test(str)) {
            const num = Number(str.replace(/[^0-9eE.+-]/g, ''));
            if (!isNaN(num) && num > 0) {
              str = BigInt(Math.round(num)).toString();
            }
          } else if (str.includes('.')) {
            str = str.split('.')[0];
          }
          str = str.replace(/\D/g, '');
          if (str.length === 12 && str.startsWith('91')) {
            str = str.slice(2);
          } else if (str.length === 11 && str.startsWith('0')) {
            str = str.slice(1);
          }
          return str;
        };

        const cleanExcelText = (val: any) => {
          if (!val && val !== 0) return undefined;
          let str = String(val).trim();
          if (str.endsWith('.0')) {
            str = str.slice(0, -2);
          }
          return str;
        };

        // Core fields mapping
        const rawCustomerName = getRowVal('customerName');
        const rawMobile = getRowVal('mobile');
        const cleanMobileVal = rawMobile ? cleanPhoneClient(rawMobile) : undefined;
        const cleanConnNumVal = cleanExcelText(getRowVal('connectionNumber'));

        item.customerName = (rawCustomerName && String(rawCustomerName).trim())
          ? String(rawCustomerName).trim()
          : (cleanMobileVal && cleanMobileVal.length >= 4 
              ? `Solar Prospect - ${cleanMobileVal.slice(-4)}` 
              : (cleanConnNumVal && cleanConnNumVal.length >= 4 
                  ? `Solar Prospect - ${cleanConnNumVal.slice(-4)}` 
                  : (rawCustomerName || 'Solar Prospect')));
        item.mobile = cleanMobileVal;
        
        const rawMobileAlt = getRowVal('mobileAlt');
        item.mobileAlt = rawMobileAlt ? cleanPhoneClient(rawMobileAlt) : undefined;
        item.address = getRowVal('address');
        item.pinCode = cleanExcelText(getRowVal('pinCode'));
        item.city = getRowVal('city');
        item.division = getRowVal('division');
        item.state = getRowVal('state');
        item.leadSource = getRowVal('leadSource');
        item.connectionType = getRowVal('connectionType') || 'residential';
        item.discomName = getRowVal('discomName');
        item.connectionNumber = cleanConnNumVal;

        const rawCapacity = getRowVal('sanctionedLoadKw');
        if (rawCapacity !== null && rawCapacity !== undefined && rawCapacity !== '') {
          if (typeof rawCapacity === 'number') {
            item.sanctionedLoadKw = isNaN(rawCapacity) ? null : rawCapacity;
          } else {
            const match = String(rawCapacity).trim().match(/([0-9]+(?:\.[0-9]+)?)/);
            if (match && match[1]) {
              const parsed = parseFloat(match[1]);
              item.sanctionedLoadKw = isNaN(parsed) ? null : parsed;
            } else {
              item.sanctionedLoadKw = null;
            }
          }
        }

        // Save all OTHER unmapped columns as an object inside otherData
        const mappedHeaders = Object.values(columnMapping).filter(Boolean);
        csvHeaders.forEach((header, index) => {
          if (!mappedHeaders.includes(header)) {
            otherFields[header] = row[index] || '';
          }
        });

        if (Object.keys(otherFields).length > 0) {
          item.otherData = JSON.stringify(otherFields);
        }

        return item;
      });

      const BATCH_SIZE = 100;
      let totalImported = 0;
      let totalSkipped = 0;
      const accumulatedSkipped: any[] = [];
      let cancelFlag = false;

      for (let i = 0; i < leadsToImport.length; i += BATCH_SIZE) {
        // Check if user requested cancellation
        if (cancelRef.current) {
          cancelFlag = true;
          break;
        }

        const chunk = leadsToImport.slice(i, i + BATCH_SIZE);
        const batchNum = Math.floor(i / BATCH_SIZE) + 1;
        const totalBatches = Math.ceil(leadsToImport.length / BATCH_SIZE);

        setImportProgress({
          total: leadsToImport.length,
          current: i,
          percent: Math.round((i / leadsToImport.length) * 100),
          importedCount: totalImported,
          skippedCount: totalSkipped,
          statusText: `Uploading batch ${batchNum} of ${totalBatches}...`,
        });

        try {
          const res = await fetch('/api/v1/leads/import', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ leads: chunk }),
          });

          const data = await res.json();
          if (data.success) {
            totalImported += data.data.importedCount || 0;
            totalSkipped += data.data.skippedCount || 0;
            if (data.data.skipped && Array.isArray(data.data.skipped)) {
              accumulatedSkipped.push(...data.data.skipped);
            }
          } else {
            console.error(`Batch ${batchNum} failed:`, data.message);
            alert(`Import halted because batch ${batchNum} failed: ${data.message || 'Unknown error'}`);
            break;
          }
        } catch (err) {
          console.error(`Network error in batch ${batchNum}:`, err);
          alert(`Network error in batch ${batchNum}. The import has been halted.`);
          break;
        }
      }

      setImportResult({
        success: true,
        importedCount: totalImported,
        skippedCount: totalSkipped + (cancelFlag ? (leadsToImport.length - totalImported - totalSkipped) : 0),
        skipped: [
          ...accumulatedSkipped,
          ...(cancelFlag ? [{
            customerName: 'Cancelled',
            mobile: 'N/A',
            reason: 'Import process was stopped by user.'
          }] : [])
        ],
      });

      fetchLeads();
    } catch (err) {
      console.error(err);
      alert('An unexpected error occurred during import.');
    } finally {
      setImporting(false);
      setImportProgress(null);
      cancelRef.current = false;
    }
  };

  const handleCancelImport = () => {
    setImportCancelRequested(true);
    cancelRef.current = true;
    setImportProgress((prev) => prev ? {
      ...prev,
      statusText: 'Cancelling after current batch completes...',
    } : null);
  };

  const handleCloseImportModal = () => {
    setShowImportModal(false);
    setCsvFile(null);
    setCsvHeaders([]);
    setCsvRows([]);
    setImportResult(null);
    setImportProgress(null);
    cancelRef.current = false;
  };

  const handleDownloadSkippedCsv = () => {
    if (!importResult?.skipped || importResult.skipped.length === 0) return;
    const headers = ['Customer Name', 'Mobile Number', 'Skip Reason'];
    const rows = importResult.skipped.map((s: any) => [
      `"${(s.customerName || '').replace(/"/g, '""')}"`,
      `"${(s.mobile || '').replace(/"/g, '""')}"`,
      `"${(s.reason || '').replace(/"/g, '""')}"`,
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `skipped_leads_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const totalPages = Math.ceil(total / limit);

  // Mapped lead details preview (first 5 rows)
  const getPreviewData = () => {
    return csvRows.slice(0, 5).map((row) => {
      const getVal = (field: string) => {
        const header = columnMapping[field];
        if (!header) return '-';
        const idx = csvHeaders.indexOf(header);
        const val = idx !== -1 ? row[idx] || '-' : '-';
        
        if ((field === 'mobile' || field === 'mobileAlt') && val !== '-') {
          let str = String(val).trim().replace(/[\s-]/g, '');
          if (str.includes('.')) {
            str = str.split('.')[0];
          }
          return str;
        }
        return val;
      };
      return {
        customerName: getVal('customerName'),
        mobile: getVal('mobile'),
        address: getVal('address'),
        pinCode: getVal('pinCode'),
        city: getVal('city'),
        state: getVal('state'),
        capacity: getVal('sanctionedLoadKw'),
      };
    });
  };

  return (
    <div className="space-y-6">
      {/* Header Panel */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h1 className="text-lg sm:text-xl font-bold text-white tracking-wide">Sales Leads Pipeline</h1>
            <p className="text-[11px] sm:text-xs text-[var(--text-secondary)] mt-0.5 sm:mt-1">
              Nurture, track, and close solar customer deals.
            </p>
          </div>
        </div>

        {/* Mobile Compact Action Bar (Starred + New Lead + More Menu) */}
        <div className="flex sm:hidden items-center gap-2 w-full">
          <button
            type="button"
            onClick={() => setShowStarredDrawer(true)}
            style={{
              backgroundColor: starredFilter ? '#C654C3' : 'var(--bg-card)',
              color: starredFilter ? '#FFFFFF' : 'var(--text-primary)',
              borderColor: '#C654C3',
            }}
            className="py-2 px-3 rounded-xl font-bold text-xs flex items-center gap-1.5 transition-all border shadow-sm cursor-pointer ring-1 ring-[#C654C3]/40 whitespace-nowrap"
            title="Open Personal Priority Bucket Drawer"
          >
            <Star className="w-3.5 h-3.5 fill-[#C654C3] text-[#C654C3] shrink-0" />
            <span>Starred</span>
          </button>

          {(hasPermission('sales:lead_add') || hasPermission('leads:create')) && (
            <Link
              href="/leads/new"
              className="flex-1 justify-center py-2 px-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-xs shadow-md flex items-center gap-1.5 transition-all whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5 shrink-0" />
              <span>Add New Lead</span>
            </Link>
          )}

          {(isAdmin || hasPermission('sales:lead_import') || hasPermission('leads:import')) && (
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowMobileMoreMenu((v) => !v)}
                className="p-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-primary)] flex items-center justify-center shadow-sm cursor-pointer"
                aria-label="More actions"
              >
                <MoreVertical className="w-4 h-4" />
              </button>
              {showMobileMoreMenu && (
                <div className="absolute right-0 mt-2 w-56 bg-[var(--bg-card)] border border-[var(--border-color)] rounded-xl shadow-2xl py-1.5 z-50">
                  {isAdmin && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setShowMobileMoreMenu(false);
                          handleExportPdf({ mode: 'selected' });
                        }}
                        className="w-full text-left px-3.5 py-2 text-xs font-semibold text-[#4F7D32] dark:text-[#7bb05c] hover:bg-[#4F7D32]/10 flex items-center justify-between cursor-pointer"
                      >
                        <span className="flex items-center gap-2">
                          <Download className="w-3.5 h-3.5" />
                          <span>Export Selected PDF</span>
                        </span>
                        <span className="text-[10px] font-mono">{selectedIds.length}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setShowMobileMoreMenu(false);
                          handleExportPdf({ mode: '50' });
                        }}
                        className="w-full text-left px-3.5 py-2 text-xs text-[var(--text-primary)] hover:bg-white/5 flex items-center gap-2 cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5 text-[var(--text-secondary)]" />
                        <span>Export Top 50 PDF</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setShowMobileMoreMenu(false);
                          handleExportPdf({ mode: '100' });
                        }}
                        className="w-full text-left px-3.5 py-2 text-xs text-[var(--text-primary)] hover:bg-white/5 flex items-center gap-2 cursor-pointer border-b border-[var(--border-color)]/60"
                      >
                        <Download className="w-3.5 h-3.5 text-[var(--text-secondary)]" />
                        <span>Export Top 100 PDF</span>
                      </button>
                    </>
                  )}
                  {(hasPermission('sales:lead_import') || hasPermission('leads:import')) && (
                    <button
                      type="button"
                      onClick={() => {
                        setShowMobileMoreMenu(false);
                        setShowImportModal(true);
                      }}
                      className="w-full text-left px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] hover:bg-white/5 flex items-center gap-2 cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5 text-[var(--text-secondary)]" />
                      <span>Import CSV</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="hidden sm:flex sm:items-center gap-3 w-auto">
          {/* Quick Starred (Personal Priority Bucket) Button - Opens Right Slide Drawer */}
          <button
            type="button"
            onClick={() => setShowStarredDrawer(true)}
            style={{
              backgroundColor: starredFilter ? '#C654C3' : 'var(--bg-card)',
              color: starredFilter ? '#FFFFFF' : 'var(--text-primary)',
              borderColor: '#C654C3',
            }}
            className="w-full sm:w-auto justify-center py-2 px-2.5 sm:py-2.5 sm:px-3.5 rounded-xl font-bold text-[11px] sm:text-xs flex items-center gap-1.5 transition-all border shadow-md hover:brightness-95 cursor-pointer ring-1 ring-[#C654C3]/40 hover:ring-[#C654C3] whitespace-nowrap"
            title="Open Personal Priority Bucket Drawer"
          >
            <Star className="w-3.5 h-3.5 sm:w-4 sm:h-4 fill-[#C654C3] text-[#C654C3] shrink-0" />
            <span>Starred Bucket</span>
          </button>

          {/* Export PDF Dropdown (Admin Only) */}
          {isAdmin && (
            <div className="relative w-full sm:w-auto" ref={pdfDropdownRef}>
              <button
                type="button"
                onClick={() => setShowPdfExportDropdown(!showPdfExportDropdown)}
                disabled={pdfExporting}
                className="w-full sm:w-auto justify-center py-2 px-2.5 sm:py-2.5 sm:px-4 bg-[var(--bg-card)] hover:bg-[var(--bg-card)] border border-[var(--border-color)] hover:border-[#4F7D32]/50 text-white rounded-lg font-bold text-[11px] sm:text-xs flex items-center gap-1.5 transition-all shadow-md cursor-pointer whitespace-nowrap"
              >
                {pdfExporting ? (
                  <Loader2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 animate-spin text-[#4F7D32] dark:text-[#7bb05c] shrink-0" />
                ) : (
                  <Download className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#4F7D32] dark:text-[#7bb05c] shrink-0" />
                )}
                <span>{pdfExporting ? 'Generating PDF...' : 'Export PDF'}</span>
              </button>

              {showPdfExportDropdown && (
                <div className="absolute right-0 mt-2 w-64 max-w-[calc(100vw-32px)] bg-[var(--bg-card)] border border-[var(--border-color)] rounded-xl shadow-2xl py-1.5 z-50">
                  <div className="px-3 py-1.5 border-b border-[var(--border-color)] text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider">
                    Download Pipeline Leads
                  </div>
                  <button
                    type="button"
                    onClick={() => handleExportPdf({ mode: 'selected' })}
                    className="w-full text-left px-3.5 py-2.5 text-xs font-semibold text-[#4F7D32] dark:text-[#7bb05c] hover:bg-[#4F7D32]/10 flex items-center justify-between cursor-pointer border-b border-[var(--border-color)]/50"
                  >
                    <div className="flex flex-col">
                      <span>Download Selected Leads</span>
                      <span className="text-[10px] text-[var(--text-muted)] font-normal">
                        {selectedIds.length > 0 ? `${selectedIds.length} leads selected` : 'No leads selected'}
                      </span>
                    </div>
                    <span className="bg-[#4F7D32]/20 text-[#4F7D32] dark:text-[#7bb05c] text-[10px] px-2 py-0.5 rounded-full font-mono font-bold">
                      {selectedIds.length}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleExportPdf({ mode: '50' })}
                    className="w-full text-left px-3.5 py-2 text-xs text-[var(--text-primary)] hover:bg-white/5 flex items-center justify-between cursor-pointer"
                  >
                    <span>Download Top 50 Leads</span>
                    <span className="text-[10px] text-[var(--text-muted)]">Filtered</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleExportPdf({ mode: '100' })}
                    className="w-full text-left px-3.5 py-2 text-xs text-[var(--text-primary)] hover:bg-white/5 flex items-center justify-between cursor-pointer"
                  >
                    <span>Download Top 100 Leads</span>
                    <span className="text-[10px] text-[var(--text-muted)]">Filtered</span>
                  </button>
                </div>
              )}
            </div>
          )}


          {(hasPermission('sales:lead_import') || hasPermission('leads:import')) && (
            <button
              onClick={() => setShowImportModal(true)}
              className="w-full sm:w-auto justify-center py-2 px-2.5 sm:py-2.5 sm:px-4 bg-[var(--bg-card)] hover:bg-[var(--bg-card)] border border-[var(--border-color)] hover:border-[var(--border-color)] text-white rounded-lg font-bold text-[11px] sm:text-xs flex items-center gap-1.5 transition-all shadow-md cursor-pointer whitespace-nowrap"
            >
              <Upload className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
              <span>Import CSV</span>
            </button>
          )}
          {(hasPermission('sales:lead_add') || hasPermission('leads:create')) && (
            <Link
              href="/leads/new"
              className="w-full sm:w-auto justify-center py-2 px-2.5 sm:py-2.5 sm:px-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold text-[11px] sm:text-xs shadow-lg shadow-emerald-500/10 flex items-center gap-1.5 transition-all whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
              <span>Add New Lead</span>
            </Link>
          )}
        </div>
      </div>

      {/* Filter and Search Bar Card */}
      <div className="bg-[var(--bg-card)] border border-[var(--border-color)] rounded-xl p-3 sm:p-5 shadow-lg space-y-2.5 sm:space-y-4">
        <form onSubmit={handleSearchSubmit} className="flex flex-col md:flex-row items-center justify-between gap-2.5 sm:gap-4">
          {/* Live Search + Mobile Filter Toggle */}
          <div className="flex items-center gap-2 w-full md:flex-1">
            <div className="relative flex-1 w-full">
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search Name / Mobile / Lead Code..."
                className="block w-full pl-9 pr-9 py-2 sm:py-2.5 bg-slate-955/60 border border-black dark:border-[var(--border-color)] rounded-xl text-[var(--text-primary)] placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-600 text-xs transition-all shadow-inner"
              />
              <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
              {search && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch('');
                    setPage(1);
                  }}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)] hover:text-white transition-all cursor-pointer p-0.5 rounded-full hover:bg-white/10 flex items-center justify-center"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowMobileFilters((v) => !v)}
              className={`md:hidden py-2 px-3 rounded-xl border text-xs font-bold flex items-center gap-1.5 shrink-0 cursor-pointer transition-all bg-[var(--bg-card)] ${
                showMobileFilters || statusFilter || unassignedFilter || prospectPoolFilter || isAdvancedFilterActive || getActiveFilterCount() > 0
                  ? 'border-[#4F7D32] text-[#4F7D32] dark:text-[#7bb05c] ring-1 ring-[#4F7D32]/40'
                  : 'text-[var(--text-primary)] border-[var(--border-color)]'
              }`}
              title="Toggle Filters"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Filters</span>
            </button>
          </div>

          <div className={`${showMobileFilters ? 'grid' : 'hidden'} grid-cols-2 md:flex md:flex-wrap md:items-center gap-2 sm:gap-3 w-full md:w-auto shrink-0 md:justify-end`}>
            {/* Quick Stage Select */}
            <div className="col-span-2 w-full md:w-56">
              <CustomSelect
                buttonClassName="border-black dark:border-[var(--border-color)]"
                disabled={isAdvancedFilterActive}
                options={[
                  { value: '', label: 'All Pipeline Stages' },
                  ...Object.entries(STAGE_BADGES).map(([id, badge]) => ({
                    value: id,
                    label: badge.name,
                    badgeClass: badge.class,
                  })),
                ]}
                value={statusFilter}
                onChange={(val) => {
                  setStatusFilter(val);
                  setPage(1);
                }}
                placeholder="All Pipeline Stages"
              />
            </div>

            {/* Quick Unassigned Toggle Button */}
            <button
              type="button"
              disabled={isAdvancedFilterActive}
              onClick={() => {
                const nextVal = !unassignedFilter;
                setUnassignedFilter(nextVal);
                setPage(1);
                if (nextVal) {
                  setConsultantFilter('');
                  setTlFilter('');
                  setManagerFilter('');
                }
              }}
              style={{ backgroundColor: '#FFD16A', color: '#000000', borderColor: '#000000' }}
              className={`w-full md:w-auto justify-center py-2 px-2.5 sm:py-2.5 sm:px-3.5 rounded-xl font-bold text-[11px] sm:text-xs flex items-center gap-1.5 transition-all border border-black text-black shadow-md hover:brightness-95 whitespace-nowrap ${
                isAdvancedFilterActive
                  ? 'opacity-40 cursor-not-allowed'
                  : unassignedFilter
                  ? 'ring-2 ring-black ring-offset-1 cursor-pointer'
                  : 'cursor-pointer'
              }`}
              title="Filter leads that have not been assigned to any team member"
            >
              <UserCheck className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-black shrink-0" />
              <span>Unassigned Only</span>
            </button>

            {/* Quick Prospect Pool Toggle Button */}
            <button
              type="button"
              onClick={() => {
                const nextVal = !prospectPoolFilter;
                setProspectPoolFilter(nextVal);
                setPage(1);
                if (nextVal) {
                  setStatusFilter('');
                }
              }}
              style={{
                backgroundColor: prospectPoolFilter ? '#2563EB' : 'var(--bg-card)',
                color: prospectPoolFilter ? '#FFFFFF' : 'var(--text-primary)',
                borderColor: prospectPoolFilter ? '#1D4ED8' : 'var(--border-color)',
              }}
              className={`w-full md:w-auto justify-center py-2 px-2.5 sm:py-2.5 sm:px-3.5 rounded-xl font-bold text-[11px] sm:text-xs flex items-center gap-1.5 transition-all border shadow-md hover:brightness-95 whitespace-nowrap ${
                prospectPoolFilter
                  ? 'ring-2 ring-blue-500 ring-offset-1 cursor-pointer'
                  : 'cursor-pointer'
              }`}
              title="Prospect Pool: Worked / Contacted leads (Stage 2, 3, 4, 5, 7, 10, 11, 14) ready for assignment"
            >
              <Zap className={`w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 ${prospectPoolFilter ? 'text-white' : 'text-blue-500'}`} />
              <span>Prospect Pool</span>
            </button>

            {/* Amazon / Flipkart Detailed Filter Trigger Button */}
            <button
              type="button"
              disabled={isAdvancedFilterActive}
              onClick={() => setShowDetailedFilterModal(true)}
              style={{ backgroundColor: '#6FAF4F', color: '#FFFFFF' }}
              className={`w-full md:w-auto justify-center py-2 px-2.5 sm:py-2.5 sm:px-4 rounded-xl font-bold text-[11px] sm:text-xs shadow-md flex items-center gap-1.5 sm:gap-2 transition-all hover:brightness-95 whitespace-nowrap ${
                isAdvancedFilterActive
                  ? 'opacity-40 cursor-not-allowed text-white'
                  : 'text-white cursor-pointer'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
              <span>Filters</span>
              {getActiveFilterCount() > 0 && (
                <span className="bg-slate-955 text-white text-[10px] font-extrabold px-1.5 py-0.5 rounded-full border border-white/20">
                  {getActiveFilterCount()}
                </span>
              )}
            </button>

            {/* Advanced Filters Button */}
            <button
              type="button"
              onClick={() => {
                const nextVal = !isAdvancedFilterActive;
                setIsAdvancedFilterActive(nextVal);
                setPage(1);
              }}
              style={{ backgroundColor: '#AEC4D4', color: '#000000', borderColor: '#000000' }}
              className={`w-full md:w-auto justify-center py-2 px-2.5 sm:py-2.5 sm:px-4 rounded-xl font-bold text-[11px] sm:text-xs shadow-md flex items-center gap-1.5 sm:gap-2 transition-all cursor-pointer border border-black hover:brightness-95 text-black whitespace-nowrap ${
                isAdvancedFilterActive
                  ? 'ring-2 ring-black ring-offset-1'
                  : ''
              }`}
            >
              <Settings className="w-3.5 h-3.5 sm:w-4 sm:h-4 animate-spin-slow text-black shrink-0" />
              <span>Advanced Filters</span>
            </button>

            {/* Clear All Button */}
            {getActiveFilterCount() > 0 || search || isAdvancedFilterActive ? (
              <button
                type="button"
                onClick={handleClearFilters}
                className="py-2.5 px-3 bg-slate-955 border border-[var(--border-color)] hover:bg-[var(--bg-card)] text-[var(--text-secondary)] hover:text-white rounded-xl text-xs transition-all cursor-pointer"
              >
                Reset All
              </button>
            ) : null}
          </div>
        </form>

        {isAdvancedFilterActive && (
          <div className="pt-4 border-t border-[var(--border-color)]/60 animate-fade-in-down">
            <div 
              style={{ backgroundColor: '#0D1C42', color: '#F0F6FC' }}
              className="dark rounded-xl p-4 sm:p-5 border border-[#1e3268] space-y-4 relative z-20 shadow-xl text-white"
            >
              <div className="flex justify-between items-center">
                <h3 className="text-xs font-extrabold text-[#AEC4D4] uppercase tracking-widest">Advanced Query Compiler</h3>
                <span className="text-[11px] font-semibold" style={{ color: '#AEC4D4' }}>Construct nested logical AND/OR groups</span>
              </div>
              <AdvancedQueryBuilder
                onChange={(query) => {
                  setAdvancedQueryObj(query);
                  setPage(1);
                }}
                onClear={() => {
                  setAdvancedQueryObj(null);
                  setPage(1);
                }}
                initialQuery={advancedQueryObj || undefined}
              />
            </div>
          </div>
        )}

        {/* Active Applied Filter Tags Bar */}
        {(getActiveFilterCount() > 0 || isAdvancedFilterActive) && (
          <div className="pt-3 border-t border-[var(--border-color)] flex flex-wrap items-center gap-2 text-xs">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] flex items-center gap-1">
              <Filter className="w-3 h-3 text-emerald-500" /> Active Filters:
            </span>
            {isAdvancedFilterActive && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-100 text-blue-900 dark:bg-blue-950/70 dark:text-blue-300 text-[11px] font-bold">
                Advanced Rules Active
                <X 
                  className="w-3 h-3 cursor-pointer opacity-70 hover:opacity-100 ml-0.5" 
                  onClick={() => {
                    setIsAdvancedFilterActive(false);
                    setAdvancedQueryObj(null);
                    setPage(1);
                  }} 
                />
              </span>
            )}
            {prospectPoolFilter && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-100 text-blue-900 dark:bg-blue-950/70 dark:text-blue-300 text-[11px] font-bold">
                Prospect Pool Active
                <X className="w-3 h-3 cursor-pointer opacity-70 hover:opacity-100 ml-0.5" onClick={() => setProspectPoolFilter(false)} />
              </span>
            )}
            {starredFilter && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#C654C3]/15 text-[#C654C3] dark:text-[#E88BE5] text-[11px] font-bold border border-[#C654C3]/30">
                <Star className="w-3 h-3 fill-[#C654C3] text-[#C654C3]" />
                Starred Bucket
                <X className="w-3 h-3 cursor-pointer opacity-70 hover:opacity-100 ml-0.5" onClick={() => setStarredFilter(false)} />
              </span>
            )}
            {unassignedFilter && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100 text-amber-900 dark:bg-amber-950/70 dark:text-amber-300 text-[11px] font-bold">
                Unassigned Leads Only
                <X className="w-3 h-3 cursor-pointer opacity-70 hover:opacity-100 ml-0.5" onClick={() => setUnassignedFilter(false)} />
              </span>
            )}
            {statusFilter && statusFilter.split(',').map(st => {
              const badge = STAGE_BADGES[st] || STAGE_BADGES[Number(st)];
              const badgeClass = badge?.class || 'bg-slate-200 text-slate-800 dark:bg-slate-900/80 dark:text-slate-300 font-extrabold';
              return (
                <span key={`st-${st}`} className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] ${badgeClass}`}>
                  Stage: {badge?.name || st}
                  <X 
                    className="w-3 h-3 cursor-pointer opacity-70 hover:opacity-100 ml-0.5" 
                    onClick={() => {
                      const remaining = statusFilter.split(',').filter(s => s !== st).join(',');
                      setStatusFilter(remaining);
                    }} 
                  />
                </span>
              );
            })}
            {connectionFilter && connectionFilter.split(',').map(ct => {
              const badgeClass = CONNECTION_BADGES[ct?.toLowerCase()] || 'bg-slate-200 text-slate-800 dark:bg-slate-900/80 dark:text-slate-300 font-extrabold';
              return (
                <span key={`ct-${ct}`} className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] capitalize ${badgeClass}`}>
                  Type: {ct}
                  <X className="w-3 h-3 cursor-pointer opacity-70 hover:opacity-100 ml-0.5" onClick={() => setConnectionFilter(connectionFilter.split(',').filter(s => s !== ct).join(','))} />
                </span>
              );
            })}
            {sourceFilter && sourceFilter.split(',').map(src => (
              <span key={`src-${src}`} className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-100 text-purple-900 dark:bg-purple-950/70 dark:text-purple-300 text-[11px] font-bold capitalize">
                Source: {src}
                <X className="w-3 h-3 cursor-pointer opacity-70 hover:opacity-100 ml-0.5" onClick={() => setSourceFilter(sourceFilter.split(',').filter(s => s !== src).join(','))} />
              </span>
            ))}
            {cityFilter && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-900 dark:bg-emerald-950/70 dark:text-emerald-300 text-[11px] font-bold">
                City: {cityFilter}
                <X className="w-3 h-3 cursor-pointer opacity-70 hover:opacity-100 ml-0.5" onClick={() => setCityFilter('')} />
              </span>
            )}
            {localitiesFilter && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-900 dark:bg-emerald-950/70 dark:text-emerald-300 text-[11px] font-bold">
                <MapPin className="w-3 h-3 opacity-80" />
                Territory: {localitiesFilter.split(',').map(s => s.trim()).filter(Boolean).join(', ')}
                <X className="w-3 h-3 cursor-pointer opacity-70 hover:opacity-100 ml-0.5" onClick={() => setLocalitiesFilter('')} />
              </span>
            )}
            {divisionFilter && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-100 text-teal-900 dark:bg-teal-950/70 dark:text-teal-300 text-[11px] font-bold">
                Division: {divisionFilter}
                <X className="w-3 h-3 cursor-pointer opacity-70 hover:opacity-100 ml-0.5" onClick={() => setDivisionFilter('')} />
              </span>
            )}
            {stateFilter && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-900 dark:bg-emerald-950/70 dark:text-emerald-300 text-[11px] font-bold">
                State: {stateFilter}
                <X className="w-3 h-3 cursor-pointer opacity-70 hover:opacity-100 ml-0.5" onClick={() => setStateFilter('')} />
              </span>
            )}
            {consultantFilter && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-900 dark:bg-emerald-950/70 dark:text-emerald-300 text-[11px] font-bold">
                Consultant Assigned
                <X className="w-3 h-3 cursor-pointer opacity-70 hover:opacity-100 ml-0.5" onClick={() => setConsultantFilter('')} />
              </span>
            )}
            {tlFilter && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-100 text-teal-900 dark:bg-teal-950/70 dark:text-teal-300 text-[11px] font-bold">
                TL Assigned
                <X className="w-3 h-3 cursor-pointer opacity-70 hover:opacity-100 ml-0.5" onClick={() => setTlFilter('')} />
              </span>
            )}
            {managerFilter && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-100 text-indigo-900 dark:bg-indigo-950/70 dark:text-indigo-300 text-[11px] font-bold">
                Manager Assigned
                <X className="w-3 h-3 cursor-pointer opacity-70 hover:opacity-100 ml-0.5" onClick={() => setManagerFilter('')} />
              </span>
            )}
            {(dateFromFilter || dateToFilter) && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-pink-100 text-pink-900 dark:bg-pink-950/70 dark:text-pink-300 text-[11px] font-bold">
                Date: {dateFromFilter || '...'} to {dateToFilter || '...'}
                <X className="w-3 h-3 cursor-pointer opacity-70 hover:opacity-100 ml-0.5" onClick={() => { setDateFromFilter(''); setDateToFilter(''); }} />
              </span>
            )}
            <button
              onClick={handleClearFilters}
              className="text-[10px] font-bold text-[var(--text-secondary)] hover:text-red-400 underline underline-offset-2 ml-1 cursor-pointer"
            >
              Clear all
            </button>
          </div>
        )}
      </div>

      {/* Bulk Actions Banner */}
      {selectedIds.length > 0 && (
        <div className="bg-[var(--bg-card)]/60 border border-[var(--border-color)]/80 rounded-xl p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-lg">
          <div className="flex items-center gap-2">
            <div className="w-2.5 h-2.5 rounded-full bg-emerald-600 animate-ping shrink-0" />
            <span className="text-xs font-semibold text-[var(--text-primary)]">
              <strong>{selectedIds.length}</strong> leads selected {selectedIds.length === total ? "(all matching leads across pages)" : ""}
            </span>
          </div>
          <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 sm:flex-wrap w-full sm:w-auto">
            {canAccessPowerDialer(user) && (
              <button
                type="button"
                onClick={handleSendToDialer}
                disabled={sendingToDialer}
                style={{ backgroundColor: '#4F7D32', color: '#FFFFFF' }}
                className="w-full sm:w-auto justify-center py-2 px-2.5 sm:px-4 hover:brightness-95 text-white rounded-lg font-bold text-[11px] sm:text-xs shadow-md transition-all flex items-center gap-1.5 cursor-pointer font-sans disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
                title="Send selected leads to your personal Power Dialer queue (Tools → Power Dialer)"
              >
                {sendingToDialer ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                ) : (
                  <Phone className="w-3.5 h-3.5 shrink-0" />
                )}
                <span>Send to Dialer ({selectedIds.length})</span>
              </button>
            )}
            {isAdmin && (
              <button
                type="button"
                onClick={() => handleExportPdf({ mode: 'selected' })}
                disabled={pdfExporting}
                style={{ borderColor: '#4F7D32' }}
                className="w-full sm:w-auto justify-center py-2 px-2.5 sm:px-4 bg-transparent hover:bg-[#4F7D32]/10 border !text-[#4F7D32] dark:!text-[#7bb05c] rounded-lg font-bold text-[11px] sm:text-xs shadow-sm transition-all flex items-center gap-1.5 cursor-pointer font-sans disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
                title="Download selected leads as a formatted PDF report"
              >
                {pdfExporting ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin !text-[#4F7D32] dark:!text-[#7bb05c] shrink-0" />
                ) : (
                  <Download className="w-3.5 h-3.5 !text-[#4F7D32] dark:!text-[#7bb05c] shrink-0" />
                )}
                <span>Download PDF ({selectedIds.length})</span>
              </button>
            )}
            {(hasPermission('leads:assign') || user?.role === 'admin' || user?.role === 'director' || user?.role?.startsWith('admin:')) && (
              <>
                <button
                  onClick={() => {
                    setBulkAssignStage('UNCHANGED');
                    setShowBulkAssignModal(true);
                  }}
                  style={{ backgroundColor: '#6FAF4F', color: '#FFFFFF' }}
                  className="w-full sm:w-auto justify-center py-2 px-2.5 sm:px-4 hover:brightness-95 text-white rounded-lg font-bold text-[11px] sm:text-xs shadow-md transition-all flex items-center gap-1.5 cursor-pointer font-sans whitespace-nowrap"
                >
                  <UserCheck className="w-3.5 h-3.5 shrink-0" />
                  <span>Assign Member</span>
                </button>
                <button
                  onClick={() => {
                    setBulkStage('UNCHANGED');
                    setShowBulkStageModal(true);
                  }}
                  style={{ backgroundColor: '#6FAF4F', color: '#FFFFFF' }}
                  className="w-full sm:w-auto justify-center py-2 px-2.5 sm:px-4 hover:brightness-95 text-white rounded-lg font-bold text-[11px] sm:text-xs shadow-md transition-all flex items-center gap-1.5 cursor-pointer font-sans whitespace-nowrap"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
                  <span>Change Stage</span>
                </button>
              </>
            )}
            {(user?.role === 'admin' || user?.role === 'director' || user?.role?.startsWith('admin:')) && (
              <button
                onClick={() => {
                  setBulkRevertRemark('');
                  setBulkRevertClearHistory(true);
                  setShowBulkRevertFreshModal(true);
                }}
                style={{ backgroundColor: '#6FAF4F', color: '#FFFFFF' }}
                className="w-full sm:w-auto justify-center py-2 px-2.5 sm:px-4 hover:brightness-95 text-white rounded-lg font-bold text-[11px] sm:text-xs shadow-md transition-all flex items-center gap-1.5 cursor-pointer font-sans whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                <span>Revert to Fresh</span>
              </button>
            )}
            {hasPermission('leads:delete') && (
              <button
                onClick={handleBulkDelete}
                className="w-full sm:w-auto justify-center py-2 px-2.5 sm:px-4 bg-transparent hover:bg-red-50 dark:hover:bg-red-950/25 border border-red-600 dark:border-red-500 !text-red-700 dark:!text-red-400 rounded-lg font-bold text-[11px] sm:text-xs shadow-sm transition-all flex items-center gap-1.5 cursor-pointer font-sans whitespace-nowrap"
              >
                <Trash2 className="w-3.5 h-3.5 !text-red-700 dark:!text-red-400 shrink-0" />
                <span>Delete Leads</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Leads Table Card */}
      <div className="bg-[var(--bg-card)] border border-[var(--border-color)] rounded-xl overflow-hidden shadow-xl">
        {/* Table Header Control Bar */}
        <div className="p-4 border-b border-[var(--border-color)] bg-[var(--bg-card)]/20 flex flex-col sm:flex-row items-center justify-between gap-4">
          <form onSubmit={handleArbitrarySelectSubmit} className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-[var(--text-primary)]">Arbitrary Select (Display & Select Leads):</span>
            <div className="flex items-center">
              <input
                type="number"
                min="1"
                placeholder="Enter count (e.g. 100)..."
                value={customSelectVal}
                onChange={(e) => {
                  const val = e.target.value;
                  setCustomSelectVal(val);
                  if (val === '') {
                    setSelectedIds([]);
                    if (limit !== 25 || page !== 1) {
                      setLimit(25);
                      setPage(1);
                    }
                  }
                }}
                className="w-40 px-3 py-1.5 bg-[var(--bg-main)] border border-black dark:border-[var(--border-color)] rounded-l-lg text-[var(--text-primary)] focus:outline-none focus:ring-1 focus:ring-emerald-500 text-xs"
              />
              <button
                type="submit"
                style={{ backgroundColor: '#6FAF4F', color: '#FFFFFF' }}
                className="py-1.5 px-4 hover:brightness-95 text-white rounded-r-lg text-xs font-bold transition-all cursor-pointer shadow-md"
              >
                Select & Show All
              </button>
            </div>
          </form>

          {selectedIds.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setSelectedIds([]);
                setCustomSelectVal('');
                if (limit !== 25 || page !== 1) {
                  setLimit(25);
                  setPage(1);
                } else {
                  fetchLeads();
                }
              }}
              className="py-1.5 px-3 bg-transparent hover:bg-red-50 dark:hover:bg-red-950/25 border border-red-600 dark:border-red-500 !text-red-700 dark:!text-red-400 rounded-lg text-xs font-bold transition-all cursor-pointer shadow-sm"
            >
              Clear Selection ({selectedIds.length})
            </button>
          )}
        </div>

        {/* Mobile Card View (Zero Horizontal Scroll) */}
        <div className="md:hidden">
          {leads.length > 0 && !loading && (
            <div className="px-3.5 py-2.5 border-b border-[var(--border-color)] bg-[var(--bg-main)]/30 flex items-center justify-between">
              <label className="flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={leads.length > 0 && leads.map(l => l.id).every((id) => selectedIds.includes(id))}
                  onChange={handleSelectAllToggle}
                  className="w-4 h-4 rounded border-[var(--border-color)] bg-[var(--bg-main)] text-emerald-600 focus:ring-0 cursor-pointer"
                />
                <span>Select All on Page ({leads.length})</span>
              </label>
            </div>
          )}

          {loading ? (
            <div className="py-10 text-center text-[var(--text-muted)] text-xs">
              Fetching active opportunities...
            </div>
          ) : leads.length === 0 ? (
            <div className="py-10 text-center text-[var(--text-muted)] text-xs">
              No leads found matching current criteria.
            </div>
          ) : (
            <div className="p-3 space-y-2.5">
              {leads.map((lead) => {
                const stage = getLeadEffectiveStage(lead);
                const connectionClass = CONNECTION_BADGES[lead.connectionType] || 'bg-slate-200 text-slate-800 dark:bg-slate-900/80 dark:text-slate-300 font-extrabold';
                const assigned = getLeadAssignedDisplay(lead, user);
                const leadStar = lead.starredBy && lead.starredBy.length > 0 ? lead.starredBy[0] : null;
                const isUnassigned = !lead.consultant?.id && !lead.tl?.id && !lead.manager?.id && !lead.consultant && !lead.tl && !lead.manager;
                const displayMobile = lead.mobile?.startsWith('AID-') ? 'N/A' : (lead.mobile?.includes('-#') ? lead.mobile.split('-#')[0] : lead.mobile);

                return (
                  <div
                    key={`mobile-${lead.id}`}
                    onClick={(e) => {
                      const target = e.target as HTMLElement;
                      if (target.closest('input, button, a')) return;
                      const rect = e.currentTarget.getBoundingClientRect();
                      if (e.clientX >= rect.left + rect.width / 2) {
                        handleNavigateToLead(lead.id, e);
                      }
                    }}
                    className={`rounded-xl border border-[var(--border-color)] bg-[var(--bg-main)]/35 p-3 space-y-2 transition-all ${
                      selectedIds.includes(lead.id) ? 'ring-1 ring-[#4F7D32] bg-emerald-600/[0.05]' : ''
                    } ${lead.isUnreachable ? 'border-l-2 border-l-red-500' : ''} ${!lead.isActive ? 'opacity-75' : ''}`}
                  >
                    {/* Top Row: Checkbox + Lead Code + Stage & Connection Badges */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(lead.id)}
                          onChange={() => handleSelectToggle(lead.id)}
                          className="w-4 h-4 rounded border-[var(--border-color)] bg-[var(--bg-main)] text-emerald-600 focus:ring-0 shrink-0 cursor-pointer"
                        />
                        <button
                          type="button"
                          onClick={(e) => handleNavigateToLead(lead.id, e)}
                          className="font-mono font-bold text-[11px] text-[var(--text-secondary)] hover:text-emerald-500 cursor-pointer shrink-0"
                        >
                          {lead.leadCode}
                        </button>
                      </div>
                      <div className="flex items-center gap-1.5 flex-wrap justify-end">
                        <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${connectionClass}`}>
                          {lead.connectionType}
                        </span>
                        <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${stage.class}`}>
                          {stage.name}
                        </span>
                      </div>
                    </div>

                    {/* Customer Name */}
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={(e) => handleNavigateToLead(lead.id, e)}
                        className="text-sm font-bold text-[var(--text-primary)] hover:text-emerald-500 text-left truncate cursor-pointer"
                      >
                        {lead.customerName}
                      </button>
                      {lead.isUnreachable && (
                        <span className="text-[9px] bg-red-100 dark:bg-red-500/10 text-red-700 dark:text-red-400 border border-red-200 dark:border-red-500/20 rounded-full px-1.5 py-0.5 font-bold uppercase shrink-0">
                          Unreachable
                        </span>
                      )}
                    </div>

                    {/* Details Grid: Mobile, City/Division, Assigned To */}
                    <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-[11px] pt-0.5">
                      <div className="flex items-center gap-1.5 text-[var(--text-primary)] font-mono">
                        <Phone className="w-3 h-3 text-[#4F7D32] shrink-0" />
                        <span className="truncate">{displayMobile}</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-[var(--text-secondary)] justify-end min-w-0">
                        <MapPin className="w-3 h-3 text-purple-600 dark:text-purple-400 shrink-0" />
                        <span className="truncate">{[lead.city, lead.division].filter(Boolean).join(', ') || '—'}</span>
                      </div>
                    </div>

                    {/* Bottom Row: Assigned To + Quick Actions */}
                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--border-color)]/60">
                      <div className="text-[11px] truncate">
                        <span className="text-[var(--text-muted)]">Assigned: </span>
                        {assigned ? (
                          <Link href={`/team?userId=${assigned.id}`} className="font-semibold text-[var(--text-primary)] hover:underline">
                            {assigned.name}
                          </Link>
                        ) : (
                          <span className="text-[var(--text-muted)] italic">Unassigned</span>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={(e) => handleOpenStarModal(lead, e)}
                          className={`p-1.5 rounded-lg border transition-all cursor-pointer ${
                            leadStar
                              ? 'bg-[#C654C3]/15 text-[#C654C3] border-[#C654C3]/30'
                              : 'border-[var(--border-color)] text-slate-400 hover:text-[#C654C3]'
                          }`}
                          title="Priority Bucket"
                        >
                          <Star className={`w-3.5 h-3.5 ${leadStar ? 'fill-[#C654C3] text-[#C654C3]' : ''}`} />
                        </button>

                        {isUnassigned ? (
                          <span className="p-1.5 text-[#4F7D32]" title="Unassigned — locked">
                            <Lock className="w-3.5 h-3.5" />
                          </span>
                        ) : (
                          <>
                            {(hasPermission('sales:lead_track') || hasPermission('leads:track')) && (
                              <button
                                type="button"
                                onClick={() => handleOpenTracker(lead)}
                                style={{ backgroundColor: '#6FAF4F', color: '#FFFFFF', borderColor: '#5e9942' }}
                                className="p-1.5 rounded-lg border cursor-pointer"
                                title="Track Lead Journey"
                              >
                                <Truck className="w-3.5 h-3.5 text-white" />
                              </button>
                            )}
                            {hasPermission('leads:edit') && (
                              <Link
                                href={`/leads/${lead.id}?edit=true`}
                                style={{ backgroundColor: '#6FAF4F', color: '#FFFFFF', borderColor: '#5e9942' }}
                                className="p-1.5 rounded-lg border"
                                title="Edit Lead Info"
                              >
                                <Edit2 className="w-3.5 h-3.5 text-white" />
                              </Link>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[1100px]">
            <thead>
              <tr className="border-b border-[var(--border-color)] bg-[var(--bg-card)]/10 text-[var(--text-secondary)] text-xs font-semibold uppercase tracking-wider">
                <th className="py-4 px-4 w-12 text-center">
                  <input
                    type="checkbox"
                    checked={leads.length > 0 && leads.map(l => l.id).every((id) => selectedIds.includes(id))}
                    onChange={handleSelectAllToggle}
                    className="w-4 h-4 rounded border-[var(--border-color)] bg-[var(--bg-main)] text-emerald-600 dark:text-emerald-400 focus:ring-0 focus:ring-offset-0 cursor-pointer"
                  />
                </th>
                <th className="py-4 px-4 w-28">Lead ID</th>
                <th className="py-4 px-4 w-28">Customer</th>
                <th className="py-4 px-4 w-32">Mobile</th>
                <th className="py-4 px-4 w-36">City / Division</th>
                <th className="py-4 px-4 w-32">Connection</th>
                <th className="py-4 px-4 w-44">Pipeline Stage</th>
                <th className="py-4 px-4 w-40">Assigned to</th>
                <th className="py-4 px-4 w-36 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-sm">
              {loading ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-[var(--text-muted)] text-xs">
                    Fetching active opportunities...
                  </td>
                </tr>
              ) : leads.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-[var(--text-muted)] text-xs">
                    No leads found matching current criteria.
                  </td>
                </tr>
              ) : (
                leads.map((lead, index) => {
                  const stage = getLeadEffectiveStage(lead);
                  const connectionClass = CONNECTION_BADGES[lead.connectionType] || 'bg-slate-200 text-slate-800 dark:bg-slate-900/80 dark:text-slate-300 font-extrabold';
                  
                  return (
                    <tr
                      key={lead.id}
                      onMouseDown={(e) => handleRowMouseDown(index, lead.id, e)}
                      onDoubleClick={(e) => handleRowDoubleClick(index, lead.id, e)}
                      onMouseEnter={() => handleRowMouseEnter(index)}
                      className={`group/row hover:bg-[var(--bg-card)]/30 transition-all ${isDragSelecting ? 'select-none' : ''} ${
                        lead.isUnreachable ? 'bg-red-500/[0.01] border-l-2 border-l-red-500' : ''
                      } ${
                        !lead.isActive ? 'opacity-70 border-l-2 border-l-slate-650 bg-[var(--bg-card)]/[0.08]' : ''
                      } ${selectedIds.includes(lead.id) ? 'bg-emerald-600/[0.04]' : ''}`}
                    >
                      <td className="py-3.5 px-4 text-center w-12">
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(lead.id)}
                          onChange={() => handleSelectToggle(lead.id)}
                          className="w-4 h-4 rounded border-[var(--border-color)] bg-[var(--bg-main)] text-emerald-600 dark:text-emerald-400 focus:ring-0 focus:ring-offset-0 cursor-pointer"
                        />
                      </td>
                      <td className="py-3.5 px-4 font-mono font-bold text-xs w-28">
                        <button
                          type="button"
                          onClick={(e) => handleNavigateToLead(lead.id, e)}
                          className="font-mono font-bold text-xs text-[var(--text-primary)] hover:text-emerald-500 dark:hover:text-emerald-400 hover:underline cursor-pointer text-left transition-colors"
                          title="Open Lead Details"
                        >
                          {lead.leadCode}
                        </button>
                      </td>
                      <td 
                        onClick={(e) => handleNavigateToLead(lead.id, e)}
                        className="py-3.5 px-4 font-bold text-white w-48 cursor-pointer group/name hover:bg-white/5 transition-colors"
                        title="Click to open lead"
                      >
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-bold text-white group-hover/name:text-emerald-500 dark:group-hover/name:text-emerald-400 group-hover/name:underline transition-colors">
                            {lead.customerName}
                          </span>
                          {(() => {
                            try {
                              if (lead.otherData) {
                                const parsed = typeof lead.otherData === 'string' ? JSON.parse(lead.otherData) : lead.otherData;
                                if (parsed && parsed.linkedLeadCode) {
                                  return (
                                    <span
                                      style={{ backgroundColor: '#9E7EB5', color: '#FFFFFF', borderColor: '#9E7EB5' }}
                                      className="text-[9px] bg-[#9E7EB5] text-white border border-[#9E7EB5] rounded-full px-2 py-0.5 font-bold flex items-center shrink-0"
                                      title={`Linked to Lead #${parsed.linkedLeadCode}`}
                                    >
                                      Linked
                                    </span>
                                  );
                                }
                              }
                            } catch (e) {}
                            return null;
                          })()}
                          {lead.isUnreachable && (
                            <span className="text-[9px] bg-red-100 dark:bg-red-500/10 text-red-700 dark:text-red-400 border border-red-200 dark:border-red-500/20 rounded-full px-2 py-0.25 font-bold uppercase tracking-wider flex items-center gap-0.5 shrink-0">
                              <AlertCircle className="w-2.5 h-2.5" />
                              <span>Unreachable</span>
                            </span>
                          )}
                          {!lead.isActive && (
                            <span className="text-[9px] bg-slate-500/15 text-[var(--text-secondary)] border border-slate-550/20 rounded-full px-2 py-0.25 font-bold uppercase tracking-wider shrink-0">
                              Inactive
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-[var(--text-primary)] font-mono text-xs w-32">
                        {lead.mobile?.startsWith('AID-') ? 'N/A' : (lead.mobile?.includes('-#') ? lead.mobile.split('-#')[0] : lead.mobile)}
                      </td>
                      <td className="py-3.5 px-4 text-[var(--text-primary)] w-36">
                        <div className="flex flex-col">
                          <span className="font-semibold text-white">{lead.city || '—'}</span>
                          {lead.division && (
                            <span className="text-xs text-purple-700 dark:text-purple-300 font-bold tracking-tight flex items-center gap-1 mt-0.5" title={`Division: ${lead.division}`}>
                              <MapPin className="w-3.5 h-3.5 text-purple-700 dark:text-purple-400 shrink-0 stroke-[2.2]" />
                              <span className="truncate max-w-[140px]">{lead.division}</span>
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 w-32">
                        <span className={`inline-block text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider ${connectionClass}`}>
                          {lead.connectionType}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 w-44">
                        <div className="flex flex-col gap-1">
                          <span className={`inline-block text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider ${stage.class}`}>
                            {stage.name}
                          </span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-medium text-[var(--text-primary)] w-40">
                        {(() => {
                          const assigned = getLeadAssignedDisplay(lead, user);
                          return assigned ? (
                            <Link href={`/team?userId=${assigned.id}`} className="text-[var(--text-primary)] hover:text-emerald-400 hover:underline font-semibold">
                              {assigned.name}
                            </Link>
                          ) : (
                            <span className="text-[var(--text-muted)] text-xs italic">Unassigned</span>
                          );
                        })()}
                      </td>
                      <td className="py-3.5 px-4 text-center w-36">
                        <div className="flex items-center justify-center gap-1.5">
                          {/* Priority Bucket Star Action */}
                          {(() => {
                            const leadStar = lead.starredBy && lead.starredBy.length > 0 ? lead.starredBy[0] : null;
                            return (
                              <button
                                type="button"
                                onClick={(e) => handleOpenStarModal(lead, e)}
                                title={leadStar ? `Starred (${leadStar.priority.toUpperCase()})${leadStar.reason ? ': ' + leadStar.reason : ''}` : "Add to Priority Bucket"}
                                className={`p-1.5 rounded-lg transition-all cursor-pointer flex items-center justify-center shrink-0 ${
                                  leadStar
                                    ? 'bg-[#C654C3]/15 text-[#C654C3] border border-[#C654C3]/30 opacity-100 shadow-sm'
                                    : 'text-slate-400 hover:text-[#C654C3] hover:bg-[var(--bg-card)] opacity-0 group-hover/row:opacity-100 focus:opacity-100'
                                }`}
                              >
                                <Star className={`w-4 h-4 transition-all ${
                                  leadStar
                                    ? 'fill-[#C654C3] text-[#C654C3]'
                                    : 'stroke-[2]'
                                }`} />
                              </button>
                            );
                          })()}

                          {(() => {
                            const isUnassigned = !lead.consultant?.id && !lead.tl?.id && !lead.manager?.id && !lead.consultant && !lead.tl && !lead.manager;
                            if (isUnassigned) {
                              return (
                                <span
                                  className="p-1 flex items-center justify-center cursor-not-allowed border-0 outline-none bg-transparent"
                                  title="Lead is unassigned — actions & tracking locked"
                                >
                                  <Lock className="w-4 h-4" style={{ color: '#4F7D32' }} strokeWidth={2.4} />
                                </span>
                              );
                            }
                            return (
                              <>
                                {(hasPermission('sales:lead_track') || hasPermission('leads:track')) && (
                                  <button
                                    onClick={() => handleOpenTracker(lead)}
                                    style={{ backgroundColor: '#6FAF4F', color: '#FFFFFF', borderColor: '#5e9942' }}
                                    className="p-1.5 rounded-lg hover:brightness-95 text-white border transition-all cursor-pointer flex items-center justify-center shadow-sm active:scale-95"
                                    title="Track Lead Journey"
                                  >
                                    <Truck className="w-4.5 h-4.5 stroke-[2.2] text-white stroke-white" stroke="#FFFFFF" />
                                  </button>
                                )}
                                {hasPermission('leads:edit') && (
                                  <Link
                                    href={`/leads/${lead.id}?edit=true`}
                                    style={{ backgroundColor: '#6FAF4F', color: '#FFFFFF', borderColor: '#5e9942' }}
                                    className="p-1.5 rounded-lg hover:brightness-95 text-white border transition-all flex items-center justify-center shadow-sm active:scale-95"
                                    title="Edit Lead Info"
                                  >
                                    <Edit2 className="w-4.5 h-4.5 stroke-[2.2] text-white stroke-white" stroke="#FFFFFF" />
                                  </Link>
                                )}
                                {!lead.isActive && hasPermission('leads:edit') && (
                                  <button
                                    onClick={() => handleActivateLead(lead.id)}
                                    style={{ backgroundColor: '#6FAF4F', color: '#FFFFFF', borderColor: '#5e9942' }}
                                    className="p-1.5 rounded-lg hover:brightness-95 text-white border transition-all cursor-pointer flex items-center justify-center shadow-sm active:scale-95"
                                    title="Activate Lead"
                                  >
                                    <Check className="w-4.5 h-4.5 stroke-[2.5] text-white stroke-white" stroke="#FFFFFF" />
                                  </button>
                                )}
                                {hasPermission('leads:delete') && (
                                  <button
                                    onClick={() => handleDeleteLead(lead.id)}
                                    style={{ backgroundColor: '#6FAF4F', color: '#FFFFFF', borderColor: '#5e9942' }}
                                    className="p-1.5 rounded-lg hover:brightness-95 text-white border transition-all cursor-pointer flex items-center justify-center shadow-sm active:scale-95"
                                    title={lead.isActive ? "Deactivate Opportunity" : "Delete Lead permanently"}
                                  >
                                    <Trash2 className="w-4.5 h-4.5 stroke-[2.2] text-white stroke-white" stroke="#FFFFFF" />
                                  </button>
                                )}
                              </>
                            );
                          })()}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Panel */}
        {totalPages > 1 && (
          <div className="p-4 border-t border-[var(--border-color)] bg-[var(--bg-card)]/10 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-center sm:text-left">
            <span className="text-[var(--text-secondary)]">
              Showing page <strong>{page}</strong> of <strong>{totalPages}</strong> (<strong>{total}</strong> leads total)
            </span>
            <div className="flex gap-2">
              <button
                disabled={page === 1}
                onClick={() => setPage(page - 1)}
                className="py-1.5 px-3 bg-[var(--bg-card)] border border-[var(--border-color)] hover:border-[var(--border-color)] text-[var(--text-primary)] disabled:opacity-40 disabled:cursor-not-allowed rounded-lg flex items-center gap-1 transition-all"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>Prev</span>
              </button>
              <button
                disabled={page === totalPages}
                onClick={() => setPage(page + 1)}
                className="py-1.5 px-3 bg-[var(--bg-card)] border border-[var(--border-color)] hover:border-[var(--border-color)] text-[var(--text-primary)] disabled:opacity-40 disabled:cursor-not-allowed rounded-lg flex items-center gap-1 transition-all"
              >
                <span>Next</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* CSV IMPORT MODAL */}
      {mounted && showImportModal && (hasPermission('sales:lead_import') || hasPermission('leads:import')) && createPortal(
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm px-4 overflow-y-auto">
          <div className="w-full max-w-4xl bg-[var(--bg-card)] border border-[var(--border-color)] rounded-2xl shadow-2xl overflow-hidden my-8 animate-fade-in-up">
            <div className="p-6 border-b border-[var(--border-color)] bg-[var(--bg-card)]/20 flex justify-between items-center">
              <div className="flex items-center gap-2">
                <Upload className="w-5 h-5 text-[#4F7D32]" />
                <h3 className="text-sm font-bold uppercase tracking-wider text-white">Import Leads from CSV</h3>
              </div>
              <button 
                onClick={handleCloseImportModal} 
                disabled={importing} 
                className="text-[var(--text-secondary)] hover:text-white transition-all disabled:opacity-30 disabled:pointer-events-none"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-6 max-h-[80vh] overflow-y-auto">
              {/* File Selector */}
              {!csvFile ? (
                <div className="border-2 border-dashed border-[var(--border-color)] rounded-xl p-8 text-center bg-[var(--bg-main)]/20 flex flex-col items-center justify-center hover:border-[var(--border-color)] transition-all">
                  <div className="w-12 h-12 rounded-full bg-[var(--bg-card)] flex items-center justify-center mb-4">
                    <Upload className="w-6 h-6 text-[var(--text-secondary)]" />
                  </div>
                  <p className="text-xs font-semibold text-[var(--text-primary)]">Select a CSV leads dataset to begin</p>
                  <p className="text-[10px] text-[var(--text-muted)] mt-1 mb-4">
                    Required fields: Customer Name, Contact Number
                  </p>
                  <label className="cursor-pointer py-2 px-4 bg-[#4F7D32] hover:bg-[#426a2a] text-white rounded-lg font-bold text-xs shadow-md transition-colors">
                    Choose CSV File
                    <input
                      type="file"
                      accept=".csv"
                      className="hidden"
                      onChange={handleCSVFileChange}
                    />
                  </label>
                </div>
              ) : (
                <div className="space-y-6">
                  {/* File info banner */}
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-[var(--bg-main)]/40 p-4 border border-[var(--border-color)] rounded-xl">
                    <div className="text-xs">
                      <p className="text-[var(--text-secondary)] font-semibold">Selected File: <span className="text-white">{csvFile.name}</span></p>
                      <p className="text-[var(--text-muted)] mt-0.5">Detected: <strong className="text-[#4F7D32]">{csvRows.length}</strong> records and <strong className="text-[#4F7D32]">{csvHeaders.length}</strong> headers.</p>
                    </div>
                    <button
                      onClick={() => { setCsvFile(null); setCsvHeaders([]); setCsvRows([]); setImportResult(null); }}
                      disabled={importing}
                      className="text-xs text-red-400 hover:text-red-300 font-bold disabled:opacity-30 disabled:pointer-events-none"
                    >
                      Clear File
                    </button>
                  </div>

                  {/* Import Progress Card */}
                  {importProgress && (
                    <div className="p-6 bg-[var(--bg-card)]/40 border border-[var(--border-color)] rounded-xl space-y-4">
                      <div className="flex justify-between items-center text-xs">
                        <span className="text-[var(--text-secondary)] font-medium">{importProgress.statusText}</span>
                        <span className="text-[#4F7D32] font-extrabold">{importProgress.percent}%</span>
                      </div>
                      <div className="w-full bg-[var(--bg-main)] rounded-full h-2 overflow-hidden border border-[var(--border-color)]">
                        <div 
                          className="bg-[#4F7D32] h-full transition-all duration-300 ease-out" 
                          style={{ width: `${importProgress.percent}%` }}
                        ></div>
                      </div>
                      <div className="grid grid-cols-3 gap-4 text-center">
                        <div className="bg-[var(--bg-main)]/60 p-3 rounded-lg border border-[var(--border-color)]">
                          <span className="text-[10px] text-[var(--text-muted)] uppercase tracking-wider block">Processed</span>
                          <span className="text-xs font-bold text-white mt-1 block">
                            {importProgress.current} / {importProgress.total}
                          </span>
                        </div>
                        <div className="bg-[var(--bg-main)]/60 p-3 rounded-lg border border-[var(--border-color)]">
                          <span className="text-[10px] text-[var(--text-muted)] uppercase tracking-wider block">Imported</span>
                          <span className="text-xs font-bold text-[#4F7D32] mt-1 block">{importProgress.importedCount}</span>
                        </div>
                        <div className="bg-[var(--bg-main)]/60 p-3 rounded-lg border border-[var(--border-color)]">
                          <span className="text-[10px] text-[var(--text-muted)] uppercase tracking-wider block">Skipped</span>
                          <span className="text-xs font-bold text-[#4F7D32] mt-1 block">{importProgress.skippedCount}</span>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Mapping Grid */}
                  {!importResult && !importProgress && (
                    <div className="space-y-4">
                      <h4 className="text-xs font-bold text-[var(--text-primary)] uppercase tracking-wider border-b border-[var(--border-color)]/80 pb-2">
                        Map CSV Columns to Lead Fields
                      </h4>
                      <p className="text-[11px] text-[var(--text-muted)] leading-normal">
                        Select which header from your CSV matches each lead attribute in the CRM database.
                        Any unmapped columns will be stored as <strong className="text-[var(--text-secondary)]">JSON metadata</strong> in the lead's "Other Data" field.
                      </p>

                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {[
                          { key: 'customerName', label: 'Customer Name *', req: true },
                          { key: 'mobile', label: 'Contact Number (Mobile) *', req: true },
                          { key: 'mobileAlt', label: 'Alternate Mobile', req: false },
                          { key: 'address', label: 'Complete Address', req: false },
                          { key: 'pinCode', label: 'Pin Code / Zip', req: false },
                          { key: 'city', label: 'City', req: false },
                          { key: 'division', label: 'Division / Area', req: false },
                          { key: 'state', label: 'State', req: false },
                          { key: 'sanctionedLoadKw', label: 'PV Capacity (kW)', req: false },
                          { key: 'connectionType', label: 'Connection Type', req: false },
                          { key: 'leadSource', label: 'Lead Source', req: false },
                          { key: 'discomName', label: 'DisCom Name', req: false },
                          { key: 'connectionNumber', label: 'Account ID / Connection No / Consumer No', req: false },
                        ].map((field) => (
                          <div key={field.key} className="space-y-1.5 bg-[var(--bg-main)]/20 p-3 border border-[var(--border-color)] rounded-lg">
                            <label className="block text-[11px] font-bold text-[var(--text-primary)]">
                              {field.label}
                            </label>
                            <CustomMappingSelect
                              value={columnMapping[field.key] || ''}
                              onChange={(val) => setColumnMapping({ ...columnMapping, [field.key]: val })}
                              options={csvHeaders}
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* 5 Row Mapped Preview */}
                  {!importResult && !importProgress && csvRows.length > 0 && (
                    <div className="space-y-3">
                      <h4 className="text-xs font-bold text-[var(--text-primary)] uppercase tracking-wider">
                        Mapped Field Preview (First 5 Rows)
                      </h4>
                      <div className="overflow-x-auto border border-[var(--border-color)]/80 rounded-xl">
                        <table className="w-full text-left text-xs border-collapse min-w-[800px]">
                          <thead>
                            <tr className="bg-[var(--bg-card)]/40 text-[var(--text-secondary)] border-b border-[var(--border-color)]">
                              <th className="py-2.5 px-4 font-bold">Customer Name</th>
                              <th className="py-2.5 px-4 font-bold">Mobile</th>
                              <th className="py-2.5 px-4 font-bold">Address</th>
                              <th className="py-2.5 px-4 font-bold">Pin Code</th>
                              <th className="py-2.5 px-4 font-bold">City / State</th>
                              <th className="py-2.5 px-4 font-bold">Capacity (kW)</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-850 text-[var(--text-primary)] bg-[var(--bg-main)]/10">
                            {getPreviewData().map((row, i) => (
                              <tr key={i} className="hover:bg-[var(--bg-card)]/10">
                                <td className="py-2 px-4 font-semibold text-white">{row.customerName}</td>
                                <td className="py-2 px-4 font-mono text-[var(--text-secondary)]">{row.mobile}</td>
                                <td className="py-2 px-4 max-w-[200px] truncate">{row.address}</td>
                                <td className="py-2 px-4 font-mono">{row.pinCode}</td>
                                <td className="py-2 px-4">{row.city}, {row.state}</td>
                                <td className="py-2 px-4">{row.capacity}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}

                  {/* Import Results Card */}
                  {importResult && (
                    <div className="space-y-6">
                      <div className="p-5 bg-[var(--bg-card)]/30 border border-[var(--border-color)] rounded-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-[#4F7D32]/10 flex items-center justify-center border border-[#4F7D32]/20">
                            <Check className="w-5 h-5 text-[#4F7D32]" />
                          </div>
                          <div>
                            <h4 className="text-sm font-bold text-white uppercase tracking-wide">Import Process Completed</h4>
                            <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                              Check the summary report below for detailed records creation status.
                            </p>
                          </div>
                        </div>
                        <div className="flex gap-4 text-xs font-semibold">
                          <div className="bg-[var(--bg-main)]/40 border border-[var(--border-color)] p-2.5 rounded-lg text-center min-w-[80px]">
                            <span className="text-[10px] text-[var(--text-muted)] uppercase tracking-wider block">Imported</span>
                            <span className="text-base font-extrabold text-[#4F7D32]">{importResult.importedCount}</span>
                          </div>
                          <div className="bg-[var(--bg-main)]/40 border border-[var(--border-color)] p-2.5 rounded-lg text-center min-w-[80px]">
                            <span className="text-[10px] text-[var(--text-muted)] uppercase tracking-wider block">Skipped</span>
                            <span className="text-base font-extrabold text-[#4F7D32]">{importResult.skippedCount}</span>
                          </div>
                        </div>
                      </div>

                      {/* Skipped Details Log */}
                      {importResult.skipped.length > 0 && (
                        <div className="space-y-3">
                          <div className="flex items-center justify-between">
                            <h4 className="text-xs font-bold text-[var(--text-primary)] uppercase tracking-wider">
                              Skipped Records Logs ({importResult.skipped.length})
                            </h4>
                            <button
                              type="button"
                              onClick={handleDownloadSkippedCsv}
                              className="py-1.5 px-3 bg-[#4F7D32] hover:bg-[#426a2a] text-white rounded-lg font-bold text-xs flex items-center gap-1.5 shadow-md transition-all cursor-pointer"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>Download Skipped (.csv)</span>
                            </button>
                          </div>
                          <div className="max-h-56 overflow-y-auto border border-[var(--border-color)]/80 rounded-xl bg-[var(--bg-main)]/20 text-xs divide-y divide-slate-850">
                            {importResult.skipped.map((skipItem, index) => (
                              <div key={index} className="p-3 flex justify-between gap-4 hover:bg-[var(--bg-card)]/10 transition-all">
                                <div>
                                  <span className="font-bold text-white">{skipItem.customerName}</span>
                                  <span className="text-[var(--text-muted)] ml-2 font-mono">{skipItem.mobile}</span>
                                </div>
                                <div className="text-[#4F7D32] italic text-[11px] font-medium">
                                  {skipItem.reason}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="p-6 border-t border-[var(--border-color)] bg-[var(--bg-card)]/10 flex justify-end gap-3">
              {!importProgress ? (
                <>
                  <button
                    type="button"
                    onClick={handleCloseImportModal}
                    className="py-2 px-4 bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-secondary)] rounded-lg font-bold text-xs hover:text-white"
                  >
                    {importResult ? 'Close' : 'Cancel'}
                  </button>
                  {csvFile && !importResult && (
                    <button
                      type="button"
                      onClick={handleExecuteImport}
                      className="py-2 px-5 bg-[#4F7D32] hover:bg-[#426a2a] text-white rounded-lg font-bold text-xs shadow-md transition-colors"
                    >
                      Execute Import ({csvRows.length} Leads)
                    </button>
                  )}
                </>
              ) : (
                <button
                  type="button"
                  onClick={handleCancelImport}
                  disabled={importCancelRequested}
                  className="py-2 px-5 bg-red-600 hover:bg-red-500 text-white rounded-lg font-bold text-xs shadow-md disabled:opacity-50 transition-all duration-200"
                >
                  {importCancelRequested ? 'Stopping Import...' : 'Stop Import'}
                </button>
              )}
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Bulk Reassign Team Modal */}
      {mounted && showBulkAssignModal && createPortal(
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm px-4">
          <div className="w-full max-w-lg bg-[var(--bg-card)] border border-[var(--border-color)] rounded-2xl shadow-2xl overflow-hidden animate-fade-in-up">
            <div className="p-6 border-b border-[var(--border-color)] bg-[var(--bg-card)]/20 flex justify-between items-center">
              <div className="flex items-center gap-2.5">
                <div 
                  style={{ backgroundColor: 'rgba(111, 175, 79, 0.1)', borderColor: 'rgba(111, 175, 79, 0.25)', color: '#6FAF4F' }}
                  className="w-8 h-8 rounded-xl border flex items-center justify-center"
                >
                  <UserCheck className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold uppercase tracking-wider text-white">Bulk Assign Lead</h3>
                  <p className="text-[11px] text-[var(--text-secondary)]">Assign a single team member for {selectedIds.length} selected lead(s).</p>
                </div>
              </div>
              <button onClick={() => setShowBulkAssignModal(false)} className="text-[var(--text-secondary)] hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleBulkAssignSubmit} className="p-6 space-y-4">
              {(() => {
                const isTopAdmin = user?.role === 'admin' || user?.role?.startsWith('admin:') || user?.role === 'director' || user?.department?.name?.toLowerCase().trim() === 'it';
                const assignableMembers = (() => {
                  if (!user) return [];
                  if (isTopAdmin) return teamMembers;

                  const descendants = new Set<number>();
                  descendants.add(user.id);
                  const queue: number[] = [user.id];
                  while (queue.length > 0) {
                    const currentId = queue.shift()!;
                    teamMembers.forEach((m: any) => {
                      if (m.reportsTo === currentId && !descendants.has(m.id)) {
                        descendants.add(m.id);
                        queue.push(m.id);
                      }
                    });
                  }

                  return teamMembers.filter((m: any) => descendants.has(m.id));
                })();

                return (
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-1.5">
                      Assign Lead To Employee
                    </label>
                    <UserSelect
                      users={assignableMembers}
                      value={bulkAssigneeId === 'UNCHANGED' || bulkAssigneeId === 'UNASSIGN' ? null : bulkAssigneeId}
                      onChange={(val) => setBulkAssigneeId(val ? String(val) : 'UNASSIGN')}
                      placeholder="-- Select Single Team Member --"
                    />
                    <p className="text-[10px] text-[var(--text-secondary)] mt-2.5 leading-relaxed bg-[var(--bg-card)]/60 border border-[var(--border-color)]/80 p-2.5 rounded-lg">
                      <span className="font-bold text-[#6FAF4F]">Hierarchy Note:</span> Selecting a team member automatically links their supervisors up the reporting chain. The lead will be visible to the assignee and everyone above them.
                    </p>

                    <div className="mt-4">
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-1.5">
                        Stage on Assignment (Optional)
                      </label>
                      <CustomSelect
                        buttonClassName="w-full border-black dark:border-[var(--border-color)]"
                        options={[
                          { value: 'UNCHANGED', label: 'Keep Current Stage (Default)' },
                          { value: '16', label: 'Move to Prospect (Stage 16)' },
                        ]}
                        value={bulkAssignStage}
                        onChange={(val) => setBulkAssignStage(val || 'UNCHANGED')}
                        placeholder="Keep Current Stage (Default)"
                      />
                      <p className="text-[10px] text-[var(--text-secondary)] mt-1.5">
                        Choose <span className="font-semibold text-sky-400">Prospect</span> when reassigning old/unconverted leads for a second attempt.
                      </p>
                    </div>
                  </div>
                );
              })()}

              <div className="pt-4 border-t border-[var(--border-color)] flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowBulkAssignModal(false)}
                  className="py-2 px-4 bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-secondary)] rounded-xl font-bold text-xs cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={bulkAssigning}
                  style={{ backgroundColor: '#6FAF4F', color: '#FFFFFF' }}
                  className="py-2 px-5 hover:brightness-95 text-white rounded-xl font-bold text-xs shadow-md flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {bulkAssigning ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Assigning...</span>
                    </>
                  ) : (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>Apply Assignment</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* Bulk Pipeline Stage Shift Modal */}
      {mounted && showBulkStageModal && createPortal(
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm px-4">
          <div className="w-full max-w-md bg-[var(--bg-card)] border border-[var(--border-color)] rounded-2xl shadow-2xl overflow-hidden animate-fade-in-up">
            <div className="p-6 border-b border-[var(--border-color)] bg-[var(--bg-card)]/20 flex justify-between items-center">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
                  <SlidersHorizontal className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold uppercase tracking-wider text-white">Bulk Change Pipeline Stage</h3>
                  <p className="text-[11px] text-[var(--text-secondary)]">Update stage for {selectedIds.length} selected lead(s).</p>
                </div>
              </div>
              <button type="button" onClick={() => setShowBulkStageModal(false)} className="text-[var(--text-secondary)] hover:text-white cursor-pointer border border-transparent">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleBulkStageSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-1">
                  Select New Pipeline Stage
                </label>
                <select
                  value={bulkStage}
                  onChange={(e) => setBulkStage(e.target.value)}
                  className="block w-full px-3 py-2 bg-[var(--bg-main)] border border-[var(--border-color)] rounded-xl text-[var(--text-primary)] text-xs focus:ring-emerald-500 focus:outline-none"
                >
                  <option value="UNCHANGED">-- Select Target Stage --</option>
                  {Object.entries(STAGE_BADGES)
                    .filter(([id]) => !isNaN(Number(id)) && id !== '0' && (id !== '1' || (user?.role === 'admin' || user?.role === 'director' || user?.role?.startsWith('admin:'))))
                    .map(([id, badge]) => (
                      <option key={id} value={id}>
                        {badge.name} (Stage {id})
                      </option>
                    ))}
                </select>
              </div>

              <div className="pt-4 border-t border-[var(--border-color)] flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowBulkStageModal(false)}
                  className="py-2 px-4 bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-secondary)] rounded-xl font-bold text-xs cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={bulkAssigning}
                  className="py-2 px-5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-xs shadow-md flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {bulkAssigning ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Shifting...</span>
                    </>
                  ) : (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>Apply Stage Change</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* Bulk Revert to Fresh Lead Modal */}
      {mounted && showBulkRevertFreshModal && createPortal(
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm px-4">
          <div className="w-full max-w-md bg-[var(--bg-card)] border border-[var(--border-color)] rounded-2xl shadow-2xl overflow-hidden animate-fade-in-up">
            <div className="p-5 border-b border-[var(--border-color)] bg-[var(--bg-card)]/20 flex justify-between items-center">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
                  <RotateCcw className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold uppercase tracking-wider text-white">Bulk Revert to Fresh Lead</h3>
                  <p className="text-[11px] text-[var(--text-secondary)]">Reset {selectedIds.length} selected lead(s) back to Fresh Lead (Stage 1)</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowBulkRevertFreshModal(false)}
                className="text-[var(--text-secondary)] hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleBulkRevertSubmit} className="p-5 space-y-4">
              <div className="p-3 bg-emerald-500/5 border border-emerald-500/20 rounded-xl text-xs text-[var(--text-primary)] leading-relaxed">
                <span className="font-bold text-emerald-400">Note:</span> Reverting selected lead(s) to Fresh Lead will automatically clear their current assignments and return them to <span className="font-bold text-white">Unassigned</span>.
              </div>

              {/* History Deletion Option */}
              <label className="flex items-start gap-3 p-3 bg-[var(--bg-card)]/80 border border-[var(--border-color)] rounded-xl cursor-pointer hover:border-[var(--border-color)] transition-all select-none">
                <input
                  type="checkbox"
                  checked={bulkRevertClearHistory}
                  onChange={(e) => setBulkRevertClearHistory(e.target.checked)}
                  className="mt-0.5 w-4 h-4 rounded border-[var(--border-color)] bg-[var(--bg-main)] text-emerald-600 focus:ring-0 cursor-pointer"
                />
                <div>
                  <p className="text-xs font-bold text-white">Clear track journey history</p>
                  <p className="text-[10px] text-[var(--text-secondary)] mt-0.5 leading-normal">
                    {bulkRevertClearHistory 
                      ? "Yes — Delete previous activity logs and begin showing only the fresh lead entry in track journey for selected leads." 
                      : "No — Preserve previous activity logs in track journey history for selected leads."}
                  </p>
                </div>
              </label>

              {/* Mandatory Remark */}
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-1.5">
                  Remark / Reason for Reverting *
                </label>
                <textarea
                  required
                  value={bulkRevertRemark}
                  onChange={(e) => setBulkRevertRemark(e.target.value)}
                  placeholder="Enter reason for reverting selected lead(s) to Fresh Lead..."
                  className="w-full px-3 py-2 bg-[var(--bg-main)] border border-[var(--border-color)] rounded-xl text-xs text-white h-20 focus:outline-none focus:border-emerald-500"
                />
              </div>

              {/* Buttons */}
              <div className="pt-3 border-t border-[var(--border-color)]/80 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowBulkRevertFreshModal(false)}
                  className="py-2 px-4 bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-secondary)] rounded-xl font-bold text-xs cursor-pointer hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={bulkAssigning}
                  className="py-2 px-5 bg-emerald-600 hover:bg-emerald-600 text-white rounded-xl font-bold text-xs cursor-pointer shadow-lg shadow-emerald-500/20 flex items-center gap-1.5 disabled:opacity-50"
                >
                  {bulkAssigning ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-white" />
                      <span>Reverting...</span>
                    </>
                  ) : (
                    <>
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Confirm Revert to Fresh</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* Right Slide-over Priority Bucket Drawer */}
      {mounted && showStarredDrawer && createPortal(
        <div className="fixed inset-0 z-50 overflow-hidden">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity cursor-pointer"
            onClick={() => setShowStarredDrawer(false)}
          />

          {/* Drawer Container */}
          <div className="fixed inset-y-0 right-0 max-w-full flex pl-10 pointer-events-none">
            <div className="priority-bucket-drawer pointer-events-auto w-screen max-w-md bg-[var(--bg-card)] border-l border-[var(--border-color)] shadow-2xl flex flex-col animate-drawer-in">
              {/* Drawer Header */}
              <div className="p-5 border-b border-[var(--border-color)] bg-[var(--bg-card)]/50 flex items-center justify-between shrink-0">
                <div className="flex items-center gap-3">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#C654C3"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="w-6 h-6 shrink-0"
                  >
                    <path d="M6 8a6 6 0 0 1 12 0" />
                    <path d="M3 8h18" />
                    <path d="M4.5 8l1.8 11.2a2.5 2.5 0 0 0 2.5 2.1h6.4a2.5 2.5 0 0 0 2.5 -2.1L19.5 8" />
                  </svg>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-bold text-white uppercase tracking-wider">Priority Bucket</h3>
                      <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-[#C654C3]/20 text-[#C654C3] border border-[#C654C3]/30">
                        {starredDrawerSearch || starredDrawerPriority !== 'all' || starredDrawerCity !== 'all'
                          ? `${filteredStarredDrawerLeads.length} of ${starredDrawerLeads.length} Leads`
                          : `${starredDrawerLeads.length} Leads`}
                      </span>
                    </div>
                    <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">Your personal priority leads & urgent tasks</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowStarredDrawer(false)}
                  className="text-[var(--text-secondary)] hover:text-white p-1.5 rounded-lg hover:bg-[var(--bg-main)] transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Drawer Filters Bar: Search, Priority & City */}
              {starredDrawerLeads.length > 0 && (
                <div className="p-3.5 border-b border-[var(--border-color)] bg-[var(--bg-main)]/60 space-y-2.5 shrink-0">
                  {/* Search by Name, SL No, Phone */}
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-[var(--text-secondary)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={starredDrawerSearch}
                      onChange={(e) => setStarredDrawerSearch(e.target.value)}
                      placeholder="Search name, SL no, phone..."
                      className="w-full pl-8 pr-7 py-2 bg-[var(--bg-card)] border border-[var(--border-color)] rounded-xl text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-1 focus:ring-[#C654C3]"
                    />
                    {starredDrawerSearch && (
                      <button
                        type="button"
                        onClick={() => setStarredDrawerSearch('')}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--text-secondary)] hover:text-white p-0.5 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  {/* Priority Filter + City Filter Row */}
                  <div className="flex items-center gap-2 justify-between">
                    {/* Priority Badges */}
                    <div className="flex items-center gap-1">
                      {[
                        { id: 'all', label: 'All' },
                        { id: 'high', label: 'High' },
                        { id: 'medium', label: 'Med' },
                        { id: 'low', label: 'Low' },
                      ].map((p) => {
                        const isSelected = starredDrawerPriority === p.id;
                        return (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => setStarredDrawerPriority(p.id as any)}
                            className={`py-1 px-2.5 rounded-lg text-[10px] font-bold transition-all cursor-pointer border ${
                              isSelected
                                ? 'bg-[#C654C3] text-white border-[#C654C3] shadow-xs'
                                : 'bg-[var(--bg-card)] text-[var(--text-secondary)] hover:text-white border-[var(--border-color)]'
                            }`}
                          >
                            {p.label}
                          </button>
                        );
                      })}
                    </div>

                    {/* City Filter Dropdown (Custom to avoid OS blue hover) */}
                    <div className="relative shrink-0" ref={starredCityRef}>
                      <button
                        type="button"
                        onClick={() => setStarredCityDropdownOpen(!starredCityDropdownOpen)}
                        className="py-1 px-2.5 bg-[var(--bg-card)] border border-[var(--border-color)] hover:border-[#C654C3] rounded-lg text-[11px] font-semibold text-[var(--text-primary)] flex items-center justify-between gap-1.5 cursor-pointer min-w-[95px] max-w-[130px] transition-colors"
                      >
                        <span className="truncate">{starredDrawerCity === 'all' ? 'All Cities' : starredDrawerCity}</span>
                        <ChevronDown className={`w-3 h-3 text-[var(--text-secondary)] transition-transform duration-150 shrink-0 ${starredCityDropdownOpen ? 'rotate-180' : ''}`} />
                      </button>

                      {starredCityDropdownOpen && (
                        <div className="absolute right-0 top-full mt-1.5 w-36 bg-[var(--bg-card)] border border-[var(--border-color)] rounded-xl shadow-2xl overflow-hidden py-1 z-50 animate-fade-in max-h-56 overflow-y-auto">
                          <button
                            type="button"
                            onClick={() => {
                              setStarredDrawerCity('all');
                              setStarredCityDropdownOpen(false);
                            }}
                            className={`w-full px-3 py-1.5 text-left text-xs transition-colors cursor-pointer flex items-center justify-between hover:bg-[#FFC0DE] hover:text-slate-950 ${
                              starredDrawerCity === 'all'
                                ? 'bg-[#FFC0DE] text-slate-950 font-bold'
                                : 'text-[var(--text-primary)]'
                            }`}
                          >
                            <span>All Cities</span>
                            {starredDrawerCity === 'all' && <Check className="w-3.5 h-3.5 text-[#831843]" />}
                          </button>
                          {starredDrawerCities.map((c) => {
                            const isSelected = starredDrawerCity.toLowerCase() === c.toLowerCase();
                            return (
                              <button
                                key={c}
                                type="button"
                                onClick={() => {
                                  setStarredDrawerCity(c);
                                  setStarredCityDropdownOpen(false);
                                }}
                                className={`w-full px-3 py-1.5 text-left text-xs transition-colors cursor-pointer flex items-center justify-between hover:bg-[#FFC0DE] hover:text-slate-950 ${
                                  isSelected
                                    ? 'bg-[#FFC0DE] text-slate-950 font-bold'
                                    : 'text-[var(--text-primary)]'
                                }`}
                              >
                                <span className="truncate">{c}</span>
                                {isSelected && <Check className="w-3.5 h-3.5 text-[#831843]" />}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Drawer Body (Scrollable List) */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3.5 bg-slate-100/60 dark:bg-[#0D1117]">
                {starredDrawerLoading ? (
                  <div className="py-20 text-center text-xs text-[var(--text-muted)] flex flex-col items-center gap-2">
                    <Loader2 className="w-6 h-6 animate-spin text-[#C654C3]" />
                    <span>Loading your priority bucket...</span>
                  </div>
                ) : starredDrawerLeads.length === 0 ? (
                  <div className="py-20 text-center text-[var(--text-muted)] text-xs flex flex-col items-center gap-3 px-6">
                    <div className="w-12 h-12 rounded-2xl bg-[#C654C3]/10 border border-[#C654C3]/25 flex items-center justify-center text-[#C654C3]">
                      <Star className="w-6 h-6 stroke-[1.5]" />
                    </div>
                    <p className="font-semibold text-[var(--text-primary)]">Your Priority Bucket is Empty</p>
                    <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
                      Click the star icon next to any customer in the table to add them here with priority and notes for quick 1-click access.
                    </p>
                  </div>
                ) : filteredStarredDrawerLeads.length === 0 ? (
                  <div className="py-16 text-center text-[var(--text-muted)] text-xs flex flex-col items-center gap-2 px-6">
                    <Filter className="w-6 h-6 text-[var(--text-secondary)] opacity-60 mb-1" />
                    <p className="font-semibold text-[var(--text-primary)]">No leads match your filter</p>
                    <p className="text-[11px] text-[var(--text-secondary)]">Try searching a different name, SL no, or changing priority/city.</p>
                    <button
                      type="button"
                      onClick={() => {
                        setStarredDrawerSearch('');
                        setStarredDrawerPriority('all');
                        setStarredDrawerCity('all');
                      }}
                      className="mt-2 text-xs font-bold text-[#C654C3] hover:underline cursor-pointer"
                    >
                      Clear Filters
                    </button>
                  </div>
                ) : (
                  filteredStarredDrawerLeads.map((item) => {
                    const userStar = item.starredBy && item.starredBy.length > 0 ? item.starredBy[0] : null;
                    const priority = userStar?.priority || 'medium';
                    const reason = userStar?.reason;

                    const priorityBadge = 
                      priority === 'high' ? { label: 'High', color: 'bg-rose-500 text-white border-rose-600', leftBorder: 'border-l-rose-500' } :
                      priority === 'low' ? { label: 'Low', color: 'bg-emerald-600 text-white border-emerald-700', leftBorder: 'border-l-emerald-500' } :
                      { label: 'Medium', color: 'bg-amber-400 text-slate-950 border-amber-500', leftBorder: 'border-l-amber-500' };

                    return (
                      <div
                        key={item.id}
                        className={`group p-4 bg-white dark:bg-[#161B22] rounded-2xl border-2 border-[#F4A7CD] border-l-[6px] ${priorityBadge.leftBorder} hover:border-[#C654C3] transition-all shadow-md hover:shadow-lg dark:shadow-[0_4px_16px_rgba(0,0,0,0.4)] relative`}
                      >
                        {/* Card Top: Lead Code, Priority Badge, Quick Edit */}
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold text-xs text-[#C654C3]">
                              {item.leadCode}
                            </span>
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border shadow-xs ${priorityBadge.color}`}>
                              {priorityBadge.label} Priority
                            </span>
                          </div>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              title="Edit Priority / Note or Unstar"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleOpenStarModal(item);
                              }}
                              className="p-1 rounded text-slate-400 hover:text-[#C654C3] hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                            >
                              <Star className="w-4 h-4 fill-[#C654C3] text-[#C654C3]" />
                            </button>
                          </div>
                        </div>

                        {/* Customer Name & Redirect Icon (Only these are clickable to navigate) */}
                        <div
                          onClick={() => {
                            setShowStarredDrawer(false);
                            router.push(`/leads/${item.id}`);
                          }}
                          className="group/name flex items-center justify-between cursor-pointer py-0.5 rounded-lg transition-colors"
                          title="Open Lead Details"
                        >
                          <h4 className="text-sm font-bold text-slate-900 dark:text-white group-hover/name:text-[#C654C3] group-hover/name:underline transition-colors">
                            {item.customerName}
                          </h4>
                          <ExternalLink className="w-4 h-4 text-slate-400 group-hover/name:text-[#C654C3] transition-colors shrink-0 ml-2" />
                        </div>

                        {/* Star Reason / Note (if any) */}
                        {reason && (
                          <div className="mt-2.5 p-2 rounded-xl bg-slate-50 dark:bg-[var(--bg-card)] border border-[#F4A7CD]/60 text-[11px] text-slate-800 dark:text-slate-200 flex items-start gap-1.5 shadow-xs">
                            <Tag className="w-3.5 h-3.5 text-[#C654C3] shrink-0 mt-0.5" />
                            <span className="italic font-medium">{reason}</span>
                          </div>
                        )}

                        {/* Meta info: Mobile, Location, Pipeline Stage */}
                        <div className="mt-3 pt-2.5 border-t border-[#F4A7CD]/40 flex items-center justify-between text-[11px] text-slate-500 dark:text-[var(--text-secondary)]">
                          <div className="flex items-center gap-2 font-mono">
                            <span>{item.mobile}</span>
                            {item.city && <span>• {item.city}</span>}
                          </div>
                          <span className="font-bold text-xs text-slate-900 dark:text-white">
                            Stage {item.status}
                          </span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Drawer Footer */}
              <div className="p-4 border-t border-[var(--border-color)] bg-[var(--bg-card)]/50 flex items-center justify-between shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setStarredFilter(!starredFilter);
                    setShowStarredDrawer(false);
                    setPage(1);
                  }}
                  className="text-xs font-bold text-[#C654C3] hover:underline cursor-pointer flex items-center gap-1.5"
                >
                  <Filter className="w-3.5 h-3.5" />
                  <span>{starredFilter ? 'Show All Leads in Table' : 'Filter Main Table to Starred'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowStarredDrawer(false)}
                  className="py-2 px-4 bg-[var(--bg-main)] hover:bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-white rounded-xl font-bold text-xs transition-all cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Star / Priority Bucket Modal */}
      {mounted && starModalLead && createPortal(
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm px-4">
          <div className="w-full max-w-md bg-[var(--bg-card)] border border-[var(--border-color)] rounded-2xl shadow-2xl overflow-hidden animate-fade-in-up">
            {/* Modal Header */}
            <div className="p-5 border-b border-[var(--border-color)] bg-[var(--bg-card)]/40 flex justify-between items-center">
              <div className="flex items-center gap-2.5">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#C654C3"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="w-5 h-5 shrink-0"
                >
                  <path d="M6 8a6 6 0 0 1 12 0" />
                  <path d="M3 8h18" />
                  <path d="M4.5 8l1.8 11.2a2.5 2.5 0 0 0 2.5 2.1h6.4a2.5 2.5 0 0 0 2.5 -2.1L19.5 8" />
                </svg>
                <div>
                  <h3 className="text-sm font-bold text-white uppercase tracking-wider">
                    {starModalLead.starredBy && starModalLead.starredBy.length > 0 ? 'Edit Priority Bucket' : 'Add to Priority Bucket'}
                  </h3>
                  <p className="text-[11px] text-[var(--text-secondary)]">
                    {starModalLead.customerName} ({starModalLead.leadCode})
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setStarModalLead(null)}
                className="text-[var(--text-secondary)] hover:text-white p-1 rounded-lg hover:bg-[var(--bg-main)] transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 space-y-4 text-xs">
              {/* Priority Selection */}
              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-2 uppercase tracking-wider">
                  Priority Level
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    {
                      id: 'high',
                      label: 'High',
                      bg: 'bg-red-500 border-red-600',
                      activeRing: 'ring-2 ring-black dark:ring-white ring-offset-1',
                    },
                    {
                      id: 'medium',
                      label: 'Medium',
                      bg: 'bg-yellow-400 border-yellow-500',
                      activeRing: 'ring-2 ring-black dark:ring-white ring-offset-1',
                    },
                    {
                      id: 'low',
                      label: 'Low',
                      bg: 'bg-emerald-500 border-emerald-600',
                      activeRing: 'ring-2 ring-black dark:ring-white ring-offset-1',
                    },
                  ].map((p) => {
                    const isSelected = starPriority === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setStarPriority(p.id as any)}
                        className={`py-2.5 px-3 rounded-xl border text-center font-extrabold text-xs transition-all cursor-pointer flex items-center justify-center gap-1.5 text-black dark:text-white ${p.bg} ${
                          isSelected
                            ? `${p.activeRing} scale-[1.02] shadow-md opacity-100`
                            : 'opacity-50 hover:opacity-85'
                        }`}
                      >
                        <Star className={`w-3.5 h-3.5 ${isSelected ? 'fill-current' : 'fill-none'}`} />
                        <span>{p.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Reason / Quick Presets */}
              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-2 uppercase tracking-wider">
                  Reason / Note
                </label>
                <div className="flex flex-wrap gap-1.5 mb-2.5">
                  {[
                    'Token/Payment Call',
                    'Site Survey Ready',
                    'Doc Pending',
                    'Follow-up Call',
                    'VIP Customer',
                  ].map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => setStarReason(chip)}
                      className="py-1 px-2.5 rounded-lg border border-[var(--border-color)] bg-[var(--bg-main)] hover:bg-[var(--bg-card)] text-[10px] text-[var(--text-secondary)] hover:text-white transition-all cursor-pointer"
                    >
                      {chip}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  value={starReason}
                  onChange={(e) => setStarReason(e.target.value)}
                  placeholder="e.g. Call at 4 PM for payment confirmation..."
                  maxLength={100}
                  className="w-full px-3 py-2.5 bg-[var(--bg-main)] border border-[var(--border-color)] rounded-xl text-[var(--text-primary)] text-xs placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-1 focus:ring-[#4F7D32]"
                />
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-[var(--border-color)] bg-[var(--bg-card)]/40 flex items-center justify-between">
              {starModalLead.starredBy && starModalLead.starredBy.length > 0 ? (
                <button
                  type="button"
                  onClick={handleRemoveStar}
                  disabled={starSaving}
                  className="py-2 px-3.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-500 border border-rose-500/30 rounded-xl font-bold text-xs transition-all cursor-pointer disabled:opacity-50"
                >
                  {starSaving ? 'Removing...' : 'Remove from Bucket'}
                </button>
              ) : (
                <div />
              )}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setStarModalLead(null)}
                  disabled={starSaving}
                  className="py-2 px-3.5 bg-[var(--bg-card)] hover:bg-slate-800/40 border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-white rounded-xl font-bold text-xs transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveStar}
                  disabled={starSaving}
                  style={{ backgroundColor: '#4F7D32' }}
                  className="py-2 px-4 hover:brightness-95 text-white rounded-xl font-bold text-xs shadow-md flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-50"
                >
                  {starSaving ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Saving...</span>
                    </>
                  ) : (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>Save to Bucket</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Amazon / Flipkart Style Detailed Filter Modal Drawer */}
      {mounted && showDetailedFilterModal && createPortal(
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-md px-4 py-6">
          <div className="w-full max-w-4xl bg-[var(--bg-card)] border border-[var(--border-color)] rounded-2xl shadow-2xl overflow-hidden animate-fade-in-up flex flex-col max-h-[85vh]">
            {/* Modal Header */}
            <div className="p-5 border-b border-[var(--border-color)] bg-[var(--bg-card)]/40 flex justify-between items-center shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#4F7D32]/10 border border-[#4F7D32]/30 flex items-center justify-center text-[#4F7D32]">
                  <SlidersHorizontal className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold uppercase tracking-wider text-white flex items-center gap-2">
                    <span>Filters</span>
                    {getActiveFilterCount() > 0 && (
                      <span className="bg-[#4F7D32] text-white text-[10px] font-extrabold px-2 py-0.5 rounded-full">
                        {getActiveFilterCount()} Active
                      </span>
                    )}
                  </h3>
                  <p className="text-[11px] text-[var(--text-secondary)]">Filter sales leads by stage, geography, source, team allocation, and dates.</p>
                </div>
              </div>
              <button onClick={() => setShowDetailedFilterModal(false)} className="text-[var(--text-secondary)] hover:text-white p-1 rounded-lg hover:bg-[var(--bg-card)] transition-all cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* E-Commerce Two-Column Layout */}
            <div className="flex-1 flex overflow-hidden min-h-[400px]">
              {/* Left Navigation Sidebar Category Tabs */}
              <div className="w-1/3 max-w-[240px] bg-slate-955/60 border-r border-[var(--border-color)]/80 p-3 space-y-1 overflow-y-auto shrink-0 select-none">
                {[
                  { id: 'stages', label: 'Pipeline Stages', icon: Layers, count: statusFilter ? statusFilter.split(',').filter(Boolean).length : 0 },
                  { id: 'connection', label: 'Connection Type', icon: Zap, count: connectionFilter ? connectionFilter.split(',').filter(Boolean).length : 0 },
                  { id: 'sources', label: 'Lead Source', icon: Tag, count: sourceFilter ? sourceFilter.split(',').filter(Boolean).length : 0 },
                  { id: 'location', label: 'City & Location', icon: MapPin, count: (cityFilter ? 1 : 0) + (divisionFilter ? 1 : 0) + (stateFilter ? 1 : 0) },
                  { id: 'team', label: 'Team Allocation', icon: Users, count: (consultantFilter ? 1 : 0) + (tlFilter ? 1 : 0) + (managerFilter ? 1 : 0) },
                  { id: 'dates', label: 'Created Date', icon: Calendar, count: (dateFromFilter ? 1 : 0) + (dateToFilter ? 1 : 0) },
                ].map((tab) => {
                  const TabIcon = tab.icon;
                  const isActive = activeFilterTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setActiveFilterTab(tab.id as any)}
                      className={`group w-full flex items-center justify-between px-3.5 py-3 rounded-xl text-xs font-semibold transition-all cursor-pointer text-left ${
                        isActive
                          ? 'bg-transparent text-[#4F7D32] border border-[#4F7D32]'
                          : 'text-[var(--text-secondary)] hover:bg-[#B8CFB3] hover:text-black dark:hover:bg-[#B8CFB3] dark:hover:text-black border border-transparent'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <TabIcon className={`w-4 h-4 shrink-0 transition-colors ${isActive ? 'text-[#4F7D32]' : 'text-[var(--text-muted)] group-hover:text-black'}`} />
                        <span className="truncate">{tab.label}</span>
                      </div>
                      {tab.count > 0 && (
                        <span className="bg-[#4F7D32] text-white font-bold text-[9px] px-1.5 py-0.25 rounded-full shrink-0">
                          {tab.count}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Right Filter Options Panel */}
              <div className="flex-1 p-6 overflow-y-auto bg-[var(--bg-card)] space-y-6">
                {/* 1. PIPELINE STAGES TAB */}
                {activeFilterTab === 'stages' && (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between border-b border-[var(--border-color)] pb-3">
                      <div>
                        <h4 className="text-xs font-bold uppercase tracking-wider text-white">Select Pipeline Stages</h4>
                        <p className="text-[11px] text-[var(--text-secondary)]">Select multiple stages to filter leads.</p>
                      </div>
                      {statusFilter && (
                        <button onClick={() => setStatusFilter('')} className="text-[11px] text-[#4F7D32] font-semibold hover:underline cursor-pointer">
                          Clear Stages
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {Object.entries(STAGE_BADGES).map(([idStr, badge]) => {
                        const isChecked = statusFilter.split(',').includes(idStr);
                        return (
                          <label
                            key={idStr}
                            onClick={() => {
                              const current = statusFilter ? statusFilter.split(',') : [];
                              const updated = isChecked ? current.filter(s => s !== idStr) : [...current, idStr];
                              setStatusFilter(updated.join(','));
                              setPage(1);
                            }}
                            className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer select-none transition-all ${
                              isChecked
                                ? 'bg-transparent border-[#4F7D32] shadow-sm'
                                : 'bg-[var(--bg-main)]/40 border-[var(--border-color)] hover:border-[var(--border-color)] hover:bg-[var(--bg-card)]/20'
                            }`}
                          >
                            <span className={`inline-block text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider ${badge.class}`}>
                              {badge.name}
                            </span>
                            <div className={`w-4 h-4 rounded border flex items-center justify-center transition-all ${
                              isChecked ? 'bg-[#4F7D32] border-[#4F7D32] text-white' : 'border-[var(--border-color)] bg-[var(--bg-card)]'
                            }`}>
                              {isChecked && <Check className="w-3 h-3 stroke-[3]" />}
                            </div>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* 2. CONNECTION TYPE TAB */}
                {activeFilterTab === 'connection' && (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between border-b border-[var(--border-color)] pb-3">
                      <div>
                        <h4 className="text-xs font-bold uppercase tracking-wider text-white">Solar Connection Type</h4>
                        <p className="text-[11px] text-[var(--text-secondary)]">Filter by residential, commercial, or industrial setup.</p>
                      </div>
                      {connectionFilter && (
                        <button onClick={() => setConnectionFilter('')} className="text-[11px] text-[#4F7D32] font-semibold hover:underline cursor-pointer">
                          Clear Types
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {['residential', 'commercial', 'industrial'].map((type) => {
                        const isChecked = connectionFilter.split(',').includes(type);
                        return (
                          <div
                            key={type}
                            onClick={() => {
                              const current = connectionFilter ? connectionFilter.split(',') : [];
                              const updated = isChecked ? current.filter(s => s !== type) : [...current, type];
                              setConnectionFilter(updated.join(','));
                              setPage(1);
                            }}
                            className={`p-4 rounded-xl border text-center cursor-pointer select-none transition-all flex flex-col items-center justify-center gap-2 ${
                              isChecked
                                ? 'bg-transparent border-[#4F7D32] shadow-sm'
                                : 'bg-[var(--bg-main)]/40 border-[var(--border-color)] hover:border-[var(--border-color)]'
                            }`}
                          >
                            <Zap className={`w-6 h-6 ${isChecked ? 'text-[#4F7D32]' : 'text-[var(--text-muted)]'}`} />
                            <span className="text-xs font-bold text-white capitalize">{type}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* 3. LEAD SOURCE TAB */}
                {activeFilterTab === 'sources' && (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between border-b border-[var(--border-color)] pb-3">
                      <div>
                        <h4 className="text-xs font-bold uppercase tracking-wider text-white">Lead Acquisition Source</h4>
                        <p className="text-[11px] text-[var(--text-secondary)]">Filter leads by where they originated.</p>
                      </div>
                      {sourceFilter && (
                        <button onClick={() => setSourceFilter('')} className="text-[11px] text-[#4F7D32] font-semibold hover:underline cursor-pointer">
                          Clear Sources
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                      {[
                        { id: 'meta', name: 'Meta' },
                        { id: 'discom', name: 'Discom' },
                        { id: 'offline_campaign', name: 'Offline Campaign' },
                        { id: 'inbound', name: 'Inbound' },
                        { id: 'whatsapp', name: 'WhatsApp' },
                        { id: 'cold_call', name: 'Cold Call' },
                      ].map((src) => {
                        const isChecked = sourceFilter.split(',').includes(src.id);
                        return (
                          <div
                            key={src.id}
                            onClick={() => {
                              const current = sourceFilter ? sourceFilter.split(',') : [];
                              const updated = isChecked ? current.filter(s => s !== src.id) : [...current, src.id];
                              setSourceFilter(updated.join(','));
                              setPage(1);
                            }}
                            className={`p-3 rounded-xl border text-center cursor-pointer select-none transition-all flex items-center justify-between ${
                              isChecked
                                ? 'bg-transparent border-[#4F7D32] shadow-sm text-white font-bold'
                                : 'bg-[var(--bg-main)]/40 border-[var(--border-color)] hover:border-[var(--border-color)] text-[var(--text-primary)]'
                            }`}
                          >
                            <span className="text-xs font-semibold">{src.name}</span>
                            {isChecked && <Check className="w-4 h-4 text-[#4F7D32]" />}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* 4. LOCATION TAB */}
                {activeFilterTab === 'location' && (
                  <div className="space-y-4">
                    <div className="border-b border-[var(--border-color)] pb-3">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-white">City & State Filter</h4>
                      <p className="text-[11px] text-[var(--text-secondary)]">Search leads by customer city or state.</p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-1">City Name</label>
                        <input
                          type="text"
                          value={cityFilter}
                          onChange={(e) => { setCityFilter(e.target.value); setPage(1); }}
                          placeholder="e.g. Varanasi, Prayagraj..."
                          className="block w-full px-3 py-2 bg-[var(--bg-main)] border border-[var(--border-color)] rounded-xl text-white text-xs focus:ring-[#4F7D32]"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-1">Division / Area</label>
                        <input
                          type="text"
                          value={divisionFilter}
                          onChange={(e) => { setDivisionFilter(e.target.value); setPage(1); }}
                          placeholder="e.g. Bhelupur, Sigra, Naini..."
                          className="block w-full px-3 py-2 bg-[var(--bg-main)] border border-[var(--border-color)] rounded-xl text-white text-xs focus:ring-[#4F7D32]"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-1">State Name</label>
                        <input
                          type="text"
                          value={stateFilter}
                          onChange={(e) => { setStateFilter(e.target.value); setPage(1); }}
                          placeholder="e.g. Uttar Pradesh..."
                          className="block w-full px-3 py-2 bg-[var(--bg-main)] border border-[var(--border-color)] rounded-xl text-white text-xs focus:ring-[#4F7D32]"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* 5. TEAM ALLOCATION TAB */}
                {activeFilterTab === 'team' && (
                  <div className="space-y-4">
                    <div className="border-b border-[var(--border-color)] pb-3">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-white">Assigned Team Members</h4>
                      <p className="text-[11px] text-[var(--text-secondary)]">Filter leads by assigned Consultants, TLs, or Managers.</p>
                    </div>

                    <div className="space-y-3.5">
                      <label className={`flex items-center gap-2.5 p-3 rounded-xl border cursor-pointer select-none transition-all ${
                        unassignedFilter
                          ? 'bg-transparent border-[#4F7D32] shadow-sm'
                          : 'border-[var(--border-color)] bg-slate-955/40 hover:bg-[var(--bg-card)]/20'
                      }`}>
                        <input
                          type="checkbox"
                          checked={unassignedFilter}
                          onChange={(e) => {
                            setUnassignedFilter(e.target.checked);
                            setPage(1);
                            if (e.target.checked) {
                              setConsultantFilter('');
                              setTlFilter('');
                              setManagerFilter('');
                            }
                          }}
                          className="w-4 h-4 rounded border-[var(--border-color)] bg-[var(--bg-main)] text-[#4F7D32] accent-[#4F7D32] focus:ring-0 cursor-pointer"
                        />
                        <span className="text-xs font-semibold text-[var(--text-primary)]">Show only Unassigned Leads (no coordinators assigned)</span>
                      </label>

                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-1">Assigned Consultant</label>
                        <UserSelect
                          users={consultants}
                          value={consultantFilter}
                          onChange={(val) => { setConsultantFilter(val ? String(val) : ''); setPage(1); }}
                          placeholder="All Consultants"
                          disabled={unassignedFilter}
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-1">Assigned Team Leader (TL)</label>
                        <UserSelect
                          users={teamMembers.filter(m => ['tl', 'psa_tl'].includes(m.role))}
                          value={tlFilter}
                          onChange={(val) => { setTlFilter(val ? String(val) : ''); setPage(1); }}
                          placeholder="All Team Leaders"
                          disabled={unassignedFilter}
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-1">Assigned Manager</label>
                        <UserSelect
                          users={teamMembers.filter(m => ['manager', 'sales_head', 'admin', 'director'].includes(m.role) || (m.designation?.level && m.designation.level <= 3))}
                          value={managerFilter}
                          onChange={(val) => { setManagerFilter(val ? String(val) : ''); setPage(1); }}
                          placeholder="All Managers"
                          disabled={unassignedFilter}
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* 6. CREATED DATES TAB */}
                {activeFilterTab === 'dates' && (
                  <div className="space-y-4">
                    <div className="border-b border-[var(--border-color)] pb-3">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-white">Lead Registration Date Range</h4>
                      <p className="text-[11px] text-[var(--text-secondary)]">Filter leads registered within a specific date timeframe.</p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-1">From Date</label>
                        <input
                          type="date"
                          value={dateFromFilter}
                          onChange={(e) => { setDateFromFilter(e.target.value); setPage(1); }}
                          className="block w-full px-3 py-2 bg-[var(--bg-main)] border border-[var(--border-color)] rounded-xl text-[var(--text-primary)] text-xs focus:ring-[#4F7D32]"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-1">To Date</label>
                        <input
                          type="date"
                          value={dateToFilter}
                          onChange={(e) => { setDateToFilter(e.target.value); setPage(1); }}
                          className="block w-full px-3 py-2 bg-[var(--bg-main)] border border-[var(--border-color)] rounded-xl text-[var(--text-primary)] text-xs focus:ring-[#4F7D32]"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-[var(--border-color)] bg-[var(--bg-card)]/30 flex items-center justify-between shrink-0">
              <button
                type="button"
                onClick={handleClearFilters}
                className="py-2.5 px-4 bg-[var(--bg-card)] hover:bg-slate-855 border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-white rounded-xl font-bold text-xs transition-all cursor-pointer"
              >
                Reset All Filters
              </button>
              <button
                type="button"
                onClick={() => setShowDetailedFilterModal(false)}
                style={{ backgroundColor: '#6FAF4F', color: '#FFFFFF' }}
                className="py-2.5 px-6 hover:brightness-95 text-white rounded-xl font-bold text-xs shadow-lg flex items-center gap-1.5 cursor-pointer"
              >
                <Check className="w-4 h-4 stroke-[3]" />
                <span>Apply & View Leads ({total})</span>
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Track Lead Progress Modal (Amazon Delivery Tracking Style) */}
      {mounted && trackingLead && createPortal(
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-md px-4 py-6">
          <div className="w-full max-w-2xl bg-[var(--bg-card)] border border-[var(--border-color)] rounded-2xl shadow-2xl overflow-hidden animate-fade-in-up flex flex-col max-h-[90vh]">
            <div className="p-4 border-b border-[var(--border-color)] bg-[var(--bg-card)]/40 flex justify-between items-center shrink-0">
              <div className="flex items-center gap-2">
                <Truck className="w-5 h-5 text-emerald-500" />
                <h3 className="text-sm font-bold text-white uppercase tracking-wider">
                  Lead Journey Tracker: {trackingLead.customerName}
                </h3>
              </div>
              <button
                onClick={() => setTrackingLead(null)}
                className="text-slate-405 hover:text-white p-1 rounded-lg hover:bg-[var(--bg-card)] transition-all cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 overflow-y-auto flex-1">
              {trackingLoading ? (
                <div className="flex flex-col items-center justify-center py-20 space-y-4">
                  <Loader2 className="w-10 h-10 text-emerald-600 dark:text-emerald-400 animate-spin" />
                  <p className="text-xs text-[var(--text-secondary)] font-semibold tracking-wider uppercase font-mono">Loading Lead Journey...</p>
                </div>
              ) : (
                <LeadTrackingTimeline lead={trackingLead} />
              )}
            </div>
            <div className="p-4 border-t border-[var(--border-color)] bg-[var(--bg-card)]/30 flex justify-between items-center shrink-0">
              <Link
                href={`/leads/${trackingLead.id}`}
                className="text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1"
              >
                <span>Open Full Lead Workspace</span> &rarr;
              </Link>
              <button
                onClick={() => setTrackingLead(null)}
                className="py-2 px-4 bg-[var(--bg-card)] hover:bg-slate-750 text-white rounded-xl text-xs font-bold transition-all cursor-pointer"
              >
                Close Tracker
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
      {bulkConfirmModal && (
        <ConfirmationModal
          isOpen={bulkConfirmModal.isOpen}
          step={bulkConfirmModal.step}
          totalSteps={2}
          title={bulkConfirmModal.step === 1 ? "Bulk Assign Leads" : "Pipeline Visibility Warning"}
          message={
            bulkConfirmModal.step === 1
              ? `Are you sure you want to reassign ${selectedIds.length} selected lead(s) to the chosen team role(s)?`
              : `If the selected assignee is NOT below you in your direct line of hierarchy, these ${selectedIds.length} assigned lead(s) will DISAPPEAR from your lead pipeline view immediately.`
          }
          subMessage={
            bulkConfirmModal.step === 1
              ? "This action will update team assignment across all selected leads."
              : "Are you completely sure you want to proceed with this bulk assignment?"
          }
          type={bulkConfirmModal.step === 2 ? "warning" : "info"}
          confirmText={bulkConfirmModal.step === 1 ? "Proceed to Step 2 →" : "Yes, Confirm Assignment"}
          cancelText={bulkConfirmModal.step === 2 ? "Go Back" : "Cancel"}
          onClose={() => setBulkConfirmModal(null)}
          onConfirm={() => {
            if (bulkConfirmModal.step === 1) {
              setBulkConfirmModal({ ...bulkConfirmModal, step: 2 });
            } else {
              setBulkConfirmModal(null);
              executeBulkAssign();
            }
          }}
        />
      )}
    </div>
  );
}
