'use client';

import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useAuth } from '@/context/AuthContext';
import dynamic from 'next/dynamic';

const TrendLineChart = dynamic(
  () => import('@/components/ReportsCharts').then((mod) => mod.TrendLineChart),
  {
    ssr: false,
    loading: () => <div className="h-full w-full bg-[var(--bg-main)] animate-pulse rounded-xl" />,
  }
);

const LeadSourcePieChart = dynamic(
  () => import('@/components/ReportsCharts').then((mod) => mod.LeadSourcePieChart),
  {
    ssr: false,
    loading: () => <div className="h-full w-full bg-[var(--bg-main)] animate-pulse rounded-xl" />,
  }
);

const PipelineBarChart = dynamic(
  () => import('@/components/ReportsCharts').then((mod) => mod.PipelineBarChart),
  {
    ssr: false,
    loading: () => <div className="h-full w-full bg-[var(--bg-main)] animate-pulse rounded-xl" />,
  }
);
import {
  BarChart2,
  TrendingUp,
  Download,
  Users,
  CheckCircle,
  Clock,
  Zap,
  IndianRupee,
  Layers,
  ChevronRight,
  Filter,
  FileSpreadsheet,
  FileText,
  Sun,
  X,
  Loader2,
  Calendar,
  AlertCircle,
  Search,
  ChevronDown,
  ChevronUp,
  Award,
  Sparkles,
  ArrowLeft,
} from 'lucide-react';
import CustomSelect from '@/components/CustomSelect';

interface OverviewStats {
  totalLeads: number;
  activeLeads: number;
  meetingsBookedThisMonth: number;
  salesDoneThisMonth: number;
  todayFollowUps: number;
  conversionRate: number;
}

interface TeamPerformance {
  id: number;
  name: string;
  email: string;
  leadsAssigned: number;
  meetingsBooked: number;
  salesClosed: number;
  callsMade: number;
  conversionRate: number;
}

interface PipelineStage {
  stage: number;
  count: number;
}

const STAGE_NAMES: Record<number, string> = {
  1: 'Fresh Lead',
  2: 'DNP (No Answer)',
  3: 'Follow Up',
  4: 'Not Interested',
  5: 'Call Later',
  6: 'Already Installed',
  7: 'Decision Pending',
  8: 'Meeting Booked',
  9: 'Meeting Done',
  10: 'Disconnected',
  11: 'Switch Off',
  12: 'Can\'t Fit Solar',
  13: 'Sale Done',
  14: 'Meeting Cancelled',
  16: 'Prospect',
};

const COLORS = ['#10B981', '#3B82F6', '#F59E0B', '#8B5CF6', '#EC4899', '#0EA5E9', '#14B8A6'];

