'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { useAuth } from '@/context/AuthContext';
import { getCurrentLocationString } from '@/lib/location';
import {
  Clock,
  UserCheck,
  Calendar,
  Search,
  CheckCircle2,
  AlertCircle,
  LogOut,
  Loader2,
  Users,
  ShieldCheck,
  FileSpreadsheet,
  User,
  X,
  SlidersHorizontal,
} from 'lucide-react';
import CustomDropdown from '@/components/CustomDropdown';

interface AttendanceRecord {
  id: number;
  userId: number;
  date: string;
  checkIn: string;
  checkOut: string | null;
  checkInLocation: string | null;
  checkOutLocation: string | null;
  workDurationMin: number | null;
  status: string;
  notes: string | null;
  user?: {
    id: number;
    name: string;
    email: string;
    role: string;
    employeeId: string | null;
    photograph: string | null;
    loginLocation: string | null;
    lastSeenAt?: string | null;
  };
}

interface TeamRosterItem {
  user: {
    id: number;
    name: string;
    email: string;
    role: string;
    employeeId: string | null;
    photograph: string | null;
    loginLocation: string | null;
    lastSeenAt?: string | null;
  };
  attendance: AttendanceRecord | null;
}

const getOnlineStatus = (lastSeenAt?: string | null) => {
  if (!lastSeenAt) return { isOnline: false, label: 'Offline' };
  const diffMs = Date.now() - new Date(lastSeenAt).getTime();
  if (diffMs < 3 * 60 * 1000) {
    return { isOnline: true, label: 'Online' };
  }
  const mins = Math.floor(diffMs / 60000);
  if (mins < 60) {
    return { isOnline: false, label: `Last active ${mins}m ago` };
  }
  const hours = Math.floor(mins / 60);
  if (hours < 24) {
    return { isOnline: false, label: `Last active ${hours}h ago` };
  }
  return { isOnline: false, label: `Last active ${new Date(lastSeenAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}` };
};

const getVisibleEmployees = (currentUser: any, allEmployees: any[]): any[] => {
  if (!currentUser) return [];
  const isAdmin = currentUser.role === 'admin' || currentUser.role?.startsWith('admin:') || currentUser.department?.name?.toLowerCase().trim() === 'it';
  if (isAdmin) return allEmployees;

  const descendants = new Set<number>();
  const queue: number[] = [currentUser.id];

  while (queue.length > 0) {
    const currentId = queue.shift()!;
    allEmployees.forEach(m => {
      if (m.reportsTo === currentId && !descendants.has(m.id)) {
        if (currentUser.departmentId === null || m.departmentId === currentUser.departmentId) {
          descendants.add(m.id);
          queue.push(m.id);
        }
      }
    });
  }

  return allEmployees.filter(m => m.id === currentUser.id || descendants.has(m.id));
};

