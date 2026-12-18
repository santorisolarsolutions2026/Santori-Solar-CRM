'use client';

import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useAuth } from '@/context/AuthContext';
import {
  PackageCheck,
  Search,
  Filter,
  Eye,
  Calendar,
  User,
  Zap,
  IndianRupee,
  Building,
  CheckCircle2,
  X,
  FileText,
  CreditCard,
  Wrench,
  Download,
  Image,
  Loader2,
  SlidersHorizontal,
  ChevronRight,
  ShieldAlert,
  ChevronDown,
  Check,
  ArrowLeft,
  MapPin
} from 'lucide-react';
import CustomDropdown from '@/components/CustomDropdown';

interface CompletedOrder {
  id: number;
  orderCode: string;
  connectionNumber: string;
  systemSizeKw: number;
  totalValue: number;
  downPayment: number;
  paymentMethod: string;
  remainingMethod: string;
  financeProvider: string | null;
  clientType: string;
  subsidyApplicable: boolean;
  subsidyAmount: number | null;
  status: string;
  opsStage: number;
  deliveryDate: string | null;
  actualDeliveryAt: string | null;
  installationDate: string | null;
  actualInstallationAt: string | null;
  isMeterInstalled: boolean;
  actualMeterInstalledAt: string | null;
  isCommissioned: boolean;
  actualCommissionedAt: string | null;
  isSubsidyApplied: boolean;
  actualSubsidyAppliedAt: string | null;
  createdAt: string;
  updatedAt: string;
  totalPaid: number;
  balanceOutstanding: number;
  lead: {
    id: number;
    leadCode: string;
    customerName: string;
    mobile: string;
    mobileAlt: string | null;
    city: string;
    division?: string | null;
    state: string;
    address: string;
    pinCode: string;
    sanctionedLoadKw: number | null;
    connectionType: string;
    leadSource: string | null;
    discomName: string | null;
  };
  submittedBy: { id: number; name: string; role: string };
  financeProcessedBy: { id: number; name: string } | null;
  assignedFinance: { id: number; name: string } | null;
  assignedOps: { id: number; name: string } | null;
  payments: {
    id: number;
    amount: number;
    paymentMethod: string;
    transactionRef: string | null;
    paymentDate: string;
    remarks: string | null;
    isDiscarded: boolean;
    recordedBy: { id: number; name: string };
  }[];
  documents: {
    id: number;
    docType: string;
    fileName: string;
    mimeType: string;
    filePath: string;
  }[];
  installationImages: {
    id: number;
    status: string;
    filePath: string;
    fileName: string;
  }[];
}