export default function ReportsPage() {
  const { user, loading: authLoading, hasPermission } = useAuth();

  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="animate-spin rounded-full h-6 w-6 sm:h-8 sm:w-8 border-b-2 border-[#4F7D32]"></div>
      </div>
    );
  }

  if (!hasPermission('reports:view')) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] p-8 text-center bg-[var(--bg-card)] border border-[var(--border-color)] rounded-xl shadow-lg mt-6">
        <div className="w-16 h-16 bg-red-500/10 border border-red-500/20 text-red-500 rounded-full flex items-center justify-center mb-4 animate-pulse">
          <AlertCircle className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold text-white mb-2">Access Denied</h2>
        <p className="text-sm text-[var(--text-secondary)] max-w-md">
          You do not have the required permissions to view Performance Reports & Analytics. Please contact your administrator if you believe this is in error.
        </p>
      </div>
    );
  }
  
  const [stats, setStats] = useState<OverviewStats | null>(null);
  const [pipeline, setPipeline] = useState<PipelineStage[]>([]);
  const [performance, setPerformance] = useState<TeamPerformance[]>([]);
  const [trend, setTrend] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [activeReportTab, setActiveReportTab] = useState<'pipeline' | 'employee'>('employee');
  const [activeDeptTab, setActiveDeptTab] = useState<'Sales' | 'Finance' | 'Operations' | 'PSA' | 'Other'>('Sales');
  const [filterDesignation, setFilterDesignation] = useState<string>('all');
  const [filterStartDate, setFilterStartDate] = useState<string>('');
  const [filterEndDate, setFilterEndDate] = useState<string>('');
  const [filterStartTime, setFilterStartTime] = useState<string>('00:00');
  const [filterEndTime, setFilterEndTime] = useState<string>('23:59');

  const [auditData, setAuditData] = useState<{ departments: Record<string, any[]>; designations?: string[] } | null>(null);
  const [auditLoading, setAuditLoading] = useState(false);

  // States for the interactive employee audit modal
  const [selectedAuditEmpId, setSelectedAuditEmpId] = useState<number | null>(null);
  const [activeDetailType, setActiveDetailType] = useState<string>('leads_worked');
  const [modalData, setModalData] = useState<{ employee: any; results: any[]; teamSize?: number } | null>(null);
  const [modalLoading, setModalLoading] = useState(false);

  // Timeline calendar modal states
  const [selectedTimelineEmpId, setSelectedTimelineEmpId] = useState<number | null>(null);
  const [selectedTimelineEmpName, setSelectedTimelineEmpName] = useState('');
  const [timelineEvents, setTimelineEvents] = useState<any[]>([]);
  const [timelineLoading, setTimelineLoading] = useState(false);
  const [auditSearchQuery, setAuditSearchQuery] = useState('');
  const [expandedLeadIds, setExpandedLeadIds] = useState<Record<number, boolean>>({});

  // Hierarchy modal states
  const [hierarchyModalData, setHierarchyModalData] = useState<any>(null);
  const [hierarchyLoading, setHierarchyLoading] = useState(false);
  const [selectedMobileEmp, setSelectedMobileEmp] = useState<any>(null);
  const [isMobileScreen, setIsMobileScreen] = useState(false);
  const [mobileDetailsLimit, setMobileDetailsLimit] = useState(50);
  const [mobileTimelineLimit, setMobileTimelineLimit] = useState(50);

  const [isMounted, setIsMounted] = useState(false);
  useEffect(() => {
    setIsMounted(true);
    const checkMobile = () => {
      const mobile = window.innerWidth < 768;
      setIsMobileScreen(mobile);
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  useEffect(() => {
    setMobileDetailsLimit(isMobileScreen ? 25 : 50);
  }, [selectedAuditEmpId, activeDetailType, auditSearchQuery, isMobileScreen]);

  useEffect(() => {
    setMobileTimelineLimit(isMobileScreen ? 25 : 50);
  }, [selectedTimelineEmpId, isMobileScreen]);

  const isAnyModalOpen = Boolean(selectedAuditEmpId !== null || selectedTimelineEmpId !== null || hierarchyModalData !== null || selectedMobileEmp !== null);

  useEffect(() => {
    if (isAnyModalOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isAnyModalOpen]);

  // Sorting and preset states for Employee Audit
  const [sortField, setSortField] = useState<string>('name');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [showMobileFilters, setShowMobileFilters] = useState(false);

  const handleSort = (field: string) => {
    if (sortField === field) {
      setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortOrder(['name', 'designation'].includes(field) ? 'asc' : 'desc');
    }
  };

  const getSortIcon = (field: string) => {
    if (sortField !== field) return <span className="text-[var(--text-muted)] ml-1 font-mono text-[10px]">↕</span>;
    return <span className="text-[#4F7D32] dark:text-[#7bb05c] ml-1 font-mono text-[10px]">{sortOrder === 'asc' ? '↑' : '↓'}</span>;
  };

  const getInitials = (name: string) => {
    if (!name) return 'U';
    const parts = name.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  };

  const getAvatarGradient = (id: number | string) => {
    return 'bg-[var(--bg-card)] border-[var(--border-color)] text-[var(--text-primary)]';
  };

  const setPresetRange = (preset: 'today' | 'yesterday' | 'week' | 'month' | 'all') => {
    const now = new Date();
    const pad = (n: number) => (n < 10 ? '0' + n : n);
    const formatYYYYMMDD = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

    if (preset === 'today') {
      const todayStr = formatYYYYMMDD(now);
      setFilterStartDate(todayStr);
      setFilterEndDate(todayStr);
      setFilterStartTime('00:00');
      setFilterEndTime('23:59');
    } else if (preset === 'yesterday') {
      const yest = new Date(now);
      yest.setDate(yest.getDate() - 1);
      const yestStr = formatYYYYMMDD(yest);
      setFilterStartDate(yestStr);
      setFilterEndDate(yestStr);
      setFilterStartTime('00:00');
      setFilterEndTime('23:59');
    } else if (preset === 'week') {
      const weekAgo = new Date(now);
      weekAgo.setDate(weekAgo.getDate() - 7);
      setFilterStartDate(formatYYYYMMDD(weekAgo));
      setFilterEndDate(formatYYYYMMDD(now));
      setFilterStartTime('00:00');
      setFilterEndTime('23:59');
    } else if (preset === 'month') {
      const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
      setFilterStartDate(formatYYYYMMDD(monthStart));
      setFilterEndDate(formatYYYYMMDD(now));
      setFilterStartTime('00:00');
      setFilterEndTime('23:59');
    } else if (preset === 'all') {
      setFilterStartDate('');
      setFilterEndDate('');
      setFilterStartTime('00:00');
      setFilterEndTime('23:59');
    }
  };



  const fetchTimelineData = async (empId: number) => {
    try {
      setTimelineLoading(true);
      let url = `/api/v1/reports/employee-audit/timeline?userId=${empId}`;
      if (filterStartDate && filterEndDate) {
        url += `&startDate=${filterStartDate}&endDate=${filterEndDate}&startTime=${filterStartTime}&endTime=${filterEndTime}`;
      }
      const res = await fetch(url);
      const data = await res.json();
      if (data.success) {
        setTimelineEvents(data.data);
      }
    } catch (err) {
      console.error('Failed to fetch timeline:', err);
    } finally {
      setTimelineLoading(false);
    }
  };

  const handleOpenHierarchyModal = async (empId: number) => {
    try {
      setHierarchyLoading(true);
      setHierarchyModalData({ loading: true });
      const res = await fetch(`/api/v1/reports/employee-audit/hierarchy/${empId}`);
      if (res.ok) {
        const data = await res.json();
        if (data.success) {
          setHierarchyModalData(data.tree);
        } else {
          setHierarchyModalData(null);
        }
      }
    } catch (error) {
      console.error('Failed to fetch hierarchy:', error);
      setHierarchyModalData(null);
    } finally {
      setHierarchyLoading(false);
    }
  };

  const handleOpenTimelineModal = (empId: number, name: string) => {
    setTimelineEvents([]);
    setSelectedTimelineEmpName(name);
    setSelectedTimelineEmpId(empId);
  };

  const handleCloseTimelineModal = () => {
    setSelectedTimelineEmpId(null);
    setTimelineEvents([]);
  };

  useEffect(() => {
    if (selectedTimelineEmpId !== null) {
      fetchTimelineData(selectedTimelineEmpId);
    }
  }, [selectedTimelineEmpId]);

  const fetchData = async () => {
    try {
      let query = '';
      const params = new URLSearchParams();
      if (filterStartDate && filterEndDate) {
        params.append('startDate', filterStartDate);
        params.append('endDate', filterEndDate);
      }
      if (params.toString()) {
        query = `?${params.toString()}`;
      }

      const fetchPromises: Promise<any>[] = [
        fetch(`/api/v1/reports/overview${query}`),
        fetch(`/api/v1/reports/pipeline${query}`),
        fetch(`/api/v1/reports/trend${query}`),
      ];

      const userHasReportsView = hasPermission('reports:view');
      if (userHasReportsView) {
        fetchPromises.push(fetch(`/api/v1/reports/team-performance${query}`));
      }

      const results = await Promise.all(fetchPromises);

      const statsRes = results[0];
      const pipelineRes = results[1];
      const trendRes = results[2];
      const perfRes = userHasReportsView ? results[3] : null;

      const safeJson = async (res: Response | null) => {
        if (!res) return { success: false };
        try {
          const contentType = res.headers.get('content-type');
          if (contentType && contentType.includes('application/json')) {
            return await res.json();
          }
          return { success: false };
        } catch {
          return { success: false };
        }
      };

      const [statsData, pipelineData, trendData, perfData] = await Promise.all([
        safeJson(statsRes),
        safeJson(pipelineRes),
        safeJson(trendRes),
        safeJson(perfRes),
      ]);

      if (statsData.success) setStats(statsData.data);
      if (pipelineData.success) setPipeline(pipelineData.data);
      if (trendData.success) setTrend(trendData.data);
      if (perfData && perfData.success) setPerformance(perfData.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      fetchData();
    }
  }, [user, filterStartDate, filterEndDate]);

  const fetchAuditData = async () => {
    setAuditLoading(true);
    try {
      const params = new URLSearchParams();
      params.append('designation', filterDesignation);
      if (filterStartDate && filterEndDate) {
        params.append('startDate', filterStartDate);
        params.append('endDate', filterEndDate);
        params.append('startTime', filterStartTime);
        params.append('endTime', filterEndTime);
      }
      const url = `/api/v1/reports/employee-audit?${params.toString()}`;
      const res = await fetch(url);
      const data = await res.json();
      if (data.success) {
        setAuditData(data.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setAuditLoading(false);
    }
  };

  useEffect(() => {
    if (user && activeReportTab === 'employee') {
      fetchAuditData();
    }
  }, [user, activeReportTab, filterDesignation, filterStartDate, filterEndDate, filterStartTime, filterEndTime]);

  const fetchModalData = async (empId: number, type: string) => {
    setModalLoading(true);
    try {
      let url = `/api/v1/reports/employee-audit/detail?userId=${empId}&type=${type}`;
      if (filterStartDate && filterEndDate) {
        url += `&startDate=${filterStartDate}&endDate=${filterEndDate}&startTime=${filterStartTime}&endTime=${filterEndTime}`;
      }
      const res = await fetch(url);
      const data = await res.json();
      if (data.success) {
        setModalData(data.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setModalLoading(false);
    }
  };

  useEffect(() => {
    if (selectedAuditEmpId !== null) {
      fetchModalData(selectedAuditEmpId, activeDetailType);
    }
  }, [selectedAuditEmpId, activeDetailType]);

  const handleOpenDetailsModal = (empId: number, type: string) => {
    setModalData(null);
    setActiveDetailType(type);
    setSelectedAuditEmpId(empId);
  };

  const handleCloseAuditModal = () => {
    setSelectedAuditEmpId(null);
    setModalData(null);
  };

  // Client-side CSV exporter (Section 5.7)
  const handleExportCSV = async () => {
    try {
      const res = await fetch('/api/v1/leads?limit=1000');
      const data = await res.json();
      if (!data.success || !data.data?.leads) {
        alert('Failed to retrieve data for export.');
        return;
      }

      const leadsList = data.data.leads;
      const headers = ['Lead ID', 'Name', 'Phone', 'Connection Type', 'Pincode', 'City', 'Source', 'Status', 'Consultant'];
      
      const csvRows = [];
      csvRows.push(headers.join(','));

      for (const lead of leadsList) {
        const statusName = STAGE_NAMES[lead.status] || `Stage ${lead.status}`;
        const row = [
          `"${lead.leadCode}"`,
          `"${lead.customerName.replace(/"/g, '""')}"`,
          `"${lead.mobile}"`,
          `"${lead.connectionType}"`,
          `"${lead.pinCode}"`,
          `"${lead.city}"`,
          `"${lead.leadSource || ''}"`,
          `"${statusName}"`,
          `"${lead.consultant?.name || 'Unassigned'}"`,
        ];
        csvRows.push(row.join(','));
      }

      const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.setAttribute('href', url);
      link.setAttribute('download', `SolarCRM_Leads_Report_${new Date().toISOString().split('T')[0]}.csv`);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      console.error(err);
      alert('Error exporting CSV.');
    }
  };

  // print window trigger for PDF (Section 5.7)
  const handleExportPDF = () => {
    window.print();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[var(--bg-main)] flex items-center justify-center">
        <Sun className="w-8 h-8 sm:w-12 sm:h-12 text-[#4F7D32] dark:text-[#7bb05c] animate-spin" />
      </div>
    );
  }

  // Format pipeline data for bar chart
  const pipelineBarData = pipeline.map((item) => ({
    name: STAGE_NAMES[item.stage] || `Stage ${item.stage}`,
    Leads: item.count,
  }));

  // Estimate lead source percentages for pie chart based on data
  // (In production this would be grouped from DB, but we can do it on client-side or render a gorgeous mock)
  const leadSourceData = [
    { name: 'Meta', value: 35 },
    { name: 'Discom', value: 20 },
    { name: 'Offline Campaign', value: 15 },
    { name: 'Inbound', value: 15 },
    { name: 'WhatsApp', value: 10 },
    { name: 'Cold Call', value: 5 },
  ];

  return (
    <div className="space-y-6 print:bg-white print:text-black">
      {/* Title & Exporters */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-4 print:hidden">
        <div className="flex items-center justify-between gap-2 sm:block">
          <div className="min-w-0">
            <h1 className="text-base sm:text-xl font-bold text-[var(--text-primary)] sm:text-white tracking-wide truncate">Employee Audit</h1>
            <p className="hidden sm:block text-xs text-[var(--text-secondary)] mt-1">
              Inspect staff performance metrics, activity logs, and detailed work audit trails.
            </p>
          </div>
          <div className="flex items-center gap-1.5 sm:hidden shrink-0">
            <button
              onClick={handleExportCSV}
              className="py-1 px-2 bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-primary)] rounded-md font-bold text-[10px] flex items-center gap-1 transition-all cursor-pointer"
            >
              <FileSpreadsheet className="w-3 h-3 text-[#4F7D32] dark:text-[#7bb05c]" />
              <span>Excel</span>
            </button>
            <button
              onClick={handleExportPDF}
              className="py-1 px-2 bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-primary)] rounded-md font-bold text-[10px] flex items-center gap-1 transition-all cursor-pointer"
            >
              <FileText className="w-3 h-3 text-[#4F7D32] dark:text-[#7bb05c]" />
              <span>PDF</span>
            </button>
          </div>
        </div>
        <p className="sm:hidden text-[11px] text-[var(--text-secondary)]">
          Inspect staff performance metrics, activity logs, and detailed work audit trails.
        </p>
        <div className="hidden sm:flex gap-3">
          <button
            onClick={handleExportCSV}
            className="py-2.5 px-4 bg-[var(--bg-card)] hover:bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-primary)] rounded-lg font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4 text-[#4F7D32] dark:text-[#7bb05c]" />
            <span>Export to Excel (CSV)</span>
          </button>
          <button
            onClick={handleExportPDF}
            className="py-2.5 px-4 bg-[var(--bg-card)] hover:bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-primary)] rounded-lg font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer"
          >
            <FileText className="w-4 h-4 text-[#4F7D32] dark:text-[#7bb05c]" />
            <span>Print Audit (PDF)</span>
          </button>
        </div>
      </div>

      {/* Employee Audit Dashboard */}
      <div className="space-y-4 sm:space-y-6">
          {/* Mobile Single-Button Filter Toggle */}
          <div className="md:hidden">
            <button
              type="button"
              onClick={() => setShowMobileFilters((prev) => !prev)}
              className="w-full flex items-center justify-between px-3.5 py-2.5 bg-[var(--bg-card)] border border-[var(--border-color)] rounded-xl text-xs font-bold text-[var(--text-primary)] shadow-sm cursor-pointer"
            >
              <span className="flex items-center gap-2 uppercase tracking-wider">
                <Filter className="w-3.5 h-3.5 text-[#4F7D32] dark:text-[#7bb05c]" />
                <span>Filters</span>
                {(filterStartDate || filterEndDate || filterDesignation !== 'all') && (
                  <span className="px-1.5 py-0.5 rounded-full bg-[#4F7D32]/15 text-[#4F7D32] dark:text-[#7bb05c] text-[10px] font-extrabold">
                    {[filterDesignation !== 'all', Boolean(filterStartDate), Boolean(filterEndDate)].filter(Boolean).length}
                  </span>
                )}
              </span>
              <ChevronDown className={`w-4 h-4 text-[var(--text-secondary)] transition-transform ${showMobileFilters ? 'rotate-180' : ''}`} />
            </button>
          </div>

          {/* Employee Audit Filter Bar */}
          <div className={`${showMobileFilters ? 'block' : 'hidden'} md:block bg-[var(--bg-card)] border border-[var(--border-color)] rounded-2xl p-3.5 sm:p-6 shadow-xl space-y-4 sm:space-y-5`}>
            {/* Header & Clear Button */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3 border-b border-[var(--border-color)]/80 pb-3 sm:pb-4">
              <div>
                <h2 className="text-sm sm:text-base font-bold text-[var(--text-primary)] sm:text-white tracking-wide uppercase flex items-center gap-2">
                  <div className="p-1.5 bg-[#4F7D32]/10 border border-[#4F7D32]/20 rounded-lg text-[#4F7D32] dark:text-[#7bb05c]">
                    <Filter className="w-4 h-4" />
                  </div>
                  <span>Employee Audit Filters</span>
                </h2>
                <p className="text-[11px] sm:text-xs text-[var(--text-secondary)] mt-1">
                  Filter performance metrics and activity logs by designation, date range, or quick presets.
                </p>
              </div>

              {(filterStartDate || filterEndDate || filterDesignation !== 'all') && (
                <button
                  type="button"
                  onClick={() => {
                    setFilterStartDate('');
                    setFilterEndDate('');
                    setFilterStartTime('00:00');
                    setFilterEndTime('23:59');
                    setFilterDesignation('all');
                  }}
                  className="px-3.5 py-1.5 bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-red-400 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shrink-0 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Reset All Filters</span>
                </button>
              )}
            </div>

            {/* Structured Controls Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Designation Filter */}
              <div className="bg-[var(--bg-main)] border border-[var(--border-color)]/80 rounded-xl p-3.5 flex flex-col gap-1.5 shadow-inner">
                <label className="text-[10px] font-extrabold uppercase tracking-wider text-[var(--text-secondary)] flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#4F7D32]"></span>
                  <span>Designation Role</span>
                </label>
                <div className="w-full">
                  <CustomSelect
                    options={[
                      { value: 'all', label: 'All Designations' },
                      ...(auditData?.designations || []).map((des) => ({
                        value: des,
                        label: des,
                      })),
                    ]}
                    value={filterDesignation}
                    onChange={(val) => setFilterDesignation(val)}
                    placeholder="All Designations"
                  />
                </div>
              </div>

              {/* Start Date & Time */}
              <div className="bg-[var(--bg-main)] border border-[var(--border-color)]/80 rounded-xl p-3.5 flex flex-col gap-1.5 shadow-inner">
                <label className="text-[10px] font-extrabold uppercase tracking-wider text-[var(--text-secondary)] flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#4F7D32]"></span>
                  <span>Start Date & Time</span>
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="date"
                    value={filterStartDate}
                    onChange={(e) => setFilterStartDate(e.target.value)}
                    className="flex-1 bg-[var(--bg-card)] border border-[var(--border-color)] hover:border-[var(--border-color)] text-white px-3 py-2 rounded-lg text-xs focus:ring-1 focus:ring-[#4F7D32] focus:outline-none cursor-pointer"
                  />
                  <input
                    type="time"
                    value={filterStartTime}
                    onChange={(e) => setFilterStartTime(e.target.value)}
                    className="w-24 bg-[var(--bg-card)] border border-[var(--border-color)] hover:border-[var(--border-color)] text-white px-2.5 py-2 rounded-lg text-xs font-mono focus:ring-1 focus:ring-[#4F7D32] focus:outline-none cursor-pointer"
                  />
                </div>
              </div>

              {/* End Date & Time */}
              <div className="bg-[var(--bg-main)] border border-[var(--border-color)]/80 rounded-xl p-3.5 flex flex-col gap-1.5 shadow-inner">
                <label className="text-[10px] font-extrabold uppercase tracking-wider text-[var(--text-secondary)] flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-purple-400"></span>
                  <span>End Date & Time</span>
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="date"
                    value={filterEndDate}
                    onChange={(e) => setFilterEndDate(e.target.value)}
                    className="flex-1 bg-[var(--bg-card)] border border-[var(--border-color)] hover:border-[var(--border-color)] text-white px-3 py-2 rounded-lg text-xs focus:ring-1 focus:ring-[#4F7D32] focus:outline-none cursor-pointer"
                  />
                  <input
                    type="time"
                    value={filterEndTime}
                    onChange={(e) => setFilterEndTime(e.target.value)}
                    className="w-24 bg-[var(--bg-card)] border border-[var(--border-color)] hover:border-[var(--border-color)] text-white px-2.5 py-2 rounded-lg text-xs font-mono focus:ring-1 focus:ring-[#4F7D32] focus:outline-none cursor-pointer"
                  />
                </div>
              </div>
            </div>

            {/* Quick Date Presets Row */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--border-color)]/60">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[11px] text-[var(--text-secondary)] font-bold uppercase tracking-wider flex items-center gap-1.5 mr-1">
                  <Clock className="w-3.5 h-3.5 text-[#4F7D32] dark:text-[#7bb05c]" /> Quick Ranges:
                </span>
                {[
                  { label: 'Today', key: 'today' },
                  { label: 'Yesterday', key: 'yesterday' },
                  { label: 'This Week', key: 'week' },
                  { label: 'This Month', key: 'month' },
                  { label: 'All Time', key: 'all' },
                ].map((p) => {
                  const now = new Date();
                  const pad = (n: number) => (n < 10 ? '0' + n : n);
                  const formatYYYYMMDD = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
                  const todayStr = formatYYYYMMDD(now);

                  let isSelected = false;
                  if (p.key === 'all' && !filterStartDate && !filterEndDate) isSelected = true;
                  else if (p.key === 'today' && filterStartDate === todayStr && filterEndDate === todayStr) isSelected = true;
                  else if (p.key === 'yesterday') {
                    const yest = new Date(now);
                    yest.setDate(yest.getDate() - 1);
                    const yestStr = formatYYYYMMDD(yest);
                    if (filterStartDate === yestStr && filterEndDate === yestStr) isSelected = true;
                  } else if (p.key === 'week') {
                    const weekAgo = new Date(now);
                    weekAgo.setDate(weekAgo.getDate() - 7);
                    if (filterStartDate === formatYYYYMMDD(weekAgo) && filterEndDate === todayStr) isSelected = true;
                  } else if (p.key === 'month') {
                    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
                    if (filterStartDate === formatYYYYMMDD(monthStart) && filterEndDate === todayStr) isSelected = true;
                  }

                  return (
                    <button
                      key={p.key}
                      type="button"
                      onClick={() => {
                        setPresetRange(p.key as any);
                        setShowMobileFilters(false);
                      }}
                      className={`px-3 sm:px-3.5 py-1.5 rounded-xl transition-all text-[11px] sm:text-xs font-semibold cursor-pointer flex items-center gap-1.5 shadow-sm border ${
                        isSelected
                          ? 'bg-[#4F7D32] border-[#4F7D32] text-white font-extrabold shadow-md'
                          : 'bg-[var(--bg-card)]/90 hover:bg-[var(--bg-card)] border-[var(--border-color)] hover:border-[var(--border-color)] text-[var(--text-primary)] hover:text-white'
                      }`}
                    >
                      <span>{p.label}</span>
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                onClick={() => setShowMobileFilters(false)}
                className="md:hidden w-full py-2 rounded-xl bg-[#4F7D32] text-white text-xs font-bold uppercase tracking-wider cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>

          {/* KPI Summary Cards for Active Department */}
          {(() => {
            const currentDeptList = auditData?.departments?.[activeDeptTab] || [];
            const staffCount = currentDeptList.length;
            
            let totalOutput = 0;
            let outputLabel = 'Total Output';
            let topStaff = currentDeptList[0]?.name || '-';
            let maxVal = 0;

            currentDeptList.forEach((emp: any) => {
              let score = 0;
              if (activeDeptTab === 'Sales' || activeDeptTab === 'PSA') {
                score = emp.metrics?.leadsWorked || 0;
                totalOutput += score;
                outputLabel = 'Total Leads Worked';
              } else if (activeDeptTab === 'Finance') {
                score = emp.metrics?.ordersVerified || 0;
                totalOutput += score;
                outputLabel = 'Orders Verified';
              } else if (activeDeptTab === 'Operations') {
                score = emp.metrics?.installationsCompleted || 0;
                totalOutput += score;
                outputLabel = 'Installations Completed';
              } else {
                score = emp.metrics?.leadsWorked || 0;
                totalOutput += score;
                outputLabel = 'Activities Logged';
              }

              if (score > maxVal) {
                maxVal = score;
                topStaff = emp.name;
              }
            });

            return (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5 sm:gap-4">
                <div className="p-3 sm:p-4 bg-[var(--bg-card)] border border-[var(--border-color)]/80 rounded-xl flex items-center justify-between gap-2 shadow-lg min-w-0">
                  <div className="min-w-0">
                    <span className="text-[9px] sm:text-[10px] text-[var(--text-secondary)] font-bold uppercase tracking-wider block truncate">Active Staff</span>
                    <span className="text-base sm:text-xl font-extrabold text-[var(--text-primary)] sm:text-white mt-0.5 sm:mt-1 block truncate">{staffCount} <span className="text-[10px] sm:text-xs text-[var(--text-muted)] font-normal">Members</span></span>
                  </div>
                  <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg bg-[#4F7D32]/10 border border-[#4F7D32]/20 flex items-center justify-center text-[#4F7D32] dark:text-[#7bb05c] shrink-0">
                    <Users className="w-4 h-4 sm:w-5 sm:h-5" />
                  </div>
                </div>

                <div className="p-3 sm:p-4 bg-[var(--bg-card)] border border-[var(--border-color)]/80 rounded-xl flex items-center justify-between gap-2 shadow-lg min-w-0">
                  <div className="min-w-0">
                    <span className="text-[9px] sm:text-[10px] text-[var(--text-secondary)] font-bold uppercase tracking-wider block truncate">{outputLabel}</span>
                    <span className="text-base sm:text-xl font-extrabold text-[#4F7D32] dark:text-[#7bb05c] mt-0.5 sm:mt-1 block truncate">{totalOutput.toLocaleString('en-IN')}</span>
                  </div>
                  <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg bg-[#4F7D32]/10 border border-[#4F7D32]/20 flex items-center justify-center text-[#4F7D32] dark:text-[#7bb05c] shrink-0">
                    <Award className="w-4 h-4 sm:w-5 sm:h-5" />
                  </div>
                </div>

                <div className="p-3 sm:p-4 bg-[var(--bg-card)] border border-[var(--border-color)]/80 rounded-xl flex items-center justify-between gap-2 shadow-lg min-w-0">
                  <div className="min-w-0">
                    <span className="text-[9px] sm:text-[10px] text-[var(--text-secondary)] font-bold uppercase tracking-wider block truncate">Active Department</span>
                    <span className="text-xs sm:text-sm font-bold text-[var(--text-primary)] mt-0.5 sm:mt-1 flex items-center gap-1.5 truncate">
                      <span className={`w-2 h-2 rounded-full shrink-0 ${
                        activeDeptTab === 'Sales' ? 'bg-cyan-400' : activeDeptTab === 'Finance' ? 'bg-[#4F7D32]' : activeDeptTab === 'Operations' ? 'bg-purple-400' : 'bg-[#4F7D32]'
                      }`} />
                      <span className="truncate">{activeDeptTab}</span>
                    </span>
                  </div>
                  <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400 shrink-0">
                    <Layers className="w-4 h-4 sm:w-5 sm:h-5" />
                  </div>
                </div>

                <div className="p-3 sm:p-4 bg-[var(--bg-card)] border border-[var(--border-color)]/80 rounded-xl flex items-center justify-between gap-2 shadow-lg min-w-0">
                  <div className="min-w-0">
                    <span className="text-[9px] sm:text-[10px] text-[var(--text-secondary)] font-bold uppercase tracking-wider block truncate">Top Contributor</span>
                    <span className="text-[11px] sm:text-xs font-bold text-amber-700 dark:text-amber-300 mt-0.5 sm:mt-1 block truncate max-w-[130px]" title={topStaff}>
                      {topStaff}
                    </span>
                  </div>
                  <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-600 dark:text-amber-400 shrink-0">
                    <Sparkles className="w-4 h-4 sm:w-5 sm:h-5" />
                  </div>
                </div>
              </div>
            );
          })()}

          {/* Mobile Department Selector (No Horizontal Slide) */}
          <div className="md:hidden">
            <CustomSelect
              options={(['Sales', 'Finance', 'Operations', 'Other'] as const).map((dept) => ({
                value: dept,
                label: `${dept} Department (${auditData?.departments?.[dept]?.length || 0})`,
              }))}
              value={activeDeptTab}
              onChange={(val) => setActiveDeptTab(val as any)}
              placeholder="Select Department"
            />
          </div>

          {/* Department Tab Buttons (Desktop) */}
          <div className="hidden md:flex gap-2 border-b border-[var(--border-color)] bg-slate-955/20 p-1.5 rounded-xl overflow-x-auto whitespace-nowrap scrollbar-none">
            {(['Sales', 'Finance', 'Operations', 'Other'] as const).map((dept) => {
              const isActive = activeDeptTab === (dept as any);
              const count = auditData?.departments?.[dept]?.length || 0;
              return (
                <button
                  key={dept}
                  onClick={() => setActiveDeptTab(dept as any)}
                  className={`py-2.5 px-5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
                    isActive
                      ? 'bg-[#4F7D32] text-white font-extrabold shadow-md'
                      : 'bg-transparent border border-transparent text-[var(--text-secondary)] hover:text-white hover:bg-[var(--bg-card)]/40'
                  }`}
                >
                  <span>{dept} Department</span>
                  <span className={`px-1.5 py-0.5 rounded text-[10px] ${
                    isActive ? 'bg-white/20 text-white font-extrabold' : 'bg-[var(--bg-card)] text-[var(--text-secondary)]'
                  }`}>
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Dynamic Table Section */}
          <div className="bg-[var(--bg-card)] border border-[var(--border-color)] rounded-2xl p-3.5 sm:p-6 shadow-xl space-y-3 sm:space-y-4">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2.5 sm:gap-3 border-b border-[var(--border-color)] pb-3 sm:pb-4">
              <h3 className="text-xs sm:text-sm font-bold text-[var(--text-primary)] sm:text-white tracking-wide uppercase flex items-center gap-2">
                <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                  activeDeptTab === 'Sales' ? 'bg-cyan-500' :
                  activeDeptTab === 'Finance' ? 'bg-[#4F7D32]' :
                  activeDeptTab === 'Operations' ? 'bg-purple-500' : 'bg-[#4F7D32]'
                }`} />
                <span>{activeDeptTab} Staff Performance & Audit List</span>
              </h3>

              <div className="flex items-center gap-3 w-full sm:w-auto">
                <div className="relative w-full sm:w-64">
                  <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 top-2.5" />
                  <input
                    type="text"
                    placeholder="Search staff name or designation..."
                    value={auditSearchQuery}
                    onChange={(e) => setAuditSearchQuery(e.target.value)}
                    className="w-full pl-8 pr-3 py-1.5 bg-[var(--bg-main)] border border-[var(--border-color)] rounded-lg text-xs text-white placeholder-slate-500 focus:outline-none focus:border-[var(--border-color)]"
                  />
                </div>

                {auditLoading && (
                  <div className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)] animate-pulse shrink-0">
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-[#4F7D32] dark:text-[#7bb05c]" />
                  </div>
                )}
              </div>
            </div>

            <div className="overflow-x-auto">
              {(() => {
                const rawList = auditData?.departments?.[activeDeptTab] || [];
                const filteredList = rawList.filter((emp: any) => {
                  if (!auditSearchQuery.trim()) return true;
                  const q = auditSearchQuery.toLowerCase();
                  return (emp.name || '').toLowerCase().includes(q) || (emp.designation || '').toLowerCase().includes(q);
                });

                const employeesList = [...filteredList].sort((a: any, b: any) => {
                  let valA: any = a[sortField];
                  let valB: any = b[sortField];

                  if (valA === undefined && a.metrics) {
                    valA = a.metrics[sortField];
                  }
                  if (valB === undefined && b.metrics) {
                    valB = b.metrics[sortField];
                  }

                  if (valA === undefined || valA === null) valA = 0;
                  if (valB === undefined || valB === null) valB = 0;

                  if (typeof valA === 'string') {
                    const cmp = valA.localeCompare(String(valB));
                    return sortOrder === 'asc' ? cmp : -cmp;
                  }
                  return sortOrder === 'asc' ? valA - valB : valB - valA;
                });

                if (employeesList.length === 0) {
                  return (
                    <div className="py-12 text-center text-[var(--text-muted)] text-xs italic">
                      {auditSearchQuery ? `No staff matching "${auditSearchQuery}" found.` : `No active members found in ${activeDeptTab} department for this timeframe.`}
                    </div>
                  );
                }

                const mobileNameList = (
                  <div className="flex flex-col divide-y divide-[var(--border-color)]/50 md:hidden">
                    {employeesList.map((emp: any) => (
                      <button
                        key={emp.id}
                        type="button"
                        onClick={() => setSelectedMobileEmp(emp)}
                        className="w-full py-2.5 px-1 flex items-center justify-between gap-2.5 text-left hover:bg-[var(--bg-main)]/40 transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          {emp.photograph ? (
                            <img
                              src={`/api/v1/users/${emp.id}/photograph`}
                              alt={emp.name}
                              className="w-8 h-8 rounded-full object-cover border border-[var(--border-color)] shrink-0"
                              onError={(e) => { (e.target as HTMLElement).style.display = 'none'; }}
                            />
                          ) : (
                            <div className="w-8 h-8 rounded-full bg-[var(--bg-main)] border border-[var(--border-color)] text-[var(--text-primary)] flex items-center justify-center font-bold text-xs shadow-sm shrink-0">
                              {getInitials(emp.name)}
                            </div>
                          )}
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-[var(--text-primary)] truncate">{emp.name}</div>
                            <div className="text-[10px] text-[var(--text-secondary)] truncate">{emp.designation || activeDeptTab}</div>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="px-2 py-0.5 rounded-md bg-[var(--bg-main)] border border-[var(--border-color)] text-[10px] font-bold text-[#4F7D32] dark:text-[#7bb05c]">
                            {activeDeptTab === 'Sales' || activeDeptTab === 'PSA'
                              ? `${emp.metrics?.leadsWorked || 0}L · ${emp.metrics?.salesDone || 0}S`
                              : activeDeptTab === 'Finance'
                              ? `${emp.metrics?.ordersVerified || 0} Verified`
                              : activeDeptTab === 'Operations'
                              ? `${emp.metrics?.installationsCompleted || 0} Inst`
                              : `${emp.metrics?.leadsWorked || 0} Leads`}
                          </span>
                          <ChevronRight className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
                        </div>
                      </button>
                    ))}
                  </div>
                );

                if (activeDeptTab === 'Sales' || activeDeptTab === 'PSA') {
                  return (
                    <>
                    {mobileNameList}
                    <table className="hidden md:table w-full text-left border-collapse min-w-[950px]">
                      <thead>
                        <tr className="border-b border-[var(--border-color)] text-[var(--text-secondary)] text-xs font-semibold uppercase tracking-wider bg-[var(--bg-main)] select-none">
                          <th onClick={() => handleSort('name')} className="pb-3 px-4 text-left cursor-pointer hover:text-white transition-colors">
                            Employee Name {getSortIcon('name')}
                          </th>
                          <th onClick={() => handleSort('designation')} className="pb-3 px-4 text-left cursor-pointer hover:text-white transition-colors">
                            Designation {getSortIcon('designation')}
                          </th>
                          <th onClick={() => handleSort('teamSize')} className="pb-3 px-4 text-center cursor-pointer hover:text-white transition-colors">
                            Team Members {getSortIcon('teamSize')}
                          </th>
                          <th onClick={() => handleSort('leadsWorked')} className="pb-3 px-4 text-center cursor-pointer hover:text-white transition-colors">
                            Leads Worked {getSortIcon('leadsWorked')}
                          </th>
                          <th onClick={() => handleSort('meetingsBooked')} className="pb-3 px-4 text-center cursor-pointer hover:text-white transition-colors">
                            Meetings Booked {getSortIcon('meetingsBooked')}
                          </th>
                          <th onClick={() => handleSort('meetingsRecorded')} className="pb-3 px-4 text-center cursor-pointer hover:text-white transition-colors">
                            Meetings Recorded {getSortIcon('meetingsRecorded')}
                          </th>
                          <th onClick={() => handleSort('meetingsCancelled')} className="pb-3 px-4 text-center cursor-pointer hover:text-white transition-colors">
                            Meetings Cancelled {getSortIcon('meetingsCancelled')}
                          </th>
                          <th onClick={() => handleSort('salesDone')} className="pb-3 px-4 text-center cursor-pointer hover:text-white transition-colors">
                            Sales Done {getSortIcon('salesDone')}
                          </th>
                          <th onClick={() => handleSort('ordersPunched')} className="pb-3 px-4 text-center cursor-pointer hover:text-white transition-colors">
                            Orders Punched {getSortIcon('ordersPunched')}
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/40 text-sm">
                        {employeesList.map((emp: any) => (
                          <tr key={emp.id} className="hover:bg-[var(--bg-card)]/40 transition-colors group">
                            <td className="py-3.5 px-4 font-bold text-white flex items-center gap-3">
                              {emp.photograph ? (
                                <img
                                  src={`/api/v1/users/${emp.id}/photograph`}
                                  alt={emp.name}
                                  className="w-8 h-8 rounded-full object-cover border border-[var(--border-color)] shrink-0"
                                  onError={(e) => { (e.target as HTMLElement).style.display = 'none'; }}
                                />
                              ) : (
                                <div className="w-8 h-8 rounded-full bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-primary)] flex items-center justify-center font-bold text-xs shadow-sm shrink-0">
                                  {getInitials(emp.name)}
                                </div>
                              )}
                              <div className="flex flex-col min-w-0">
                                <span className="truncate group-hover:text-[#4F7D32] dark:group-hover:text-[#7bb05c] transition-colors">{emp.name}</span>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleOpenTimelineModal(emp.id, emp.name)}
                                className="px-2 py-0.5 rounded bg-[var(--bg-card)] border border-[var(--border-color)] hover:border-[#4F7D32]/40 text-[var(--text-secondary)] hover:text-[#4F7D32] dark:hover:text-[#7bb05c] transition-all cursor-pointer font-sans text-[10px] flex items-center gap-1 shrink-0 font-medium ml-auto"
                                title="View Daily Activity Timeline"
                              >
                                <Calendar className="w-3 h-3 text-[#4F7D32] dark:text-[#7bb05c]" /> Timeline
                              </button>
                            </td>
                            <td className="py-3.5 px-4 text-[var(--text-secondary)] font-medium text-xs">{emp.designation}</td>
                            <td className="py-3.5 px-4 text-center">
                              <button
                                onClick={() => handleOpenHierarchyModal(emp.id)}
                                className="font-extrabold font-mono text-[#4F7D32] dark:text-[#7bb05c] hover:underline outline-none cursor-pointer px-2 py-0.5 rounded bg-[#4F7D32]/10 border border-[#4F7D32]/20 text-xs"
                              >
                                {emp.teamSize || 1}
                              </button>
                            </td>
                            <td className="py-3.5 px-4 text-center">
                              <button
                                onClick={() => handleOpenDetailsModal(emp.id, 'leads_worked')}
                                className="font-extrabold text-[#4F7D32] dark:text-[#7bb05c] hover:text-blue-300 hover:underline outline-none cursor-pointer"
                              >
                                {emp.metrics.leadsWorked}
                              </button>
                            </td>
                            <td className="py-3.5 px-4 text-center">
                              <button
                                onClick={() => handleOpenDetailsModal(emp.id, 'meetings_booked')}
                                className="font-extrabold text-cyan-400 hover:text-cyan-300 hover:underline outline-none cursor-pointer"
                              >
                                {emp.metrics.meetingsBooked}
                              </button>
                            </td>
                            <td className="py-3.5 px-4 text-center">
                              <button
                                onClick={() => handleOpenDetailsModal(emp.id, 'meetings_recorded')}
                                className="font-extrabold text-sky-400 hover:text-sky-300 hover:underline outline-none cursor-pointer"
                              >
                                {emp.metrics.meetingsRecorded}
                              </button>
                            </td>
                            <td className="py-3.5 px-4 text-center">
                              <button
                                onClick={() => handleOpenDetailsModal(emp.id, 'meetings_cancelled')}
                                className="font-extrabold text-red-400 hover:text-red-300 hover:underline outline-none cursor-pointer"
                              >
                                {emp.metrics.meetingsCancelled || 0} <span className="text-[10px] font-normal text-[var(--text-muted)]">({emp.metrics.cancellationRate || 0}%)</span>
                              </button>
                            </td>
                            <td className="py-3.5 px-4 text-center">
                              <button
                                onClick={() => handleOpenDetailsModal(emp.id, 'sales_done')}
                                className="font-extrabold text-[#4F7D32] dark:text-[#7bb05c] hover:underline outline-none cursor-pointer"
                              >
                                {emp.metrics.salesDone || 0} <span className="text-[10px] font-normal text-[var(--text-muted)]">({emp.metrics.saleConversionRate || 0}%)</span>
                              </button>
                            </td>
                            <td className="py-3.5 px-4 text-center">
                              <button
                                onClick={() => handleOpenDetailsModal(emp.id, 'orders_punched')}
                                className="font-extrabold text-teal-400 hover:text-teal-300 hover:underline outline-none cursor-pointer"
                              >
                                {emp.metrics.ordersPunched}
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    </>
                  );
                }

                if (activeDeptTab === 'Finance') {
                  return (
                    <>
                    {mobileNameList}
                    <table className="hidden md:table w-full text-left border-collapse min-w-[850px]">
                      <thead>
                        <tr className="border-b border-[var(--border-color)] text-[var(--text-secondary)] text-xs font-semibold uppercase tracking-wider bg-[var(--bg-main)] select-none">
                          <th onClick={() => handleSort('name')} className="pb-3 px-4 text-left cursor-pointer hover:text-white transition-colors">
                            Employee Name {getSortIcon('name')}
                          </th>
                          <th onClick={() => handleSort('designation')} className="pb-3 px-4 text-left cursor-pointer hover:text-white transition-colors">
                            Designation {getSortIcon('designation')}
                          </th>
                          <th onClick={() => handleSort('teamSize')} className="pb-3 px-4 text-center cursor-pointer hover:text-white transition-colors">
                            Team Members {getSortIcon('teamSize')}
                          </th>
                          <th onClick={() => handleSort('ordersVerified')} className="pb-3 px-4 text-center cursor-pointer hover:text-white transition-colors">
                            Orders Verified {getSortIcon('ordersVerified')}
                          </th>
                          <th onClick={() => handleSort('ledgerActivities')} className="pb-3 px-4 text-center cursor-pointer hover:text-white transition-colors">
                            Ledger Activities {getSortIcon('ledgerActivities')}
                          </th>
                          <th onClick={() => handleSort('paymentsAmount')} className="pb-3 px-4 text-center cursor-pointer hover:text-white transition-colors">
                            Payments Handled {getSortIcon('paymentsAmount')}
                          </th>
                          <th onClick={() => handleSort('ordersVerifiedValue')} className="pb-3 px-4 text-right cursor-pointer hover:text-white transition-colors">
                            Total Verified Value {getSortIcon('ordersVerifiedValue')}
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/40 text-sm">
                        {employeesList.map((emp: any) => (
                          <tr key={emp.id} className="hover:bg-[var(--bg-card)]/40 transition-colors group">
                            <td className="py-3.5 px-4 font-bold text-white flex items-center gap-3">
                              {emp.photograph ? (
                                <img
                                  src={`/api/v1/users/${emp.id}/photograph`}
                                  alt={emp.name}
                                  className="w-8 h-8 rounded-full object-cover border border-[var(--border-color)] shrink-0"
                                  onError={(e) => { (e.target as HTMLElement).style.display = 'none'; }}
                                />
                              ) : (
                                <div className="w-8 h-8 rounded-full bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-primary)] flex items-center justify-center font-bold text-xs shadow-sm shrink-0">
                                  {getInitials(emp.name)}
                                </div>
                              )}
                              <div className="flex flex-col min-w-0">
                                <span className="truncate group-hover:text-[#4F7D32] dark:group-hover:text-[#7bb05c] transition-colors">{emp.name}</span>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleOpenTimelineModal(emp.id, emp.name)}
                                className="px-2 py-0.5 rounded bg-[var(--bg-card)] border border-[var(--border-color)] hover:border-[#4F7D32]/40 text-[var(--text-secondary)] hover:text-[#4F7D32] dark:hover:text-[#7bb05c] transition-all cursor-pointer font-sans text-[10px] flex items-center gap-1 shrink-0 font-medium ml-auto"
                              >
                                <Calendar className="w-3 h-3 text-[#4F7D32] dark:text-[#7bb05c]" /> Timeline
                              </button>
                            </td>
                            <td className="py-3.5 px-4 text-[var(--text-secondary)] font-medium text-xs">{emp.designation}</td>
                            <td className="py-3.5 px-4 text-center">
                              <button
                                onClick={() => handleOpenHierarchyModal(emp.id)}
                                className="font-extrabold font-mono text-[#4F7D32] dark:text-[#7bb05c] hover:underline outline-none cursor-pointer px-2 py-0.5 rounded bg-[#4F7D32]/10 border border-[#4F7D32]/20 text-xs"
                              >
                                {emp.teamSize || 1}
                              </button>
                            </td>
                            <td className="py-3.5 px-4 text-center">
                              <button
                                onClick={() => handleOpenDetailsModal(emp.id, 'orders_verified')}
                                className="font-extrabold text-[#4F7D32] dark:text-[#7bb05c] hover:underline outline-none cursor-pointer"
                              >
                                {emp.metrics.ordersVerified}
                              </button>
                            </td>
                            <td className="py-3.5 px-4 text-center">
                              <button
                                onClick={() => handleOpenDetailsModal(emp.id, 'ledger_activities')}
                                className="font-extrabold text-[#4F7D32] dark:text-[#7bb05c] hover:text-blue-300 hover:underline outline-none cursor-pointer"
                              >
                                {emp.metrics.ledgerActivities}
                              </button>
                            </td>
                            <td className="py-3.5 px-4 text-center font-extrabold text-[var(--text-primary)]">
                              ₹{(emp.metrics.paymentsAmount || 0).toLocaleString('en-IN')}
                            </td>
                            <td className="py-3.5 px-4 text-right font-extrabold text-[var(--text-primary)] font-mono">
                              ₹{(emp.metrics.ordersVerifiedValue || 0).toLocaleString('en-IN')}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    </>
                  );
                }

                if (activeDeptTab === 'Operations') {
                  return (
                    <>
                    {mobileNameList}
                    <table className="hidden md:table w-full text-left border-collapse min-w-[850px]">
                      <thead>
                        <tr className="border-b border-[var(--border-color)] text-[var(--text-secondary)] text-xs font-semibold uppercase tracking-wider bg-[var(--bg-main)] select-none">
                          <th onClick={() => handleSort('name')} className="pb-3 px-4 text-left cursor-pointer hover:text-white transition-colors">
                            Employee Name {getSortIcon('name')}
                          </th>
                          <th onClick={() => handleSort('designation')} className="pb-3 px-4 text-left cursor-pointer hover:text-white transition-colors">
                            Designation {getSortIcon('designation')}
                          </th>
                          <th onClick={() => handleSort('teamSize')} className="pb-3 px-4 text-center cursor-pointer hover:text-white transition-colors">
                            Team Members {getSortIcon('teamSize')}
                          </th>
                          <th onClick={() => handleSort('deliveriesCompleted')} className="pb-3 px-4 text-center cursor-pointer hover:text-white transition-colors">
                            Deliveries {getSortIcon('deliveriesCompleted')}
                          </th>
                          <th onClick={() => handleSort('installationsCompleted')} className="pb-3 px-4 text-center cursor-pointer hover:text-white transition-colors">
                            Installations {getSortIcon('installationsCompleted')}
                          </th>
                          <th onClick={() => handleSort('commissionedCompleted')} className="pb-3 px-4 text-center cursor-pointer hover:text-white transition-colors">
                            Plants Commissioned {getSortIcon('commissionedCompleted')}
                          </th>
                          <th onClick={() => handleSort('subsidiesApplied')} className="pb-3 px-4 text-center cursor-pointer hover:text-white transition-colors">
                            Subsidies Applied {getSortIcon('subsidiesApplied')}
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/40 text-sm">
                        {employeesList.map((emp: any) => (
                          <tr key={emp.id} className="hover:bg-[var(--bg-card)]/40 transition-colors group">
                            <td className="py-3.5 px-4 font-bold text-white flex items-center gap-3">
                              {emp.photograph ? (
                                <img
                                  src={`/api/v1/users/${emp.id}/photograph`}
                                  alt={emp.name}
                                  className="w-8 h-8 rounded-full object-cover border border-[var(--border-color)] shrink-0"
                                  onError={(e) => { (e.target as HTMLElement).style.display = 'none'; }}
                                />
                              ) : (
                                <div className="w-8 h-8 rounded-full bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-primary)] flex items-center justify-center font-bold text-xs shadow-sm shrink-0">
                                  {getInitials(emp.name)}
                                </div>
                              )}
                              <div className="flex flex-col min-w-0">
                                <span className="truncate group-hover:text-[#4F7D32] dark:group-hover:text-[#7bb05c] transition-colors">{emp.name}</span>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleOpenTimelineModal(emp.id, emp.name)}
                                className="px-2 py-0.5 rounded bg-[var(--bg-card)] border border-[var(--border-color)] hover:border-[#4F7D32]/40 text-[var(--text-secondary)] hover:text-[#4F7D32] dark:hover:text-[#7bb05c] transition-all cursor-pointer font-sans text-[10px] flex items-center gap-1 shrink-0 font-medium ml-auto"
                              >
                                <Calendar className="w-3 h-3 text-[#4F7D32] dark:text-[#7bb05c]" /> Timeline
                              </button>
                            </td>
                            <td className="py-3.5 px-4 text-[var(--text-secondary)] font-medium text-xs">{emp.designation}</td>
                            <td className="py-3.5 px-4 text-center">
                              <button
                                onClick={() => handleOpenHierarchyModal(emp.id)}
                                className="font-extrabold font-mono text-[#4F7D32] dark:text-[#7bb05c] hover:underline outline-none cursor-pointer px-2 py-0.5 rounded bg-[#4F7D32]/10 border border-[#4F7D32]/20 text-xs"
                              >
                                {emp.teamSize || 1}
                              </button>
                            </td>
                            <td className="py-3.5 px-4 text-center">
                              <button
                                onClick={() => handleOpenDetailsModal(emp.id, 'deliveries_completed')}
                                className="font-extrabold text-sky-400 hover:text-sky-300 hover:underline outline-none cursor-pointer"
                              >
                                {emp.metrics.deliveriesCompleted}
                              </button>
                            </td>
                            <td className="py-3.5 px-4 text-center">
                              <button
                                onClick={() => handleOpenDetailsModal(emp.id, 'installations_completed')}
                                className="font-extrabold text-purple-400 hover:text-purple-300 hover:underline outline-none cursor-pointer"
                              >
                                {emp.metrics.installationsCompleted}
                              </button>
                            </td>
                            <td className="py-3.5 px-4 text-center">
                              <button
                                onClick={() => handleOpenDetailsModal(emp.id, 'commissioned_completed')}
                                className="font-extrabold text-[#4F7D32] dark:text-[#7bb05c] hover:underline outline-none cursor-pointer"
                              >
                                {emp.metrics.commissionedCompleted}
                              </button>
                            </td>
                            <td className="py-3.5 px-4 text-center">
                              <button
                                onClick={() => handleOpenDetailsModal(emp.id, 'subsidies_applied')}
                                className="font-extrabold text-[#4F7D32] dark:text-[#7bb05c] hover:text-blue-300 hover:underline outline-none cursor-pointer"
                              >
                                {emp.metrics.subsidiesApplied}
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    </>
                  );
                }

                return (
                  <>
                  {mobileNameList}
                  <table className="hidden md:table w-full text-left border-collapse min-w-[700px]">
                    <thead>
                      <tr className="border-b border-[var(--border-color)] text-[var(--text-secondary)] text-xs font-semibold uppercase tracking-wider bg-[var(--bg-main)] select-none">
                        <th onClick={() => handleSort('name')} className="pb-3 px-4 text-left cursor-pointer hover:text-white transition-colors">
                          Employee Name {getSortIcon('name')}
                        </th>
                        <th onClick={() => handleSort('designation')} className="pb-3 px-4 text-left cursor-pointer hover:text-white transition-colors">
                          Designation {getSortIcon('designation')}
                        </th>
                        <th onClick={() => handleSort('teamSize')} className="pb-3 px-4 text-center cursor-pointer hover:text-white transition-colors">
                          Team Members {getSortIcon('teamSize')}
                        </th>
                        <th onClick={() => handleSort('leadsWorked')} className="pb-3 px-4 text-center cursor-pointer hover:text-white transition-colors">
                          Leads Worked {getSortIcon('leadsWorked')}
                        </th>
                        <th onClick={() => handleSort('ledgerActivities')} className="pb-3 px-4 text-center cursor-pointer hover:text-white transition-colors">
                          Actions Logged {getSortIcon('ledgerActivities')}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/40 text-sm">
                      {employeesList.map((emp: any) => (
                        <tr key={emp.id} className="hover:bg-[var(--bg-card)]/40 transition-colors group">
                          <td className="py-3.5 px-4 font-bold text-white flex items-center gap-3">
                            {emp.photograph ? (
                              <img
                                src={`/api/v1/users/${emp.id}/photograph`}
                                alt={emp.name}
                                className="w-8 h-8 rounded-full object-cover border border-[var(--border-color)] shrink-0"
                                onError={(e) => { (e.target as HTMLElement).style.display = 'none'; }}
                              />
                            ) : (
                              <div className="w-8 h-8 rounded-full bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-primary)] flex items-center justify-center font-bold text-xs shadow-sm shrink-0">
                                {getInitials(emp.name)}
                              </div>
                            )}
                            <div className="flex flex-col min-w-0">
                              <span className="truncate group-hover:text-[#4F7D32] dark:group-hover:text-[#7bb05c] transition-colors">{emp.name}</span>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleOpenTimelineModal(emp.id, emp.name)}
                              className="px-2 py-0.5 rounded bg-[var(--bg-card)] border border-[var(--border-color)] hover:border-[#4F7D32]/40 text-[var(--text-secondary)] hover:text-[#4F7D32] dark:hover:text-[#7bb05c] transition-all cursor-pointer font-sans text-[10px] flex items-center gap-1 shrink-0 font-medium ml-auto"
                            >
                              <Calendar className="w-3 h-3 text-[#4F7D32] dark:text-[#7bb05c]" /> Timeline
                            </button>
                          </td>
                          <td className="py-3.5 px-4 text-[var(--text-secondary)] font-medium text-xs">{emp.designation}</td>
                          <td className="py-3.5 px-4 text-center">
                            <button
                              onClick={() => handleOpenHierarchyModal(emp.id)}
                              className="font-extrabold font-mono text-[#4F7D32] dark:text-[#7bb05c] hover:underline outline-none cursor-pointer px-2 py-0.5 rounded bg-[#4F7D32]/10 border border-[#4F7D32]/20 text-xs"
                            >
                              {emp.teamSize || 1}
                            </button>
                          </td>
                          <td className="py-3.5 px-4 text-center">
                            <button
                              onClick={() => handleOpenDetailsModal(emp.id, 'leads_worked')}
                              className="font-extrabold text-[#4F7D32] dark:text-[#7bb05c] hover:text-blue-300 hover:underline outline-none cursor-pointer"
                            >
                              {emp.metrics.leadsWorked}
                            </button>
                          </td>
                          <td className="py-3.5 px-4 text-center font-extrabold text-[var(--text-primary)]">
                            {emp.metrics.ledgerActivities || emp.metrics.leadsWorked}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  </>
                );
              })()}
            </div>
          </div>
        </div>

      {/* Employee Detail Audit Modal */}
      {isMounted && selectedAuditEmpId !== null && createPortal(
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-0 sm:p-4 bg-[var(--bg-main)] sm:bg-black/80 sm:backdrop-blur-md overflow-y-auto animate-fade-in">
          <div className="bg-[var(--bg-main)] sm:bg-[var(--bg-card)] border-0 sm:border border-[var(--border-color)] rounded-none sm:rounded-2xl w-full max-w-5xl h-full sm:h-auto max-h-full sm:max-h-[85vh] flex flex-col overflow-hidden shadow-2xl">
            {/* Modal Header */}
            <div className="p-3.5 sm:p-6 border-b border-[var(--border-color)] bg-[var(--bg-card)] sm:bg-transparent flex justify-between items-center sm:items-start gap-3 sm:gap-4 shrink-0">
              <div className="flex items-center gap-2.5 sm:block min-w-0">
                <button
                  type="button"
                  onClick={handleCloseAuditModal}
                  className="sm:hidden p-1.5 rounded-lg border border-[var(--border-color)] bg-[var(--bg-main)] text-[var(--text-primary)] shrink-0 cursor-pointer"
                  aria-label="Back"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <div className="min-w-0">
                  <span className="hidden sm:inline text-[9px] uppercase font-bold text-[var(--text-muted)] tracking-wider">Detailed Activity Trail</span>
                  <h2 className="text-sm sm:text-lg font-bold text-[var(--text-primary)] sm:text-white sm:mt-1 flex flex-wrap items-center gap-1.5 sm:gap-2">
                    <span className="truncate">{modalData?.employee?.name || 'Loading Employee...'}</span>
                    {modalData?.employee && (
                      <span className="hidden sm:inline-block text-[10px] bg-[var(--bg-card)] border border-[var(--border-color)] px-2 py-0.5 rounded text-[var(--text-secondary)] font-mono">
                        {modalData.employee.designation?.name || modalData.employee.role.toUpperCase()} ({modalData.employee.department?.name || 'Sales'})
                      </span>
                    )}
                    {modalData?.teamSize && modalData.teamSize > 1 && (
                      <span className="text-[10px] bg-[#4F7D32]/10 border border-[#4F7D32]/20 text-[#4F7D32] dark:text-[#7bb05c] px-2 py-0.5 rounded font-mono">
                        Team ({modalData.teamSize})
                      </span>
                    )}
                  </h2>
                  <p className="text-[11px] sm:text-xs text-[var(--text-secondary)] mt-0.5 truncate">
                    <span className="hidden sm:inline">Drilldown Line Items for: </span><span className="text-[#4F7D32] dark:text-[#7bb05c] font-bold uppercase tracking-wider">{activeDetailType.replace('_', ' ')}</span>
                  </p>
                </div>
              </div>
              <button
                onClick={handleCloseAuditModal}
                className="hidden sm:block p-1.5 rounded-lg border border-[var(--border-color)] bg-[var(--bg-card)]/60 text-[var(--text-secondary)] hover:text-white transition-all cursor-pointer outline-none"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-3.5 sm:p-6 flex-1 overflow-y-auto min-h-0 sm:min-h-[400px]">
              {modalData?.results && modalData.results.length > 0 && (
                <div className="sticky top-0 z-10 bg-[var(--bg-main)] sm:static sm:bg-transparent pb-3 sm:pb-0 mb-3 sm:mb-6">
                  <div className="relative">
                    <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
                    <input
                      type="text"
                      placeholder="Search by Lead Name, ID, or Details..."
                      value={auditSearchQuery}
                      onChange={(e) => setAuditSearchQuery(e.target.value)}
                      className="w-full bg-[var(--bg-card)] border border-[var(--border-color)] rounded-lg pl-9 pr-4 py-2 sm:py-2.5 text-xs sm:text-sm text-[var(--text-primary)] focus:outline-none focus:border-[#4F7D32]/50"
                    />
                  </div>
                </div>
              )}

              {(() => {
                let filteredResults = modalData?.results || [];
                if (auditSearchQuery) {
                  const q = auditSearchQuery.toLowerCase();
                  filteredResults = filteredResults.filter((item: any) =>
                    (item.customerName || '').toLowerCase().includes(q) ||
                    (item.leadCode || '').toLowerCase().includes(q) ||
                    (item.detail1 || '').toLowerCase().includes(q) ||
                    (item.detail2 || '').toLowerCase().includes(q)
                  );
                }

                if (modalLoading && !modalData) {
                  return (
                    <div className="flex flex-col items-center justify-center py-20 text-[var(--text-muted)] text-xs italic gap-2">
                      <Loader2 className="w-6 h-6 animate-spin text-[#4F7D32] dark:text-[#7bb05c]" />
                      <span>Fetching activity details across team hierarchy...</span>
                    </div>
                  );
                }

                if (!modalData || filteredResults.length === 0) {
                  return (
                    <div className="flex flex-col items-center justify-center py-20 text-[var(--text-muted)] text-xs italic">
                      <p>No recorded activity items found for this metric in the selected timeframe (or your search didn't match anything).</p>
                    </div>
                  );
                }

                if (activeDetailType === 'leads_worked') {
                  const groupedLeads = filteredResults.reduce((acc: any, item: any) => {
                    if (!item.leadId) return acc;
                    if (!acc[item.leadId]) {
                      acc[item.leadId] = {
                        leadId: item.leadId,
                        leadCode: item.leadCode,
                        customerName: item.customerName,
                        logs: []
                      };
                    }
                    acc[item.leadId].logs.push(item);
                    return acc;
                  }, {});
                  const groupArray = Object.values(groupedLeads);
                  const visibleGroups = groupArray.slice(0, mobileDetailsLimit);
                  
                  return (
                    <div className="space-y-4">
                      {visibleGroups.map((group: any) => (
                        <div key={group.leadId} className="border border-[var(--border-color)] rounded-xl overflow-hidden bg-[var(--bg-card)]">
                          <button
                            onClick={() => setExpandedLeadIds(prev => ({ ...prev, [group.leadId]: !prev[group.leadId] }))}
                            className="w-full flex items-center justify-between p-4 hover:bg-[var(--bg-card)] transition-colors text-left border-b border-transparent focus:outline-none"
                          >
                            <div className="flex items-center gap-4">
                              <div className="w-10 h-10 rounded-full bg-[#4F7D32]/10 flex items-center justify-center border border-[#4F7D32]/20 shadow-inner">
                                <span className="text-[#4F7D32] dark:text-[#7bb05c] font-bold text-xs">{group.logs.length}</span>
                              </div>
                              <div>
                                <h4 className="text-white font-bold text-sm tracking-wide">{group.customerName || `Lead #${group.leadCode}`}</h4>
                                <span className="text-[10px] text-[var(--text-muted)] font-mono block mt-0.5">#{group.leadCode}</span>
                              </div>
                            </div>
                            <div className="flex items-center gap-4 text-[var(--text-secondary)] bg-[var(--bg-card)]/60 px-3 py-1.5 rounded-full border border-[var(--border-color)]/60">
                              <span className="text-[10px] font-mono font-medium">{group.logs.length} Actions</span>
                              {expandedLeadIds[group.leadId] ? <ChevronUp className="w-4 h-4 text-[#4F7D32] dark:text-[#7bb05c]" /> : <ChevronDown className="w-4 h-4" />}
                            </div>
                          </button>
                          
                          {expandedLeadIds[group.leadId] && (
                            <div className="border-t border-[var(--border-color)] bg-[var(--bg-main)] p-5 shadow-inner">
                              <div className="relative border-l-2 border-[var(--border-color)] ml-4 pl-6 space-y-6">
                                {group.logs.map((log: any) => (
                                  <div key={log.id} className="relative group">
                                    <div className="absolute -left-[33px] top-1.5 w-4 h-4 rounded-full border-[3px] border-[#4F7D32]/80 bg-[var(--bg-main)] ring-4 ring-slate-950 shadow-sm" />
                                    <div className="bg-[var(--bg-card)]/50 border border-[var(--border-color)]/60 rounded-xl p-3 hover:border-[var(--border-color)] transition-colors">
                                      <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                                        <span className="text-xs font-bold text-[#4F7D32] dark:text-[#7bb05c] tracking-wide uppercase">{log.detail1}</span>
                                        <span className="text-[10px] text-[var(--text-muted)] font-mono">
                                          {log.date || new Date(log.timestamp).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
                                        </span>
                                      </div>
                                      <p className="text-xs text-[var(--text-primary)] leading-relaxed font-sans">{log.detail2}</p>
                                      {log.executedBy && (
                                        <div className="mt-2 text-[10px] bg-[var(--bg-main)] border border-[var(--border-color)] px-2 py-1 rounded inline-flex items-center gap-1">
                                          <span className="text-[var(--text-muted)]">Executed by:</span> <span className="text-white font-medium">{log.executedBy.name}</span>
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      ))}
                      {groupArray.length > mobileDetailsLimit && (
                        <button
                          type="button"
                          onClick={() => setMobileDetailsLimit((prev) => prev + (isMobileScreen ? 25 : 50))}
                          className="w-full py-2.5 px-4 bg-[var(--bg-card)] border border-[var(--border-color)] rounded-xl text-xs font-bold text-[#4F7D32] dark:text-[#7bb05c] hover:bg-[var(--bg-card)]/80 transition-all cursor-pointer"
                        >
                          Load More ({groupArray.length - mobileDetailsLimit} remaining)
                        </button>
                      )}
                    </div>
                  );
                }

                const visibleResults = filteredResults.slice(0, mobileDetailsLimit);

                return (
                  <div className="space-y-3">
                  {/* Mobile Drilldown Cards */}
                  <div className="flex flex-col gap-2 md:hidden">
                    {visibleResults.map((item: any) => (
                      <div
                        key={item.id}
                        className="bg-[var(--bg-card)] border border-[var(--border-color)] rounded-xl p-3 space-y-1.5 shadow-sm"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            {item.leadId && !['deliveries_completed', 'installations_completed', 'commissioned_completed', 'subsidies_applied'].includes(activeDetailType) ? (
                              <a href={`/leads/${item.leadId}`} className="text-xs font-bold text-[#4F7D32] dark:text-[#7bb05c] hover:underline block truncate">
                                {item.customerName || `Lead #${item.leadCode}`}
                              </a>
                            ) : (
                              <span className="text-xs font-bold text-[var(--text-primary)] block truncate">
                                {item.customerName || `Lead #${item.leadCode}`}
                              </span>
                            )}
                            {item.leadCode && (
                              <span className="text-[9px] text-[var(--text-muted)] font-mono block">#{item.leadCode}</span>
                            )}
                          </div>
                          {item.value !== undefined && item.value !== null && (
                            <span className="text-xs font-extrabold font-mono text-[var(--text-primary)] shrink-0">
                              ₹{Number(item.value || 0).toLocaleString('en-IN')}
                            </span>
                          )}
                        </div>

                        <div className="text-[11px] font-semibold text-[var(--text-primary)] break-words">
                          {item.detail1}
                        </div>
                        {item.detail2 && (
                          <p className="text-[11px] text-[var(--text-secondary)] break-words leading-snug">
                            {item.detail2}
                          </p>
                        )}

                        <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-[var(--border-color)]/40 text-[10px] text-[var(--text-muted)]">
                          <span className="truncate font-medium text-[var(--text-secondary)]">
                            {item.executedBy ? item.executedBy.name : 'Self'}
                          </span>
                          <span className="font-mono shrink-0">
                            {item.date || new Date(item.timestamp).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Desktop Table */}
                  <div className="hidden md:block overflow-x-auto bg-[var(--bg-card)] rounded-xl border border-[var(--border-color)] overflow-hidden">
                    <table className="w-full text-left border-collapse min-w-[850px]">
                      <thead>
                        <tr className="border-b border-[var(--border-color)] bg-[var(--bg-card)]/40 text-[var(--text-secondary)] text-[10px] font-bold uppercase tracking-wider">
                          <th className="py-3 px-4">Date & Time</th>
                          <th className="py-3 px-4">Executed By (Who)</th>
                          <th className="py-3 px-4">Lead / Client</th>
                          <th className="py-3 px-4">Primary Action Details</th>
                          <th className="py-3 px-4">Remarks / Outcome</th>
                          {modalData.results.some((r: any) => r.value !== undefined) && (
                            <th className="py-3 px-4 text-right">Value</th>
                          )}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/40 text-xs text-[var(--text-primary)]">
                        {visibleResults.map((item: any) => (
                          <tr key={item.id} className="hover:bg-[var(--bg-card)]/80 transition-colors group">
                            <td className="py-3.5 px-4 text-[var(--text-secondary)] font-mono whitespace-nowrap">
                              {item.date || new Date(item.timestamp).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
                            </td>
                            <td className="py-3.5 px-4">
                              {item.executedBy ? (
                                <div className="flex flex-col">
                                  <span className="font-bold text-white group-hover:text-[#4F7D32] dark:group-hover:text-[#7bb05c] transition-colors">{item.executedBy.name}</span>
                                  <span className="text-[9px] text-[#4F7D32]/70 dark:text-[#7bb05c]/70 font-mono mt-0.5">{item.executedBy.designation}</span>
                                </div>
                              ) : (
                                <span className="text-[var(--text-muted)] italic">Self</span>
                              )}
                            </td>
                            <td className="py-3.5 px-4">
                              {item.leadId && !['deliveries_completed', 'installations_completed', 'commissioned_completed', 'subsidies_applied'].includes(activeDetailType) ? (
                                <a href={`/leads/${item.leadId}`} className="hover:underline text-[#4F7D32] dark:text-[#7bb05c] font-bold block transition-colors">
                                  {item.customerName || `Lead #${item.leadCode}`}
                                </a>
                              ) : (
                                <span className="text-white font-bold block">
                                  {item.customerName || `Lead #${item.leadCode}`}
                                </span>
                              )}
                              {item.leadCode && <span className="text-[9px] text-[var(--text-muted)] font-mono block mt-0.5">#{item.leadCode}</span>}
                            </td>
                            <td className="py-3.5 px-4 font-semibold text-[var(--text-primary)]">
                              {item.detail1}
                            </td>
                            <td className="py-3.5 px-4 text-[var(--text-secondary)] max-w-[280px] leading-relaxed">
                              {item.detail2}
                            </td>
                            {modalData.results.some((r: any) => r.value !== undefined) && (
                              <td className="py-3.5 px-4 text-right font-extrabold text-white font-mono bg-[var(--bg-card)]/20">
                                {item.value ? `₹${item.value.toLocaleString('en-IN')}` : '-'}
                              </td>
                            )}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {filteredResults.length > mobileDetailsLimit && (
                    <button
                      type="button"
                      onClick={() => setMobileDetailsLimit((prev) => prev + (isMobileScreen ? 25 : 50))}
                      className="w-full py-2.5 px-4 bg-[var(--bg-card)] border border-[var(--border-color)] rounded-xl text-xs font-bold text-[#4F7D32] dark:text-[#7bb05c] hover:bg-[var(--bg-card)]/80 transition-all cursor-pointer"
                    >
                      Load More ({filteredResults.length - mobileDetailsLimit} remaining)
                    </button>
                  )}
                  </div>
                );
              })()}
            </div>

            {/* Modal Footer */}
            <div className="hidden sm:block p-4 border-t border-[var(--border-color)] bg-slate-955/20 text-right">
              <button
                onClick={handleCloseAuditModal}
                className="py-2 px-5 bg-[var(--bg-card)] border border-[var(--border-color)] text-slate-355 hover:text-white rounded-lg font-bold text-xs transition-all cursor-pointer outline-none"
              >
                Close Audit View
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Activity Timeline Calendar Modal */}
      {isMounted && selectedTimelineEmpId !== null && createPortal(
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-0 sm:p-4 bg-[var(--bg-main)] sm:bg-black/80 sm:backdrop-blur-md overflow-y-auto animate-fade-in font-sans">
          <div className="bg-[var(--bg-main)] sm:bg-[var(--bg-card)] border-0 sm:border border-[var(--border-color)] rounded-none sm:rounded-2xl w-full max-w-3xl h-full sm:h-auto max-h-full sm:max-h-[85vh] flex flex-col overflow-hidden shadow-2xl">
            {/* Modal Header */}
            <div className="p-3.5 sm:p-6 border-b border-[var(--border-color)] bg-[var(--bg-card)] sm:bg-transparent flex justify-between items-center sm:items-start gap-3 sm:gap-4 shrink-0">
              <div className="flex items-center gap-2.5 sm:block min-w-0">
                <button
                  type="button"
                  onClick={handleCloseTimelineModal}
                  className="sm:hidden p-1.5 rounded-lg border border-[var(--border-color)] bg-[var(--bg-main)] text-[var(--text-primary)] shrink-0 cursor-pointer"
                  aria-label="Back"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <div className="min-w-0">
                  <span className="hidden sm:inline text-[9px] uppercase font-bold text-[var(--text-muted)] tracking-wider">Employee Performance Audit</span>
                  <h2 className="text-sm sm:text-lg font-bold text-[var(--text-primary)] sm:text-white sm:mt-1 truncate">
                    {selectedTimelineEmpName}&apos;s Task Timeline
                  </h2>
                  <p className="text-[11px] sm:text-xs text-[var(--text-secondary)] mt-0.5 truncate">
                    Daily check-ins, pipeline updates, and meetings.
                  </p>
                </div>
              </div>
              <button
                onClick={handleCloseTimelineModal}
                className="hidden sm:block p-1.5 rounded-lg border border-[var(--border-color)] bg-[var(--bg-card)]/60 text-[var(--text-secondary)] hover:text-white transition-all cursor-pointer outline-none"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-3 sm:p-6 flex-1 overflow-y-auto overflow-x-hidden min-h-0 sm:min-h-[350px] space-y-4">
              {timelineLoading ? (
                <div className="flex flex-col items-center justify-center py-20 text-[var(--text-muted)] text-xs italic gap-2">
                  <Loader2 className="w-6 h-6 animate-spin text-[#4F7D32] dark:text-[#7bb05c]" />
                  <span>Aggregating task trail from database logs...</span>
                </div>
              ) : timelineEvents.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-20 text-[var(--text-muted)] text-xs italic font-sans">
                  <p>No logged check-ins, status modifications, or meetings in this timeframe.</p>
                </div>
              ) : (
                <div className="space-y-4 min-w-0">
                <div className="relative border-l-2 border-[var(--border-color)] ml-3 sm:ml-4 pl-4 sm:pl-6 space-y-3.5 sm:space-y-6 min-w-0">
                  {timelineEvents.slice(0, mobileTimelineLimit).map((evt: any) => {
                    const isCheckIn = evt.type === 'check_in';
                    const isCheckOut = evt.type === 'check_out';
                    const isLog = evt.type === 'log';
                    const isMeet = evt.type === 'meeting';

                    const theme = isCheckIn ? { border: 'border-[#4F7D32]', dot: 'bg-[#4F7D32]', bg: 'bg-[#4F7D32]/10', text: 'text-[#4F7D32] dark:text-[#7bb05c]' } :
                                  isCheckOut ? { border: 'border-teal-500', dot: 'bg-teal-500', bg: 'bg-teal-500/10', text: 'text-teal-600 dark:text-teal-400' } :
                                  isLog ? { border: 'border-[#4F7D32]', dot: 'bg-[#4F7D32]', bg: 'bg-[#4F7D32]/10', text: 'text-[#4F7D32] dark:text-[#7bb05c]' } :
                                  isMeet ? { border: 'border-cyan-500', dot: 'bg-cyan-500', bg: 'bg-cyan-500/10', text: 'text-cyan-600 dark:text-cyan-400' } :
                                  { border: 'border-purple-500', dot: 'bg-purple-500', bg: 'bg-purple-500/10', text: 'text-purple-600 dark:text-purple-400' };

                    return (
                      <div key={evt.id} className="relative group min-w-0">
                        {/* Dot indicator */}
                        <div className={`absolute -left-[24px] sm:-left-[35px] top-1.5 sm:top-1 w-3.5 h-3.5 sm:w-5 sm:h-5 rounded-full border-2 ${theme.border} bg-[var(--bg-main)] flex items-center justify-center shadow-xs`}>
                          <span className={`w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full ${theme.dot}`} />
                        </div>
                        
                        <div className="bg-[var(--bg-card)] sm:bg-[var(--bg-card)]/35 border border-[var(--border-color)] hover:border-[var(--border-color)] p-3 sm:p-4 rounded-xl space-y-1.5 transition-colors min-w-0 overflow-hidden">
                          <div className="flex flex-wrap items-center justify-between gap-1.5 sm:gap-2 min-w-0">
                            <span className={`text-[11px] sm:text-xs font-bold uppercase tracking-wider break-words min-w-0 ${theme.text}`}>{evt.title}</span>
                            <span className="text-[10px] text-[var(--text-muted)] font-mono font-medium shrink-0">
                              {new Date(evt.timestamp).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
                            </span>
                          </div>
                          <p className="text-[11px] sm:text-xs text-[var(--text-primary)] leading-relaxed font-sans break-words [overflow-wrap:anywhere]">{evt.description}</p>
                          
                          {evt.meta && (evt.meta.notes || evt.meta.remark) && (
                            <div className="text-[11px] bg-[var(--bg-main)] border border-[var(--border-color)] px-2.5 sm:px-3 py-1.5 rounded-lg text-[var(--text-secondary)] italic break-words [overflow-wrap:anywhere]">
                              &ldquo;{evt.meta.notes || evt.meta.remark}&rdquo;
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
                {timelineEvents.length > mobileTimelineLimit && (
                  <button
                    type="button"
                    onClick={() => setMobileTimelineLimit((prev) => prev + (isMobileScreen ? 25 : 50))}
                    className="w-full py-2.5 px-4 bg-[var(--bg-card)] border border-[var(--border-color)] rounded-xl text-xs font-bold text-[#4F7D32] dark:text-[#7bb05c] hover:bg-[var(--bg-card)]/80 transition-all cursor-pointer"
                  >
                    Load More ({timelineEvents.length - mobileTimelineLimit} remaining)
                  </button>
                )}
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="hidden sm:block p-4 border-t border-[var(--border-color)] bg-slate-955/20 text-right">
              <button
                type="button"
                onClick={handleCloseTimelineModal}
                className="py-2 px-5 bg-[var(--bg-card)] border border-[var(--border-color)] text-slate-355 hover:text-white rounded-lg font-bold text-xs transition-all cursor-pointer outline-none"
              >
                Close Timeline
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Team Hierarchy Modal */}
      {isMounted && hierarchyModalData && createPortal(
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-0 sm:p-4 bg-[var(--bg-main)] sm:bg-black/80 sm:backdrop-blur-md overflow-y-auto animate-fade-in font-sans">
          <div className="bg-[var(--bg-main)] sm:bg-[var(--bg-card)] border-0 sm:border border-[var(--border-color)] rounded-none sm:rounded-2xl w-full max-w-2xl h-full sm:h-auto max-h-full sm:max-h-[85vh] flex flex-col overflow-hidden shadow-2xl">
            {/* Modal Header */}
            <div className="p-3.5 sm:p-6 border-b border-[var(--border-color)] bg-[var(--bg-card)] sm:bg-transparent flex justify-between items-center sm:items-start gap-3 sm:gap-4 shrink-0">
              <div className="flex items-center gap-2.5 sm:block min-w-0">
                <button
                  type="button"
                  onClick={() => setHierarchyModalData(null)}
                  className="sm:hidden p-1.5 rounded-lg border border-[var(--border-color)] bg-[var(--bg-main)] text-[var(--text-primary)] shrink-0 cursor-pointer"
                  aria-label="Back"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <div className="min-w-0">
                  <span className="hidden sm:inline text-[9px] uppercase font-bold text-[var(--text-muted)] tracking-wider">Organizational Structure</span>
                  <h2 className="text-sm sm:text-lg font-bold text-[var(--text-primary)] sm:text-white sm:mt-1 truncate">
                    Team Hierarchy
                  </h2>
                  <p className="text-[11px] sm:text-xs text-[var(--text-secondary)] mt-0.5 truncate">
                    Direct and indirect reporting structure.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setHierarchyModalData(null)}
                className="hidden sm:block p-1.5 rounded-lg border border-[var(--border-color)] bg-[var(--bg-card)]/60 text-[var(--text-secondary)] hover:text-white transition-all cursor-pointer outline-none"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-3.5 sm:p-6 flex-1 overflow-y-auto min-h-0 sm:min-h-[300px]">
              {hierarchyLoading || hierarchyModalData.loading ? (
                <div className="flex flex-col items-center justify-center py-20 text-[var(--text-muted)] text-xs italic gap-2">
                  <Loader2 className="w-6 h-6 animate-spin text-[#4F7D32] dark:text-[#7bb05c]" />
                  <span>Loading hierarchy tree...</span>
                </div>
              ) : (
                <div className="space-y-2">
                  {/* Recursive component to render tree */}
                  {(() => {
                    const renderNode = (node: any, level: number = 0) => {
                      return (
                        <div key={node.id} className={`pl-${level === 0 ? '0' : '6'} border-l ${level === 0 ? 'border-transparent' : 'border-[var(--border-color)]'} mt-2`}>
                          <div className="flex items-center gap-3 p-3 bg-[var(--bg-card)]/40 border border-[var(--border-color)]/60 rounded-xl relative">
                            {level > 0 && <div className="absolute -left-6 top-1/2 w-6 border-t border-[var(--border-color)]"></div>}
                            <div className="w-10 h-10 rounded-full bg-[#4F7D32]/10 border border-[#4F7D32]/30 flex items-center justify-center flex-shrink-0">
                              <Users className="w-5 h-5 text-[#4F7D32] dark:text-[#7bb05c]" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <h4 className="text-white font-bold text-sm truncate">{node.name}</h4>
                              <p className="text-[10px] text-[var(--text-muted)] font-mono truncate">{node.designation} • {node.department}</p>
                            </div>
                            <div className="text-[10px] font-bold text-[var(--text-secondary)] bg-[var(--bg-main)] px-2 py-1 rounded border border-[var(--border-color)]">
                              {node.children?.length || 0} Direct
                            </div>
                          </div>
                          {node.children && node.children.length > 0 && (
                            <div className="ml-4">
                              {node.children.map((child: any) => renderNode(child, level + 1))}
                            </div>
                          )}
                        </div>
                      );
                    };
                    return renderNode(hierarchyModalData);
                  })()}
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="hidden sm:block p-4 border-t border-[var(--border-color)] bg-slate-955/20 text-right">
              <button
                onClick={() => setHierarchyModalData(null)}
                className="py-2 px-5 bg-[var(--bg-card)] border border-[var(--border-color)] text-slate-355 hover:text-white rounded-lg font-bold text-xs transition-all cursor-pointer outline-none"
              >
                Close Tree
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Mobile Full-Screen Employee Audit Detail Screen */}
      {isMounted && selectedMobileEmp && createPortal(
        <div className="fixed inset-0 z-[45] md:hidden bg-[var(--bg-main)] flex flex-col overflow-hidden">
          {/* Header with Back Button */}
          <div className="flex items-center justify-between gap-2 px-3.5 py-3 border-b border-[var(--border-color)] bg-[var(--bg-card)] shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => setSelectedMobileEmp(null)}
                className="p-1.5 rounded-lg bg-[var(--bg-main)] border border-[var(--border-color)] text-[var(--text-primary)] shrink-0 cursor-pointer"
                aria-label="Back to employee list"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              {selectedMobileEmp.photograph ? (
                <img
                  src={`/api/v1/users/${selectedMobileEmp.id}/photograph`}
                  alt={selectedMobileEmp.name}
                  className="w-8 h-8 rounded-full object-cover border border-[var(--border-color)] shrink-0"
                  onError={(e) => { (e.target as HTMLElement).style.display = 'none'; }}
                />
              ) : (
                <div className="w-8 h-8 rounded-full bg-[var(--bg-main)] border border-[var(--border-color)] text-[var(--text-primary)] flex items-center justify-center font-bold text-xs shrink-0">
                  {getInitials(selectedMobileEmp.name)}
                </div>
              )}
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-[var(--text-primary)] truncate">{selectedMobileEmp.name}</h3>
                <p className="text-[10px] text-[var(--text-secondary)] truncate">{selectedMobileEmp.designation || activeDeptTab}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => handleOpenTimelineModal(selectedMobileEmp.id, selectedMobileEmp.name)}
              className="px-2.5 py-1.5 rounded-lg bg-[#4F7D32] text-white text-[11px] font-bold flex items-center gap-1 shrink-0 cursor-pointer"
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>Timeline</span>
            </button>
          </div>

          {/* Scrollable Audit Metrics Body */}
          <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
            <div className="grid grid-cols-2 gap-2.5">
              {/* Team Members */}
              <button
                type="button"
                onClick={() => handleOpenHierarchyModal(selectedMobileEmp.id)}
                className="p-3 bg-[var(--bg-card)] border border-[var(--border-color)] rounded-xl text-left space-y-1 cursor-pointer"
              >
                <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)] block">Team Members</span>
                <span className="text-lg font-extrabold font-mono text-[#4F7D32] dark:text-[#7bb05c] block">{selectedMobileEmp.teamSize || 1}</span>
              </button>

              {(activeDeptTab === 'Sales' || activeDeptTab === 'PSA') && (
                <>
                  <button
                    type="button"
                    onClick={() => handleOpenDetailsModal(selectedMobileEmp.id, 'leads_worked')}
                    className="p-3 bg-[var(--bg-card)] border border-[var(--border-color)] rounded-xl text-left space-y-1 cursor-pointer"
                  >
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)] block">Leads Worked</span>
                    <span className="text-lg font-extrabold text-[#4F7D32] dark:text-[#7bb05c] block">{selectedMobileEmp.metrics?.leadsWorked || 0}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleOpenDetailsModal(selectedMobileEmp.id, 'meetings_booked')}
                    className="p-3 bg-[var(--bg-card)] border border-[var(--border-color)] rounded-xl text-left space-y-1 cursor-pointer"
                  >
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)] block">Meetings Booked</span>
                    <span className="text-lg font-extrabold text-cyan-500 dark:text-cyan-400 block">{selectedMobileEmp.metrics?.meetingsBooked || 0}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleOpenDetailsModal(selectedMobileEmp.id, 'meetings_recorded')}
                    className="p-3 bg-[var(--bg-card)] border border-[var(--border-color)] rounded-xl text-left space-y-1 cursor-pointer"
                  >
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)] block">Meetings Recorded</span>
                    <span className="text-lg font-extrabold text-sky-500 dark:text-sky-400 block">{selectedMobileEmp.metrics?.meetingsRecorded || 0}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleOpenDetailsModal(selectedMobileEmp.id, 'meetings_cancelled')}
                    className="p-3 bg-[var(--bg-card)] border border-[var(--border-color)] rounded-xl text-left space-y-1 cursor-pointer"
                  >
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)] block">Meetings Cancelled</span>
                    <span className="text-lg font-extrabold text-red-500 dark:text-red-400 block">
                      {selectedMobileEmp.metrics?.meetingsCancelled || 0}{' '}
                      <span className="text-[10px] font-normal text-[var(--text-muted)]">({selectedMobileEmp.metrics?.cancellationRate || 0}%)</span>
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleOpenDetailsModal(selectedMobileEmp.id, 'sales_done')}
                    className="p-3 bg-[var(--bg-card)] border border-[var(--border-color)] rounded-xl text-left space-y-1 cursor-pointer"
                  >
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)] block">Sales Done</span>
                    <span className="text-lg font-extrabold text-[#4F7D32] dark:text-[#7bb05c] block">
                      {selectedMobileEmp.metrics?.salesDone || 0}{' '}
                      <span className="text-[10px] font-normal text-[var(--text-muted)]">({selectedMobileEmp.metrics?.saleConversionRate || 0}%)</span>
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleOpenDetailsModal(selectedMobileEmp.id, 'orders_punched')}
                    className="p-3 bg-[var(--bg-card)] border border-[var(--border-color)] rounded-xl text-left space-y-1 cursor-pointer"
                  >
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)] block">Orders Punched</span>
                    <span className="text-lg font-extrabold text-teal-500 dark:text-teal-400 block">{selectedMobileEmp.metrics?.ordersPunched || 0}</span>
                  </button>
                </>
              )}

              {activeDeptTab === 'Finance' && (
                <>
                  <button
                    type="button"
                    onClick={() => handleOpenDetailsModal(selectedMobileEmp.id, 'orders_verified')}
                    className="p-3 bg-[var(--bg-card)] border border-[var(--border-color)] rounded-xl text-left space-y-1 cursor-pointer"
                  >
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)] block">Orders Verified</span>
                    <span className="text-lg font-extrabold text-[#4F7D32] dark:text-[#7bb05c] block">{selectedMobileEmp.metrics?.ordersVerified || 0}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleOpenDetailsModal(selectedMobileEmp.id, 'ledger_activities')}
                    className="p-3 bg-[var(--bg-card)] border border-[var(--border-color)] rounded-xl text-left space-y-1 cursor-pointer"
                  >
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)] block">Ledger Activities</span>
                    <span className="text-lg font-extrabold text-[#4F7D32] dark:text-[#7bb05c] block">{selectedMobileEmp.metrics?.ledgerActivities || 0}</span>
                  </button>

                  <div className="p-3 bg-[var(--bg-card)] border border-[var(--border-color)] rounded-xl space-y-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)] block">Payments Handled</span>
                    <span className="text-base font-extrabold text-[var(--text-primary)] block">₹{(selectedMobileEmp.metrics?.paymentsAmount || 0).toLocaleString('en-IN')}</span>
                  </div>

                  <div className="p-3 bg-[var(--bg-card)] border border-[var(--border-color)] rounded-xl space-y-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)] block">Total Verified Value</span>
                    <span className="text-base font-extrabold font-mono text-[var(--text-primary)] block">₹{(selectedMobileEmp.metrics?.ordersVerifiedValue || 0).toLocaleString('en-IN')}</span>
                  </div>
                </>
              )}

              {activeDeptTab === 'Operations' && (
                <>
                  <button
                    type="button"
                    onClick={() => handleOpenDetailsModal(selectedMobileEmp.id, 'deliveries_completed')}
                    className="p-3 bg-[var(--bg-card)] border border-[var(--border-color)] rounded-xl text-left space-y-1 cursor-pointer"
                  >
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)] block">Deliveries</span>
                    <span className="text-lg font-extrabold text-sky-500 dark:text-sky-400 block">{selectedMobileEmp.metrics?.deliveriesCompleted || 0}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleOpenDetailsModal(selectedMobileEmp.id, 'installations_completed')}
                    className="p-3 bg-[var(--bg-card)] border border-[var(--border-color)] rounded-xl text-left space-y-1 cursor-pointer"
                  >
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)] block">Installations</span>
                    <span className="text-lg font-extrabold text-purple-500 dark:text-purple-400 block">{selectedMobileEmp.metrics?.installationsCompleted || 0}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleOpenDetailsModal(selectedMobileEmp.id, 'commissioned_completed')}
                    className="p-3 bg-[var(--bg-card)] border border-[var(--border-color)] rounded-xl text-left space-y-1 cursor-pointer"
                  >
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)] block">Plants Commissioned</span>
                    <span className="text-lg font-extrabold text-[#4F7D32] dark:text-[#7bb05c] block">{selectedMobileEmp.metrics?.commissionedCompleted || 0}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleOpenDetailsModal(selectedMobileEmp.id, 'subsidies_applied')}
                    className="p-3 bg-[var(--bg-card)] border border-[var(--border-color)] rounded-xl text-left space-y-1 cursor-pointer"
                  >
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)] block">Subsidies Applied</span>
                    <span className="text-lg font-extrabold text-[#4F7D32] dark:text-[#7bb05c] block">{selectedMobileEmp.metrics?.subsidiesApplied || 0}</span>
                  </button>
                </>
              )}

              {activeDeptTab === 'Other' && (
                <>
                  <button
                    type="button"
                    onClick={() => handleOpenDetailsModal(selectedMobileEmp.id, 'leads_worked')}
                    className="p-3 bg-[var(--bg-card)] border border-[var(--border-color)] rounded-xl text-left space-y-1 cursor-pointer"
                  >
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)] block">Leads Worked</span>
                    <span className="text-lg font-extrabold text-[#4F7D32] dark:text-[#7bb05c] block">{selectedMobileEmp.metrics?.leadsWorked || 0}</span>
                  </button>

                  <div className="p-3 bg-[var(--bg-card)] border border-[var(--border-color)] rounded-xl space-y-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)] block">Actions Logged</span>
                    <span className="text-lg font-extrabold text-[var(--text-primary)] block">{selectedMobileEmp.metrics?.ledgerActivities || selectedMobileEmp.metrics?.leadsWorked || 0}</span>
                  </div>
                </>
              )}
            </div>
            <p className="text-[10px] text-center text-[var(--text-muted)] pt-1">
              Tap any metric card above to inspect detailed records.
            </p>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