export default function AttendancePage() {
  const { user, hasPermission } = useAuth();
  const [selectedDate, setSelectedDate] = useState<string>(() => {
    const d = new Date();
    return d.toISOString().split('T')[0];
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'team' | 'personal' | 'monthly' | 'summary'>('team');

  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [teamRoster, setTeamRoster] = useState<TeamRosterItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Monthly Log States
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string>('');
  const [selectedMonth, setSelectedMonth] = useState<number>(() => new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState<number>(() => new Date().getFullYear());
  const [monthlyRecords, setMonthlyRecords] = useState<AttendanceRecord[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
  const [monthlyLoading, setMonthlyLoading] = useState(false);
  const [monthlyViewMode, setMonthlyViewMode] = useState<'calendar' | 'list'>('calendar');
  const [selectedCalendarDay, setSelectedCalendarDay] = useState<string | null>(null);
  const [summaryRows, setSummaryRows] = useState<any[]>([]);
  const [summaryDaysInMonth, setSummaryDaysInMonth] = useState<number>(30);
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [summarySearch, setSummarySearch] = useState('');

  // Holidays and Overrides states
  const isIT = user?.department?.name?.toLowerCase().trim() === 'it';
  const isAdmin = user?.role === 'admin' || user?.role?.startsWith('admin:');
  const visibleEmployees = useMemo(() => {
    return getVisibleEmployees(user, employees);
  }, [user, employees]);
  const isSupervisor = isAdmin || isIT || (visibleEmployees && visibleEmployees.filter((e: any) => e.id !== user?.id).length > 0);

  useEffect(() => {
    if (user && employees.length > 0) {
      const hasSubordinates = visibleEmployees.filter((e: any) => e.id !== user.id).length > 0;
      if (!isAdmin && !isIT && !hasSubordinates && activeTab === 'team') {
        setActiveTab('personal');
      }
    }
  }, [user?.id, employees.length, isAdmin, isIT]);

  useEffect(() => {
    if (user && !selectedEmployeeId) {
      setSelectedEmployeeId(user.id.toString());
    }
  }, [user, selectedEmployeeId]);
  const [holidays, setHolidays] = useState<any[]>([]);
  const [showHolidayModal, setShowHolidayModal] = useState(false);
  const [newHolidayName, setNewHolidayName] = useState('');
  const [newHolidayDate, setNewHolidayDate] = useState('');

  const [overrideUserId, setOverrideUserId] = useState<number | null>(null);
  const [overrideDate, setOverrideDate] = useState('');
  const [overrideStatus, setOverrideStatus] = useState('');
  const [showOverrideModal, setShowOverrideModal] = useState(false);

  const [isMounted, setIsMounted] = useState(false);
  useEffect(() => {
    setIsMounted(true);
  }, []);

  const isAnyModalOpen = Boolean(showHolidayModal || showOverrideModal);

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

  const fetchHolidays = async () => {
    try {
      const res = await fetch('/api/v1/attendance/holidays');
      const data = await res.json();
      if (data.success) {
        setHolidays(data.data);
      }
    } catch (err) {
      console.error('Error fetching holidays:', err);
    }
  };

  const handleCreateHoliday = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newHolidayName.trim() || !newHolidayDate) {
      alert('Please fill out all holiday fields.');
    }
    try {
      const res = await fetch('/api/v1/attendance/holidays', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dateStr: newHolidayDate, name: newHolidayName })
      });
      const data = await res.json();
      alert(data.message);
      if (data.success) {
        setNewHolidayName('');
        setNewHolidayDate('');
        fetchHolidays();
        fetchAttendanceData();
        fetchMonthlyRecords();
      }
    } catch (err) {
      console.error(err);
      alert('Error creating holiday.');
    }
  };

  const handleDeleteHoliday = async (id: number) => {
    if (!window.confirm('Are you sure you want to remove this Gazetted Holiday?')) {
      return;
    }
    try {
      const res = await fetch(`/api/v1/attendance/holidays?id=${id}`, {
        method: 'DELETE'
      });
      const data = await res.json();
      alert(data.message);
      if (data.success) {
        fetchHolidays();
        fetchAttendanceData();
        fetchMonthlyRecords();
      }
    } catch (err) {
      console.error(err);
      alert('Error deleting holiday.');
    }
  };

  const handleOverrideSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!overrideUserId || !overrideDate || !overrideStatus) {
      alert('Missing override parameters.');
      return;
    }
    try {
      const res = await fetch('/api/v1/attendance/admin-override', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: overrideUserId,
          dateStr: overrideDate,
          status: overrideStatus
        })
      });
      const data = await res.json();
      alert(data.message);
      if (data.success) {
        setShowOverrideModal(false);
        fetchAttendanceData();
        fetchMonthlyRecords();
      }
    } catch (err) {
      console.error(err);
      alert('Error overriding attendance.');
    }
  };

  const fetchEmployees = async () => {
    try {
      const res = await fetch('/api/v1/users');
      const data = await res.json();
      if (data.success && data.data) {
        setEmployees(data.data);
      }
    } catch (err) {
      console.error('Error fetching employees:', err);
    }
  };

  const fetchMonthlyRecords = async () => {
    const targetId = selectedEmployeeId || user?.id?.toString();
    if (!targetId) return;
    try {
      setMonthlyLoading(true);
      const isSelf = targetId === user?.id?.toString();
      const res = await fetch(`/api/v1/attendance?scope=${isSelf ? 'personal' : 'team'}&user_id=${targetId}&month=${selectedMonth}&year=${selectedYear}`, { cache: 'no-store' });
      const data = await res.json();
      if (data.success && data.data) {
        setMonthlyRecords(data.data.records || []);
      }
    } catch (err) {
      console.error('Error fetching monthly records:', err);
    } finally {
      setMonthlyLoading(false);
    }
  };

  const handleDownloadAttendanceRegister = (m?: number, y?: number) => {
    const targetMonth = m || selectedMonth;
    const targetYear = y || selectedYear;
    window.open(`/api/v1/attendance/monthly-report?month=${targetMonth}&year=${targetYear}&format=csv`, '_blank');
  };

  const fetchAllStaffSummary = async () => {
    try {
      setSummaryLoading(true);
      const res = await fetch(`/api/v1/attendance/monthly-report?month=${selectedMonth}&year=${selectedYear}&format=json`, { cache: 'no-store' });
      const data = await res.json();
      if (data.success && data.data) {
        setSummaryRows(data.data.registerRows || []);
        setSummaryDaysInMonth(data.data.daysInMonth || 30);
      }
    } catch (err) {
      console.error('Error fetching staff summary:', err);
    } finally {
      setSummaryLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      fetchEmployees();
      fetchHolidays();
    }
  }, [user]);

  useEffect(() => {
    if (activeTab === 'monthly') {
      fetchMonthlyRecords();
    } else if (activeTab === 'summary' && (isAdmin || user?.role === 'director')) {
      fetchAllStaffSummary();
    }
  }, [selectedEmployeeId, selectedMonth, selectedYear, activeTab, user?.id]);

  // Quick Action states
  const [todayAttendance, setTodayAttendance] = useState<AttendanceRecord | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  const fetchAttendanceData = async () => {
    try {
      setLoading(true);
      const res = await fetch(`/api/v1/attendance?date=${selectedDate}&scope=${activeTab}`, { cache: 'no-store' });
      const data = await res.json();
      if (data.success && data.data) {
        setRecords(data.data.records || []);
        setTeamRoster(data.data.teamRoster || []);
      }
    } catch (err) {
      console.error('Fetch attendance data error:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchTodayAttendance = async () => {
    try {
      const res = await fetch('/api/v1/attendance/today', { cache: 'no-store' });
      const data = await res.json();
      if (data.success) {
        setTodayAttendance(data.data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    if (activeTab === 'team' || activeTab === 'personal') {
      fetchAttendanceData();
    }
    fetchTodayAttendance();
  }, [selectedDate, activeTab]);

  const handleCheckIn = async () => {
    try {
      setActionLoading(true);
      const loc = await getCurrentLocationString();
      const res = await fetch('/api/v1/attendance/check-in', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ location: loc }),
      });
      const data = await res.json();
      alert(data.message);
      if (data.success) {
        fetchTodayAttendance();
        fetchAttendanceData();
      }
    } catch (err) {
      console.error(err);
      alert('An error occurred during check-in.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleCheckOut = async () => {
    const proceed = async () => {
      try {
        setActionLoading(true);
        const loc = await getCurrentLocationString();
        const res = await fetch('/api/v1/attendance/check-out', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ location: loc }),
        });
        const data = await res.json();
        alert(data.message);
        if (data.success) {
          fetchTodayAttendance();
          fetchAttendanceData();
        }
      } catch (err) {
        console.error(err);
        alert('An error occurred during check-out.');
      } finally {
        setActionLoading(false);
      }
    };

    if ((window as any).showConfirm) {
      (window as any).showConfirm('Are you sure you want to Check Out for today?', proceed);
    } else if (confirm('Are you sure you want to Check Out for today?')) {
      proceed();
    }
  };

  const filteredRoster = teamRoster.filter((item) => {
    const q = searchQuery.toLowerCase();
    return (
      item.user.name.toLowerCase().includes(q) ||
      item.user.email.toLowerCase().includes(q) ||
      (item.user.employeeId && item.user.employeeId.toLowerCase().includes(q)) ||
      item.user.role.toLowerCase().includes(q)
    );
  });

  const checkedInCount = teamRoster.filter(r => r.attendance !== null).length;
  const completedCount = teamRoster.filter(r => r.attendance?.checkOut !== null && r.attendance?.checkOut !== undefined).length;

  // Monthly calculations
  const getDaysInMonthList = (month: number, year: number) => {
    const days = [];
    const date = new Date(Date.UTC(year, month - 1, 1));
    while (date.getUTCMonth() === month - 1) {
      days.push(new Date(date));
      date.setUTCDate(date.getUTCDate() + 1);
    }
    return days;
  };

  const monthlyDays = getDaysInMonthList(selectedMonth, selectedYear);
  const presentDaysCount = monthlyRecords.length;

  const totalWorkingDays = monthlyDays.filter(dayDate => {
    const dayStr = dayDate.toISOString().split('T')[0];
    const isMon = dayDate.getUTCDay() === 1;
    const isHol = holidays.some(h => h.date.split('T')[0] === dayStr);
    return !isMon && !isHol;
  }).length;
  
  const totalWorkMin = monthlyRecords.reduce((sum, r) => sum + (r.workDurationMin || 0), 0);
  const totalWorkHoursStr = `${Math.floor(totalWorkMin / 60)}h ${totalWorkMin % 60}m`;
  
  const completedDays = monthlyRecords.filter(r => r.workDurationMin && r.workDurationMin > 0);
  const avgWorkMin = completedDays.length > 0 ? Math.round(totalWorkMin / completedDays.length) : 0;
  const avgWorkHoursStr = `${Math.floor(avgWorkMin / 60)}h ${avgWorkMin % 60}m`;

  const lateMarksCount = monthlyRecords.filter(
    r =>
      r.status !== 'half_day' &&
      r.status !== 'absent' &&
      r.status !== 'leave' &&
      (r.status === 'late' || (r.notes && r.notes.includes('between 10:06 AM - 10:15 AM')))
  ).length;
  const lateCheckinsCount = lateMarksCount;

  const isHalfDayRecord = (r: any) =>
    r.status === 'half_day' ||
    (r.status !== 'completed' && r.status !== 'present' && r.status !== 'late' && Boolean(r.notes && r.notes.includes('Half Day')));

  const halfDaysCount = monthlyRecords.filter(isHalfDayRecord).length;
  const fullDaysCount = monthlyRecords.filter(
    r => (r.status === 'completed' || r.status === 'present' || r.status === 'late') && !isHalfDayRecord(r)
  ).length;

  const lateDeduction = Math.floor(lateMarksCount / 3) * 0.5;

  const todayDateStr = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
  const recordsByDate = new Map(monthlyRecords.map(r => [r.date.split('T')[0], r]));
  const dayStatusList = monthlyDays.map(dayDate => {
    const dayStr = dayDate.toISOString().split('T')[0];
    const isMon = dayDate.getUTCDay() === 1;
    const isHol = holidays.some(h => h.date.split('T')[0] === dayStr);
    if (isMon || isHol) {
      return { dayStr, kind: isMon ? 'MON' : 'H' };
    }
    const rec = recordsByDate.get(dayStr);
    if (rec) {
      return { dayStr, kind: rec.status === 'absent' || rec.status === 'leave' ? 'A' : 'W' };
    }
    return { dayStr, kind: dayStr <= todayDateStr ? 'A' : '-' };
  });

  let paidOffDays = 0;
  let sandwichedOffDays = 0;
  let idx = 0;
  while (idx < dayStatusList.length) {
    if (dayStatusList[idx].kind === 'MON' || dayStatusList[idx].kind === 'H') {
      const spanStart = idx;
      while (idx < dayStatusList.length && (dayStatusList[idx].kind === 'MON' || dayStatusList[idx].kind === 'H')) {
        idx++;
      }
      const spanEnd = idx - 1;
      const prevKind = spanStart > 0 ? dayStatusList[spanStart - 1].kind : null;
      const nextKind = spanEnd < dayStatusList.length - 1 ? dayStatusList[spanEnd + 1].kind : null;
      const isSandwiched = (prevKind === 'A' || prevKind === 'A(S)') && nextKind === 'A';
      for (let s = spanStart; s <= spanEnd; s++) {
        if (isSandwiched) {
          dayStatusList[s].kind = 'A(S)';
          if (dayStatusList[s].dayStr <= todayDateStr) sandwichedOffDays++;
        } else if (dayStatusList[s].dayStr <= todayDateStr) {
          paidOffDays++;
        }
      }
    } else {
      idx++;
    }
  }

  const effectiveAttendance = Math.max(0, parseFloat((fullDaysCount + (halfDaysCount * 0.5) + paidOffDays - lateDeduction).toFixed(1)));

  const pastWorkingDays = monthlyDays.filter(dayDate => {
    const dayStr = dayDate.toISOString().split('T')[0];
    const isMon = dayDate.getUTCDay() === 1;
    const isHol = holidays.some(h => h.date.split('T')[0] === dayStr);
    return !isMon && !isHol && dayStr <= todayDateStr;
  });
  const recordsMap = new Set(monthlyRecords.map(r => r.date.split('T')[0]));
  const unrecordedPastDays = pastWorkingDays.filter(d => !recordsMap.has(d.toISOString().split('T')[0])).length;
  const explicitAbsentDays = monthlyRecords.filter(r => r.status === 'absent').length;
  const totalAbsentDays = unrecordedPastDays + explicitAbsentDays;

  const renderStatusBadge = (record: any, isFuture: boolean, isWeekend: boolean, dayStr: string) => {
    const isHoliday = holidays.some(h => h.date.split('T')[0] === dayStr);
    const holidayName = holidays.find(h => h.date.split('T')[0] === dayStr)?.name;

    if (record) {
      if (record.notes?.includes('Auto-closed') || record.notes?.includes('Missed') || record.status === 'auto_checkout') {
        const isWarning = record.notes?.includes('Warning');
        return (
          <span className="text-[9px] font-extrabold px-2 py-0.5 rounded-md bg-orange-500/15 text-orange-700 dark:text-orange-400 border border-orange-500/30 whitespace-nowrap inline-flex items-center gap-1">
            <AlertCircle className="w-2.5 h-2.5 shrink-0" />
            <span>{isWarning ? 'Auto Checkout (Warning)' : 'Auto Checkout (Half Day)'}</span>
          </span>
        );
      } else if (record.status === 'half_day') {
        return (
          <span className="text-[9px] font-extrabold px-2.5 py-1 rounded-lg bg-amber-500/10 text-amber-700 dark:text-amber-400">
            Half Day
          </span>
        );
      } else if (record.status === 'absent') {
        return (
          <span className="text-[9px] font-extrabold px-2.5 py-1 rounded-lg bg-rose-500/10 text-rose-700 dark:text-rose-400">
            Absent
          </span>
        );
      } else if (record.status === 'completed' || record.checkOut) {
        return (
          <span className="text-[9px] font-extrabold px-2.5 py-1 rounded-lg bg-[#4F7D32]/10 text-[#4F7D32]">
            Completed
          </span>
        );
      } else if (record.status === 'late') {
        return (
          <span className="text-[9px] font-extrabold px-2.5 py-1 rounded-lg bg-yellow-500/10 text-amber-700 dark:text-yellow-400">
            Late
          </span>
        );
      } else {
        return (
          <span className="text-[9px] font-extrabold px-2.5 py-1 rounded-lg bg-[#4F7D32]/10 text-[#4F7D32] inline-flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-[#4F7D32] animate-pulse shrink-0" />
            <span>Active</span>
          </span>
        );
      }
    } else if (isFuture) {
      return (
        <span className="text-[9px] font-semibold px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300">
          Future
        </span>
      );
    } else if (isHoliday) {
      return (
        <span className="text-[9px] font-extrabold px-2.5 py-1 rounded-lg bg-[#4F7D32]/10 text-[#4F7D32]" title={holidayName}>
          Holiday
        </span>
      );
    } else if (isWeekend) {
      return (
        <span className="text-[9px] font-semibold px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300">
          Weekly Off
        </span>
      );
    } else {
      return (
        <span className="text-[9px] font-extrabold px-2.5 py-1 rounded-lg bg-rose-500/10 text-rose-700 dark:text-rose-400">
          Absent
        </span>
      );
    }
  };

  const hasAttendanceAccess = hasPermission('attendance:view') || isAdmin || isIT;

  if (!hasAttendanceAccess) {
    return (
      <div className="p-12 text-center bg-[var(--bg-card)] border border-[var(--border-color)] rounded-2xl max-w-xl mx-auto my-12 space-y-4 shadow-xl">
        <div className="w-12 h-12 flex items-center justify-center text-[#4F7D32] mx-auto">
          <Clock className="w-6 h-6" />
        </div>
        <h2 className="text-base font-bold text-white uppercase tracking-wider">Attendance Access Restricted</h2>
        <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
          Daily attendance tracking and time logs are restricted to administrators or team members granted explicit Attendance View access. Please contact your system admin if you require access.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Title Header & Daily Control */}
      <div className="bg-[var(--bg-card)] border border-[var(--border-color)] rounded-2xl p-3.5 sm:p-6 shadow-xl flex flex-col 2xl:flex-row 2xl:items-center justify-between gap-3.5 sm:gap-5">
        <div>
          <h1 className="text-base sm:text-xl font-bold text-[var(--text-primary)] sm:text-white tracking-wide flex items-center gap-2 sm:gap-2.5">
            <Clock className="w-5 h-5 sm:w-6 sm:h-6 text-[#4F7D32] shrink-0" />
            <span>Team Member Attendance & Work Hours</span>
          </h1>
          <p className="text-[11px] sm:text-xs text-[var(--text-secondary)] mt-1 max-w-xl">
            Track daily check-ins, check-outs, working durations, and attendance logs across the organization.
          </p>
        </div>

        <div className="flex items-center gap-2 sm:gap-3 flex-wrap w-full 2xl:w-auto">
          {/* Quick Personal Action Box */}
          <div className="w-full sm:w-auto px-3 sm:px-4 py-2 bg-[var(--bg-main)]/60 border border-[var(--border-color)] rounded-xl flex items-center justify-between sm:justify-start gap-3 shadow-inner shrink-0">
            <div className="text-left sm:text-right">
              <span className="text-[9px] text-[var(--text-secondary)] uppercase tracking-wider font-semibold block">Today's Status</span>
              <span className={`text-xs font-bold font-mono ${
                !todayAttendance
                  ? 'text-[var(--text-secondary)]'
                  : todayAttendance.notes?.includes('Auto-closed') || todayAttendance.notes?.includes('Missed')
                  ? 'text-amber-400'
                  : todayAttendance.status === 'half_day'
                  ? 'text-amber-400'
                  : todayAttendance.status === 'absent'
                  ? 'text-red-400'
                  : todayAttendance.checkOut
                  ? 'text-[#4F7D32]'
                  : todayAttendance.status === 'late'
                  ? 'text-yellow-400'
                  : 'text-[#4F7D32]'
              }`}>
                {!todayAttendance
                  ? 'Not Checked In'
                  : todayAttendance.notes?.includes('Auto-closed') || todayAttendance.notes?.includes('Missed')
                  ? (todayAttendance.notes?.includes('Warning') ? 'Auto Checkout (Warning)' : 'Auto Checkout (Half Day)')
                  : todayAttendance.status === 'half_day' && todayAttendance.checkOut
                  ? 'Half Day Completed'
                  : todayAttendance.status === 'half_day'
                  ? 'Checked In (Half Day)'
                  : todayAttendance.status === 'absent'
                  ? 'Absent'
                  : todayAttendance.checkOut
                  ? 'Full Day Completed ✓'
                  : todayAttendance.status === 'late'
                  ? 'Checked In (Late Mark)'
                  : 'Checked In (On-Time)'}
              </span>
            </div>

            {!todayAttendance ? (
              <button
                onClick={handleCheckIn}
                disabled={actionLoading}
                className="py-1.5 px-3 bg-[#4F7D32] hover:bg-[#436A2B] text-white rounded-lg font-bold text-xs shadow-md flex items-center gap-1.5 cursor-pointer disabled:opacity-50 transition-all font-sans"
              >
                {actionLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <UserCheck className="w-3.5 h-3.5" />}
                <span>Check In</span>
              </button>
            ) : !todayAttendance.checkOut ? (
              <button
                onClick={handleCheckOut}
                disabled={actionLoading}
                className="py-1.5 px-3 bg-[#4F7D32] hover:bg-[#436A2B] text-white rounded-lg font-bold text-xs shadow-md flex items-center gap-1.5 cursor-pointer disabled:opacity-50 transition-all font-sans"
              >
                {actionLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <LogOut className="w-3.5 h-3.5" />}
                <span>Check Out</span>
              </button>
            ) : (
              <div className="px-2.5 py-1 bg-[#4F7D32]/10 border border-[#4F7D32]/20 rounded-lg text-[10px] font-bold text-[#4F7D32] font-mono">
                {Math.floor((todayAttendance.workDurationMin || 0) / 60)}h {(todayAttendance.workDurationMin || 0) % 60}m Worked
              </div>
            )}
          </div>

          {isAdmin && (
            <button
              type="button"
              onClick={() => handleDownloadAttendanceRegister()}
              className="flex-1 sm:flex-none justify-center py-2 sm:py-2.5 px-3 sm:px-4 bg-[#4F7D32] hover:bg-[#436A2B] text-white rounded-xl font-bold text-[11px] sm:text-xs flex items-center gap-1.5 cursor-pointer transition-all shadow-md shadow-[#4F7D32]/20 font-sans shrink-0"
              title="Download Monthwise Attendance Register (School/Company Register Format)"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-white shrink-0" />
              <span className="truncate">Download Register</span>
            </button>
          )}

          {user?.role === 'admin' && (
            <button
              onClick={() => {
                fetchHolidays();
                setShowHolidayModal(true);
              }}
              className="flex-1 sm:flex-none justify-center py-2 sm:py-2.5 px-3 sm:px-4 bg-[var(--bg-main)] border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-white rounded-xl font-bold text-[11px] sm:text-xs flex items-center gap-1.5 cursor-pointer hover:border-[var(--border-color)] transition-all font-sans shrink-0"
            >
              <Calendar className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#4F7D32] shrink-0" />
              <span className="truncate">Manage Holidays</span>
            </button>
          )}
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-3 gap-2 sm:gap-4">
        <div className="p-2.5 sm:p-5 bg-[var(--bg-card)] border border-[var(--border-color)] rounded-xl sm:rounded-2xl flex items-center justify-between gap-1">
          <div className="min-w-0">
            <span className="text-[9px] sm:text-[10px] text-[var(--text-secondary)] uppercase tracking-wider font-semibold block truncate">Team Members</span>
            <span className="text-base sm:text-xl font-extrabold text-[var(--text-primary)] sm:text-white mt-0.5 sm:mt-1 block font-mono">{teamRoster.length}</span>
          </div>
          <div className="hidden sm:flex w-10 h-10 items-center justify-center text-[#4F7D32]">
            <Users className="w-5 h-5" />
          </div>
        </div>

        <div className="p-2.5 sm:p-5 bg-[var(--bg-card)] border border-[var(--border-color)] rounded-xl sm:rounded-2xl flex items-center justify-between gap-1">
          <div className="min-w-0">
            <span className="text-[9px] sm:text-[10px] text-[var(--text-secondary)] uppercase tracking-wider font-semibold block truncate">Checked In</span>
            <span className="text-base sm:text-xl font-extrabold text-[#4F7D32] mt-0.5 sm:mt-1 block font-mono">{checkedInCount}</span>
          </div>
          <div className="hidden sm:flex w-10 h-10 items-center justify-center text-[#4F7D32]">
            <UserCheck className="w-5 h-5" />
          </div>
        </div>

        <div className="p-2.5 sm:p-5 bg-[var(--bg-card)] border border-[var(--border-color)] rounded-xl sm:rounded-2xl flex items-center justify-between gap-1">
          <div className="min-w-0">
            <span className="text-[9px] sm:text-[10px] text-[var(--text-secondary)] uppercase tracking-wider font-semibold block truncate">Checked Out</span>
            <span className="text-base sm:text-xl font-extrabold text-[#4F7D32] mt-0.5 sm:mt-1 block font-mono">{completedCount}</span>
          </div>
          <div className="hidden sm:flex w-10 h-10 items-center justify-center text-[#4F7D32]">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Filter and Search Controls */}
      <div className="bg-[var(--bg-card)] border border-[var(--border-color)] rounded-2xl p-3 sm:p-5 shadow-lg flex flex-col sm:flex-row gap-3 sm:gap-4 justify-between items-stretch sm:items-center">
        <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3 w-full sm:w-auto">
          {activeTab !== 'monthly' && activeTab !== 'summary' && (
            <div className="flex items-center gap-2 bg-[var(--bg-main)] border border-[var(--border-color)] px-3 py-2 rounded-xl text-xs text-[var(--text-primary)] w-full sm:w-auto">
              <Calendar className="w-4 h-4 text-[#4F7D32] shrink-0" />
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="bg-transparent text-[var(--text-primary)] sm:text-white focus:outline-none cursor-pointer font-mono w-full sm:w-auto"
              />
            </div>
          )}

          <div className="grid grid-cols-2 sm:flex bg-slate-955/60 border border-[var(--border-color)] p-1 rounded-xl gap-1 sm:gap-0 w-full sm:w-auto">
            {isSupervisor && (
              <button
                type="button"
                onClick={() => setActiveTab('team')}
                className={`py-1.5 px-2 sm:px-3 rounded-lg text-[11px] sm:text-xs font-bold transition-all cursor-pointer text-center ${
                  activeTab === 'team' ? 'bg-[#4F7D32] hover:bg-[#436A2B] text-white shadow' : 'text-slate-450 hover:text-white'
                }`}
              >
                Team Roster
              </button>
            )}
            <button
              type="button"
              onClick={() => setActiveTab('personal')}
              className={`py-1.5 px-2 sm:px-3 rounded-lg text-[11px] sm:text-xs font-bold transition-all cursor-pointer text-center ${
                activeTab === 'personal' ? 'bg-[#4F7D32] hover:bg-[#436A2B] text-white shadow' : 'text-slate-450 hover:text-white'
              }`}
            >
              My Log
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('monthly')}
              className={`py-1.5 px-2 sm:px-3 rounded-lg text-[11px] sm:text-xs font-bold transition-all cursor-pointer text-center ${
                activeTab === 'monthly' ? 'bg-[#4F7D32] hover:bg-[#436A2B] text-white shadow' : 'text-slate-450 hover:text-white'
              }`}
            >
              Monthly History
            </button>
            {(isAdmin || user?.role === 'director') && (
              <button
                type="button"
                onClick={() => setActiveTab('summary')}
                className={`py-1.5 px-2 sm:px-3 rounded-lg text-[11px] sm:text-xs font-bold transition-all cursor-pointer text-center ${
                  activeTab === 'summary' ? 'bg-[#4F7D32] hover:bg-[#436A2B] text-white shadow' : 'text-slate-450 hover:text-white'
                }`}
              >
                All Staff Summary
              </button>
            )}
          </div>
        </div>

        {activeTab === 'team' && (
          <div className="relative w-full sm:w-72">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search team member name or ID..."
              className="block w-full pl-9 pr-3 py-2 bg-slate-955/60 border border-[var(--border-color)] rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-[#4F7D32]/50 text-xs"
            />
            <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-2.5" />
          </div>
        )}

        {activeTab === 'monthly' && (
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5 sm:gap-3 w-full sm:w-auto">
            {/* Employee Selector (Shown for supervisors / admins with multiple subordinates) */}
            {isSupervisor && visibleEmployees.length > 1 && (
              <div className="col-span-2 sm:col-span-1 flex items-center gap-2 min-w-0">
                <span className="text-[var(--text-muted)] uppercase tracking-wider text-[10px] font-bold shrink-0">Employee:</span>
                <div className="flex-1 min-w-0 sm:min-w-[220px]">
                  <CustomDropdown
                    options={visibleEmployees.map((emp) => ({
                      value: emp.id.toString(),
                      label: `${emp.name} (${emp.employeeId || 'No ID'})`,
                    }))}
                    value={selectedEmployeeId || user?.id?.toString() || ''}
                    onChange={(val) => setSelectedEmployeeId(val)}
                    placeholder="Select Employee..."
                  />
                </div>
              </div>
            )}

            {/* Month Selector */}
            <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
              <span className="text-[var(--text-muted)] uppercase tracking-wider text-[10px] font-bold shrink-0">Month:</span>
              <div className="flex-1 min-w-0 sm:w-36">
                <CustomDropdown
                  options={Array.from({ length: 12 }, (_, i) => i + 1).map((m) => ({
                    value: m.toString(),
                    label: new Date(2000, m - 1, 1).toLocaleString('default', { month: 'long' }),
                  }))}
                  value={selectedMonth.toString()}
                  onChange={(val) => setSelectedMonth(parseInt(val, 10))}
                  placeholder="Select Month..."
                />
              </div>
            </div>

            {/* Year Selector */}
            <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
              <span className="text-[var(--text-muted)] uppercase tracking-wider text-[10px] font-bold shrink-0">Year:</span>
              <div className="flex-1 min-w-0 sm:w-28">
                <CustomDropdown
                  options={[-2, -1, 0, 1].map((offset) => {
                    const y = new Date().getFullYear() + offset;
                    return { value: y.toString(), label: y.toString() };
                  })}
                  value={selectedYear.toString()}
                  onChange={(val) => setSelectedYear(parseInt(val, 10))}
                  placeholder="Select Year..."
                />
              </div>
            </div>
            {/* View Toggle (Calendar | List) */}
            <div className="col-span-2 sm:col-span-1 flex bg-[var(--bg-main)] border border-[var(--border-color)] p-1 rounded-xl">
              <button
                type="button"
                onClick={() => setMonthlyViewMode('calendar')}
                className={`flex-1 sm:flex-none py-1 px-2.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  monthlyViewMode === 'calendar' ? 'bg-[#4F7D32] text-white' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                Calendar
              </button>
              <button
                type="button"
                onClick={() => setMonthlyViewMode('list')}
                className={`flex-1 sm:flex-none py-1 px-2.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  monthlyViewMode === 'list' ? 'bg-[#4F7D32] text-white' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                List
              </button>
            </div>
          </div>
        )}

        {activeTab === 'summary' && (
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5 sm:gap-3 w-full sm:w-auto">
            <div className="col-span-2 sm:col-span-1 relative w-full sm:w-56">
              <input
                type="text"
                value={summarySearch}
                onChange={(e) => setSummarySearch(e.target.value)}
                placeholder="Search employee, ID or dept..."
                className="block w-full pl-9 pr-3 py-2 bg-[var(--bg-main)] border border-[var(--border-color)] rounded-xl text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[#4F7D32]/50 text-xs"
              />
              <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-2.5" />
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
              <span className="text-[var(--text-muted)] uppercase tracking-wider text-[10px] font-bold shrink-0">Month:</span>
              <div className="flex-1 min-w-0 sm:w-36">
                <CustomDropdown
                  options={Array.from({ length: 12 }, (_, i) => i + 1).map((m) => ({
                    value: m.toString(),
                    label: new Date(2000, m - 1, 1).toLocaleString('default', { month: 'long' }),
                  }))}
                  value={selectedMonth.toString()}
                  onChange={(val) => setSelectedMonth(parseInt(val, 10))}
                  placeholder="Select Month..."
                />
              </div>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
              <span className="text-[var(--text-muted)] uppercase tracking-wider text-[10px] font-bold shrink-0">Year:</span>
              <div className="flex-1 min-w-0 sm:w-28">
                <CustomDropdown
                  options={[-2, -1, 0, 1].map((offset) => {
                    const y = new Date().getFullYear() + offset;
                    return { value: y.toString(), label: y.toString() };
                  })}
                  value={selectedYear.toString()}
                  onChange={(val) => setSelectedYear(parseInt(val, 10))}
                  placeholder="Select Year..."
                />
              </div>
            </div>

            <button
              type="button"
              onClick={() => handleDownloadAttendanceRegister()}
              className="col-span-2 sm:col-span-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#4F7D32] hover:bg-[#436A2B] text-white text-xs font-bold cursor-pointer transition-colors"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              CSV
            </button>
          </div>
        )}
      </div>

      {/* Attendance Roster Table */}
      <div className="md:bg-[var(--bg-card)] md:border md:border-[var(--border-color)] md:rounded-2xl md:overflow-hidden md:shadow-xl">
        {loading && (activeTab === 'team' || activeTab === 'personal') ? (
          <div className="p-12 text-center text-[var(--text-secondary)] flex flex-col items-center gap-3 bg-[var(--bg-card)] border border-[var(--border-color)] rounded-2xl md:border-0">
            <Loader2 className="w-6 h-6 animate-spin text-[#4F7D32]" />
            <span className="text-xs font-semibold">Loading daily attendance records...</span>
          </div>
        ) : activeTab === 'team' ? (
          <>
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[900px]">
              <thead>
                <tr className="border-b border-[var(--border-color)] bg-[var(--bg-card)]/40 text-[var(--text-secondary)] text-xs font-semibold uppercase tracking-wider">
                  <th className="py-4 px-5 w-64">Team Member</th>
                  <th className="py-4 px-4 w-36">Check In</th>
                  <th className="py-4 px-4 w-36">Check Out</th>
                  <th className="py-4 px-4 w-32">Work Duration</th>
                  <th className="py-4 px-4 w-36">Status</th>
                  <th className="py-4 px-4">Location</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-xs">
                {filteredRoster.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-[var(--text-muted)] italic">
                      No team members found for the selected date.
                    </td>
                  </tr>
                ) : (
                  filteredRoster.map(({ user: member, attendance }) => (
                    <tr key={member.id} className="hover:bg-[var(--bg-card)]/30 transition-all">
                      <td className="py-3.5 px-5">
                        <div className="flex items-center gap-3">
                          <div className="relative shrink-0">
                            {member.photograph ? (
                              <img
                                src={`/api/v1/users/${member.id}/photograph`}
                                alt={member.name}
                                className="w-9 h-9 rounded-full object-cover border border-[var(--border-color)] shrink-0"
                                onError={(e) => { (e.target as HTMLElement).style.display = 'none'; }}
                              />
                            ) : (
                              <div className="w-9 h-9 rounded-full bg-[var(--bg-card)] border border-[var(--border-color)] flex items-center justify-center text-[#4F7D32] shrink-0">
                                <User className="w-5 h-5" />
                              </div>
                            )}
                            {isAdmin && (() => {
                              const status = getOnlineStatus(member.lastSeenAt);
                              return (
                                <span
                                  title={status.label}
                                  className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-[var(--bg-card)] ${
                                    status.isOnline
                                      ? 'bg-[#4F7D32]'
                                      : 'bg-slate-600'
                                  }`}
                                />
                              );
                            })()}
                          </div>
                          <div className="min-w-0">
                            <span className="font-bold text-white block truncate">{member.name}</span>
                            <div className="flex items-center gap-2 mt-0.5">
                              <span className="text-[10px] text-[var(--text-secondary)] capitalize">{member.role}</span>
                              {member.employeeId && (
                                <span className="text-[9px] font-mono text-[#4F7D32] bg-[#4F7D32]/10 px-1.5 py-0.5 rounded-md font-bold">
                                  {member.employeeId}
                                </span>
                              )}
                            </div>
                            {isAdmin && (() => {
                              const status = getOnlineStatus(member.lastSeenAt);
                              return (
                                <div className="mt-1 flex items-center gap-1.5">
                                  <span className={`text-[9px] font-medium leading-none ${status.isOnline ? 'text-[#4F7D32]' : 'text-slate-500'}`}>
                                    {status.label}
                                  </span>
                                </div>
                              );
                            })()}
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 font-mono font-semibold text-[var(--text-primary)]">
                        {attendance ? (
                          new Date(attendance.checkIn).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                        ) : (
                          <span className="text-slate-600 italic font-normal">-</span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 font-mono font-semibold text-[var(--text-primary)]">
                        {attendance?.checkOut ? (
                          new Date(attendance.checkOut).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                        ) : (
                          <span className="text-slate-600 italic font-normal">-</span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 font-mono text-[var(--text-primary)] font-semibold">
                        {attendance?.workDurationMin ? (
                          `${Math.floor(attendance.workDurationMin / 60)}h ${attendance.workDurationMin % 60}m`
                        ) : (
                          <span className="text-slate-600 font-normal">-</span>
                        )}
                      </td>

                      <td className="py-3.5 px-4">
                        {!attendance ? (
                          <span className="text-[10px] font-extrabold px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300 flex items-center gap-1.5 w-fit" title="Not Checked In Yet">
                            <AlertCircle className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" /> Pending
                          </span>
                        ) : (attendance.notes?.includes('Auto-closed') || attendance.notes?.includes('Missed') || attendance.status === 'auto_checkout') ? (
                          <span className="text-[10px] font-extrabold px-2.5 py-1 rounded-lg bg-orange-500/15 text-orange-700 dark:text-orange-400 border border-orange-500/30 flex items-center gap-1.5 w-fit" title={attendance.notes || "Auto Checkout"}>
                            <AlertCircle className="w-3.5 h-3.5 text-orange-700 dark:text-orange-400" /> {attendance.notes?.includes('Warning') && !attendance.notes?.includes('Half Day penalty') ? 'Auto Checkout (Warning)' : 'Auto Checkout (Half Day)'}
                          </span>
                        ) : attendance.status === 'half_day' ? (
                          <span className="text-[10px] font-extrabold px-2.5 py-1 rounded-lg bg-amber-500/10 text-amber-700 dark:text-amber-400 flex items-center gap-1.5 w-fit" title={attendance.notes || "Half Day"}>
                            <AlertCircle className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400" /> Half Day
                          </span>
                        ) : attendance.status === 'late' && !attendance.checkOut ? (
                          <span className="text-[10px] font-extrabold px-2.5 py-1 rounded-lg bg-yellow-500/10 text-amber-700 dark:text-yellow-400 flex items-center gap-1.5 w-fit" title="Late Check-in (Active)">
                            <span className="w-2 h-2 rounded-full bg-yellow-400 animate-pulse shrink-0" />
                            <span>Late (Active)</span>
                          </span>
                        ) : attendance.status === 'absent' ? (
                          <span className="text-[10px] font-extrabold px-2.5 py-1 rounded-lg bg-rose-500/10 text-rose-700 dark:text-rose-400 flex items-center gap-1.5 w-fit" title={attendance.notes || "Absent"}>
                            <AlertCircle className="w-3.5 h-3.5 text-rose-700 dark:text-rose-400" /> Absent
                          </span>
                        ) : attendance.checkOut ? (
                          <span className="text-[10px] font-extrabold px-2.5 py-1 rounded-lg bg-[#4F7D32]/10 text-[#4F7D32] flex items-center gap-1.5 w-fit" title="Full Day Completed">
                            <CheckCircle2 className="w-3.5 h-3.5 text-[#4F7D32]" /> Full Day
                          </span>
                        ) : (
                          <span className="text-[10px] font-extrabold px-2.5 py-1 rounded-lg bg-[#4F7D32]/10 text-[#4F7D32] flex items-center gap-1.5 w-fit" title="Currently Checked In">
                            <span className="w-2 h-2 rounded-full bg-[#4F7D32] animate-pulse shrink-0" />
                            <span>Active</span>
                          </span>
                        )}
                      </td>

                      <td
                        className="py-3.5 px-4 text-[var(--text-primary)] text-xs truncate max-w-xs font-medium"
                        title={
                          (attendance?.checkInLocation && !attendance.checkInLocation.includes('Web Portal') && !attendance.checkInLocation.includes('Web Browser Login'))
                            ? attendance.checkInLocation
                            : (member.loginLocation && !member.loginLocation.includes('Web Portal') && !member.loginLocation.includes('Web Browser Login'))
                              ? member.loginLocation
                              : '-'
                        }
                      >
                        {(attendance?.checkInLocation && !attendance.checkInLocation.includes('Web Portal') && !attendance.checkInLocation.includes('Web Browser Login'))
                          ? attendance.checkInLocation
                          : (member.loginLocation && !member.loginLocation.includes('Web Portal') && !member.loginLocation.includes('Web Browser Login'))
                            ? member.loginLocation
                            : '-'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Mobile Team Roster Cards */}
          <div className="flex flex-col gap-2.5 md:hidden">
            {filteredRoster.length === 0 ? (
              <div className="p-8 text-center text-xs text-[var(--text-muted)] italic bg-[var(--bg-card)] border border-[var(--border-color)] rounded-xl">
                No team members found for the selected date.
              </div>
            ) : (
              filteredRoster.map(({ user: member, attendance }) => {
                const locText = (attendance?.checkInLocation && !attendance.checkInLocation.includes('Web Portal') && !attendance.checkInLocation.includes('Web Browser Login'))
                  ? attendance.checkInLocation
                  : (member.loginLocation && !member.loginLocation.includes('Web Portal') && !member.loginLocation.includes('Web Browser Login'))
                    ? member.loginLocation
                    : null;

                return (
                  <div key={member.id} className="p-3.5 bg-[var(--bg-card)] border border-[var(--border-color)] rounded-xl space-y-2.5 shadow-sm">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="relative shrink-0">
                          {member.photograph ? (
                            <img
                              src={`/api/v1/users/${member.id}/photograph`}
                              alt={member.name}
                              className="w-9 h-9 rounded-full object-cover border border-[var(--border-color)]"
                              onError={(e) => { (e.target as HTMLElement).style.display = 'none'; }}
                            />
                          ) : (
                            <div className="w-9 h-9 rounded-full bg-[var(--bg-main)] border border-[var(--border-color)] flex items-center justify-center text-[#4F7D32]">
                              <User className="w-4 h-4" />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0">
                          <span className="font-bold text-[var(--text-primary)] text-sm block truncate">{member.name}</span>
                          <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                            <span className="text-[10px] text-[var(--text-secondary)] capitalize">{member.role}</span>
                            {member.employeeId && (
                              <span className="text-[9px] font-mono text-[#4F7D32] bg-[#4F7D32]/10 px-1.5 py-0.5 rounded font-bold">
                                {member.employeeId}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="shrink-0">
                        {!attendance ? (
                          <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300">Pending</span>
                        ) : (attendance.notes?.includes('Auto-closed') || attendance.notes?.includes('Missed') || attendance.status === 'auto_checkout') ? (
                          <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-md bg-orange-500/15 text-orange-600 dark:text-orange-400">Auto Checkout</span>
                        ) : attendance.status === 'half_day' ? (
                          <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-600 dark:text-amber-400">Half Day</span>
                        ) : attendance.status === 'late' && !attendance.checkOut ? (
                          <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-md bg-yellow-500/15 text-amber-700 dark:text-yellow-400">Late (Active)</span>
                        ) : attendance.status === 'absent' ? (
                          <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-md bg-rose-500/15 text-rose-600 dark:text-rose-400">Absent</span>
                        ) : attendance.checkOut ? (
                          <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-md bg-[#4F7D32]/15 text-[#4F7D32]">Full Day</span>
                        ) : (
                          <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-md bg-[#4F7D32]/15 text-[#4F7D32]">Active</span>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[var(--border-color)]/50 text-xs">
                      <div>
                        <span className="text-[9px] uppercase text-[var(--text-muted)] font-bold block">Check In</span>
                        <span className="font-mono font-semibold text-[var(--text-primary)]">
                          {attendance ? new Date(attendance.checkIn).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '-'}
                        </span>
                      </div>
                      <div>
                        <span className="text-[9px] uppercase text-[var(--text-muted)] font-bold block">Check Out</span>
                        <span className="font-mono font-semibold text-[var(--text-primary)]">
                          {attendance?.checkOut ? new Date(attendance.checkOut).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '-'}
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="text-[9px] uppercase text-[var(--text-muted)] font-bold block">Duration</span>
                        <span className="font-mono font-semibold text-[#4F7D32]">
                          {attendance?.workDurationMin ? `${Math.floor(attendance.workDurationMin / 60)}h ${attendance.workDurationMin % 60}m` : '-'}
                        </span>
                      </div>
                    </div>

                    {locText && (
                      <p className="text-[11px] text-[var(--text-secondary)] truncate pt-1 border-t border-[var(--border-color)]/30">
                        📍 {locText}
                      </p>
                    )}
                  </div>
                );
              })
            )}
          </div>
          </>
        ) : activeTab === 'personal' ? (
          <>
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[700px]">
              <thead>
                <tr className="border-b border-[var(--border-color)] bg-[var(--bg-card)]/40 text-[var(--text-secondary)] text-xs font-semibold uppercase tracking-wider">
                  <th className="py-4 px-5 w-36">Date</th>
                  <th className="py-4 px-4 w-36">Check In</th>
                  <th className="py-4 px-4 w-36">Check Out</th>
                  <th className="py-4 px-4 w-32">Work Hours</th>
                  <th className="py-4 px-4 w-36">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-xs font-mono">
                {records.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-12 text-center text-[var(--text-muted)] italic font-sans">
                      No personal attendance records found for this date.
                    </td>
                  </tr>
                ) : (
                  records.map((att) => (
                    <tr key={att.id} className="hover:bg-[var(--bg-card)]/30 transition-all">
                      <td className="py-3.5 px-5 font-bold text-white">{att.date.split('T')[0]}</td>
                      <td className="py-3.5 px-4 text-[var(--text-primary)]">
                        {new Date(att.checkIn).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </td>
                      <td className="py-3.5 px-4 text-[var(--text-primary)]">
                        {att.checkOut ? new Date(att.checkOut).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '-'}
                      </td>
                      <td className="py-3.5 px-4 text-emerald-500 font-bold">
                        {att.workDurationMin ? `${Math.floor(att.workDurationMin / 60)}h ${att.workDurationMin % 60}m` : '-'}
                      </td>
                      <td className="py-3.5 px-4 font-sans">
                        <span className="text-[10px] font-extrabold px-2.5 py-1 rounded-lg bg-emerald-500/10 text-emerald-400 capitalize">
                          {att.status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Mobile Personal Log Cards */}
          <div className="flex flex-col gap-2.5 md:hidden">
            {records.length === 0 ? (
              <div className="p-8 text-center text-xs text-[var(--text-muted)] italic bg-[var(--bg-card)] border border-[var(--border-color)] rounded-xl">
                No personal attendance records found for this date.
              </div>
            ) : (
              records.map((att) => (
                <div key={att.id} className="p-3.5 bg-[var(--bg-card)] border border-[var(--border-color)] rounded-xl space-y-2 shadow-sm">
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-bold text-xs text-[var(--text-primary)]">{att.date.split('T')[0]}</span>
                    <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-md bg-emerald-500/15 text-[#4F7D32] capitalize">
                      {att.status}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[var(--border-color)]/50 text-xs font-mono">
                    <div>
                      <span className="text-[9px] uppercase text-[var(--text-muted)] font-sans font-bold block">In</span>
                      <span className="text-[var(--text-primary)]">{new Date(att.checkIn).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                    </div>
                    <div>
                      <span className="text-[9px] uppercase text-[var(--text-muted)] font-sans font-bold block">Out</span>
                      <span className="text-[var(--text-primary)]">{att.checkOut ? new Date(att.checkOut).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '-'}</span>
                    </div>
                    <div className="text-right">
                      <span className="text-[9px] uppercase text-[var(--text-muted)] font-sans font-bold block">Hours</span>
                      <span className="text-[#4F7D32] font-bold">{att.workDurationMin ? `${Math.floor(att.workDurationMin / 60)}h ${att.workDurationMin % 60}m` : '-'}</span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
          </>
        ) : activeTab === 'monthly' ? (
          <div className="space-y-4 sm:space-y-6 bg-[var(--bg-card)] border border-[var(--border-color)] rounded-2xl md:border-0">
            {/* Monthly Stats Summary Cards - 6 Separate Clear Metric Blocks */}
            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-2.5 sm:gap-3.5 p-3 sm:p-5 bg-[var(--bg-card)]/20 border-b border-[var(--border-color)]">
              {/* 1. Effective Attendance */}
              <div className="p-3.5 bg-[var(--bg-card)]/60 border border-[#4F7D32]/35 dark:border-[#4F7D32]/45 rounded-xl flex items-center justify-between shadow-xs">
                <div>
                  <span className="text-[10px] text-[var(--text-secondary)] uppercase tracking-wider font-semibold block">Effective Attendance</span>
                  <span className="text-lg font-extrabold text-[#4F7D32] mt-0.5 block font-mono">
                    {effectiveAttendance} <span className="text-xs text-[var(--text-muted)] font-sans font-normal">/ {monthlyDays.length} days</span>
                  </span>
                  <span className="text-[10px] text-[var(--text-muted)] block mt-0.5 font-medium">
                    +{paidOffDays} Paid Off{paidOffDays === 1 ? '' : 's'}{sandwichedOffDays > 0 ? ` • ${sandwichedOffDays} Sandwich` : ''}
                  </span>
                </div>
                <div className="flex items-center justify-center text-[#4F7D32] shrink-0">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
              </div>

              {/* 2. Full Days */}
              <div className="p-3.5 bg-[var(--bg-card)]/60 border border-[#4F7D32]/35 dark:border-[#4F7D32]/45 rounded-xl flex items-center justify-between shadow-xs">
                <div>
                  <span className="text-[10px] text-[var(--text-secondary)] uppercase tracking-wider font-semibold block">Full Days</span>
                  <span className="text-lg font-extrabold text-emerald-400 mt-0.5 block font-mono">
                    {fullDaysCount} <span className="text-xs text-[var(--text-muted)] font-sans font-normal">days</span>
                  </span>
                  <span className="text-[10px] text-[var(--text-muted)] block mt-0.5 font-medium">Completed (≥ 9h)</span>
                </div>
                <div className="flex items-center justify-center text-emerald-400 shrink-0">
                  <UserCheck className="w-5 h-5" />
                </div>
              </div>

              {/* 3. Half Days */}
              <div className="p-3.5 bg-[var(--bg-card)]/60 border border-[#4F7D32]/35 dark:border-[#4F7D32]/45 rounded-xl flex items-center justify-between shadow-xs">
                <div>
                  <span className="text-[10px] text-[var(--text-secondary)] uppercase tracking-wider font-semibold block">Half Days</span>
                  <span className="text-lg font-extrabold text-amber-400 mt-0.5 block font-mono">
                    {halfDaysCount} <span className="text-xs text-[var(--text-muted)] font-sans font-normal">days</span>
                  </span>
                  <span className="text-[10px] text-[var(--text-muted)] block mt-0.5 font-medium">= {(halfDaysCount * 0.5).toFixed(1)} days count</span>
                </div>
                <div className="flex items-center justify-center text-amber-400 shrink-0">
                  <Clock className="w-5 h-5" />
                </div>
              </div>

              {/* 4. Late Marks */}
              <div className="p-3.5 bg-[var(--bg-card)]/60 border border-[#4F7D32]/35 dark:border-[#4F7D32]/45 rounded-xl flex items-center justify-between shadow-xs">
                <div>
                  <span className="text-[10px] text-[var(--text-secondary)] uppercase tracking-wider font-semibold block">Late Marks</span>
                  <span className="text-lg font-extrabold text-yellow-400 mt-0.5 block font-mono">
                    {lateMarksCount} <span className="text-xs text-[var(--text-muted)] font-sans font-normal">times</span>
                  </span>
                  <span className="text-[10px] text-[var(--text-muted)] block mt-0.5 font-medium">
                    {lateDeduction > 0 ? `-${lateDeduction} day cut (3 late rule)` : `${lateMarksCount % 3}/3 towards cut`}
                  </span>
                </div>
                <div className="flex items-center justify-center text-yellow-400 shrink-0">
                  <AlertCircle className="w-5 h-5" />
                </div>
              </div>

              {/* 5. Absent Days */}
              <div className="p-3.5 bg-[var(--bg-card)]/60 border border-[#4F7D32]/35 dark:border-[#4F7D32]/45 rounded-xl flex items-center justify-between shadow-xs">
                <div>
                  <span className="text-[10px] text-[var(--text-secondary)] uppercase tracking-wider font-semibold block">Absent Days</span>
                  <span className="text-lg font-extrabold text-rose-400 mt-0.5 block font-mono">
                    {totalAbsentDays} <span className="text-xs text-[var(--text-muted)] font-sans font-normal">days</span>
                  </span>
                  <span className="text-[10px] text-[var(--text-muted)] block mt-0.5 font-medium">Unattended days</span>
                </div>
                <div className="flex items-center justify-center text-rose-400 shrink-0">
                  <AlertCircle className="w-5 h-5" />
                </div>
              </div>

              {/* 6. Total Work Hours */}
              <div className="p-3.5 bg-[var(--bg-card)]/60 border border-[#4F7D32]/35 dark:border-[#4F7D32]/45 rounded-xl flex items-center justify-between shadow-xs">
                <div>
                  <span className="text-[10px] text-[var(--text-secondary)] uppercase tracking-wider font-semibold block">Total Hours</span>
                  <span className="text-lg font-extrabold text-sky-400 mt-0.5 block font-mono">
                    {totalWorkHoursStr}
                  </span>
                  <span className="text-[10px] text-[var(--text-muted)] block mt-0.5 font-medium">Avg: {avgWorkHoursStr} / shift</span>
                </div>
                <div className="flex items-center justify-center text-sky-400 shrink-0">
                  <Clock className="w-5 h-5" />
                </div>
              </div>
            </div>

            {/* Monthly Calendar Grid or Tabular List */}
            {monthlyLoading ? (
              <div className="p-12 text-center text-[var(--text-secondary)] flex flex-col items-center gap-3">
                <Loader2 className="w-6 h-6 animate-spin text-[#4F7D32]" />
                <span className="text-xs font-semibold">Loading monthly logs...</span>
              </div>
            ) : monthlyViewMode === 'calendar' ? (
              <div className="p-5 space-y-4">
                {/* Compact Legend */}
                <div className="flex flex-wrap items-center gap-4 text-[11px] font-semibold text-slate-700 dark:text-[var(--text-secondary)]">
                  <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-[#CBE5BC] border border-[#4F7D32] dark:bg-[#4F7D32]/35 dark:border-[#6EA846] inline-block" /> Present (P)</span>
                  <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-amber-200 border border-amber-500 dark:bg-amber-500/25 dark:border-amber-500/50 inline-block" /> Half Day (HD)</span>
                  <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-rose-200 border border-rose-500 dark:bg-rose-500/25 dark:border-rose-500/50 inline-block" /> Absent (A)</span>
                  <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-orange-200 border border-orange-500 dark:bg-orange-500/25 dark:border-orange-500/50 inline-block" /> Sandwich A(S)</span>
                  <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-slate-200 border border-slate-400 dark:bg-slate-500/25 dark:border-slate-500/40 inline-block" /> Weekly Off (WO)</span>
                  <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-indigo-200 border border-indigo-500 dark:bg-indigo-500/25 dark:border-indigo-500/50 inline-block" /> Holiday (H)</span>
                </div>

                {/* 7-Column Calendar Grid (Mon - Sun) */}
                <div className="overflow-x-auto">
                  <div className="min-w-[700px]">
                    <div className="grid grid-cols-7 gap-2 mb-2">
                      {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
                        <div key={d} className="text-center text-[10px] font-bold uppercase tracking-wider text-slate-600 dark:text-[var(--text-muted)] py-1">
                          {d}
                        </div>
                      ))}
                    </div>

                    <div className="grid grid-cols-7 gap-2">
                      {Array.from({ length: monthlyDays.length > 0 ? (monthlyDays[0].getUTCDay() + 6) % 7 : 0 }).map((_, emptyIdx) => (
                        <div key={`empty-${emptyIdx}`} className="min-h-[84px] rounded-xl bg-slate-100/60 dark:bg-[var(--bg-main)]/20 border border-transparent" />
                      ))}

                      {monthlyDays.map((dayDate, dayIdx) => {
                        const dayStr = dayDate.toISOString().split('T')[0];
                        const dayNum = dayDate.getUTCDate();
                        const record = recordsByDate.get(dayStr);
                        const dayKind = dayStatusList[dayIdx]?.kind || '-';
                        const holidayObj = holidays.find(h => h.date.split('T')[0] === dayStr);
                        const isToday = dayStr === todayDateStr;
                        const isFuture = dayStr > todayDateStr;
                        const isSelected = selectedCalendarDay === dayStr;

                        let cellStyle = 'bg-slate-100 border-slate-300 dark:bg-[var(--bg-main)]/40 dark:border-[var(--border-color)]';
                        let codeLabel = '-';
                        let codeClass = 'text-slate-600 dark:text-[var(--text-muted)]';
                        let todayRingClass = 'ring-2 ring-slate-700 dark:ring-slate-300';

                        if (dayKind === 'A(S)') {
                          cellStyle = 'bg-orange-100 border-orange-400 dark:bg-orange-500/10 dark:border-orange-500/30';
                          codeLabel = 'A(S)';
                          codeClass = 'text-orange-800 dark:text-orange-400';
                          todayRingClass = 'ring-2 ring-orange-700 dark:ring-orange-400';
                        } else if (dayKind === 'MON') {
                          cellStyle = 'bg-slate-200 border-slate-400 dark:bg-slate-500/10 dark:border-slate-500/20';
                          codeLabel = 'WO';
                          codeClass = 'text-slate-800 dark:text-slate-400';
                          todayRingClass = 'ring-2 ring-slate-700 dark:ring-slate-300';
                        } else if (dayKind === 'H') {
                          cellStyle = 'bg-indigo-100 border-indigo-400 dark:bg-indigo-500/10 dark:border-indigo-500/25';
                          codeLabel = 'H';
                          codeClass = 'text-indigo-800 dark:text-indigo-400';
                          todayRingClass = 'ring-2 ring-indigo-700 dark:ring-indigo-400';
                        } else if (isFuture && !record) {
                          cellStyle = 'bg-slate-100 border-slate-300 dark:bg-[var(--bg-main)]/30 dark:border-[var(--border-color)] opacity-85 dark:opacity-60';
                          codeLabel = '-';
                          codeClass = 'text-slate-500 dark:text-[var(--text-muted)]';
                          todayRingClass = 'ring-2 ring-slate-600 dark:ring-slate-400';
                        } else if (record) {
                          if (isHalfDayRecord(record)) {
                            cellStyle = 'bg-amber-100 border-amber-400 dark:bg-amber-500/10 dark:border-amber-500/25';
                            codeLabel = 'HD';
                            codeClass = 'text-amber-800 dark:text-amber-400';
                            todayRingClass = 'ring-2 ring-amber-700 dark:ring-amber-400';
                          } else if (record.status === 'absent' || record.status === 'leave') {
                            cellStyle = 'bg-rose-100 border-rose-400 dark:bg-rose-500/10 dark:border-rose-500/25';
                            codeLabel = record.status === 'leave' ? 'L' : 'A';
                            codeClass = 'text-rose-800 dark:text-rose-400';
                            todayRingClass = 'ring-2 ring-rose-700 dark:ring-rose-400';
                          } else if (record.status === 'checked_in') {
                            cellStyle = 'bg-[#E6F2DF] border-[#4F7D32] dark:bg-[#4F7D32]/20 dark:border-[#4F7D32]/60';
                            codeLabel = 'Active';
                            codeClass = 'text-[#2E5218] dark:text-[#86CE5A]';
                            todayRingClass = 'ring-2 ring-[#2E5218] dark:ring-[#86CE5A]';
                          } else {
                            const isLate = record.status === 'late' || (record.notes && (record.notes.includes('between 10:06 AM - 10:15 AM') || record.notes.includes('Late check-in')));
                            cellStyle = 'bg-[#E6F2DF] border-[#4F7D32] dark:bg-[#4F7D32]/20 dark:border-[#4F7D32]/55';
                            codeLabel = isLate ? 'P (L)' : 'P';
                            codeClass = 'text-[#2E5218] dark:text-[#86CE5A]';
                            todayRingClass = 'ring-2 ring-[#2E5218] dark:ring-[#86CE5A]';
                          }
                        } else if (!isFuture) {
                          cellStyle = 'bg-rose-100 border-rose-400 dark:bg-rose-500/10 dark:border-rose-500/25';
                          codeLabel = 'A';
                          codeClass = 'text-rose-800 dark:text-rose-400';
                          todayRingClass = 'ring-2 ring-rose-700 dark:ring-rose-400';
                        }

                        const hrsStr = record?.workDurationMin
                          ? `${Math.floor(record.workDurationMin / 60)}h ${record.workDurationMin % 60}m`
                          : null;

                        return (
                          <button
                            key={dayStr}
                            type="button"
                            onClick={() => setSelectedCalendarDay(isSelected ? null : dayStr)}
                            className={`min-h-[84px] p-2.5 rounded-xl border text-left flex flex-col justify-between transition-colors cursor-pointer hover:border-[#4F7D32]/60 ${cellStyle} ${
                              isToday ? todayRingClass : ''
                            } ${isSelected ? 'ring-2 ring-black dark:ring-white' : ''}`}
                          >
                            <div className="flex items-center justify-between w-full">
                              <span className={`text-[13px] font-bold font-sans tabular-nums ${isToday ? 'text-[#4F7D32]' : 'text-slate-900 dark:text-[var(--text-primary)]'}`}>
                                {dayNum}
                              </span>
                              <span className={`text-[10px] font-extrabold uppercase tracking-wide ${codeClass}`}>
                                {codeLabel}
                              </span>
                            </div>

                            <div className="mt-2 space-y-0.5">
                              {holidayObj ? (
                                <span className="text-[10px] text-indigo-700 dark:text-indigo-300 font-semibold block truncate" title={holidayObj.name}>
                                  {holidayObj.name}
                                </span>
                              ) : hrsStr ? (
                                <>
                                  <span className="text-xs font-sans tabular-nums font-bold text-slate-900 dark:text-[var(--text-primary)] block">{hrsStr}</span>
                                  <span className="text-[10px] font-sans tabular-nums font-medium text-slate-600 dark:text-[var(--text-muted)] block truncate">
                                    {new Date(record!.checkIn).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                    {record!.checkOut ? ` - ${new Date(record!.checkOut).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : ''}
                                  </span>
                                </>
                              ) : dayKind === 'A(S)' ? (
                                <span className="text-[10px] text-orange-700 dark:text-orange-400 font-semibold block">Sandwich</span>
                              ) : dayKind === 'MON' ? (
                                <span className="text-[10px] text-slate-600 dark:text-[var(--text-muted)] font-medium block">Monday Off</span>
                              ) : null}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Selected Date Detail Strip */}
                {selectedCalendarDay && (() => {
                  const selDate = monthlyDays.find(d => d.toISOString().split('T')[0] === selectedCalendarDay);
                  const selIdx = monthlyDays.findIndex(d => d.toISOString().split('T')[0] === selectedCalendarDay);
                  const selRec = recordsByDate.get(selectedCalendarDay);
                  const isWeekend = selDate ? selDate.getUTCDay() === 1 : false;
                  const isFuture = selectedCalendarDay > todayDateStr;
                  const selKind = selIdx >= 0 ? dayStatusList[selIdx]?.kind : undefined;

                  return (
                    <div className="p-4 rounded-xl bg-[var(--bg-card)] border border-slate-300 dark:border-slate-700/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span className="font-bold text-[var(--text-primary)]">
                            {selDate?.toLocaleDateString('default', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' })}
                          </span>
                          {renderStatusBadge(selRec, isFuture, isWeekend, selectedCalendarDay)}
                          {selKind === 'A(S)' && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-orange-500/15 text-orange-500">Sandwich Penalty</span>
                          )}
                        </div>
                        {selRec ? (
                          <div className="text-[11px] text-[var(--text-secondary)] flex flex-wrap gap-x-4 gap-y-1 font-mono">
                            <span>In: {new Date(selRec.checkIn).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                            <span>Out: {selRec.checkOut ? new Date(selRec.checkOut).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '-'}</span>
                            {selRec.workDurationMin && <span>Hours: {Math.floor(selRec.workDurationMin / 60)}h {selRec.workDurationMin % 60}m</span>}
                            {selRec.checkInLocation && <span className="font-sans">Loc: {selRec.checkInLocation}</span>}
                          </div>
                        ) : (
                          <p className="text-[11px] text-[var(--text-muted)]">No check-in record for this date.</p>
                        )}
                        {selRec?.notes && (
                          <p className="text-[11px] text-[var(--text-muted)] italic">{selRec.notes}</p>
                        )}
                      </div>

                      {user?.role === 'admin' && (
                        <button
                          type="button"
                          onClick={() => {
                            setOverrideUserId(parseInt(selectedEmployeeId, 10));
                            setOverrideDate(selectedCalendarDay);
                            setOverrideStatus(selRec ? selRec.status : 'absent');
                            setShowOverrideModal(true);
                          }}
                          className="px-3 py-1.5 rounded-lg bg-[#4F7D32] hover:bg-[#436A2B] text-white text-xs font-bold cursor-pointer shrink-0 self-start sm:self-center"
                        >
                          Override Status
                        </button>
                      )}
                    </div>
                  );
                })()}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[950px]">
                  <thead>
                    <tr className="border-b border-[var(--border-color)] bg-[var(--bg-card)]/40 text-[var(--text-secondary)] text-xs font-semibold uppercase tracking-wider">
                      <th className="py-3 px-5 w-48">Date & Day</th>
                      <th className="py-3 px-4 w-44">Status</th>
                      <th className="py-3 px-4 w-32">Check In</th>
                      <th className="py-3 px-4 w-32">Check Out</th>
                      <th className="py-3 px-4 w-32">Hours Worked</th>
                      <th className="py-3 px-4">Locations & Remarks</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 text-xs font-medium text-[var(--text-primary)]">
                    {monthlyDays.map((dayDate) => {
                      const dayStr = dayDate.toISOString().split('T')[0];
                      const record = monthlyRecords.find(r => r.date.split('T')[0] === dayStr);
                      const isWeekend = dayDate.getUTCDay() === 1; // Monday Weekly Off only
                      
                      const todayDateStr = new Date().toISOString().split('T')[0];
                      const isFuture = dayStr > todayDateStr;
                      const isToday = dayStr === todayDateStr;

                      // Display formatted date
                      const dateDisplay = dayDate.toLocaleDateString('default', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' });
                      const weekdayDisplay = dayDate.toLocaleDateString('default', { weekday: 'short', timeZone: 'UTC' });

                      return (
                        <tr key={dayStr} className={`hover:bg-[var(--bg-card)]/30 transition-all ${isToday ? 'bg-[#4F7D32]/[0.06]' : ''}`}>
                          <td className="py-3 px-5 font-sans">
                            <span className="font-bold text-[var(--text-primary)] block">{dateDisplay}</span>
                            <span className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold">{weekdayDisplay}</span>
                          </td>
                          <td className="py-3 px-4 font-sans">
                            {user?.role === 'admin' ? (
                              <button
                                type="button"
                                onClick={() => {
                                  setOverrideUserId(parseInt(selectedEmployeeId, 10));
                                  setOverrideDate(dayStr);
                                  setOverrideStatus(record ? record.status : 'absent');
                                  setShowOverrideModal(true);
                                }}
                                className="hover:opacity-80 transition-all text-left block focus:outline-none cursor-pointer border border-transparent"
                              >
                                {renderStatusBadge(record, isFuture, isWeekend, dayStr)}
                              </button>
                            ) : (
                              renderStatusBadge(record, isFuture, isWeekend, dayStr)
                            )}
                          </td>
                          <td className="py-3 px-4 text-[var(--text-primary)] font-mono font-medium">
                            {record ? (
                              new Date(record.checkIn).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                            ) : (
                              <span className="text-slate-400 dark:text-slate-500 font-normal">-</span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-[var(--text-primary)] font-mono font-medium">
                            {record && record.checkOut ? (
                              new Date(record.checkOut).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                            ) : (
                              <span className="text-slate-400 dark:text-slate-500 font-normal">-</span>
                            )}
                          </td>
                          <td className="py-3 px-4 font-mono font-bold">
                            {record && record.workDurationMin ? (
                              <span className={record.workDurationMin >= 540 ? "text-[#4F7D32]" : "text-amber-700 dark:text-amber-400"}>
                                {Math.floor(record.workDurationMin / 60)}h {record.workDurationMin % 60}m
                              </span>
                            ) : isToday && record && !record.checkOut ? (
                              <span className="text-[#4F7D32] font-semibold flex items-center gap-1.5">
                                <span className="w-1.5 h-1.5 rounded-full bg-[#4F7D32] animate-pulse shrink-0" />
                                <span>Active...</span>
                              </span>
                            ) : (
                              <span className="text-slate-400 dark:text-slate-500 font-normal">-</span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-[var(--text-secondary)] text-xs font-sans min-w-[280px] max-w-lg break-words whitespace-normal" title={record?.checkInLocation || ''}>
                            {record ? (
                              <div className="flex flex-col gap-1">
                                {record.checkInLocation && (
                                  <span className="text-[var(--text-primary)] font-medium break-words">
                                    <span className="text-slate-500 dark:text-slate-400 font-bold text-[9px] uppercase tracking-wide mr-1">In Loc:</span>
                                    {record.checkInLocation.includes('@') ? record.checkInLocation.split('@')[0] : record.checkInLocation.replace('Web Portal check-in at ', '')}
                                  </span>
                                )}
                                {record.notes && (
                                  <span className={record.notes.includes('Auto-closed') || record.notes.includes('Missed') ? "text-amber-700 dark:text-amber-300 italic text-[11px] font-medium break-words leading-relaxed" : "text-[#4F7D32] dark:text-[#7bb05c] italic text-[11px] font-medium break-words leading-relaxed"}>
                                    &ldquo;{record.notes}&rdquo;
                                  </span>
                                )}
                              </div>
                            ) : (
                              <span className="text-slate-400 dark:text-slate-500">-</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ) : null}

        {activeTab === 'summary' && (
          <div className="overflow-x-auto">
            {summaryLoading ? (
              <div className="p-12 text-center text-[var(--text-secondary)] flex flex-col items-center gap-3 bg-[var(--bg-card)] border border-[var(--border-color)] rounded-2xl md:border-0">
                <Loader2 className="w-6 h-6 animate-spin text-[#4F7D32]" />
                <span className="text-xs font-semibold">Loading all staff attendance summary...</span>
              </div>
            ) : (
              <>
              <table className="hidden md:table w-full text-left border-collapse min-w-[900px]">
                <thead>
                  <tr className="border-b border-[var(--border-color)] bg-[var(--bg-card)]/40 text-slate-700 dark:text-[var(--text-secondary)] text-[11px] font-bold uppercase tracking-wider">
                    <th className="py-3.5 px-5">Employee</th>
                    <th className="py-3.5 px-3 text-center">Full (P)</th>
                    <th className="py-3.5 px-3 text-center">Half (HD)</th>
                    <th className="py-3.5 px-3 text-center">Late (Cut)</th>
                    <th className="py-3.5 px-3 text-center">Absent (A)</th>
                    <th className="py-3.5 px-3 text-center">Sandwich</th>
                    <th className="py-3.5 px-3 text-center">Paid Offs</th>
                    <th className="py-3.5 px-5 text-right">Payable Days</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800/60 text-xs font-medium text-[var(--text-primary)]">
                  {summaryRows
                    .filter((r) => {
                      const q = summarySearch.trim().toLowerCase();
                      if (!q) return true;
                      return (
                        r.name?.toLowerCase().includes(q) ||
                        r.employeeId?.toLowerCase().includes(q) ||
                        r.department?.toLowerCase().includes(q)
                      );
                    })
                    .map((row) => (
                      <tr
                        key={row.userId}
                        className="hover:bg-slate-100/70 dark:hover:bg-[var(--bg-card)]/40 transition-colors"
                      >
                        <td className="py-3 px-5">
                          <span className="font-bold text-slate-900 dark:text-[var(--text-primary)] block">{row.name}</span>
                          <span className="text-[11px] text-slate-600 dark:text-[var(--text-muted)]">
                            {row.employeeId} • {row.department}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-center font-sans tabular-nums font-bold text-[#2E5218] dark:text-[#86CE5A]">
                          {row.presentDays}
                        </td>
                        <td className="py-3 px-3 text-center font-sans tabular-nums font-bold text-amber-700 dark:text-amber-400">
                          {row.halfDays}
                        </td>
                        <td className="py-3 px-3 text-center font-sans tabular-nums text-slate-700 dark:text-[var(--text-secondary)]">
                          {row.lateDays} {row.lateDeduction > 0 ? <span className="text-rose-600 dark:text-rose-400 font-bold">(-{row.lateDeduction})</span> : ''}
                        </td>
                        <td className="py-3 px-3 text-center font-sans tabular-nums font-bold text-rose-700 dark:text-rose-400">
                          {row.absentDays}
                        </td>
                        <td className="py-3 px-3 text-center font-sans tabular-nums font-semibold text-orange-700 dark:text-orange-400">
                          {row.sandwichDays || 0}
                        </td>
                        <td className="py-3 px-3 text-center font-sans tabular-nums font-semibold text-slate-700 dark:text-[var(--text-secondary)]">
                          +{row.paidHolidayDays || 0}
                        </td>
                        <td className="py-3 px-5 text-right font-sans tabular-nums">
                          <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-[#E6F2DF] border border-[#4F7D32]/50 text-[#2E5218] dark:bg-[#4F7D32]/20 dark:border-[#4F7D32]/55 dark:text-[#86CE5A] font-extrabold text-xs">
                            {row.totalPayableDays} / {summaryDaysInMonth}
                          </span>
                        </td>
                      </tr>
                    ))}
                  {summaryRows.length === 0 && (
                    <tr>
                      <td colSpan={8} className="py-10 text-center text-xs text-[var(--text-muted)]">
                        No attendance records found for this month.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>

              {/* Mobile All Staff Summary Cards */}
              <div className="flex flex-col gap-2.5 md:hidden">
                {summaryRows
                  .filter((r) => {
                    const q = summarySearch.trim().toLowerCase();
                    if (!q) return true;
                    return (
                      r.name?.toLowerCase().includes(q) ||
                      r.employeeId?.toLowerCase().includes(q) ||
                      r.department?.toLowerCase().includes(q)
                    );
                  })
                  .map((row) => (
                    <div key={row.userId} className="p-3.5 bg-[var(--bg-card)] border border-[var(--border-color)] rounded-xl space-y-2.5 shadow-sm">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <span className="font-bold text-[var(--text-primary)] text-sm block truncate">{row.name}</span>
                          <span className="text-[11px] text-[var(--text-secondary)] block truncate">
                            {row.employeeId} • {row.department}
                          </span>
                        </div>
                        <span className="inline-flex items-center px-2 py-0.5 rounded-lg bg-[#E6F2DF] border border-[#4F7D32]/50 text-[#2E5218] dark:bg-[#4F7D32]/20 dark:text-[#86CE5A] font-extrabold text-[11px] shrink-0">
                          {row.totalPayableDays} / {summaryDaysInMonth}
                        </span>
                      </div>
                      <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[var(--border-color)]/50 text-[11px]">
                        <div><span className="text-[var(--text-muted)]">Full:</span> <strong className="text-[#4F7D32]">{row.presentDays}</strong></div>
                        <div><span className="text-[var(--text-muted)]">Half:</span> <strong className="text-amber-600 dark:text-amber-400">{row.halfDays}</strong></div>
                        <div><span className="text-[var(--text-muted)]">Late:</span> <strong>{row.lateDays}{row.lateDeduction > 0 ? ` (-${row.lateDeduction})` : ''}</strong></div>
                        <div><span className="text-[var(--text-muted)]">Absent:</span> <strong className="text-rose-600 dark:text-rose-400">{row.absentDays}</strong></div>
                        <div><span className="text-[var(--text-muted)]">Sandwich:</span> <strong className="text-orange-600 dark:text-orange-400">{row.sandwichDays || 0}</strong></div>
                        <div><span className="text-[var(--text-muted)]">Paid Off:</span> <strong>+{row.paidHolidayDays || 0}</strong></div>
                      </div>
                    </div>
                  ))}
                {summaryRows.length === 0 && (
                  <div className="p-8 text-center text-xs text-[var(--text-muted)] bg-[var(--bg-card)] border border-[var(--border-color)] rounded-xl">
                    No attendance records found for this month.
                  </div>
                )}
              </div>
              </>
            )}
          </div>
        )}
      </div>

      {/* Manage Holidays Modal */}
      {isMounted && showHolidayModal && createPortal(
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md overflow-y-auto animate-fade-in font-sans">
          <div className="w-full max-w-2xl bg-[var(--bg-card)] border border-[var(--border-color)] rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh] animate-fade-in-up">
            <div className="p-5 border-b border-[var(--border-color)] bg-[var(--bg-card)]/20 flex justify-between items-center">
              <div className="flex items-center gap-2">
                <Calendar className="w-5 h-5 text-emerald-500" />
                <h3 className="text-sm font-bold uppercase tracking-wider text-white">Manage Gazetted Holidays</h3>
              </div>
              <button type="button" onClick={() => setShowHolidayModal(false)} className="text-[var(--text-secondary)] hover:text-white cursor-pointer border border-transparent">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto flex-1 space-y-6">
              {/* Form to define holiday */}
              <form onSubmit={handleCreateHoliday} className="bg-[var(--bg-card)]/40 p-4 border border-[var(--border-color)] rounded-xl grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-1">Holiday Name *</label>
                  <input
                    type="text"
                    required
                    value={newHolidayName}
                    onChange={(e) => setNewHolidayName(e.target.value)}
                    placeholder="e.g. Independence Day, Diwali"
                    className="block w-full px-3 py-2 bg-[var(--bg-main)] border border-[var(--border-color)] rounded-lg text-white text-xs focus:ring-[#4F7D32] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-1">Date *</label>
                  <div className="flex gap-2">
                    <input
                      type="date"
                      required
                      value={newHolidayDate}
                      onChange={(e) => setNewHolidayDate(e.target.value)}
                      className="block flex-1 px-3 py-2 bg-[var(--bg-main)] border border-[var(--border-color)] rounded-lg text-white text-xs focus:ring-[#4F7D32] focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="py-2 px-4 bg-[#4F7D32] hover:bg-[#436A2B] text-white rounded-lg font-bold text-xs shadow-md transition-all cursor-pointer shrink-0 border border-transparent"
                    >
                      Add
                    </button>
                  </div>
                </div>
              </form>

              {/* Holiday List */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold text-white uppercase tracking-wider">Defined Gazetted Holidays</h4>
                <div className="divide-y divide-slate-800 max-h-[35vh] overflow-y-auto border border-[var(--border-color)] rounded-xl bg-[var(--bg-main)] px-4">
                  {holidays.length === 0 ? (
                    <p className="py-8 text-center text-[var(--text-muted)] italic text-xs font-sans">No holidays defined yet.</p>
                  ) : (
                    holidays.map(h => (
                      <div key={h.id} className="py-3 flex justify-between items-center text-xs">
                        <div className="font-sans">
                          <p className="font-bold text-white">{h.name}</p>
                          <p className="text-[10px] text-[var(--text-muted)] font-mono">{new Date(h.date).toLocaleDateString(undefined, { timeZone: 'UTC', dateStyle: 'medium' })}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteHoliday(h.id)}
                          className="py-1 px-2.5 bg-[var(--bg-card)] border border-[var(--border-color)] hover:bg-rose-955/20 hover:border-rose-900/30 text-[var(--text-secondary)] hover:text-rose-500 rounded-md transition-all cursor-pointer font-sans"
                        >
                          Remove
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            <div className="p-5 border-t border-[var(--border-color)] bg-[var(--bg-card)]/10 flex justify-end">
              <button
                type="button"
                onClick={() => setShowHolidayModal(false)}
                className="py-2 px-5 bg-[var(--bg-card)] border border-[var(--border-color)] hover:border-[var(--border-color)] text-[var(--text-primary)] rounded-lg font-bold text-xs shadow-md cursor-pointer"
              >
                Close Window
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Attendance Override Modal */}
      {isMounted && showOverrideModal && createPortal(
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md overflow-y-auto animate-fade-in font-sans">
          <div className="w-full max-w-md bg-[var(--bg-card)] border border-[var(--border-color)] rounded-2xl shadow-2xl overflow-hidden animate-fade-in-up">
            <div className="p-5 border-b border-[var(--border-color)] bg-[var(--bg-card)]/20 flex justify-between items-center">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-[#4F7D32]" />
                <h3 className="text-sm font-bold uppercase tracking-wider text-white">Override Attendance Status</h3>
              </div>
              <button type="button" onClick={() => setShowOverrideModal(false)} className="text-[var(--text-secondary)] hover:text-white cursor-pointer border border-transparent">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleOverrideSubmit}>
              <div className="p-6 space-y-4">
                <div className="bg-[#4F7D32]/5 border border-[#4F7D32]/10 rounded-xl p-3.5 text-xs text-[#4F7D32] leading-relaxed font-sans">
                  You are overriding attendance for:
                  <strong className="text-white block font-sans mt-1">Date: {overrideDate}</strong>
                  <strong className="text-white block font-sans">Employee: {employees.find(e => e.id === overrideUserId)?.name || `ID #${overrideUserId}`}</strong>
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-1.5">New Attendance Status</label>
                  <CustomDropdown
                    options={[
                      { value: 'present', label: 'Present (Completed)' },
                      { value: 'half_day', label: 'Half Day' },
                      { value: 'absent', label: 'Absent' },
                      { value: 'clear', label: 'Clear Record (Reset)' },
                    ]}
                    value={overrideStatus}
                    onChange={(val) => setOverrideStatus(val)}
                    placeholder="Select Status..."
                  />
                </div>
              </div>

              <div className="p-5 border-t border-[var(--border-color)] bg-[var(--bg-card)]/10 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowOverrideModal(false)}
                  className="py-2 px-4 bg-[var(--bg-card)] border border-[var(--border-color)] hover:border-[var(--border-color)] text-slate-350 rounded-xl font-bold text-xs cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="py-2 px-5 bg-[#4F7D32] hover:bg-[#436A2B] text-white rounded-xl font-bold text-xs shadow-md transition-all cursor-pointer border border-transparent"
                >
                  Confirm Override
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