export default function CompletedOrdersPage() {
  const { user, loading: authLoading, hasPermission } = useAuth();
  const [orders, setOrders] = useState<CompletedOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState<CompletedOrder | null>(null);
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="animate-spin rounded-full h-6 w-6 sm:h-8 sm:w-8 border-b-2 border-[#4A943E]"></div>
      </div>
    );
  }

  if (!hasPermission('ops:delivered_orders')) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] p-8 text-center bg-[var(--bg-card)] border border-[var(--border-color)] rounded-xl shadow-lg mt-6">
        <div className="w-16 h-16 bg-red-500/10 border border-red-500/20 text-red-500 rounded-full flex items-center justify-center mb-4 animate-pulse">
          <ShieldAlert className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold text-white mb-2">Access Denied</h2>
        <p className="text-sm text-[var(--text-secondary)] max-w-md">
          You do not have the required custom access permission (Show Delivered Orders) to view Completed Orders. Please contact your administrator.
        </p>
      </div>
    );
  }

  // Filter states
  const [search, setSearch] = useState('');
  const [scope, setScope] = useState<'team' | 'my' | 'all'>('team');
  const [clientType, setClientType] = useState('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [selectedMemberFilter, setSelectedMemberFilter] = useState('');
  const [teamMembers, setTeamMembers] = useState<{ id: number; name: string; department?: { name: string } }[]>([]);

  const [stateFilter, setStateFilter] = useState('');
  const [cityFilter, setCityFilter] = useState('');
  const [divisionFilter, setDivisionFilter] = useState('');
  const [dateShortcut, setDateShortcut] = useState('all');
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    if (user) {
      fetchTeamMembers();
    }
  }, [user]);

  // Lock background scroll when Order Detail Modal is open
  useEffect(() => {
    if (selectedOrder) {
      document.body.style.overflow = 'hidden';
      const mainEl = document.querySelector('main');
      if (mainEl) mainEl.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
      const mainEl = document.querySelector('main');
      if (mainEl) mainEl.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
      const mainEl = document.querySelector('main');
      if (mainEl) mainEl.style.overflow = '';
    };
  }, [selectedOrder]);

  // Escape key handler to close modal
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && selectedOrder) {
        setSelectedOrder(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedOrder]);

  const applyDateShortcut = (shortcut: string) => {
    setDateShortcut(shortcut);

    if (shortcut === 'all' || shortcut === 'custom') {
      if (shortcut === 'all') {
        setStartDate('');
        setEndDate('');
      }
      return;
    }

    const today = new Date();
    const formatDate = (d: Date) => {
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    };

    if (shortcut === 'today') {
      const dateStr = formatDate(today);
      setStartDate(dateStr);
      setEndDate(dateStr);
    } else if (shortcut === 'this_week') {
      const dayOfWeek = today.getDay();
      const diff = today.getDate() - dayOfWeek + (dayOfWeek === 0 ? -6 : 1);
      const startOfWeek = new Date(today.setDate(diff));
      const endOfWeek = new Date();
      setStartDate(formatDate(startOfWeek));
      setEndDate(formatDate(endOfWeek));
    } else if (shortcut === 'this_month') {
      const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
      const endOfMonth = new Date();
      setStartDate(formatDate(startOfMonth));
      setEndDate(formatDate(endOfMonth));
    }
  };

  useEffect(() => {
    fetchCompletedOrders();
  }, [scope, clientType, startDate, endDate, selectedMemberFilter, stateFilter, cityFilter, divisionFilter]);

  const fetchTeamMembers = async () => {
    try {
      const res = await fetch('/api/v1/users');
      const data = await res.json();
      const userList = data.data || data.users;
      if (data.success && Array.isArray(userList)) {
        setTeamMembers(userList);
      }
    } catch (e) {
      console.error('Failed to fetch team members', e);
    }
  };

  const fetchCompletedOrders = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.append('scope', scope);
      if (clientType !== 'all') params.append('clientType', clientType);
      if (startDate) params.append('startDate', startDate);
      if (endDate) params.append('endDate', endDate);
      if (stateFilter.trim()) params.append('state', stateFilter.trim());
      if (cityFilter.trim()) params.append('city', cityFilter.trim());
      if (divisionFilter.trim()) params.append('division', divisionFilter.trim());
      if (selectedMemberFilter) params.append('memberId', selectedMemberFilter);
      if (search.trim()) params.append('search', search.trim());

      const res = await fetch(`/api/v1/orders/completed?${params.toString()}`);
      const data = await res.json();
      if (data.success && data.orders) {
        setOrders(data.orders);
      }
    } catch (err) {
      console.error('Failed to load completed orders', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchCompletedOrders();
  };

  // Aggregate stats
  const totalCompletedCount = orders.length;
  const totalKwInstalled = orders.reduce((sum, o) => sum + (o.systemSizeKw || 0), 0);
  const totalRevenue = orders.reduce((sum, o) => sum + (o.totalValue || 0), 0);

  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <Loader2 className="w-8 h-8 text-[#4A943E] animate-spin" />
      </div>
    );
  }

  return (
    <div className="px-1 py-2 sm:p-6 md:p-8 max-w-7xl mx-auto space-y-3.5 sm:space-y-6">
      {/* Header & Stats Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 sm:gap-4 border-b border-[var(--border-color)] pb-4 sm:pb-6">
        <div>
          <div className="flex items-center gap-2.5 sm:gap-3">
            <div className="p-2.5 sm:p-3 bg-transparent border border-[#4A943E]/30 rounded-xl sm:rounded-2xl shrink-0">
              <PackageCheck className="w-5 h-5 sm:w-7 sm:h-7 text-[#4A943E]" />
            </div>
            <div>
              <h1 className="text-lg sm:text-2xl md:text-3xl font-extrabold text-[var(--text-primary)] sm:text-white">Completed Orders Portal</h1>
              <p className="text-[11px] sm:text-sm text-[var(--text-secondary)]">Comprehensive audit trail of fully commissioned and completed solar installations</p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 sm:gap-3">
          <div className="bg-[var(--bg-card)] border border-[var(--border-color)] p-2.5 sm:p-3 rounded-xl text-center">
            <span className="text-[9px] sm:text-[10px] text-[var(--text-secondary)] uppercase font-mono block">Total Orders</span>
            <span className="text-sm sm:text-lg font-bold text-[var(--text-primary)] sm:text-white">{totalCompletedCount}</span>
          </div>
          <div className="bg-[var(--bg-card)] border border-[var(--border-color)] p-2.5 sm:p-3 rounded-xl text-center">
            <span className="text-[9px] sm:text-[10px] text-[var(--text-secondary)] uppercase font-mono block">Capacity</span>
            <span className="text-sm sm:text-lg font-bold text-[#4A943E]">{totalKwInstalled.toFixed(1)} kW</span>
          </div>
          <div className="bg-[var(--bg-card)] border border-[var(--border-color)] p-2.5 sm:p-3 rounded-xl text-center">
            <span className="text-[9px] sm:text-[10px] text-[var(--text-secondary)] uppercase font-mono block">Total Value</span>
            <span className="text-sm sm:text-lg font-bold text-[#4A943E]">₹{(totalRevenue / 100000).toFixed(2)}L</span>
          </div>
        </div>
      </div>

      {/* Comprehensive Filtering Controls */}
      <div className="bg-[var(--bg-card)] border border-[var(--border-color)] rounded-2xl p-2.5 sm:p-5 space-y-2.5 sm:space-y-4 shadow-xl">
        <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-2.5 sm:gap-4 border-b border-[var(--border-color)] pb-2.5 sm:pb-4">
          {/* Scope Toggle */}
          <div className="grid grid-cols-3 sm:flex items-center bg-[var(--bg-main)] p-1 rounded-xl border border-[var(--border-color)] text-[10px] sm:text-xs w-full sm:w-auto gap-0.5 sm:gap-0">
            <button
              onClick={() => setScope('team')}
              className={`px-1.5 sm:px-3 py-1.5 rounded-lg font-semibold transition-all cursor-pointer text-center leading-tight ${scope === 'team' ? 'bg-[#4A943E] text-white shadow' : 'text-[var(--text-secondary)] hover:text-white'
                }`}
            >
              My Team's Orders
            </button>
            <button
              onClick={() => setScope('my')}
              className={`px-1.5 sm:px-3 py-1.5 rounded-lg font-semibold transition-all cursor-pointer text-center leading-tight ${scope === 'my' ? 'bg-[#4A943E] text-white shadow' : 'text-[var(--text-secondary)] hover:text-white'
                }`}
            >
              My Assigned
            </button>
            {(user?.role === 'admin' || user?.role === 'director' || user?.department?.name === 'IT') && (
              <button
                onClick={() => setScope('all')}
                className={`px-1.5 sm:px-3 py-1.5 rounded-lg font-semibold transition-all cursor-pointer text-center leading-tight ${scope === 'all' ? 'bg-[#4A943E] text-white shadow' : 'text-[var(--text-secondary)] hover:text-white'
                  }`}
              >
                All System Orders
              </button>
            )}
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:flex-1 sm:max-w-md">
            <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 flex-1 min-w-0">
              <div className="relative flex-1 min-w-0">
                <Search className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[var(--text-secondary)] absolute left-2.5 sm:left-3 top-2.5 sm:top-3" />
                <input
                  type="text"
                  placeholder="Search by Code, Customer Name, Mobile, City..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full bg-[var(--bg-main)] border border-[var(--border-color)] rounded-xl pl-8 sm:pl-9 pr-3 sm:pr-4 py-2 text-xs text-[var(--text-primary)] placeholder-slate-500 focus:outline-none focus:border-[#4A943E]/50"
                />
              </div>
              <div className="flex items-center gap-2 sm:contents">
                <button
                  type="submit"
                  className="flex-1 sm:flex-none px-3 sm:px-4 py-2 sm:py-2.5 bg-[#4A943E] hover:bg-[#3E7D34] text-white text-xs font-semibold rounded-xl cursor-pointer transition-all shadow-sm active:bg-[#356B2C] shrink-0"
                >
                  Search
                </button>
                <button
                  type="button"
                  onClick={() => setShowFilters(!showFilters)}
                  className={`sm:hidden flex-1 justify-center px-2.5 py-2 border rounded-xl text-xs font-bold transition-all flex items-center gap-1 cursor-pointer shrink-0 ${
                    showFilters || selectedMemberFilter || clientType !== 'all' || dateShortcut !== 'all' || stateFilter || cityFilter || divisionFilter
                      ? 'bg-[#4A943E]/15 border-[#4A943E] text-[#4A943E]'
                      : 'bg-[var(--bg-main)] border-[var(--border-color)] text-[var(--text-secondary)]'
                  }`}
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span>Filters</span>
                </button>
              </div>
            </form>
          </div>
        </div>

        <div className={`${showFilters ? 'grid' : 'hidden sm:grid'} grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2.5 sm:gap-3 text-xs`}>
          {/* Team Member Filter */}
          <div className="min-w-0">
            <label className="block text-[10px] font-mono text-[var(--text-secondary)] uppercase mb-1">Filter by Team Member</label>
            <CustomDropdown
              options={[
                { value: '', label: 'All Team Members' },
                ...teamMembers.map(m => ({ value: String(m.id), label: m.name }))
              ]}
              value={selectedMemberFilter}
              onChange={(val) => setSelectedMemberFilter(val)}
              className="w-full"
            />
          </div>

          {/* Client Type Filter */}
          <div>
            <label className="block text-[10px] font-mono text-[var(--text-secondary)] uppercase mb-1">Client / System Type</label>
            <CustomDropdown
              options={[
                { value: 'all', label: 'All System Types' },
                { value: 'on_grid', label: 'On-Grid Solar' },
                { value: 'off_grid', label: 'Off-Grid Solar' },
                { value: 'hybrid', label: 'Hybrid Solar' }
              ]}
              value={clientType}
              onChange={(val) => setClientType(val)}
              className="w-full"
            />
          </div>

          {/* Date Shortcut Select */}
          <div>
            <label className="block text-[10px] font-mono text-[var(--text-secondary)] uppercase mb-1">Date Shortcut</label>
            <CustomDropdown
              options={[
                { value: 'all', label: 'All Time' },
                { value: 'today', label: 'Today' },
                { value: 'this_week', label: 'This Week' },
                { value: 'this_month', label: 'This Month' },
                { value: 'custom', label: 'Custom Range' },
              ]}
              value={dateShortcut}
              onChange={(val) => applyDateShortcut(val)}
              className="w-full"
            />
          </div>

          {/* State Text Input */}
          <div>
            <label className="block text-[10px] font-mono text-[var(--text-secondary)] uppercase mb-1">State</label>
            <div className="relative">
              <input
                type="text"
                placeholder="Filter State..."
                value={stateFilter}
                onChange={(e) => setStateFilter(e.target.value)}
                className="w-full bg-[var(--bg-main)] border border-[var(--border-color)] rounded-xl pl-3 pr-7 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-[#4A943E]/50"
              />
              {stateFilter && (
                <button
                  type="button"
                  onClick={() => setStateFilter('')}
                  className="absolute right-2 top-2.5 text-[var(--text-muted)] hover:text-white"
                  title="Clear State"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* City Text Input */}
          <div>
            <label className="block text-[10px] font-mono text-[var(--text-secondary)] uppercase mb-1">City</label>
            <div className="relative">
              <input
                type="text"
                placeholder="Filter City..."
                value={cityFilter}
                onChange={(e) => setCityFilter(e.target.value)}
                className="w-full bg-[var(--bg-main)] border border-[var(--border-color)] rounded-xl pl-3 pr-7 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-[#4A943E]/50"
              />
              {cityFilter && (
                <button
                  type="button"
                  onClick={() => setCityFilter('')}
                  className="absolute right-2 top-2.5 text-[var(--text-muted)] hover:text-white"
                  title="Clear City"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Division Text Input */}
          <div>
            <label className="block text-[10px] font-mono text-[var(--text-secondary)] uppercase mb-1">Division / Area</label>
            <div className="relative">
              <input
                type="text"
                placeholder="Filter Division..."
                value={divisionFilter}
                onChange={(e) => setDivisionFilter(e.target.value)}
                className="w-full bg-[var(--bg-main)] border border-[var(--border-color)] rounded-xl pl-3 pr-7 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-[#4A943E]/50"
              />
              {divisionFilter && (
                <button
                  type="button"
                  onClick={() => setDivisionFilter('')}
                  className="absolute right-2 top-2.5 text-[var(--text-muted)] hover:text-white"
                  title="Clear Division"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Custom Date Range Picker inputs (Only shown when dateShortcut === 'custom') */}
        {dateShortcut === 'custom' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs pt-3 border-t border-[var(--border-color)]/60 animate-fade-in">
            <div>
              <label className="block text-[10px] font-mono text-[var(--text-secondary)] uppercase mb-1">From Date</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full bg-[var(--bg-main)] border border-[var(--border-color)] rounded-xl px-3 py-2 text-[var(--text-primary)] focus:outline-none focus:border-[#4A943E]/50 outline-none"
              />
            </div>

            <div>
              <label className="block text-[10px] font-mono text-[var(--text-secondary)] uppercase mb-1">To Date</label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full bg-[var(--bg-main)] border border-[var(--border-color)] rounded-xl px-3 py-2 text-[var(--text-primary)] focus:outline-none focus:border-[#4A943E]/50 outline-none"
              />
            </div>
          </div>
        )}
      </div>

      {/* Orders Table & Mobile Cards */}
      <div className="md:bg-[var(--bg-card)] md:border md:border-[var(--border-color)] md:rounded-2xl md:shadow-xl md:overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-[var(--text-secondary)] flex flex-col items-center gap-3 bg-[var(--bg-card)] border border-[var(--border-color)] rounded-2xl md:border-0">
            <Loader2 className="w-8 h-8 text-emerald-400 animate-spin" />
            <p className="text-sm font-medium">Loading completed orders...</p>
          </div>
        ) : orders.length === 0 ? (
          <div className="p-12 text-center text-[var(--text-secondary)] bg-[var(--bg-card)] border border-[var(--border-color)] rounded-2xl md:border-0">
            <PackageCheck className="w-12 h-12 text-slate-600 mx-auto mb-3" />
            <h3 className="text-base font-bold text-[var(--text-primary)] sm:text-white mb-1">No Completed Orders Found</h3>
            <p className="text-xs text-[var(--text-muted)]">Try adjusting your filters or search criteria.</p>
          </div>
        ) : (
          <>
            <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="table-header-row text-[11px] font-mono uppercase text-[var(--text-muted)] dark:text-[var(--text-secondary)]">
                  <th className="p-4">Order Code / Lead</th>
                  <th className="p-4">Customer Details</th>
                  <th className="p-4">System Size</th>
                  <th className="p-4">Total Value</th>
                  <th className="p-4">Sales / Finance / Ops</th>
                  <th className="p-4">Commissioned Date</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-xs text-[var(--text-primary)]">
                {orders.map(order => (
                  <tr key={order.id} className="hover:bg-[var(--bg-card)] transition-colors">
                    <td className="p-4">
                      <div className="font-bold text-[#4A943E] font-mono">{order.orderCode}</div>
                      <div className="text-[10px] text-[var(--text-muted)] font-mono">Lead: {order.lead.leadCode}</div>
                    </td>
                    <td className="p-4">
                      <div className="font-semibold text-white">{order.lead.customerName}</div>
                      <div className="text-[11px] text-[var(--text-secondary)]">
                        {order.lead.mobile} • {order.lead.city}
                        {order.lead.division ? ` (${order.lead.division})` : ''}
                      </div>
                    </td>
                    <td className="p-4 font-mono font-bold text-[#4A943E]">
                      {order.systemSizeKw} kW
                      <span className="block text-[10px] text-[var(--text-secondary)] font-normal uppercase">{order.clientType.replace('_', '-')}</span>
                    </td>
                    <td className="p-4 font-mono">
                      <span className="font-bold text-[#4A943E]">₹{order.totalValue.toLocaleString()}</span>
                      <span className="block text-[10px] text-[var(--text-muted)]">Paid: ₹{order.totalPaid.toLocaleString()}</span>
                    </td>
                    <td className="p-4 space-y-0.5 text-[11px]">
                      <div><span className="text-[var(--text-muted)]">Sales:</span> {order.submittedBy?.name || '-'}</div>
                      <div><span className="text-[var(--text-muted)]">Fin:</span> {order.assignedFinance?.name || order.financeProcessedBy?.name || '-'}</div>
                      <div><span className="text-[var(--text-muted)]">Ops:</span> {order.assignedOps?.name || '-'}</div>
                    </td>
                    <td className="p-4 font-mono text-[11px] text-[var(--text-secondary)]">
                      {order.actualCommissionedAt ? new Date(order.actualCommissionedAt).toLocaleDateString() : new Date(order.updatedAt).toLocaleDateString()}
                    </td>
                    <td className="p-4 text-right">
                      <button
                        onClick={() => setSelectedOrder(order)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-transparent border border-[#4A943E] text-[#4A943E] hover:bg-[#4A943E] hover:text-white font-semibold rounded-xl text-xs transition-all cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        Full Details
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards View */}
          <div className="flex flex-col gap-3 md:hidden">
            {orders.map((order) => (
              <div
                key={order.id}
                className="p-3.5 bg-[var(--bg-card)] border border-[var(--border-color)] rounded-xl shadow-sm flex flex-col gap-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <span className="font-bold text-[#4A943E] font-mono text-xs">{order.orderCode}</span>
                    <span className="text-[10px] text-[var(--text-muted)] font-mono ml-2">Lead: {order.lead.leadCode}</span>
                  </div>
                  <span className="px-2 py-0.5 rounded-md bg-[#4A943E]/10 border border-[#4A943E]/25 text-[#4A943E] font-mono font-bold text-[10px] shrink-0">
                    {order.systemSizeKw} kW
                  </span>
                </div>

                <div>
                  <h4 className="font-bold text-[var(--text-primary)] text-base leading-snug">{order.lead.customerName}</h4>
                  <p className="text-xs text-[var(--text-secondary)] mt-0.5 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-[#4A943E] shrink-0" />
                    <span>
                      {order.lead.mobile} • {order.lead.city}
                      {order.lead.division ? ` (${order.lead.division})` : ''}
                    </span>
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2 py-2 border-y border-[var(--border-color)]/50 text-xs">
                  <div>
                    <span className="text-[9px] font-bold uppercase tracking-wider text-[var(--text-muted)] block">Total Value</span>
                    <span className="font-bold text-[#4A943E] font-mono">₹{order.totalValue.toLocaleString()}</span>
                    <span className="block text-[10px] text-[var(--text-muted)]">Paid: ₹{order.totalPaid.toLocaleString()}</span>
                  </div>
                  <div className="text-right">
                    <span className="text-[9px] font-bold uppercase tracking-wider text-[var(--text-muted)] block">Commissioned</span>
                    <span className="font-mono text-[11px] text-[var(--text-secondary)] font-semibold">
                      {order.actualCommissionedAt ? new Date(order.actualCommissionedAt).toLocaleDateString() : new Date(order.updatedAt).toLocaleDateString()}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-0.5">
                  <div className="text-[10px] text-[var(--text-secondary)] space-y-0.5 min-w-0 truncate">
                    <div><span className="text-[var(--text-muted)]">Sales:</span> {order.submittedBy?.name || '-'}</div>
                    <div><span className="text-[var(--text-muted)]">Ops:</span> {order.assignedOps?.name || '-'}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedOrder(order)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#4A943E] hover:bg-[#3E7D34] text-white font-bold rounded-lg text-[11px] transition-all cursor-pointer shrink-0 shadow-sm active:scale-95"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Full Details</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
          </>
        )}
      </div>

      {/* Comprehensive Order Detail Modal */}
      {isMounted && selectedOrder && createPortal(
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedOrder(null);
          }}
          className="fixed inset-0 z-[9999] flex items-stretch sm:items-center justify-center bg-[var(--bg-main)] sm:bg-black/80 sm:backdrop-blur-md p-0 sm:px-4 sm:py-6 overflow-y-auto"
        >
          <div className="w-full h-[100dvh] sm:h-auto sm:max-w-4xl bg-[var(--bg-main)] sm:bg-[var(--bg-card)] border-0 sm:border sm:border-[var(--border-color)] rounded-none sm:rounded-2xl shadow-none sm:shadow-2xl overflow-hidden animate-fade-in-up flex flex-col sm:max-h-[90vh] sm:my-auto">
            {/* Modal Header */}
            <div className="p-3.5 sm:p-6 border-b border-[var(--border-color)] bg-[var(--bg-card)] sm:bg-[var(--bg-card)]/40 flex justify-between items-center gap-2.5 shrink-0">
              <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => setSelectedOrder(null)}
                  aria-label="Back"
                  className="sm:hidden p-2 -ml-1 rounded-lg bg-[var(--bg-main)] border border-[var(--border-color)] text-[var(--text-primary)] active:scale-95 transition-all cursor-pointer shrink-0"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <div className="hidden sm:block p-2.5 bg-transparent border border-[#4A943E]/30 rounded-xl shrink-0">
                  <PackageCheck className="w-5 h-5 text-[#4A943E]" />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                    <h3 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-[var(--text-primary)] truncate">
                      Order: {selectedOrder.orderCode}
                    </h3>
                    <span className="px-2 sm:px-2.5 py-0.5 bg-transparent border border-[#4A943E] text-[#4A943E] font-mono text-[9px] sm:text-[10px] font-bold uppercase rounded-full whitespace-nowrap">
                      Completed
                    </span>
                  </div>
                  <p className="text-[11px] sm:text-xs text-[var(--text-secondary)] mt-0.5 truncate">
                    Lead: {selectedOrder.lead.leadCode} • {selectedOrder.lead.customerName}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedOrder(null)}
                className="hidden sm:block text-[var(--text-secondary)] hover:text-white p-1 rounded-lg hover:bg-white/5 transition-colors cursor-pointer shrink-0"
                title="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Content - Scrollable */}
            <div className="p-3.5 sm:p-6 space-y-4 sm:space-y-6 overflow-y-auto flex-1">
              {/* Grid Overview */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                {/* Customer Info */}
                <div className="bg-[var(--bg-main)] p-4 rounded-xl border border-[var(--border-color)] space-y-2">
                  <h4 className="font-bold text-[#4A943E] uppercase font-mono text-[10px]">Customer & Site Info</h4>
                  <div className="text-[var(--text-primary)] font-semibold text-sm">{selectedOrder.lead.customerName}</div>
                  <div className="text-[var(--text-secondary)]">Phone: {selectedOrder.lead.mobile}</div>
                  <div className="text-[var(--text-secondary)] leading-relaxed">
                    Address: {selectedOrder.lead.address}
                    {selectedOrder.lead.division ? `, ${selectedOrder.lead.division}` : ''}, {selectedOrder.lead.city}, {selectedOrder.lead.state} - {selectedOrder.lead.pinCode}
                  </div>
                  {selectedOrder.lead.discomName && <div className="text-[var(--text-secondary)]">Discom: {selectedOrder.lead.discomName}</div>}
                </div>

                {/* System Info */}
                <div className="bg-[var(--bg-main)] p-4 rounded-xl border border-[var(--border-color)] space-y-2">
                  <h4 className="font-bold text-[#4A943E] uppercase font-mono text-[10px]">Solar System Specification</h4>
                  <div className="text-[var(--text-primary)] font-semibold text-sm">{selectedOrder.systemSizeKw} kW Solar Plant</div>
                  <div className="text-[var(--text-secondary)]">Type: {selectedOrder.clientType.replace('_', ' ').toUpperCase()}</div>
                  <div className="text-[var(--text-secondary)]">Connection #: {selectedOrder.connectionNumber}</div>
                  <div className="text-[var(--text-secondary)]">Subsidy: {selectedOrder.subsidyApplicable ? `Applicable (₹${(selectedOrder.subsidyAmount || 0).toLocaleString()})` : 'Not Applicable'}</div>
                </div>

                {/* Stakeholders */}
                <div className="bg-[var(--bg-main)] p-4 rounded-xl border border-[var(--border-color)] space-y-2">
                  <h4 className="font-bold text-[#4A943E] uppercase font-mono text-[10px]">Department Handlers</h4>
                  <div className="text-[var(--text-primary)]"><span className="text-[var(--text-muted)]">Sales Member:</span> {selectedOrder.submittedBy?.name || '-'}</div>
                  <div className="text-[var(--text-primary)]"><span className="text-[var(--text-muted)]">Finance Member:</span> {selectedOrder.assignedFinance?.name || selectedOrder.financeProcessedBy?.name || '-'}</div>
                  <div className="text-[var(--text-primary)]"><span className="text-[var(--text-muted)]">Operations Member:</span> {selectedOrder.assignedOps?.name || '-'}</div>
                </div>
              </div>

              {/* Financial Ledger Section */}
              <div className="bg-[var(--bg-main)] p-3.5 sm:p-5 rounded-xl border border-[var(--border-color)] space-y-3 sm:space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 border-b border-[var(--border-color)] pb-2.5 sm:pb-3">
                  <h4 className="font-bold text-[var(--text-primary)] text-xs sm:text-sm flex items-center gap-2">
                    <CreditCard className="w-4 h-4 text-[#4A943E]" />
                    Financial Ledger & Payment History
                  </h4>
                  <div className="text-xs font-mono">
                    <span className="text-[var(--text-secondary)]">Total Value: </span>
                    <span className="text-[#4A943E] font-bold">₹{selectedOrder.totalValue.toLocaleString()}</span>
                  </div>
                </div>

                {selectedOrder.payments && selectedOrder.payments.length > 0 ? (
                  <div className="space-y-2">
                    {selectedOrder.payments.map(p => (
                      <div key={p.id} className="p-2.5 sm:p-3 bg-[var(--bg-card)] rounded-xl border border-[var(--border-color)] flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-2 text-xs">
                        <div>
                          <span className="font-bold text-[var(--text-primary)]">₹{p.amount.toLocaleString()}</span>
                          <span className="text-[var(--text-secondary)] ml-2 font-mono text-[10px] uppercase">[{p.paymentMethod}]</span>
                          {p.transactionRef && <span className="text-[var(--text-muted)] ml-2 text-[10px]">Ref: {p.transactionRef}</span>}
                        </div>
                        <div className="text-[10px] text-[var(--text-secondary)]">
                          Recorded by {p.recordedBy?.name} on {new Date(p.paymentDate).toLocaleDateString()}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-xs text-[var(--text-muted)] italic">No payments recorded.</div>
                )}
              </div>

              {/* Operations Lifecycle Milestones */}
              <div className="bg-[var(--bg-main)] p-5 rounded-xl border border-[var(--border-color)] space-y-4">
                <h4 className="font-bold text-[var(--text-primary)] text-sm flex items-center gap-2 border-b border-[var(--border-color)] pb-3">
                  <Wrench className="w-4 h-4 text-purple-400" />
                  Operations Lifecycle Milestones
                </h4>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-center text-xs">
                  <div className="p-3 bg-[var(--bg-card)] rounded-xl border border-[var(--border-color)]">
                    <span className="text-[10px] text-[var(--text-secondary)] block font-mono">1. Delivery</span>
                    <span className="font-bold text-[#4A943E] block mt-1">Delivered</span>
                  </div>
                  <div className="p-3 bg-[var(--bg-card)] rounded-xl border border-[var(--border-color)]">
                    <span className="text-[10px] text-[var(--text-secondary)] block font-mono">2. Installation</span>
                    <span className="font-bold text-[#4A943E] block mt-1">Installed</span>
                  </div>
                  <div className="p-3 bg-[var(--bg-card)] rounded-xl border border-[var(--border-color)]">
                    <span className="text-[10px] text-[var(--text-secondary)] block font-mono">3. Metering</span>
                    <span className="font-bold text-[#4A943E] block mt-1">Metered</span>
                  </div>
                  <div className="p-3 bg-[var(--bg-card)] rounded-xl border border-[var(--border-color)]">
                    <span className="text-[10px] text-[var(--text-secondary)] block font-mono">4. Commissioning</span>
                    <span className="font-bold text-[#4A943E] block mt-1">Commissioned</span>
                  </div>
                  <div className="p-3 bg-[var(--bg-card)] rounded-xl border border-[var(--border-color)]">
                    <span className="text-[10px] text-[var(--text-secondary)] block font-mono">5. Subsidy</span>
                    <span className="font-bold text-[#4A943E] block mt-1">{selectedOrder.isSubsidyApplied ? 'Applied' : 'Complete'}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-[var(--border-color)] bg-[var(--bg-card)]/10 flex justify-end gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="py-2 px-5 bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] rounded-lg font-bold text-xs cursor-pointer transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
