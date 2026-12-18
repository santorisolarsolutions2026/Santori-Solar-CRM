'use client';

import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useAuth } from '@/context/AuthContext';
import { useRouter, useSearchParams } from 'next/navigation';
import UserSelect from '@/components/UserSelect';
import {
  Sun,
  ArrowLeft,
  Calendar,
  Layers,
  History,
  FileCheck,
  FileText,
  User,
  MapPin,
  Phone,
  AlertTriangle,
  Upload,
  CheckCircle,
  File,
  Loader2,
  Lock,
  Plus,
  Mic,
  Square,
  Trash2,
  Eye,
  Check,
  Sparkles,
  PhoneOff,
  Clock,
  ThumbsDown,
  Hourglass,
  XCircle,
  CheckCircle2,
  Download,
  Truck,
  Camera,
  Users,
  UserCheck,
  RotateCcw,
  Save,
  SwitchCamera,
} from 'lucide-react';
import Link from 'next/link';
import { BeautifulAudioPlayer } from '@/components/BeautifulAudioPlayer';
import { MeetingLocationDisplay } from '@/components/MeetingLocationDisplay';
import ConfirmationModal from '@/components/ConfirmationModal';
import { LeadTrackingTimeline } from '@/components/LeadTrackingTimeline';
import { getLeadAssignedDisplay } from '@/lib/permissions';
import { compressImageClient } from '@/lib/image-compress';
import CustomSelect from '@/components/CustomSelect';

interface Lead {
  id: number;
  leadCode: string;
  customerName: string;
  mobile: string;
  mobileAlt: string | null;
  connectionType: string;
  sanctionedLoadKw: number | null;
  address: string;
  pinCode: string;
  city: string;
  division?: string | null;
  state: string;
  status: number;
  statusSub: string | null;
  leadSource: string | null;
  followupAt: string | null;
  isUnreachable: boolean;
  isActive: boolean;
  createdAt: string;
  consultant: { id: number; name: string; phone: string | null } | null;
  tl: { id: number; name: string } | null;
  manager: { id: number; name: string } | null;
  assignedConsultantId?: number | null;
  assignedTlId?: number | null;
  assignedManagerId?: number | null;
  otherData?: string | null;
  discomName?: string | null;
  connectionNumber?: string | null;
  siblingLeads?: {
    id: number;
    leadCode: string;
    customerName: string;
    connectionNumber: string | null;
    status: number;
    sanctionedLoadKw: number | null;
  }[];
  activityLogs: {
    id: number;
    remark: string | null;
    fromStatus: number | null;
    toStatus: number;
    createdAt: string;
    user: { name: string; role: string };
  }[];
  meetings: {
    id: number;
    address: string;
    pinCode: string;
    mobile: string;
    meetingDate: string;
    meetingTime: string;
    avgMonthlyBill: number;
    connectionType: string;
    notes: string | null;
    meetingLatitude: number | null;
    meetingLongitude: number | null;
    meetingCity: string | null;
    meetingLocality: string | null;
    meetingPinCode: string | null;
    audioRecordingPath: string | null;
    meetingDurationSec: number | null;
    meetingStartedAt: string | null;
    meetingEndedAt: string | null;
  }[];
  order: {
    id: number;
    orderCode: string;
    connectionNumber: string;
    systemSizeKw: number;
    totalValue: number;
    downPayment: number;
    paymentMethod: string;
    transactionRef: string | null;
    remainingMethod: string;
    financeProvider: string | null;
    clientType: string;
    subsidyApplicable: boolean;
    subsidyAmount: number | null;
    additionalNotes: string | null;
    status: string;
    rejectionReason: string | null;
    deliveryDate?: string | null;
    isDelivered?: boolean;
    installationDate?: string | null;
    isInstalled?: boolean;
    isMeterInstalled?: boolean;
    isCommissioned?: boolean;
    isSubsidyApplied?: boolean;
    documents: {
      id: number;
      docType: string;
      fileName: string;
      fileSizeOctets: number;
      mimeType: string;
      uploadedAt: string;
    }[];
  } | null;
}

const STAGE_BADGES: Record<string | number, { name: string; class: string }> = {
  0: { name: 'Uninitiated', class: 'bg-slate-800/60 text-slate-350' },
  1: { name: 'Fresh Lead', class: 'bg-[#4F7D32]/10 text-[#4F7D32]' },
  2: { name: 'DNP (No Answer)', class: 'bg-blue-500/10 text-blue-450' },
  3: { name: 'Follow Up', class: 'bg-blue-600/10 text-blue-400' },
  4: { name: 'Not Interested', class: 'bg-red-500/10 text-red-400' },
  5: { name: 'Call Later', class: 'bg-purple-500/10 text-purple-400' },
  6: { name: 'Already Installed', class: 'bg-slate-700/20 text-slate-300' },
  7: { name: 'Decision Pending', class: 'bg-purple-600/10 text-purple-400' },
  8: { name: 'Meeting Booked', class: 'bg-teal-500/10 text-teal-400' },
  9: { name: 'Meeting Done', class: 'bg-cyan-500/10 text-cyan-400' },
  10: { name: 'Disconnected', class: 'bg-slate-700/30 text-slate-400' },
  11: { name: 'Switch Off', class: 'bg-slate-800/80 text-slate-400' },
  12: { name: 'Can\'t Fit Solar', class: 'bg-stone-900/80 text-stone-400' },
  13: { name: 'Sale Done', class: 'bg-[#4F7D32]/10 text-[#4F7D32] font-bold' },
  14: { name: 'Meeting Cancelled', class: 'bg-red-500/10 text-red-400' },
  16: { name: 'Prospect', class: 'bg-sky-500/10 text-sky-500 dark:text-sky-400 font-bold' },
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
  'completed': { name: 'Order Completed', class: 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950/70 dark:text-emerald-300 font-extrabold' },
};

function getLeadEffectiveStage(lead: Lead): { key: string; name: string; class: string } {
  if (lead.status === 13 && lead.order) {
    if (lead.order.status === 'draft' && lead.order.rejectionReason) {
      return { key: 'rejected', name: 'Order Rejected ⚠️', class: 'bg-rose-500/10 text-rose-450 font-extrabold' };
    }
    if (lead.order.status === 'completed' || lead.order.isSubsidyApplied) {
      return { 
        key: lead.order.isSubsidyApplied ? 'subsidy_applied' : 'completed', 
        name: lead.order.isSubsidyApplied ? 'Subsidy Applied' : 'Order Completed', 
        class: lead.order.isSubsidyApplied 
          ? (STAGE_BADGES['subsidy_applied']?.class || 'bg-purple-100 text-purple-900 dark:bg-purple-950/70 dark:text-purple-300 font-extrabold')
          : (STAGE_BADGES['completed']?.class || 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950/70 dark:text-emerald-300 font-extrabold')
      };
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
  return STAGE_BADGES[lead.status] ? { key: String(lead.status), ...STAGE_BADGES[lead.status] } : { key: String(lead.status), name: `Stage ${lead.status}`, class: 'bg-slate-500 font-extrabold' };
}

// Transition matrix for select dropdown option filters
const ALLOWED_TRANSITIONS: Record<number, number[]> = {
  0: [1], // Uninitiated leads can only transition to Fresh Lead (automatically via assignment)
  1: [2, 3, 4, 5, 6, 8, 10, 11],
  2: [2, 3, 4, 5, 6, 8, 10, 11],
  3: [3, 4, 5, 6, 7, 8, 10, 11],
  4: [3], // reactivate
  5: [2, 3, 4, 6, 8, 10, 11],
  6: [],
  7: [3, 4, 5, 6, 8],
  8: [9, 14],
  9: [3, 4, 8, 13],
  10: [2, 3, 4, 5, 6, 8],
  11: [2, 3, 4, 5, 6, 8],
  12: [],
  13: [],
  16: [2, 3, 4, 5, 6, 8, 10, 11],
};

const getStageConfig = (statusNum: number) => {
  const configs: Record<number, { name: string; desc: string; icon: string; bg: string; text: string }> = {
    0: { name: 'Uninitiated', desc: 'Unassigned, fresh lead', icon: 'AlertTriangle', bg: 'bg-[#3b3a37]/10', text: 'text-[#c9c5ba]' },
    1: { name: 'Fresh Lead', desc: 'Coordinator assigned', icon: 'Sparkles', bg: 'bg-blue-500/5', text: 'text-blue-400' },
    2: { name: 'DNP (No Answer)', desc: 'Did Not Pick up', icon: 'PhoneOff', bg: 'bg-slate-500/5', text: 'text-slate-405' },
    3: { name: 'Follow Up', desc: 'Follow-up call scheduled', icon: 'Calendar', bg: 'bg-blue-500/5', text: 'text-blue-600 dark:text-blue-400' },
    4: { name: 'Not Interested', desc: 'Lead declined offer', icon: 'ThumbsDown', bg: 'bg-red-800/5', text: 'text-red-400' },
    5: { name: 'Call Later', desc: 'Callback requested later', icon: 'Clock', bg: 'bg-purple-500/5', text: 'text-purple-400' },
    6: { name: 'Already Installed', desc: 'Solar already exists', icon: 'CheckCircle', bg: 'bg-[var(--bg-card)]', text: 'text-[var(--text-muted)]' },
    7: { name: 'Decision Pending', desc: 'Pending lead decision', icon: 'Hourglass', bg: 'bg-blue-500/5', text: 'text-blue-600 dark:text-blue-400' },
    8: { name: 'Book Meeting', desc: 'Schedule visit / Form B', icon: 'Calendar', bg: 'bg-teal-500/5', text: 'text-teal-400' },
    9: { name: 'Meeting Done', desc: 'Site visit completed', icon: 'FileCheck', bg: 'bg-cyan-500/5', text: 'text-cyan-400' },
    10: { name: 'Disconnected', desc: 'Call could not connect', icon: 'PhoneOff', bg: 'bg-slate-600/5', text: 'text-[var(--text-secondary)]' },
    11: { name: 'Switch Off', desc: 'Phone is switched off', icon: 'PowerOff', bg: 'bg-slate-700/5', text: 'text-[var(--text-secondary)]' },
    12: { name: "Can't Fit Solar", desc: 'Site is infeasible', icon: 'XCircle', bg: 'bg-stone-900/10', text: 'text-stone-400' },
    13: { name: 'Sale Done', desc: 'Convert to order / Form D', icon: 'CheckCircle2', bg: 'bg-[#4F7D32]/5', text: 'text-[#4F7D32]' },
    14: { name: 'Meeting Cancelled', desc: 'Site visit cancelled', icon: 'XCircle', bg: 'bg-red-900/10', text: 'text-red-500' },
    16: { name: 'Prospect', desc: 'Reassigned / second-attempt prospect', icon: 'Sparkles', bg: 'bg-sky-500/5', text: 'text-sky-600 dark:text-sky-400' },
  };

  return configs[statusNum] || { name: `Stage ${statusNum}`, desc: 'Pipeline Status', icon: 'Layers', bg: 'bg-[var(--bg-card)]', text: 'text-[var(--text-secondary)]' };
};

const renderStageIcon = (iconName: string, className: string = "w-4 h-4") => {
  switch (iconName) {
    case 'AlertTriangle': return <AlertTriangle className={className} />;
    case 'Sparkles': return <Sparkles className={className} />;
    case 'PhoneOff': return <PhoneOff className={className} />;
    case 'Calendar': return <Calendar className={className} />;
    case 'ThumbsDown': return <ThumbsDown className={className} />;
    case 'Clock': return <Clock className={className} />;
    case 'CheckCircle': return <CheckCircle className={className} />;
    case 'Hourglass': return <Hourglass className={className} />;
    case 'FileCheck': return <FileCheck className={className} />;
    case 'PowerOff': return <CheckCircle className={className} />; // Fallback to CheckCircle or add custom if needed
    case 'XCircle': return <XCircle className={className} />;
    case 'CheckCircle2': return <CheckCircle2 className={className} />;
    default: return <Layers className={className} />;
  }
};

export default function LeadDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { user, hasPermission } = useAuth();
  const searchParams = useSearchParams();
  const router = useRouter();

  const [leadId, setLeadId] = useState<number | string | null>(null);
  const [lead, setLead] = useState<Lead | null>(null);
  const [loading, setLoading] = useState(true);
  const [isDataLoaded, setIsDataLoaded] = useState(false);
  const [activeTab, setActiveTab] = useState<'info' | 'action' | 'track' | 'meeting' | 'order'>('info');

  // Workflow, tasks, assignments and documents history states
  const [leadTasks, setLeadTasks] = useState<any[]>([]);
  const [leadDocuments, setLeadDocuments] = useState<any[]>([]);
  const [leadAuditLogs, setLeadAuditLogs] = useState<any[]>([]);
  const [allTeams, setAllTeams] = useState<any[]>([]);
  const [selectedTeamId, setSelectedTeamId] = useState('');
  const [selectedEmpId, setSelectedEmpId] = useState('');
  const [assignDueDate, setAssignDueDate] = useState('');
  const [assignPriority, setAssignPriority] = useState('medium');
  const [assigningEmployee, setAssigningEmployee] = useState(false);
  const [assigningTeam, setAssigningTeam] = useState(false);
  const [assigningMember, setAssigningMember] = useState(false);
  const [showPostMeetingAssignModal, setShowPostMeetingAssignModal] = useState(false);
  const [postMeetingSelectedEmpId, setPostMeetingSelectedEmpId] = useState('');
  const [assignConfirmModal, setAssignConfirmModal] = useState<{
    isOpen: boolean;
    step: 1 | 2;
    memberIdStr: string;
    targetName: string;
  } | null>(null);

  // Camera Modal States
  const [cameraModal, setCameraModal] = useState<{
    isOpen: boolean;
    onCapture: (file: File) => void;
  }>({
    isOpen: false,
    onCapture: () => {},
  });

  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const [capturedPhoto, setCapturedPhoto] = useState<string | null>(null);
  const [cameraFacing, setCameraFacing] = useState<'environment' | 'user'>('environment');
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const startCamera = async (facing: 'environment' | 'user' = cameraFacing) => {
    try {
      if (cameraStream) {
        cameraStream.getTracks().forEach(track => track.stop());
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: facing }
      });
      setCameraStream(stream);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      console.error(err);
      alert('Could not access camera. Please check permissions.');
      setCameraModal(prev => ({ ...prev, isOpen: false }));
    }
  };

  const toggleCameraFacing = async () => {
    const nextFacing = cameraFacing === 'environment' ? 'user' : 'environment';
    setCameraFacing(nextFacing);
    await startCamera(nextFacing);
  };

  const stopCamera = () => {
    if (cameraStream) {
      cameraStream.getTracks().forEach(track => track.stop());
      setCameraStream(null);
    }
    setCapturedPhoto(null);
  };

  useEffect(() => {
    if (cameraModal.isOpen) {
      startCamera();
    } else {
      stopCamera();
    }
    return () => {
      stopCamera();
    };
  }, [cameraModal.isOpen]);

  const capturePhoto = () => {
    if (!videoRef.current) return;
    const video = videoRef.current;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
      setCapturedPhoto(dataUrl);
      if (cameraStream) {
        cameraStream.getVideoTracks().forEach(track => track.enabled = false);
      }
    }
  };

  const retakePhoto = () => {
    setCapturedPhoto(null);
    if (cameraStream) {
      cameraStream.getVideoTracks().forEach(track => track.enabled = true);
    }
  };

  const confirmPhoto = () => {
    if (!capturedPhoto) return;
    const byteString = atob(capturedPhoto.split(',')[1]);
    const mimeString = capturedPhoto.split(',')[0].split(':')[1].split(';')[0];
    const ab = new ArrayBuffer(byteString.length);
    const ia = new Uint8Array(ab);
    for (let i = 0; i < byteString.length; i++) {
      ia[i] = byteString.charCodeAt(i);
    }
    const blob = new Blob([ab], { type: mimeString });
    const file = new window.File([blob], `camera_snapshot_${Date.now()}.jpg`, { type: 'image/jpeg' });
    cameraModal.onCapture(file);
    setCameraModal(prev => ({ ...prev, isOpen: false }));
  };

  // Inline edit state (Form A)
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState({
    customerName: '',
    mobileAlt: '',
    connectionType: '',
    sanctionedLoadKw: '',
    address: '',
    pinCode: '',
    city: '',
    division: '',
    state: '',
    leadSource: '',
    assignedManagerId: '',
    assignedTlId: '',
    assignedConsultantId: '',
    discomName: '',
    connectionNumber: '',
  });

  const [employees, setEmployees] = useState<any[]>([]);

  // Fetch users for assignments selectors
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

  // Status widget state
  const [newStatus, setNewStatus] = useState('');
  const [statusRemark, setStatusRemark] = useState('');
  
  // Specific stage states
  const [followUpSub, setFollowUpSub] = useState('warm');
  const [followUpTime, setFollowUpTime] = useState('');
  const [disqualifiedReason, setDisqualifiedReason] = useState('Shading Issue');
  const [cancelledReason, setCancelledReason] = useState('Not Interested');
  const [rescheduleDate, setRescheduleDate] = useState('');
  const [rescheduleTime, setRescheduleTime] = useState('11:00');
  const [isStatusSubmitting, setIsStatusSubmitting] = useState(false);
  const [isFormBSubmitting, setIsFormBSubmitting] = useState(false);
  const [isFormCSubmitting, setIsFormCSubmitting] = useState(false);

  // Revert to Fresh Lead modal states
  const [showRevertFreshModal, setShowRevertFreshModal] = useState(false);
  const [revertClearHistory, setRevertClearHistory] = useState(true);
  const [revertRemark, setRevertRemark] = useState('');
  const [revertingFresh, setRevertingFresh] = useState(false);

  // Form B (Meeting Booking) modal state
  const [showFormB, setShowFormB] = useState(false);
  const [formBData, setFormBData] = useState({
    address: '',
    pinCode: '',
    mobile: '',
    alternateMobile: '',
    meetingDate: '',
    meetingTime: '11:00',
    avgMonthlyBill: '',
    connectionType: '',
    assignedExecutiveId: '',
    assignedManagerId: '',
    assignedTlId: '',
    notes: '',
  });

  // Form C (Meeting Ended) modal state
  const [showFormC, setShowFormC] = useState(false);
  const [formCOutcome, setFormCOutcome] = useState('sale_done');
  const [formCSubStatus, setFormCSubStatus] = useState('warm'); // warm/hot or reason
  const [formCFollowUpAt, setFormCFollowUpAt] = useState('');
  const [formCRemark, setFormCRemark] = useState('');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Helper to check if employee belongs to Sales & Marketing department and is NOT in a PSA role
  const isSalesNonPsaOrAdmin = (emp: any) => {
    const deptName = emp.department?.name || '';
    const isSales = deptName === 'Sales' || deptName === 'Sales & Marketing';
    const desName = emp.designation?.name || '';
    const isPsa = desName.includes('PSA');
    const isAdmin = emp.role === 'admin' || emp.designation?.name === 'Admin';
    return (isSales && !isPsa) || isAdmin;
  };

  const salesManagers = employees.filter((emp) => {
    if (!isSalesNonPsaOrAdmin(emp)) return false;
    const desName = emp.designation?.name || '';
    return desName.includes('Manager') || desName.includes('Head') || desName.includes('Admin') || emp.role === 'admin';
  });

  const salesTls = employees.filter((emp) => {
    if (!isSalesNonPsaOrAdmin(emp)) return false;
    const desName = emp.designation?.name || '';
    return desName.includes('TL') || desName.includes('Team Leader') || desName.includes('Manager') || desName.includes('Head') || desName.includes('Admin') || emp.role === 'admin';
  });

  const salesConsultants = employees.filter((emp) => {
    if (!isSalesNonPsaOrAdmin(emp)) return false;
    const desName = emp.designation?.name || '';
    return desName.includes('Consultant') || desName.includes('TL') || desName.includes('Team Leader') || desName.includes('Manager') || desName.includes('Head') || desName.includes('Admin') || emp.role === 'admin';
  });

  // Helper to check if employee belongs to Finance department
  const isFinanceOrAdmin = (emp: any) => {
    const deptName = emp.department?.name || '';
    const isFinance = deptName === 'Finance';
    const isAdmin = emp.role === 'admin' || emp.designation?.name === 'Admin';
    return isFinance || isAdmin;
  };

  const financeManagers = employees.filter((emp) => {
    if (!isFinanceOrAdmin(emp)) return false;
    const desName = emp.designation?.name || '';
    return desName.includes('Manager') || desName.includes('Head') || desName.includes('Admin') || emp.role === 'admin';
  });

  const financeTls = employees.filter((emp) => {
    if (!isFinanceOrAdmin(emp)) return false;
    const desName = emp.designation?.name || '';
    return desName.includes('TL') || desName.includes('Team Leader') || desName.includes('Manager') || desName.includes('Head') || desName.includes('Admin') || emp.role === 'admin';
  });

  const financeConsultants = employees.filter((emp) => {
    if (!isFinanceOrAdmin(emp)) return false;
    const desName = emp.designation?.name || '';
    return desName.includes('Consultant') || desName.includes('TL') || desName.includes('Team Leader') || desName.includes('Manager') || desName.includes('Head') || desName.includes('Admin') || emp.role === 'admin';
  });

  const handleSelectFinanceAssignee = (userIdStr: string) => {
    if (!userIdStr) {
      setFinanceManagerId('');
      setFinanceTlId('');
      setFinanceConsultantId('');
      return;
    }

    const userId = parseInt(userIdStr, 10);
    const targetUser = employees.find(u => u.id === userId);
    if (!targetUser) return;

    const level = targetUser.designation?.level ?? 6;
    if (level <= 3) {
      setFinanceManagerId(userIdStr);
      setFinanceTlId('');
      setFinanceConsultantId('');
    } else if (level === 4) {
      setFinanceManagerId('');
      setFinanceTlId(userIdStr);
      setFinanceConsultantId('');
    } else {
      setFinanceManagerId('');
      setFinanceTlId('');
      setFinanceConsultantId(userIdStr);
    }
  };

  // Image / PDF Preview & Download Helpers
  const [previewImage, setPreviewImage] = useState<{ src: string; title: string; isPdf?: boolean } | null>(null);
  const isImageFile = (fileName: string) => {
    if (!fileName) return false;
    const ext = fileName.split('.').pop()?.toLowerCase();
    return ext ? ['jpg', 'jpeg', 'png', 'webp', 'gif'].includes(ext) : false;
  };
  const isPreviewable = (fileName: string) => {
    if (!fileName) return false;
    const ext = fileName.split('.').pop()?.toLowerCase();
    return ext ? ['jpg', 'jpeg', 'png', 'webp', 'gif', 'pdf', 'svg'].includes(ext) : false;
  };

  const handlePreviewDoc = (url: string, fileName: string, title?: string) => {
    if (!fileName) return;
    const ext = fileName.split('.').pop()?.toLowerCase();
    const isPdf = ext === 'pdf';
    setPreviewImage({
      src: url,
      title: title || fileName,
      isPdf,
    });
  };

  const handleDownloadDoc = async (url: string, fileName: string) => {
    try {
      const downloadUrl = url.includes('?') ? `${url}&download=true` : `${url}?download=true`;
      const res = await fetch(downloadUrl);
      if (!res.ok) throw new Error('Download failed');
      const blob = await res.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = fileName || 'document';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => window.URL.revokeObjectURL(blobUrl), 1000);
    } catch (err) {
      const downloadUrl = url.includes('?') ? `${url}&download=true` : `${url}?download=true`;
      window.open(downloadUrl, '_blank', 'noopener,noreferrer');
    }
  };

  // Form D (Order Punching) Form state
  const [orderForm, setOrderForm] = useState({
    connectionNumber: '',
    systemSizeKw: '',
    totalValue: '',
    downPayment: '',
    paymentMethod: 'cash',
    transactionRef: '',
    remainingMethod: 'cash',
    financeProvider: '',
    clientType: 'on_grid',
    subsidyApplicable: false,
    additionalNotes: '',
  });
  const [uploadingDoc, setUploadingDoc] = useState<string | null>(null);
  const [showFinanceModal, setShowFinanceModal] = useState(false);
  const [financeManagerId, setFinanceManagerId] = useState('');
  const [financeTlId, setFinanceTlId] = useState('');
  const [financeConsultantId, setFinanceConsultantId] = useState('');

  // Meeting recording & tracking states
  const [isRecording, setIsRecording] = useState(false);
  const [recordingElapsed, setRecordingElapsed] = useState(0);
  const [mediaRecorder, setMediaRecorder] = useState<MediaRecorder | null>(null);
  const [audioChunks, setAudioChunks] = useState<Blob[]>([]);
  const [isUploadingAudio, setIsUploadingAudio] = useState(false);
  const [audioUploaded, setAudioUploaded] = useState(false);
  const [unsavedAudioPreview, setUnsavedAudioPreview] = useState<{
    meetingId: number;
    blob: Blob;
    url: string;
    durationSec: number;
  } | null>(null);
  const [isStartingMeeting, setIsStartingMeeting] = useState(false);
  const [isEndingMeeting, setIsEndingMeeting] = useState(false);
  const [isRetryingLocation, setIsRetryingLocation] = useState<number | null>(null);
  const timerIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const recordingStartTimeRef = useRef<number | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);

  // Lock background scroll when any modal or lightbox is active
  const isAnyModalOpen = Boolean(
    showFormB ||
    showFinanceModal ||
    showFormC ||
    previewImage ||
    cameraModal.isOpen ||
    showPostMeetingAssignModal ||
    showRevertFreshModal ||
    assignConfirmModal
  );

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

  // Meeting Recording Timer
  useEffect(() => {
    if (isRecording) {
      timerIntervalRef.current = setInterval(() => {
        if (recordingStartTimeRef.current) {
          const elapsed = Math.floor((Date.now() - recordingStartTimeRef.current) / 1000);
          setRecordingElapsed(elapsed);
        } else {
          setRecordingElapsed((prev) => prev + 1);
        }
      }, 1000);
    } else {
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current);
        timerIntervalRef.current = null;
      }
    }
    return () => {
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current);
        timerIntervalRef.current = null;
      }
    };
  }, [isRecording]);

  // Screen Wake Lock API (keeps mobile/desktop screen awake during meeting recording)
  useEffect(() => {
    let wakeLockSentinel: any = null;

    const requestWakeLock = async () => {
      try {
        if (typeof navigator !== 'undefined' && 'wakeLock' in navigator && (navigator as any).wakeLock?.request) {
          wakeLockSentinel = await (navigator as any).wakeLock.request('screen');
        }
      } catch (err) {
        console.warn('Screen Wake Lock not active / not supported:', err);
      }
    };

    const handleVisibilityChange = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible' && isRecording) {
        requestWakeLock();
      }
    };

    if (isRecording) {
      requestWakeLock();
      if (typeof document !== 'undefined') {
        document.addEventListener('visibilitychange', handleVisibilityChange);
      }
    }

    return () => {
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', handleVisibilityChange);
      }
      if (wakeLockSentinel && typeof wakeLockSentinel.release === 'function') {
        wakeLockSentinel.release().catch(() => {});
        wakeLockSentinel = null;
      }
    };
  }, [isRecording]);

  // Page Unload / Tab Close Safety (prevents accidental tab closure during active recording or unsaved preview)
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (isRecording || unsavedAudioPreview || isUploadingAudio) {
        e.preventDefault();
        e.returnValue = 'Meeting recording or upload is currently in progress. Leaving this page will discard unsaved audio.';
        return e.returnValue;
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [isRecording, unsavedAudioPreview, isUploadingAudio]);

  // Cleanup microphone streams on unmount
  useEffect(() => {
    return () => {
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach((t) => t.stop());
        mediaStreamRef.current = null;
      }
    };
  }, []);

  // Load Lead details
  const fetchLeadDetails = async () => {
    if (!leadId) return;
    setIsDataLoaded(false);
    try {
      const res = await fetch(`/api/v1/leads/${leadId}`);
      const data = await res.json();
      if (data.success && data.data) {
        setLead(data.data);
        setLeadTasks(data.data.tasks || []);
        setLeadDocuments(data.data.documents || []);
        setLeadAuditLogs(data.data.auditLogs || []);
        setSelectedTeamId(data.data.assignedTeamId?.toString() || '');
        const activeAssign = data.data.employeeAssignments?.find((a: any) => a.isActive);
        setSelectedEmpId(activeAssign?.employeeId?.toString() || data.data.assignedConsultantId?.toString() || '');
        
        // Setup Form A edit values
        const savedEditForm = typeof window !== 'undefined' ? localStorage.getItem(`solar_crm_lead_edit_form_${data.data.id}`) : null;
        if (!savedEditForm) {
          setEditForm({
            customerName: data.data.customerName,
            mobileAlt: data.data.mobileAlt || '',
            connectionType: data.data.connectionType,
            sanctionedLoadKw: data.data.sanctionedLoadKw?.toString() || '',
            address: data.data.address,
            pinCode: data.data.pinCode,
            city: data.data.city,
            division: data.data.division || '',
            state: data.data.state,
            leadSource: data.data.leadSource || 'whatsapp',
            assignedManagerId: data.data.assignedManagerId?.toString() || '',
            assignedTlId: data.data.assignedTlId?.toString() || '',
            assignedConsultantId: data.data.assignedConsultantId?.toString() || '',
            discomName: data.data.discomName || '',
            connectionNumber: data.data.connectionNumber || '',
          });
        }

        // Prepopulate Form B default values from lead
        const savedFormBData = typeof window !== 'undefined' ? localStorage.getItem(`solar_crm_lead_form_b_data_${data.data.id}`) : null;
        if (!savedFormBData) {
          setFormBData({
            address: data.data.address,
            pinCode: data.data.pinCode,
            mobile: data.data.mobile,
            alternateMobile: data.data.mobileAlt || '',
            meetingDate: '',
            meetingTime: '11:00',
            avgMonthlyBill: '2000',
            connectionType: data.data.connectionType,
            assignedExecutiveId: data.data.assignedConsultantId?.toString() || user?.id.toString() || '',
            assignedManagerId: data.data.assignedManagerId?.toString() || '',
            assignedTlId: data.data.assignedTlId?.toString() || '',
            notes: '',
          });
        }

        // Setup Form D order values if order exists
        const savedOrderForm = typeof window !== 'undefined' ? localStorage.getItem(`solar_crm_lead_order_form_${data.data.id}`) : null;
        if (!savedOrderForm) {
          if (data.data.order) {
            setOrderForm({
              connectionNumber: data.data.order.connectionNumber || data.data.connectionNumber || '',
              systemSizeKw: data.data.order.systemSizeKw?.toString() || '',
              totalValue: data.data.order.totalValue?.toString() || '',
              downPayment: data.data.order.downPayment?.toString() || '',
              paymentMethod: data.data.order.paymentMethod || 'cash',
              transactionRef: data.data.order.transactionRef || '',
              remainingMethod: data.data.order.remainingMethod || 'cash',
              financeProvider: data.data.order.financeProvider || '',
              clientType: data.data.order.clientType || 'on_grid',
              subsidyApplicable: data.data.order.subsidyApplicable ?? false,
              additionalNotes: data.data.order.additionalNotes || '',
            });
          } else {
            setOrderForm((prev) => ({
              ...prev,
              connectionNumber: data.data.connectionNumber || '',
            }));
          }
        }
        setIsDataLoaded(true);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchAllTeams = async () => {
    try {
      const res = await fetch('/api/v1/teams');
      const data = await res.json();
      if (data.success && data.data) {
        setAllTeams(data.data);
      }
    } catch (err) {
      console.error('Error fetching teams:', err);
    }
  };

  const handleToggleTask = async (taskId: number, isCompleted: boolean) => {
    try {
      const res = await fetch(`/api/v1/leads/${leadId}/tasks`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ taskId, isCompleted }),
      });
      const data = await res.json();
      if (data.success) {
        fetchLeadDetails();
      } else {
        alert(data.message || 'Failed to update task.');
      }
    } catch (err) {
      console.error(err);
      alert('Error updating task.');
    }
  };

  const handleAssignTeam = async (teamId: string) => {
    if (!teamId) return;
    setAssigningTeam(true);
    try {
      const res = await fetch(`/api/v1/leads/${leadId}/team`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ teamId }),
      });
      const data = await res.json();
      if (data.success) {
        setSelectedTeamId(teamId);
        fetchLeadDetails();
      } else {
        alert(data.message || 'Failed to assign team.');
      }
    } catch (err) {
      console.error(err);
      alert('Error assigning team.');
    } finally {
      setAssigningTeam(false);
    }
  };

  const handleAssignEmployee = async (empId: string) => {
    if (!empId) return;
    setAssigningEmployee(true);
    try {
      const res = await fetch(`/api/v1/leads/${leadId}/employee`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          employeeId: empId,
          dueDate: assignDueDate || null,
          priority: assignPriority,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setSelectedEmpId(empId);
        fetchLeadDetails();
      } else {
        alert(data.message || 'Failed to assign employee.');
      }
    } catch (err) {
      console.error(err);
      alert('Error assigning employee.');
    } finally {
      setAssigningEmployee(false);
    }
  };

  const handleSingleMemberAssign = (memberIdStr: string) => {
    if (!leadId) return;

    if (memberIdStr && memberIdStr !== 'unassigned') {
      const selectedMemberObj = employees.find((m: any) => String(m.id) === String(memberIdStr));
      const targetName = selectedMemberObj?.name || `ID ${memberIdStr}`;

      setAssignConfirmModal({
        isOpen: true,
        step: 1,
        memberIdStr,
        targetName,
      });
      return;
    }

    executeMemberAssign(memberIdStr);
  };

  const executeMemberAssign = async (memberIdStr: string) => {
    if (!leadId) return;
    setAssigningMember(true);
    try {
      const payload = memberIdStr && memberIdStr !== 'unassigned'
        ? { assignedConsultantId: parseInt(memberIdStr, 10), assignedTlId: null, assignedManagerId: null }
        : { assignedConsultantId: 'unassigned', assignedTlId: 'unassigned', assignedManagerId: 'unassigned' };

      const res = await fetch(`/api/v1/leads/${leadId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (data.success) {
        fetchLeadDetails();
      } else {
        alert(data.message || 'Failed to update lead assignment.');
      }
    } catch (err) {
      console.error(err);
      alert('Error updating lead assignment.');
    } finally {
      setAssigningMember(false);
    }
  };

  useEffect(() => {
    params.then((p) => {
      const parsedId = parseInt(p.id, 10);
      if (!isNaN(parsedId) && String(parsedId) === p.id.trim()) {
        setLeadId(parsedId);
      } else if (p.id) {
        setLeadId(p.id.trim());
      }
    });
  }, [params]);

  useEffect(() => {
    if (leadId) {
      fetchLeadDetails();
      fetchAllTeams();
      const isEdit = searchParams.get('edit') === 'true';
      if (isEdit) setIsEditing(true);
    }
  }, [leadId]);

  // ----------------- DRAFT PERSISTENCE EFFECTS -----------------
  // Load drafts on mount when leadId is available
  useEffect(() => {
    if (!leadId || typeof window === 'undefined') return;

    const savedTab = localStorage.getItem(`solar_crm_lead_active_tab_${leadId}`);
    if (savedTab && ['info', 'action', 'track', 'meeting', 'order'].includes(savedTab)) {
      setActiveTab(savedTab as 'info' | 'action' | 'track' | 'meeting' | 'order');
    }

    const savedIsEditing = localStorage.getItem(`solar_crm_lead_is_editing_${leadId}`);
    if (savedIsEditing === 'true') setIsEditing(true);

    const savedEditForm = localStorage.getItem(`solar_crm_lead_edit_form_${leadId}`);
    if (savedEditForm) {
      try {
        setEditForm((prev) => ({ ...prev, ...JSON.parse(savedEditForm) }));
      } catch (e) {
        console.error(e);
      }
    }

    const savedShowFormB = localStorage.getItem(`solar_crm_lead_show_form_b_${leadId}`);
    if (savedShowFormB === 'true') setShowFormB(true);

    const savedFormBData = localStorage.getItem(`solar_crm_lead_form_b_data_${leadId}`);
    if (savedFormBData) {
      try {
        setFormBData((prev) => ({ ...prev, ...JSON.parse(savedFormBData) }));
      } catch (e) {
        console.error(e);
      }
    }

    const savedShowFormC = localStorage.getItem(`solar_crm_lead_show_form_c_${leadId}`);
    if (savedShowFormC === 'true') setShowFormC(true);

    const savedOutcome = localStorage.getItem(`solar_crm_lead_form_c_outcome_${leadId}`);
    if (savedOutcome) setFormCOutcome(savedOutcome);

    const savedSubStatus = localStorage.getItem(`solar_crm_lead_form_c_sub_status_${leadId}`);
    if (savedSubStatus) setFormCSubStatus(savedSubStatus);

    const savedFollowUpAt = localStorage.getItem(`solar_crm_lead_form_c_follow_up_at_${leadId}`);
    if (savedFollowUpAt) setFormCFollowUpAt(savedFollowUpAt);

    const savedRemark = localStorage.getItem(`solar_crm_lead_form_c_remark_${leadId}`);
    if (savedRemark) setFormCRemark(savedRemark);

    const savedOrderForm = localStorage.getItem(`solar_crm_lead_order_form_${leadId}`);
    if (savedOrderForm) {
      try {
        setOrderForm((prev) => ({ ...prev, ...JSON.parse(savedOrderForm) }));
      } catch (e) {
        console.error(e);
      }
    }
  }, [leadId]);

  // Auto-switch to info tab if lead is unassigned
  useEffect(() => {
    if (lead) {
      const isUnassigned = !lead.assignedConsultantId && !lead.assignedTlId && !lead.assignedManagerId && !lead.consultant?.id && !lead.tl?.id && !lead.manager?.id;
      if (isUnassigned && activeTab !== 'info') {
        setActiveTab('info');
      }
    }
  }, [lead, activeTab]);

  // Save active tab draft
  useEffect(() => {
    if (isDataLoaded && leadId && typeof window !== 'undefined') {
      localStorage.setItem(`solar_crm_lead_active_tab_${leadId}`, activeTab);
    }
  }, [activeTab, leadId, isDataLoaded]);

  // Save editForm draft
  useEffect(() => {
    if (isDataLoaded && leadId && typeof window !== 'undefined') {
      localStorage.setItem(`solar_crm_lead_is_editing_${leadId}`, isEditing.toString());
      localStorage.setItem(`solar_crm_lead_edit_form_${leadId}`, JSON.stringify(editForm));
    }
  }, [isEditing, editForm, leadId, isDataLoaded]);

  // Save formBData draft
  useEffect(() => {
    if (isDataLoaded && leadId && typeof window !== 'undefined') {
      localStorage.setItem(`solar_crm_lead_show_form_b_${leadId}`, showFormB.toString());
      localStorage.setItem(`solar_crm_lead_form_b_data_${leadId}`, JSON.stringify(formBData));
    }
  }, [showFormB, formBData, leadId, isDataLoaded]);

  // Save formC drafts
  useEffect(() => {
    if (isDataLoaded && leadId && typeof window !== 'undefined') {
      localStorage.setItem(`solar_crm_lead_show_form_c_${leadId}`, showFormC.toString());
      localStorage.setItem(`solar_crm_lead_form_c_outcome_${leadId}`, formCOutcome);
      localStorage.setItem(`solar_crm_lead_form_c_sub_status_${leadId}`, formCSubStatus);
      localStorage.setItem(`solar_crm_lead_form_c_follow_up_at_${leadId}`, formCFollowUpAt);
      localStorage.setItem(`solar_crm_lead_form_c_remark_${leadId}`, formCRemark);
    }
  }, [showFormC, formCOutcome, formCSubStatus, formCFollowUpAt, formCRemark, leadId, isDataLoaded]);

  // Save orderForm draft
  useEffect(() => {
    if (isDataLoaded && leadId && typeof window !== 'undefined') {
      localStorage.setItem(`solar_crm_lead_order_form_${leadId}`, JSON.stringify(orderForm));
    }
  }, [orderForm, leadId, isDataLoaded]);

  // Cancel handlers to wipe drafts
  const handleCancelEdit = () => {
    setIsEditing(false);
    if (leadId && typeof window !== 'undefined') {
      localStorage.removeItem(`solar_crm_lead_is_editing_${leadId}`);
      localStorage.removeItem(`solar_crm_lead_edit_form_${leadId}`);
    }
  };

  const handleCancelFormB = () => {
    setShowFormB(false);
    if (leadId && typeof window !== 'undefined') {
      localStorage.removeItem(`solar_crm_lead_show_form_b_${leadId}`);
      localStorage.removeItem(`solar_crm_lead_form_b_data_${leadId}`);
    }
  };

  const handleCancelFormC = () => {
    setShowFormC(false);
    if (leadId && typeof window !== 'undefined') {
      localStorage.removeItem(`solar_crm_lead_show_form_c_${leadId}`);
      localStorage.removeItem(`solar_crm_lead_form_c_outcome_${leadId}`);
      localStorage.removeItem(`solar_crm_lead_form_c_sub_status_${leadId}`);
      localStorage.removeItem(`solar_crm_lead_form_c_follow_up_at_${leadId}`);
      localStorage.removeItem(`solar_crm_lead_form_c_remark_${leadId}`);
    }
  };

  // Handle Form A Edit Details submit
  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch(`/api/v1/leads/${leadId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editForm),
      });
      const data = await res.json();
      if (data.success) {
        setIsEditing(false);
        if (leadId && typeof window !== 'undefined') {
          localStorage.removeItem(`solar_crm_lead_is_editing_${leadId}`);
          localStorage.removeItem(`solar_crm_lead_edit_form_${leadId}`);
        }
        fetchLeadDetails();
        alert('Lead details updated successfully.');
      } else {
        alert(data.message || 'Failed to update details.');
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Handle standard status change requests
  const handleStatusSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStatus) return;

    const statusNum = parseInt(newStatus, 10);

    // Dynamic Popups Interception
    if (statusNum === 1) {
      setRevertRemark(statusRemark || '');
      setRevertClearHistory(true);
      setShowRevertFreshModal(true);
      return;
    }

    if (statusNum === 8) {
      setShowFormB(true);
      return;
    }

    if (statusNum === 9) {
      setShowFormC(true);
      return;
    }

    // Prepare standard change payload
    const payload: any = {
      to_status: statusNum,
      remark: statusRemark,
    };

    if (statusNum === 3) {
      payload.sub_status = followUpSub;
      payload.followup_at = followUpTime;
    } else if (statusNum === 5) {
      payload.followup_at = followUpTime;
    } else if (statusNum === 12) {
      payload.sub_status = disqualifiedReason;
    } else if (statusNum === 14) {
      payload.sub_status = cancelledReason;
      if (cancelledReason === 'Reschedule Meeting') {
        payload.rescheduleDate = rescheduleDate;
        payload.rescheduleTime = rescheduleTime;
      }
    }

    setIsStatusSubmitting(true);
    try {
      const res = await fetch(`/api/v1/leads/${leadId}/status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (data.success) {
        setNewStatus('');
        setStatusRemark('');
        setRescheduleDate('');
        setRescheduleTime('11:00');
        fetchLeadDetails();
        alert('Status updated successfully.');
      } else {
        alert(data.message || 'Failed to update status.');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsStatusSubmitting(false);
    }
  };

  // Handle Revert to Fresh Lead submit
  const handleRevertFreshSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!leadId) return;
    if (!revertRemark.trim()) {
      alert('Please provide a remark for reverting this lead to Fresh.');
      return;
    }

    setRevertingFresh(true);
    try {
      const res = await fetch(`/api/v1/leads/${leadId}/status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to_status: 1,
          remark: revertRemark,
          clearHistory: revertClearHistory,
        }),
      });

      const data = await res.json();
      if (data.success) {
        setShowRevertFreshModal(false);
        setRevertRemark('');
        fetchLeadDetails();
        alert(revertClearHistory 
          ? 'Lead successfully reverted to Fresh Lead! Track journey history cleared.' 
          : 'Lead successfully reverted to Fresh Lead!');
      } else {
        alert(data.message || 'Failed to revert lead.');
      }
    } catch (err) {
      console.error(err);
      alert('Error reverting lead.');
    } finally {
      setRevertingFresh(false);
    }
  };

  // Submit Form B (Meeting Booked) status change
  const handleFormBSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsFormBSubmitting(true);
    try {
      const finalConnectionType = formBData.connectionType || lead?.connectionType || 'residential';
      const fallbackExecId = lead?.consultant?.id?.toString() || user?.id?.toString() || '';

      const payload = {
        ...formBData,
        assignedExecutiveId: fallbackExecId,
        connectionType: finalConnectionType,
      };

      const res = await fetch(`/api/v1/leads/${leadId}/status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to_status: 8,
          remark: `Meeting Booked: ${formBData.notes || 'scheduled site visit'}`,
          formB: payload,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setShowFormB(false);
        setNewStatus('');
        setStatusRemark('');
        if (leadId && typeof window !== 'undefined') {
          localStorage.removeItem(`solar_crm_lead_show_form_b_${leadId}`);
          localStorage.removeItem(`solar_crm_lead_form_b_data_${leadId}`);
        }
        fetchLeadDetails();
        setActiveTab('meeting');

        // Check if user has permission to assign sales team member
        const userBaseRole = user?.role ? (user.role.includes(':') ? user.role.split(':')[0] : user.role) : '';
        const canAssignSalesTeam = 
          hasPermission('sales:assign_team') || 
          hasPermission('sales:lead_assign') || 
          hasPermission('leads:assign') || 
          ['admin', 'director'].includes(userBaseRole) ||
          user?.department?.name === 'IT';

        if (canAssignSalesTeam) {
          setShowPostMeetingAssignModal(true);
        } else {
          alert('Meeting booked successfully! Sales team assignment is restricted to authorized supervisors.');
        }
      } else {
        alert(data.message || 'Failed to book meeting.');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsFormBSubmitting(false);
    }
  };

  // Submit Form C (Meeting Ended Outcomes) status change
  const handleFormCSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (formCOutcome === 're_meeting') {
      setShowFormC(false);
      setShowFormB(true);
      return;
    }

    if (!formCRemark) {
      alert('Remarks are required for saving outcome.');
      return;
    }

    setIsFormCSubmitting(true);
    try {
      const payload: any = {
        to_status: 9,
        remark: `Meeting Done. Outcome: ${formCOutcome}. Notes: ${formCRemark}`,
        formC: {
          outcome: formCOutcome,
          remark: formCRemark,
          sub_status: formCSubStatus,
          followup_at: formCFollowUpAt,
        },
      };

      const res = await fetch(`/api/v1/leads/${leadId}/status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (data.success) {
        setShowFormC(false);
        setNewStatus('');
        setStatusRemark('');
        if (leadId && typeof window !== 'undefined') {
          localStorage.removeItem(`solar_crm_lead_show_form_c_${leadId}`);
          localStorage.removeItem(`solar_crm_lead_form_c_outcome_${leadId}`);
          localStorage.removeItem(`solar_crm_lead_form_c_sub_status_${leadId}`);
          localStorage.removeItem(`solar_crm_lead_form_c_follow_up_at_${leadId}`);
          localStorage.removeItem(`solar_crm_lead_form_c_remark_${leadId}`);
        }
        fetchLeadDetails();
        alert('Meeting outcome logged successfully.');
      } else {
        alert(data.message || 'Failed to save meeting outcome.');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsFormCSubmitting(false);
    }
  };

  // Save/Update Form D Order punching details
  const handleOrderDetailsSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lead?.order) return;
    try {
      const res = await fetch(`/api/v1/orders/${lead.order.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(orderForm),
      });
      const data = await res.json();
      if (data.success) {
        if (leadId && typeof window !== 'undefined') {
          localStorage.removeItem(`solar_crm_lead_order_form_${leadId}`);
        }
        fetchLeadDetails();
        alert('Order punched details saved successfully.');
      } else {
        alert(data.message || 'Failed to save details.');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const executeDocUpload = async (docType: string, file: File) => {
    if (!lead?.order) return;
    setUploadingDoc(docType);

    try {
      const fileToUpload = await compressImageClient(file);
      const formData = new FormData();
      formData.append('file', fileToUpload);
      formData.append('doc_type', docType);

      const res = await fetch(`/api/v1/orders/${lead.order.id}/documents`, {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (data.success) {
        fetchLeadDetails();
      } else {
        alert(data.message || 'File upload failed.');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setUploadingDoc(null);
    }
  };

  // Handle Document uploads (Aadhaar, PAN, Electricity Bill, Bank Passbook)
  const handleFileChange = async (docType: string, e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0 || !lead?.order) return;
    const file = e.target.files[0];
    await executeDocUpload(docType, file);
  };

  // Handle Document removal
  const handleDeleteDocument = async (docType: string, docId: number) => {
    if (!lead?.order) return;
    const orderId = lead.order.id;
    
    const proceed = async () => {
      setUploadingDoc(docType); // reuse uploadingDoc to show loading state
      try {
        const res = await fetch(`/api/v1/orders/${orderId}/documents/${docId}`, {
          method: 'DELETE',
        });
        const data = await res.json();
        if (data.success) {
          fetchLeadDetails();
        } else {
          alert(data.message || 'Failed to remove document.');
        }
      } catch (err) {
        console.error(err);
      } finally {
        setUploadingDoc(null);
      }
    };

    if ((window as any).showConfirm) {
      (window as any).showConfirm('Are you sure you want to remove this document?', proceed);
    } else if (window.confirm('Are you sure you want to remove this document?')) {
      proceed();
    }
  };

  // Submit punching order to Finance
  const handleSubmitOrderToFinance = async (finManagerId?: string, finTlId?: string, finConsultantId?: string) => {
    if (!lead?.order) return;
    try {
      const res = await fetch(`/api/v1/orders/${lead.order.id}/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          financeManagerId: finManagerId || null,
          financeTlId: finTlId || null,
          financeConsultantId: finConsultantId || null,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setShowFinanceModal(false);
        setFinanceManagerId('');
        setFinanceTlId('');
        setFinanceConsultantId('');
        fetchLeadDetails();
        alert('Order successfully submitted to Finance Team!');
      } else {
        alert(data.message || 'Failed to submit order.');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteLead = async (leadId: number) => {
    const proceed = async () => {
      try {
        const res = await fetch(`/api/v1/leads/${leadId}`, { method: 'DELETE' });
        const data = await res.json();
        if (data.success) {
          alert(data.message || 'Lead deleted successfully.');
          router.push('/leads');
        } else {
          alert(data.message || 'Failed to delete lead.');
        }
      } catch (err) {
        console.error(err);
      }
    };

    if ((window as any).showConfirm) {
      (window as any).showConfirm('Are you sure you want to permanently delete this lead from the database? This action cannot be undone.', proceed);
    } else if (window.confirm('Are you sure you want to permanently delete this lead from the database? This action cannot be undone.')) {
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
          fetchLeadDetails();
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



  const baseRole = user?.role ? (user.role.includes(':') ? user.role.split(':')[0] : user.role) : '';
  const canTrackJourney = hasPermission('sales:lead_track') || hasPermission('leads:track');
  const canRecordMeeting = hasPermission('sales:meeting_done') || hasPermission('leads:meeting_done');
  const canAssignSalesTeam = hasPermission('sales:assign_team') || hasPermission('sales:lead_assign') || hasPermission('leads:assign') || ['admin', 'director'].includes(baseRole) || user?.department?.name === 'IT';
  const hasAssignedSalesMember = !!(lead?.assignedConsultantId || lead?.assignedTlId || lead?.assignedManagerId || lead?.consultant?.id || lead?.tl?.id || lead?.manager?.id);

  const syncMeetingLocation = async (meetingId: number) => {
    try {
      const position = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 8000,
        });
      });
      const lat = position.coords.latitude;
      const lng = position.coords.longitude;
      if (lat && lng) {
        const res = await fetch(`/api/v1/meetings/${meetingId}/location`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ latitude: lat, longitude: lng }),
        });
        const data = await res.json();
        if (data.success) {
          fetchLeadDetails();
          return true;
        }
      }
    } catch (err) {
      console.warn('Geolocation sync skipped / failed:', err);
    }
    return false;
  };

  const handleStartMeeting = async (meetingId: number) => {
    if (!canRecordMeeting) {
      alert('Forbidden. You do not have permission to start or record meetings.');
      return;
    }
    if (!hasAssignedSalesMember) {
      alert('Forbidden. A sales team member must be assigned to this lead before starting or recording the meeting.');
      return;
    }
    setIsStartingMeeting(true);
    let lat: number | null = null;
    let lng: number | null = null;

    // 1. Get location coordinates
    try {
      const position = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 8000,
        });
      });
      lat = position.coords.latitude;
      lng = position.coords.longitude;
    } catch (err) {
      console.warn('Geolocation failed or permission denied:', err);
      alert('Location access is required to verify the meeting location. Proceeding with location payload marked as null.');
    }

    // 2. Start audio media stream with AI Noise Suppression, Echo Cancellation, and Auto Gain
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          channelCount: 1,
        },
      });
    } catch {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      } catch (err) {
        console.error('Microphone access denied:', err);
        alert('Microphone access is required to start the meeting recording.');
        setIsStartingMeeting(false);
        return;
      }
    }

    // 3. Initialize MediaRecorder with optimized voice bitrate (32kbps Opus)
    try {
      mediaStreamRef.current = stream;
      const recorderOptions: MediaRecorderOptions = { audioBitsPerSecond: 32000 };
      if (typeof MediaRecorder !== 'undefined' && typeof MediaRecorder.isTypeSupported === 'function') {
        if (MediaRecorder.isTypeSupported('audio/webm;codecs=opus')) {
          recorderOptions.mimeType = 'audio/webm;codecs=opus';
        } else if (MediaRecorder.isTypeSupported('audio/webm')) {
          recorderOptions.mimeType = 'audio/webm';
        } else if (MediaRecorder.isTypeSupported('audio/mp4')) {
          recorderOptions.mimeType = 'audio/mp4';
        }
      }
      const recorderInstance = new MediaRecorder(stream, recorderOptions);
      const chunks: Blob[] = [];

      recorderInstance.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          chunks.push(e.data);
        }
      };

      recorderInstance.onstop = () => {
        const durationSec = recordingStartTimeRef.current
          ? Math.round((Date.now() - recordingStartTimeRef.current) / 1000)
          : 0;
        const audioBlob = new Blob(chunks, { type: recorderOptions.mimeType || 'audio/webm' });
        const previewUrl = URL.createObjectURL(audioBlob);
        setUnsavedAudioPreview({
          meetingId,
          blob: audioBlob,
          url: previewUrl,
          durationSec,
        });
        setRecordingElapsed(durationSec);
        stream.getTracks().forEach((track) => track.stop());
        mediaStreamRef.current = null;
      };

      // 4. Call start API
      const res = await fetch(`/api/v1/meetings/${meetingId}/start`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ latitude: lat, longitude: lng }),
      });
      const data = await res.json();

      if (data.success) {
        recordingStartTimeRef.current = Date.now();
        recorderInstance.start(1000); // collect chunks every second
        setMediaRecorder(recorderInstance);
        setIsRecording(true);
        setRecordingElapsed(0);
        setAudioChunks([]);
        setAudioUploaded(false);
        fetchLeadDetails();
      } else {
        alert(data.message || 'Failed to start meeting.');
        stream.getTracks().forEach((track) => track.stop());
        mediaStreamRef.current = null;
      }
    } catch (err: any) {
      console.error(err);
      alert('Error initializing recorder: ' + err.message);
    } finally {
      setIsStartingMeeting(false);
    }
  };

  const handleStartRecordingOnly = async (meetingId: number) => {
    if (!canRecordMeeting) {
      alert('Forbidden. You do not have permission to start or record meetings.');
      return;
    }
    if (!hasAssignedSalesMember) {
      alert('Forbidden. A sales team member must be assigned to this lead before starting or recording the meeting.');
      return;
    }

    // Attempt location sync if not recorded yet
    const currentMeet = lead?.meetings?.find((m: any) => m.id === meetingId);
    if (currentMeet && !currentMeet.meetingLatitude) {
      syncMeetingLocation(meetingId);
    }
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          channelCount: 1,
        },
      });
    } catch {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      } catch (err) {
        console.error('Microphone access denied:', err);
        alert('Microphone access is required to start recording.');
        return;
      }
    }

    try {
      mediaStreamRef.current = stream;
      const recorderOptions: MediaRecorderOptions = { audioBitsPerSecond: 32000 };
      if (typeof MediaRecorder !== 'undefined' && typeof MediaRecorder.isTypeSupported === 'function') {
        if (MediaRecorder.isTypeSupported('audio/webm;codecs=opus')) {
          recorderOptions.mimeType = 'audio/webm;codecs=opus';
        } else if (MediaRecorder.isTypeSupported('audio/webm')) {
          recorderOptions.mimeType = 'audio/webm';
        } else if (MediaRecorder.isTypeSupported('audio/mp4')) {
          recorderOptions.mimeType = 'audio/mp4';
        }
      }
      const recorderInstance = new MediaRecorder(stream, recorderOptions);
      const chunks: Blob[] = [];

      recorderInstance.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          chunks.push(e.data);
        }
      };

      recorderInstance.onstop = () => {
        const durationSec = recordingStartTimeRef.current
          ? Math.round((Date.now() - recordingStartTimeRef.current) / 1000)
          : 0;
        const audioBlob = new Blob(chunks, { type: recorderOptions.mimeType || 'audio/webm' });
        const previewUrl = URL.createObjectURL(audioBlob);
        setUnsavedAudioPreview({
          meetingId,
          blob: audioBlob,
          url: previewUrl,
          durationSec,
        });
        setRecordingElapsed(durationSec);
        stream.getTracks().forEach((track) => track.stop());
        mediaStreamRef.current = null;
      };

      recordingStartTimeRef.current = Date.now();
      recorderInstance.start(1000);
      setMediaRecorder(recorderInstance);
      setIsRecording(true);
      setRecordingElapsed(0);
      setAudioChunks([]);
      setAudioUploaded(false);
    } catch (err: any) {
      console.error(err);
      alert('Error starting recorder: ' + err.message);
    }
  };

  const handleStopRecording = () => {
    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }
    if (mediaRecorder && isRecording) {
      mediaRecorder.stop();
      setIsRecording(false);
    }
  };

  const getMeetingRecordings = (rawPath: string | null | undefined, totalDuration?: number | null, startedAt?: string | null) => {
    if (!rawPath) return [];
    try {
      const parsed = JSON.parse(rawPath);
      if (Array.isArray(parsed)) {
        return parsed.map((item: any, idx: number) => ({
          index: idx,
          path: typeof item === 'string' ? item : item.path,
          durationSec: typeof item === 'object' ? item.durationSec : null,
          createdAt: typeof item === 'object' ? item.createdAt : null,
        }));
      }
      if (typeof parsed === 'string') {
        return [{ index: 0, path: parsed, durationSec: totalDuration, createdAt: startedAt }];
      }
    } catch {
      // Plain string
    }
    return [{ index: 0, path: rawPath, durationSec: totalDuration, createdAt: startedAt }];
  };

  const handleDeleteIndividualAudio = async (meetingId: number, index: number) => {
    const proceedServer = async () => {
      try {
        const res = await fetch(`/api/v1/meetings/${meetingId}/audio?index=${index}`, {
          method: 'DELETE',
        });
        const data = await res.json();
        if (data.success) {
          fetchLeadDetails();
        } else {
          alert(data.message || 'Failed to delete audio recording.');
        }
      } catch (err) {
        console.error('Delete audio error:', err);
        alert('Error deleting audio recording.');
      }
    };

    const confirmMsg = `Are you sure you want to delete Recording #${index + 1}?`;
    if ((window as any).showConfirm) {
      (window as any).showConfirm(confirmMsg, proceedServer);
    } else if (window.confirm(confirmMsg)) {
      proceedServer();
    }
  };

  const handleDeleteMeetingAudio = async (meetingId: number) => {
    // If currently recording in progress, discard local stream without uploading
    if (isRecording && mediaRecorder) {
      const proceed = () => {
        try {
          mediaRecorder.onstop = null;
          mediaRecorder.stop();
          if (mediaStreamRef.current) {
            mediaStreamRef.current.getTracks().forEach((t) => t.stop());
            mediaStreamRef.current = null;
          }
        } catch (e) {
          console.warn('Error stopping recorder:', e);
        }
        setIsRecording(false);
        setRecordingElapsed(0);
        setMediaRecorder(null);
        setAudioChunks([]);
      };

      if ((window as any).showConfirm) {
        (window as any).showConfirm('Are you sure you want to discard this ongoing recording?', proceed);
      } else if (window.confirm('Are you sure you want to discard this ongoing recording?')) {
        proceed();
      }
      return;
    }

    // If already saved on server, delete ALL recordings from server
    const proceedServer = async () => {
      try {
        const res = await fetch(`/api/v1/meetings/${meetingId}/audio`, {
          method: 'DELETE',
        });
        const data = await res.json();
        if (data.success) {
          setAudioUploaded(false);
          setRecordingElapsed(0);
          fetchLeadDetails();
        } else {
          alert(data.message || 'Failed to delete audio recordings.');
        }
      } catch (err) {
        console.error('Delete audio error:', err);
        alert('Error deleting audio recordings.');
      }
    };

    const confirmMsg = 'Do you want to delete ALL recordings for this meeting?';
    if ((window as any).showConfirm) {
      (window as any).showConfirm(confirmMsg, proceedServer);
    } else if (window.confirm(confirmMsg)) {
      proceedServer();
    }
  };

  const handleRestartRecording = async (meetingId: number) => {
    if (isRecording && mediaRecorder) {
      try {
        mediaRecorder.onstop = null;
        mediaRecorder.stop();
        if (mediaStreamRef.current) {
          mediaStreamRef.current.getTracks().forEach((t) => t.stop());
          mediaStreamRef.current = null;
        }
      } catch (e) {
        console.warn('Error restarting recorder:', e);
      }
      setIsRecording(false);
      setRecordingElapsed(0);
      setMediaRecorder(null);
      setAudioChunks([]);
    }

    setTimeout(() => {
      handleStartRecordingOnly(meetingId);
    }, 200);
  };

  const handleAddNewRecording = (meetingId: number) => {
    handleStartRecordingOnly(meetingId);
  };

  const handleSaveAudioPreview = async () => {
    if (!unsavedAudioPreview) return;
    const { meetingId, blob, durationSec } = unsavedAudioPreview;
    await uploadAudioBlob(meetingId, blob, durationSec);
    try {
      URL.revokeObjectURL(unsavedAudioPreview.url);
    } catch {}
    setUnsavedAudioPreview(null);
    setRecordingElapsed(0);
  };

  const handleDiscardAudioPreview = () => {
    if (!unsavedAudioPreview) return;
    try {
      URL.revokeObjectURL(unsavedAudioPreview.url);
    } catch {}
    setUnsavedAudioPreview(null);
    setRecordingElapsed(0);
  };

  const handleRestartFromPreview = (meetingId: number) => {
    handleDiscardAudioPreview();
    handleStartRecordingOnly(meetingId);
  };

  const uploadAudioBlob = async (meetingId: number, blob: Blob, durationSec?: number) => {
    setIsUploadingAudio(true);
    // If meeting location is not recorded yet, attempt background location sync
    const currentMeet = lead?.meetings?.find((m: any) => m.id === meetingId);
    if (currentMeet && !currentMeet.meetingLatitude) {
      syncMeetingLocation(meetingId);
    }
    try {
      let finalBlobUrl = '';

      // 1. Try Direct Storage Client Upload (R2 presigned PUT or Vercel Blob client upload)
      try {
        const fileExt = blob.type.includes('mp4') ? 'mp4' : 'webm';
        const targetPath = `meetings/meeting_${meetingId}_${Date.now()}.${fileExt}`;
        const contentTypeHeader = blob.type || 'audio/webm';

        const presignRes = await fetch('/api/v1/meetings/upload-token', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'presign',
            pathname: targetPath,
            contentType: contentTypeHeader,
          }),
        });
        const presignData = presignRes.ok ? await presignRes.json() : null;

        if (presignData?.mode === 'r2' && presignData.uploadUrl) {
          const putRes = await fetch(presignData.uploadUrl, {
            method: 'PUT',
            headers: { 'Content-Type': contentTypeHeader },
            body: blob,
          });
          if (!putRes.ok) {
            throw new Error(`R2 direct upload failed: ${putRes.status}`);
          }
          finalBlobUrl = presignData.fileUrl;
        } else {
          const { upload } = await import('@vercel/blob/client');
          const clientUploadResult = await upload(
            targetPath,
            blob,
            {
              access: 'private',
              handleUploadUrl: '/api/v1/meetings/upload-token',
            }
          );
          finalBlobUrl = clientUploadResult.url;
        }
      } catch (clientUploadErr) {
        console.warn('Direct client upload fallback to server API:', clientUploadErr);
      }

      // 2. If direct client upload succeeded, send JSON payload; otherwise fallback to multipart FormData
      let res: Response;
      if (finalBlobUrl) {
        res = await fetch(`/api/v1/meetings/${meetingId}/upload`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            blobUrl: finalBlobUrl,
            durationSec: durationSec || null,
          }),
        });
      } else {
        const formData = new FormData();
        formData.append('file', blob, 'meeting_recording.webm');
        if (durationSec !== undefined) {
          formData.append('duration', durationSec.toString());
        }
        res = await fetch(`/api/v1/meetings/${meetingId}/upload`, {
          method: 'POST',
          body: formData,
        });
      }

      const contentType = res.headers.get('content-type');
      if (res.ok && contentType && contentType.includes('application/json')) {
        const data = await res.json();
        if (data.success) {
          setAudioUploaded(true);
          alert('Audio recording saved successfully!');
          fetchLeadDetails();
        } else {
          alert(data.message || 'Failed to upload audio recording.');
        }
      } else {
        alert('Failed to upload audio recording.');
      }
    } catch (err) {
      console.error('Audio upload error:', err);
      alert('Error uploading audio file.');
    } finally {
      setIsUploadingAudio(false);
    }
  };

  const handleStopMeeting = async (meetingId: number) => {
    if (unsavedAudioPreview && unsavedAudioPreview.meetingId === meetingId) {
      const shouldSave = window.confirm(
        'You have an unsaved audio recording. Would you like to save and upload it before ending the meeting?\n\n• Click OK to Save & Upload\n• Click Cancel to Discard preview'
      );
      if (shouldSave) {
        await handleSaveAudioPreview();
      } else {
        handleDiscardAudioPreview();
      }
    }

    setIsEndingMeeting(true);
    try {
      const res = await fetch(`/api/v1/meetings/${meetingId}/end`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ remark: 'Meeting ended. Waiting for outcome logging.' }),
      });
      const data = await res.json();
      if (data.success) {
        setMediaRecorder(null);
        setShowFormC(true);
      } else {
        alert(data.message || 'Failed to stop meeting.');
      }
    } catch (err) {
      console.error(err);
      alert('Error stopping meeting.');
    } finally {
      setIsEndingMeeting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0D1117] flex items-center justify-center">
        <Sun className="w-12 h-12 text-[#4F7D32] animate-spin" />
      </div>
    );
  }

  if (!lead) {
    return (
      <div className="min-h-screen bg-[var(--bg-main)] flex items-center justify-center">
        <p className="text-sm text-[var(--text-secondary)]">Lead not found</p>
      </div>
    );
  }

  const stageBadge = getLeadEffectiveStage(lead);

  // Helper variables to govern order form disable state
  const isOrderFormLocked = lead.order?.status !== 'draft';
  const isOrderFormDisabled = (!hasPermission('sales:order_punch') && !hasPermission('orders:create')) || isOrderFormLocked;

  // Helper variables to govern lead edit locks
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
    ['admin', 'director'].includes(baseRole) || 
    user?.department?.name === 'IT';

  if (!canViewLeadDetails) {
    return (
      <div className="max-w-4xl mx-auto my-12 p-8 bg-[#161B22] border border-red-500/30 rounded-2xl text-center space-y-4 shadow-2xl">
        <div className="w-14 h-14 bg-red-500/10 border border-red-500/20 rounded-2xl flex items-center justify-center mx-auto text-red-400">
          <Lock className="w-7 h-7" />
        </div>
        <h2 className="text-xl font-bold text-white tracking-wide">Lead Workspace Access Restricted</h2>
        <p className="text-xs text-[var(--text-secondary)] max-w-md mx-auto leading-relaxed">
          You do not have permission to view full customer lead details, journey logs, meeting details, or order documents.
        </p>
        <div className="pt-2">
          <Link
            href="/leads"
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[var(--bg-card)] border border-[var(--border-color)] hover:bg-[var(--bg-card)] text-white rounded-xl text-xs font-bold transition-all"
          >
            &larr; Back to Leads Pipeline
          </Link>
        </div>
      </div>
    );
  }
  const isPsaUser = baseRole === 'psa';
  const isSalesUser = ['consultant', 'tl', 'manager'].includes(baseRole) && !user?.role.includes('finance') && !user?.role.includes('operations') && !user?.role.includes('admin') && !user?.role.includes('it');
  
  const isLeadUnassigned = !lead.assignedConsultantId && !lead.assignedTlId && !lead.assignedManagerId && !lead.consultant?.id && !lead.tl?.id && !lead.manager?.id;
  const isPsaLocked = isPsaUser && [8, 9, 13].includes(lead.status);
  const isSalesLocked = isSalesUser && lead.order && lead.order.status !== 'draft';
  const isLeadLocked = isPsaLocked || isSalesLocked || isLeadUnassigned;

  // Calculate dynamic allowed transitions for select input
  const nextStageIds = ALLOWED_TRANSITIONS[lead.status] || [];
  const isUserAdmin = ['admin', 'director'].includes(user?.role || '') || user?.role?.startsWith('admin:');
  let roleFilteredNextStages = nextStageIds.filter((statusNum) => {
    if (isLeadLocked) return false;
    if (statusNum === 1 && !isUserAdmin) return false;
    if (!hasPermission('sales:stage_change') && !hasPermission('leads:change_status') && !isUserAdmin) return false;
    // Transitioning to stage 8 (Meeting Booked) requires meeting booking permission
    if (statusNum === 8) {
      return hasPermission('sales:meeting_book') || hasPermission('leads:book_meeting') || isUserAdmin;
    }
    // Transitioning to stage 9 (Meeting Done) requires meeting done permission
    if (statusNum === 9) {
      return hasPermission('sales:meeting_done') || hasPermission('leads:meeting_done') || isUserAdmin;
    }
    // Transitioning to stage 13 requires orders:create permission
    if (statusNum === 13) {
      return hasPermission('sales:order_punch') || hasPermission('orders:create') || isUserAdmin;
    }
    return true;
  });

  // Block transition to Stage 6 (Already Installed) if a meeting has been booked or completed, or if lead is in Stage 13
  const hasMeetings = lead.meetings && lead.meetings.length > 0;
  if (hasMeetings || lead.status === 8 || lead.status === 9 || lead.status === 13) {
    roleFilteredNextStages = roleFilteredNextStages.filter((statusNum) => statusNum !== 6);
  }

  // Calculate Order Document uploads checkboxes checks
  const getDocStatus = (docType: string) => {
    const doc = lead.order?.documents.find((d) => d.docType === docType);
    return {
      uploaded: !!doc,
      fileName: doc?.fileName || '',
      id: doc?.id || null,
    };
  };

  const docsChecklist = [
    { type: 'aadhaar', label: 'Aadhaar Card', sublabel: 'National Identity Proof (Front & Back)' },
    { type: 'pan', label: 'PAN Card', sublabel: 'Permanent Account Number Card' },
    { type: 'electricity_bill', label: 'Electricity Bill', sublabel: 'Recent Utility Bill (Max 3 months old)' },
    { type: 'bank_passbook', label: 'Bank Passbook / Cheque', sublabel: 'Bank details for Direct Benefit Subsidy' },
  ];

  const allDocsUploaded = lead.order
    ? docsChecklist.every((item) => getDocStatus(item.type).uploaded)
    : false;

  const canToggleTask = (taskName: string) => {
    if (!user) return false;
    const baseRole = user.role.includes(':') ? user.role.split(':')[0] : user.role;
    if (['admin', 'director'].includes(baseRole)) return true;

    const userDept = (user as any).department?.name || '';
    if (userDept === 'IT') return true;

    const financeTaskNames = ['Verify Documents', 'Verify Payments', 'Ledger Entry'];
    const opsTaskNames = ['Engineering', 'Installation', 'Plant Commissioning', 'Subsidy Applied'];

    if (financeTaskNames.includes(taskName)) return userDept === 'Finance';
    if (opsTaskNames.includes(taskName)) return userDept === 'Operations';

    const task = leadTasks.find(t => t.taskName === taskName);
    if (!task) return false;
    
    if (task.stageNum <= 7) return userDept === 'PSA';
    if (task.stageNum === 8 || task.stageNum === 9 || task.stageNum === 14) return userDept === 'Sales';

    return false;
  };

  const currentStep = (() => {
    if (!lead) return 0;
    if ([1, 2, 3, 5, 7, 10, 11].includes(lead.status)) return 0; // PSA
    if ([8, 9, 14].includes(lead.status)) return 1; // Sales
    if (lead.status === 13) {
      if (!lead.order || lead.order.status === 'draft') return 1; // Sales (Order Punching in progress)
      if (lead.order.status === 'submitted') return 2; // Finance
      if (['finance_verified', 'ops_assigned'].includes(lead.order.status)) return 3; // Operations
      if (lead.order.status === 'completed') return 5; // Completed / Handover (All 5 steps complete)
    }
    if (lead.status === 6 || lead.status === 12) return 5;
    return 0;
  })();

  const steps = [
    { label: 'PSA Calling', desc: 'Calling & Appointment' },
    { label: 'Sales Visit', desc: 'Audit & Deal Close' },
    { label: 'Finance Verify', desc: 'Docs & Payments' },
    { label: 'Ops Install', desc: 'Solar Commissioning' },
    { label: 'Handover', desc: 'Subsidy & Handover' }
  ];

  return (
    <div className="space-y-4 sm:space-y-6 pb-24 sm:pb-64">
      {/* Sequential Department Workflow Stepper */}
      <div className="bg-[var(--bg-card)] border border-[var(--border-color)] rounded-2xl p-3 sm:p-5 shadow-xl">
        <div className="grid grid-cols-5 gap-1.5 sm:gap-6 relative">
          {steps.map((step, idx) => {
            const isCompleted = idx < currentStep;
            const isActive = idx === currentStep;

            return (
              <div key={idx} className="flex flex-col items-center text-center md:items-start md:text-left gap-1.5 sm:gap-3 relative">
                {idx < steps.length - 1 && (
                  <div className="block absolute left-[calc(50%+16px)] md:left-[34px] top-3.5 md:top-4 w-[calc(100%-26px)] md:w-[calc(100%-12px)] h-0.5 bg-black dark:bg-[var(--border-color)] z-0">
                    <div
                      className="h-full transition-all duration-500"
                      style={{
                        backgroundColor: '#4F7D32',
                        width: isCompleted ? '100%' : '0%'
                      }}
                    />
                  </div>
                )}
                
                <div
                  className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full border-2 flex items-center justify-center font-bold text-[11px] sm:text-xs shrink-0 transition-all duration-300 z-10 ${
                    isCompleted
                      ? 'border-black text-white shadow-sm'
                      : isActive
                        ? 'border-black dark:border-[#4F7D32] bg-transparent text-[#4F7D32] scale-105'
                        : 'border-black dark:border-[var(--border-color)] bg-transparent text-black dark:text-[var(--text-muted)]'
                  }`}
                  style={isCompleted ? { backgroundColor: '#4F7D32' } : {}}
                >
                  {isCompleted ? (
                    <Check className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-white stroke-[3]" stroke="#FFFFFF" />
                  ) : (
                    idx + 1
                  )}
                </div>

                <div className="min-w-0 z-10 w-full">
                  <p className={`text-[8px] sm:text-[11px] font-extrabold uppercase tracking-tight sm:tracking-wider leading-tight ${
                    isActive || isCompleted
                      ? 'text-[#4F7D32]'
                      : 'text-black dark:text-[var(--text-secondary)]'
                  }`}>
                    {step.label}
                  </p>
                  <p className="hidden sm:block text-[9px] text-gray-700 dark:text-[var(--text-muted)] mt-0.5 font-semibold truncate uppercase">{step.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Back button & Title Header */}
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3 sm:gap-4">
        <div className="flex items-start sm:items-center gap-2.5 sm:gap-3">
          <Link
            href="/leads"
            className="p-2 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-white transition-all focus:outline-none shrink-0 mt-0.5 sm:mt-0"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] mb-0.5 sm:mb-1 flex-wrap">
              <Link href="/leads" className="hover:text-[#4F7D32] transition-colors">Leads</Link>
              <span>/</span>
              <span>{isEditing ? 'Edit Lead' : 'Lead Workspace'}</span>
              <span>/</span>
              <span className="text-[var(--text-secondary)] font-mono">{lead.leadCode}</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 flex-wrap min-w-0">
                <h1 className="text-lg sm:text-xl font-bold text-white tracking-wide break-words">{lead.customerName}</h1>
                <span className={`text-[10px] font-extrabold px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-lg ${stageBadge.class}`}>
                  {stageBadge.name}
                </span>
                {lead.isUnreachable && lead.status !== 13 && lead.status !== 6 && (
                  <span className="text-[10px] bg-red-500/10 text-red-400 rounded-lg px-2 py-0.5 font-extrabold">
                    Unreachable
                  </span>
                )}
              </div>
              {hasPermission('leads:delete') && (
                <button
                  type="button"
                  onClick={() => handleDeleteLead(lead.id)}
                  className="sm:hidden py-1 px-2 bg-transparent hover:bg-red-50 dark:hover:bg-red-950/25 border border-red-600 dark:border-red-500 !text-red-700 dark:!text-red-400 rounded-lg font-bold text-[10px] shadow-sm transition-all flex items-center gap-1 cursor-pointer font-sans shrink-0 whitespace-nowrap"
                  title={lead.isActive ? "Deactivate Opportunity" : "Delete Lead"}
                >
                  <Trash2 className="w-3 h-3 !text-red-700 dark:!text-red-400 shrink-0" />
                  <span className="!text-red-700 dark:!text-red-400 font-bold">{lead.isActive ? "Deactivate" : "Delete"}</span>
                </button>
              )}
            </div>
            <div className="flex items-center gap-x-2.5 gap-y-1 text-[11px] sm:text-xs text-[var(--text-secondary)] mt-1 flex-wrap">
              <span>Lead ID: <strong className="text-white font-mono">#{lead.leadCode}</strong></span>
              <span className="hidden sm:inline text-slate-650">•</span>
              <span>Mobile: <strong className="text-white font-mono">{lead.mobile}</strong></span>
              {lead.mobileAlt && (
                <>
                  <span className="hidden sm:inline text-slate-650">•</span>
                  <span>Alt Mobile: <strong className="text-white font-mono">{lead.mobileAlt}</strong></span>
                </>
              )}
              {lead.city && (
                <>
                  <span className="hidden sm:inline text-slate-650">•</span>
                  <span>Location: <strong className="text-white">{lead.city}</strong>{lead.division ? ` (${lead.division})` : ''}</span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Action controls */}
        {(hasPermission('leads:edit') || hasPermission('leads:delete') || user?.role === 'admin' || user?.role?.startsWith('admin:') || user?.role === 'director') && (
          <div className="flex gap-2 items-center flex-wrap">
            {(user?.role === 'admin' || user?.role?.startsWith('admin:') || user?.role === 'director') && lead.status !== 1 && lead.status !== 0 && (
              <button
                type="button"
                onClick={() => {
                  setRevertRemark('');
                  setRevertClearHistory(true);
                  setShowRevertFreshModal(true);
                }}
                className="py-2 px-3.5 rounded-lg bg-[#4F7D32]/10 hover:bg-[#4F7D32]/20 text-[#4F7D32] border border-[#4F7D32]/30 transition-all font-bold text-xs flex items-center gap-1.5 cursor-pointer shadow-sm"
              >
                <RotateCcw className="w-3.5 h-3.5 text-[#4F7D32] shrink-0" />
                <span className="text-[#4F7D32] font-bold">Revert to Fresh</span>
              </button>
            )}
            {!lead.isActive && hasPermission('leads:edit') && (
              <button
                onClick={() => handleActivateLead(lead.id)}
                className="py-2 px-4 rounded-lg bg-[#4F7D32]/10 hover:bg-[#4F7D32]/20 text-[#4F7D32] border border-[#4F7D32]/30 transition-all font-bold text-xs flex items-center gap-1.5 cursor-pointer shadow-sm"
              >
                <Check className="w-4 h-4 text-[#4F7D32] shrink-0" />
                <span className="text-[#4F7D32] font-bold">Activate Lead</span>
              </button>
            )}
            {hasPermission('leads:delete') && (
              <button
                onClick={() => handleDeleteLead(lead.id)}
                className="hidden sm:flex py-2 px-4 bg-transparent hover:bg-red-50 dark:hover:bg-red-950/25 border border-red-600 dark:border-red-500 !text-red-700 dark:!text-red-400 rounded-lg font-bold text-xs shadow-sm transition-all items-center gap-1.5 cursor-pointer font-sans"
              >
                <Trash2 className="w-3.5 h-3.5 !text-red-700 dark:!text-red-400 shrink-0" />
                <span className="!text-red-700 dark:!text-red-400 font-bold">{lead.isActive ? "Deactivate Opportunity" : "Delete Lead"}</span>
              </button>
            )}
          </div>
        )}
      </div>

      {lead.status === 0 && (
        <div className="bg-[#4F7D32]/10 border border-[#4F7D32]/20 text-[#4F7D32] p-4 rounded-xl text-xs flex items-start gap-3 shadow-md">
          <AlertTriangle className="w-5 h-5 shrink-0" />
          <div>
            <strong className="text-white font-bold block mb-0.5">Uninitiated Lead Pool</strong>
            This lead is currently in the unassigned pool (Uninitiated). Assign a coordinator to move it to the active Sales Pipeline.
          </div>
        </div>
      )}

      {/* Main tabs container */}
      <div className="bg-[#161B22] border border-[var(--border-color)] rounded-xl shadow-lg overflow-visible">
          {/* Tabs selector */}
          <div className="flex border-b border-[var(--border-color)] bg-[var(--bg-card)] text-xs font-semibold overflow-x-auto whitespace-nowrap scrollbar-none">
            <button
              onClick={() => setActiveTab('info')}
              className={`px-5 py-4 border-b-2 transition-all flex items-center justify-center gap-2 shrink-0 ${
                activeTab === 'info'
                  ? 'border-[#4F7D32] text-[#4F7D32] font-extrabold bg-[#4F7D32]/[0.04]'
                  : 'border-transparent text-[var(--text-secondary)] hover:text-[#4F7D32] dark:hover:text-[#4F7D32] font-semibold'
              }`}
            >
              <User className={`w-4 h-4 ${activeTab === 'info' ? 'text-[#4F7D32]' : ''}`} />
              <span className={activeTab === 'info' ? 'text-[#4F7D32] font-extrabold' : ''}>Info</span>
            </button>
            {!isLeadUnassigned && (lead.status === 9 || roleFilteredNextStages.length > 0) && (
              <button
                onClick={() => setActiveTab('action')}
                className={`px-5 py-4 border-b-2 transition-all flex items-center justify-center gap-2 shrink-0 ${
                  activeTab === 'action'
                    ? 'border-[#4F7D32] text-[#4F7D32] font-extrabold bg-[#4F7D32]/[0.04]'
                    : 'border-transparent text-[var(--text-secondary)] hover:text-[#4F7D32] dark:hover:text-[#4F7D32] font-semibold'
                }`}
              >
                <Layers className={`w-4 h-4 ${activeTab === 'action' ? 'text-[#4F7D32]' : ''}`} />
                <span className={activeTab === 'action' ? 'text-[#4F7D32] font-extrabold' : ''}>Action</span>
              </button>
            )}
            {!isLeadUnassigned && canTrackJourney && (
              <button
                onClick={() => setActiveTab('track')}
                className={`px-5 py-4 border-b-2 transition-all flex items-center justify-center gap-2 shrink-0 ${
                  activeTab === 'track'
                    ? 'border-[#4F7D32] text-[#4F7D32] font-extrabold bg-[#4F7D32]/[0.04]'
                    : 'border-transparent text-[var(--text-secondary)] hover:text-[#4F7D32] dark:hover:text-[#4F7D32] font-semibold'
                }`}
              >
                <Truck className={`w-4 h-4 ${activeTab === 'track' ? 'text-[#4F7D32]' : ''}`} />
                <span className={activeTab === 'track' ? 'text-[#4F7D32] font-extrabold' : ''}>Track Progress</span>
              </button>
            )}
            {!isLeadUnassigned && (lead.status >= 8 || lead.meetings.length > 0) && (
              <button
                onClick={() => setActiveTab('meeting')}
                className={`px-5 py-4 border-b-2 transition-all flex items-center justify-center gap-2 shrink-0 ${
                  activeTab === 'meeting'
                    ? 'border-[#4F7D32] text-[#4F7D32] font-extrabold bg-[#4F7D32]/[0.04]'
                    : 'border-transparent text-[var(--text-secondary)] hover:text-[#4F7D32] dark:hover:text-[#4F7D32] font-semibold'
                }`}
              >
                <Calendar className={`w-4 h-4 ${activeTab === 'meeting' ? 'text-[#4F7D32]' : ''}`} />
                <span className={activeTab === 'meeting' ? 'text-[#4F7D32] font-extrabold' : ''}>Meeting Details</span>
              </button>
            )}
              
            {!isLeadUnassigned && lead.order && (hasPermission('orders:view') || hasPermission('orders:create')) && (
              <button
                onClick={() => setActiveTab('order')}
                className={`px-5 py-4 border-b-2 transition-all flex items-center justify-center gap-2 shrink-0 ${
                  activeTab === 'order'
                    ? 'border-[#4F7D32] text-[#4F7D32] font-extrabold bg-[#4F7D32]/[0.04]'
                    : 'border-transparent text-[var(--text-secondary)] hover:text-[#4F7D32] dark:hover:text-[#4F7D32] font-semibold'
                }`}
              >
                <FileCheck className={`w-4 h-4 ${activeTab === 'order' ? 'text-[#4F7D32]' : ''}`} />
                <span className={activeTab === 'order' ? 'text-[#4F7D32] font-extrabold' : ''}>Order Punching & Documents</span>
              </button>
            )}
              
            </div>

            {/* Tab content panels */}
            <div className="p-6">
              {/* ACTION TAB */}
              {activeTab === 'action' && (
                <div className="space-y-6">
                  {lead.status === 9 && (
                    <div className="bg-[#161B22] border border-[var(--border-color)] rounded-xl p-6 space-y-3">
                      <p className="text-xs text-[var(--text-secondary)] leading-normal">
                        The site meeting has been completed. Please document the client's final outcome or update the pipeline stage below.
                      </p>
                      <button
                        type="button"
                        onClick={() => setShowFormC(true)}
                        className="w-full sm:w-auto py-2.5 px-5 bg-[#4F7D32] hover:bg-[#436A2B] text-white rounded-lg font-bold text-xs shadow-md shadow-[#4F7D32]/20 flex items-center justify-center gap-1.5 transition-all cursor-pointer font-sans"
                      >
                        <Sun className="w-4 h-4 text-white" />
                        <span className="text-white font-bold">Document Meeting Outcome</span>
                      </button>
                    </div>
                  )}

                  {roleFilteredNextStages.length > 0 ? (
                    <div className="bg-[#161B22] border border-[var(--border-color)] rounded-xl p-3.5 sm:p-6 space-y-4 sm:space-y-6">
                      <h3 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-[var(--text-primary)] border-b border-[var(--border-color)] pb-2.5 sm:pb-3 flex items-center gap-2">
                        <Layers className="w-4 h-4 text-[#4F7D32]" />
                        <span>Pipeline Stage Control</span>
                      </h3>

                      {/* Mandatory Stage Tasks Checklist */}
                      <div className="p-3 sm:p-4 bg-[var(--bg-main)] border border-[var(--border-color)] rounded-xl space-y-2.5 sm:space-y-4 shadow-inner">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)] flex items-center gap-2">
                          <Check className="w-3.5 h-3.5 text-[#4F7D32]" />
                          <span>Workflow Requirements Checklist</span>
                        </h4>
                        {leadTasks.length === 0 ? (
                          <p className="text-xs text-[var(--text-muted)] italic">No checklist tasks assigned to this lead.</p>
                        ) : (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            {leadTasks.map((task) => {
                              const allowed = canToggleTask(task.taskName);
                              return (
                                <label
                                  key={task.id}
                                  className={`flex items-start gap-2.5 p-2.5 rounded-xl border text-left transition-all ${
                                    task.isCompleted
                                      ? 'border-[#4F7D32]/40 bg-[#4F7D32]/15 text-[var(--text-secondary)]'
                                      : 'border-[var(--border-color)] bg-[var(--bg-main)] text-[var(--text-primary)]'
                                  } ${allowed ? 'cursor-pointer hover:border-[var(--border-color)] hover:bg-[var(--bg-card)]' : 'opacity-60 cursor-not-allowed'}`}
                                >
                                  <input
                                    type="checkbox"
                                    disabled={!allowed}
                                    checked={task.isCompleted}
                                    onChange={(e) => handleToggleTask(task.id, e.target.checked)}
                                    className="mt-0.5 rounded border-[var(--border-color)] bg-[var(--bg-card)] text-[#4F7D32] focus:ring-blue-500 cursor-pointer"
                                  />
                                  <div className="min-w-0 flex-1">
                                    <p className={`text-xs font-bold ${task.isCompleted ? 'line-through text-[var(--text-muted)]' : 'text-[var(--text-primary)]'}`}>
                                      {task.taskName}
                                    </p>
                                    <p className="text-[9px] text-[var(--text-muted)] mt-0.5 uppercase tracking-wide font-mono font-semibold">
                                      {task.isMandatory ? 'Mandatory' : 'Optional'} 
                                      {task.isCompleted && ` • Done by ${task.completedBy?.name || 'User'}`}
                                    </p>
                                  </div>
                                </label>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      <form onSubmit={handleStatusSubmit} className="space-y-4">
                        {/* Visual Custom Status Selector */}
                        <div>
                          <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-2 sm:mb-2.5">Select Next Status</label>
                          <div className="grid grid-cols-2 gap-2 max-h-none sm:max-h-[350px] sm:overflow-y-auto sm:pr-1">
                            {roleFilteredNextStages.map((statusNum) => {
                              const config = getStageConfig(statusNum);
                              const isSelected = newStatus === statusNum.toString();
                              return (
                                <button
                                  key={statusNum}
                                  type="button"
                                  onClick={() => setNewStatus(statusNum.toString())}
                                  className={`flex items-center sm:items-start gap-2 sm:gap-3 p-2 sm:p-2.5 rounded-xl border text-left transition-all duration-200 cursor-pointer outline-none relative overflow-hidden ${
                                    isSelected
                                      ? `${config.text} ${config.bg} border-[#4F7D32] bg-[#4F7D32]/[0.03] ring-1 ring-[#4F7D32]/20 sm:translate-x-[2px]`
                                      : `border-[var(--border-color)]/80 bg-[var(--bg-main)] text-[var(--text-secondary)] hover:border-[var(--border-color)] hover:bg-[var(--bg-card)] hover:text-[var(--text-primary)]`
                                  }`}
                                >
                                  <div className={`p-1 sm:p-1.5 rounded-lg border shrink-0 ${
                                    isSelected
                                      ? `bg-[#4F7D32]/10 border-[#4F7D32]/30 text-[#4F7D32]`
                                      : `bg-[var(--bg-card)] border-[var(--border-color)] text-[var(--text-secondary)]`
                                  } transition-all`}>
                                    {renderStageIcon(config.icon, "w-3.5 h-3.5 sm:w-4 sm:h-4")}
                                  </div>
                                  <div className="flex-1 min-w-0 pr-3 sm:pr-4">
                                    <p className="text-[10px] sm:text-xs font-bold uppercase tracking-tight sm:tracking-wider leading-tight">{config.name}</p>
                                    <p className="hidden sm:block text-[10px] text-[var(--text-muted)] font-medium truncate mt-0.5">{config.desc}</p>
                                  </div>
                                  {isSelected && (
                                    <div className="absolute right-1.5 top-1.5 sm:right-3 sm:top-3.5 w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-full bg-[#4F7D32] text-white flex items-center justify-center">
                                      <Check className="w-2.5 h-2.5 sm:w-3 sm:h-3 stroke-[3]" />
                                    </div>
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {/* Conditional Fields: Stage 3 (Follow Up) details */}
                        {parseInt(newStatus, 10) === 3 && (
                          <div className="space-y-4 p-3 bg-[var(--bg-main)] border border-[var(--border-color)] rounded-lg animate-fade-in">
                            <div>
                              <label className="block text-[10px] font-semibold text-[var(--text-secondary)] mb-1">Sub-Type</label>
                              <CustomSelect
                                value={followUpSub}
                                onChange={(val) => setFollowUpSub(val)}
                                options={[
                                  { value: 'warm', label: 'Warm Lead' },
                                  { value: 'hot', label: 'Hot Lead' },
                                ]}
                              />
                            </div>
                            <div>
                              <label className="block text-[10px] font-semibold text-[var(--text-secondary)] mb-1">Follow-Up Date & Time *</label>
                              <input
                                type="datetime-local"
                                required
                                value={followUpTime}
                                onChange={(e) => setFollowUpTime(e.target.value)}
                                className="block w-full px-3 py-1.5 bg-[var(--bg-main)] border border-[var(--border-color)] rounded text-[var(--text-primary)] text-[11px]"
                              />
                            </div>
                          </div>
                        )}

                        {/* Conditional Fields: Stage 5 (Call Later) details */}
                        {parseInt(newStatus, 10) === 5 && (
                          <div className="p-3 bg-[var(--bg-main)] border border-[var(--border-color)] rounded-lg animate-fade-in">
                            <label className="block text-[10px] font-semibold text-[var(--text-secondary)] mb-1">Call Back Date & Time *</label>
                            <input
                              type="datetime-local"
                              required
                              value={followUpTime}
                              onChange={(e) => setFollowUpTime(e.target.value)}
                              className="block w-full px-3 py-1.5 bg-[var(--bg-main)] border border-[var(--border-color)] rounded text-[var(--text-primary)] text-[11px]"
                            />
                          </div>
                        )}

                        {/* Conditional Fields: Stage 12 (Can't Fit Solar) details */}
                        {parseInt(newStatus, 10) === 12 && (
                          <div className="p-3 bg-[var(--bg-main)] border border-[var(--border-color)] rounded-lg animate-fade-in">
                            <label className="block text-[10px] font-semibold text-[var(--text-secondary)] mb-1">Reason for Infeasibility</label>
                            <CustomSelect
                              value={disqualifiedReason}
                              onChange={(val) => setDisqualifiedReason(val)}
                              options={[
                                { value: 'Shading Issue', label: 'Too Much Shading' },
                                { value: 'Roof Structure', label: 'Roof Structurally Unsafe' },
                                { value: 'Rented Property', label: 'Rented Property' },
                                { value: 'Landlord Refusal', label: 'Landlord denied NOC' },
                                { value: 'Too Small', label: 'Terrace Area Too Small' },
                                { value: 'Other', label: 'Other' },
                              ]}
                            />
                          </div>
                        )}

                        {/* Conditional Fields: Stage 14 (Meeting Cancelled) details */}
                        {parseInt(newStatus, 10) === 14 && (
                          <div className="p-3 bg-[var(--bg-main)] border border-[var(--border-color)] rounded-lg animate-fade-in space-y-3">
                            <div>
                              <label className="block text-[10px] font-semibold text-[var(--text-secondary)] mb-1">Reason for Cancellation</label>
                              <CustomSelect
                                value={cancelledReason}
                                onChange={(val) => setCancelledReason(val)}
                                options={[
                                  { value: 'Not Interested', label: 'Not Interested' },
                                  { value: 'Reschedule Meeting', label: 'Reschedule Meeting' },
                                  { value: 'Can\'t Fit Solar', label: 'Can\'t Fit Solar' },
                                ]}
                              />
                            </div>
                            {cancelledReason === 'Reschedule Meeting' && (
                              <div className="grid grid-cols-2 gap-2 animate-fade-in">
                                <div>
                                  <label className="block text-[10px] font-semibold text-[var(--text-secondary)] mb-1">Reschedule Date *</label>
                                  <input
                                    type="date"
                                    required
                                    value={rescheduleDate}
                                    onChange={(e) => setRescheduleDate(e.target.value)}
                                    className="block w-full px-3 py-2 bg-[var(--bg-main)] border border-[var(--border-color)] rounded-lg text-white text-xs"
                                  />
                                </div>
                                <div>
                                  <label className="block text-[10px] font-semibold text-[var(--text-secondary)] mb-1">Reschedule Time *</label>
                                  <input
                                    type="time"
                                    required
                                    value={rescheduleTime}
                                    onChange={(e) => setRescheduleTime(e.target.value)}
                                    className="block w-full px-3 py-2 bg-[var(--bg-main)] border border-[var(--border-color)] rounded-lg text-white text-xs"
                                  />
                                </div>
                              </div>
                            )}
                          </div>
                        )}

                        {/* Mandatory Remark */}
                        <div>
                          <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-2">Remarks / Summary of Interaction *</label>
                          <textarea
                            required
                            value={statusRemark}
                            onChange={(e) => setStatusRemark(e.target.value)}
                            placeholder="Enter call notes or reasons for status change..."
                            className="lead-field block w-full px-3 py-2 bg-[var(--bg-main)] border !border-black dark:!border-[var(--border-color)] rounded-lg text-[var(--text-primary)] text-xs h-20 focus:outline-none focus:ring-2 focus:ring-[#4F7D32]/50"
                          />
                        </div>

                        <button
                          type="submit"
                          disabled={!newStatus || isStatusSubmitting}
                          className="w-full py-2.5 px-4 bg-[#4F7D32] hover:bg-[#436A2B] text-white rounded-lg font-bold text-xs shadow-md disabled:opacity-40 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2"
                        >
                          {isStatusSubmitting ? (
                            <>
                              <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                              <span>Saving Status Change...</span>
                            </>
                          ) : (
                            'Save Status Change'
                          )}
                        </button>
                      </form>
                    </div>
                  ) : (
                    <div className="p-6 text-center text-[var(--text-muted)] text-xs italic bg-[var(--bg-card)] border border-[var(--border-color)] rounded-xl">
                      No status transitions or actions are available for this lead at stage: <span className="font-bold text-white uppercase tracking-wider">{stageBadge.name}</span>
                    </div>
                  )}
                </div>
              )}

              {/* TRACK TAB */}
              {activeTab === 'track' && (
                canTrackJourney ? (
                  <div>
                    {(user?.role === 'admin' || user?.role === 'director' || user?.role?.startsWith('admin:')) && (
                      <div className="flex justify-end mb-4">
                        <button
                          type="button"
                          onClick={() => {
                            const doWipe = async () => {
                              try {
                                const res = await fetch(`/api/v1/leads/${leadId}/wipe-tracking`, { method: 'POST' });
                                const data = await res.json();
                                alert(data.message);
                                if (data.success) {
                                  fetchLeadDetails();
                                }
                              } catch (err) {
                                console.error(err);
                                alert('Failed to clear lead tracking journey history.');
                              }
                            };

                            if (typeof window !== 'undefined' && (window as any).showConfirm) {
                              (window as any).showConfirm(
                                'Are you sure you want to wipe tracking journey history for this lead?',
                                doWipe
                              );
                            } else if (confirm('Are you sure you want to wipe tracking journey history for this lead?')) {
                              doWipe();
                            }
                          }}
                          className="py-2 px-4 bg-transparent hover:bg-red-50 dark:hover:bg-red-950/25 border border-red-600 dark:border-red-500 !text-red-700 dark:!text-red-400 rounded-lg font-bold text-xs shadow-sm transition-all flex items-center gap-1.5 cursor-pointer font-sans"
                        >
                          <Trash2 className="w-3.5 h-3.5 !text-red-700 dark:!text-red-400 shrink-0" />
                          <span className="!text-red-700 dark:!text-red-400 font-bold">Wipe Tracking Journey History</span>
                        </button>
                      </div>
                    )}
                    <LeadTrackingTimeline lead={lead} />
                  </div>
                ) : (
                  <div className="p-6 bg-[var(--bg-card)] border border-[var(--border-color)] rounded-xl text-center">
                    <Lock className="w-10 h-10 text-[#4F7D32] mx-auto mb-3" />
                    <h3 className="text-sm font-bold text-white mb-1">Restricted Access</h3>
                    <p className="text-xs text-[var(--text-secondary)]">You do not have permission to view the lead tracking journey history.</p>
                  </div>
                )
              )}

              {/* 1. INFO TAB */}
              {activeTab === 'info' && (
                <div>
                  {isLeadUnassigned ? (
                    <div className="p-3 sm:p-3.5 rounded-xl bg-purple-500/10 border border-purple-500/20 text-[11px] sm:text-xs flex items-start gap-2.5 sm:gap-3 mb-4 sm:mb-6 animate-fade-in-up">
                      <Lock className="w-4 h-4 sm:w-5 sm:h-5 shrink-0 text-[#581c87] dark:text-purple-300 mt-0.5" />
                      <div>
                        <strong className="text-[var(--text-primary)] font-bold block mb-0.5">Lead is Unassigned (Locked)</strong>
                        <p className="text-[#581c87] dark:text-purple-300 font-medium leading-relaxed">
                          This lead is currently unassigned. Pipeline actions and progress tracking are locked. Assign a team member below to unlock full workflow actions and tracking.
                        </p>
                      </div>
                    </div>
                  ) : isLeadLocked && (
                    <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-3 sm:p-4 rounded-xl text-[11px] sm:text-xs flex items-start gap-2.5 sm:gap-3 shadow-md mb-4 sm:mb-6 animate-fade-in-up">
                      <Lock className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
                      <div>
                        <strong className="text-white font-bold block mb-0.5">Lead Details Locked</strong>
                        {isPsaLocked
                          ? "This lead's details are locked for PSA editing because a meeting has been booked. They will unlock if the sales team schedules a follow-up or calls later."
                          : "This lead's details are locked for Sales editing because the order has been submitted to Finance."}
                      </div>
                    </div>
                  )}
                  {!isEditing ? (
                    <div className="grid grid-cols-2 gap-x-4 gap-y-3.5 sm:gap-y-6 sm:gap-x-8">
                      <div>
                        <p className="text-[10px] uppercase font-bold text-[var(--text-muted)] tracking-wider">Full Name</p>
                        <p className="text-xs sm:text-sm font-semibold text-white mt-1 sm:mt-1.5 break-words">{lead.customerName}</p>
                      </div>
                      <div>
                        <p className="text-[10px] uppercase font-bold text-[var(--text-muted)] tracking-wider">Primary Mobile</p>
                        <p className="text-xs sm:text-sm font-mono text-white mt-1 sm:mt-1.5">{lead.mobile}</p>
                      </div>
                      <div>
                        <p className="text-[10px] uppercase font-bold text-[var(--text-muted)] tracking-wider">Alternate Mobile</p>
                        <p className="text-xs sm:text-sm font-mono text-white mt-1 sm:mt-1.5">{lead.mobileAlt || '-'}</p>
                      </div>
                      <div>
                        <p className="text-[10px] uppercase font-bold text-[var(--text-muted)] tracking-wider">Connection Type</p>
                        <p className="text-xs sm:text-sm capitalize text-white mt-1 sm:mt-1.5">{lead.connectionType}</p>
                      </div>
                      <div>
                        <p className="text-[10px] uppercase font-bold text-[var(--text-muted)] tracking-wider">Sanctioned Load (kW)</p>
                        <p className="text-xs sm:text-sm text-white mt-1 sm:mt-1.5">{lead.sanctionedLoadKw ? `${lead.sanctionedLoadKw} kW` : '-'}</p>
                      </div>
                      <div>
                        <p className="text-[10px] uppercase font-bold text-[var(--text-muted)] tracking-wider">Lead Source</p>
                        <p className="text-xs sm:text-sm capitalize text-white mt-1 sm:mt-1.5">{lead.leadSource || '-'}</p>
                      </div>
                      <div>
                        <p className="text-[10px] uppercase font-bold text-[var(--text-muted)] tracking-wider">DisCom Name</p>
                        <p className="text-xs sm:text-sm text-white mt-1 sm:mt-1.5 break-words">{lead.discomName || '-'}</p>
                      </div>
                      <div>
                        <p className="text-[10px] uppercase font-bold text-[var(--text-muted)] tracking-wider">Account ID / Connection No</p>
                        <p className="text-xs sm:text-sm font-mono text-white mt-1 sm:mt-1.5 break-all">{lead.connectionNumber || '-'}</p>
                      </div>
                      {(() => {
                        const siblings = lead.siblingLeads || [];
                        let fallbackLinked: { linkedLeadCode?: string; linkedAccountId?: string } | null = null;
                        if (siblings.length === 0 && lead.otherData) {
                          try {
                            const parsed = typeof lead.otherData === 'string' ? JSON.parse(lead.otherData) : lead.otherData;
                            if (parsed && parsed.linkedLeadCode) {
                              fallbackLinked = {
                                linkedLeadCode: parsed.linkedLeadCode,
                                linkedAccountId: parsed.linkedAccountId,
                              };
                            }
                          } catch (e) {}
                        }

                        if (siblings.length === 0 && !fallbackLinked) return null;

                        // Single Linked Sibling Case
                        if (siblings.length === 1 || (siblings.length === 0 && fallbackLinked)) {
                          const targetCode = siblings[0]?.leadCode || fallbackLinked?.linkedLeadCode;
                          const targetAccId = siblings[0]?.connectionNumber || fallbackLinked?.linkedAccountId || '-';
                          const targetStatus = siblings[0]?.status !== undefined ? STAGE_BADGES[siblings[0].status]?.name : null;

                          return (
                            <div className="md:col-span-3 mt-2 p-3 bg-[#4F7D32]/10 border border-[#4F7D32]/30 rounded-xl flex items-center justify-between gap-3">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-[#4F7D32] font-bold text-xs">🔗 Linked Connection:</span>
                                <span className="text-xs text-[var(--text-secondary)]">
                                  Account ID: <strong className="text-white font-mono">{targetAccId}</strong> (Lead #{targetCode})
                                </span>
                                {targetStatus && (
                                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 font-semibold">
                                    {targetStatus}
                                  </span>
                                )}
                              </div>
                              <Link
                                href={`/leads/${targetCode}`}
                                className="px-3 py-1.5 bg-[#4F7D32] hover:bg-[#436A2B] text-white text-xs font-bold rounded-lg transition-all shrink-0"
                              >
                                View Linked Lead →
                              </Link>
                            </div>
                          );
                        }

                        // Multi-Meter Family Case (2 or more other connections)
                        return (
                          <div className="md:col-span-3 mt-2 p-3.5 bg-[#4F7D32]/10 border border-[#4F7D32]/30 rounded-xl flex flex-col gap-2.5">
                            <div className="flex items-center justify-between">
                              <span className="text-[#4F7D32] font-bold text-xs flex items-center gap-1.5">
                                <span>🔗</span> Linked Connections ({siblings.length} other meters):
                              </span>
                              <span className="text-[11px] text-[var(--text-muted)] font-medium">
                                Multi-Meter Customer
                              </span>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 pt-1">
                              {siblings.map((sib) => {
                                const stageInfo = STAGE_BADGES[sib.status];
                                return (
                                  <div
                                    key={sib.id}
                                    className="p-2.5 bg-[var(--bg-card)]/90 border border-[#4F7D32]/20 hover:border-[#4F7D32]/40 rounded-lg flex items-center justify-between gap-2 transition-all"
                                  >
                                    <div className="min-w-0 flex-1">
                                      <div className="text-xs font-mono font-bold text-white truncate">
                                        Account: {sib.connectionNumber || '-'}
                                      </div>
                                      <div className="flex items-center gap-1.5 mt-0.5">
                                        <span className="text-[10px] text-[#4F7D32] font-mono font-semibold">
                                          #{sib.leadCode}
                                        </span>
                                        {stageInfo && (
                                          <span className="text-[9px] px-1 py-0.2 rounded bg-slate-800/80 text-slate-300 font-medium">
                                            {stageInfo.name}
                                          </span>
                                        )}
                                      </div>
                                    </div>
                                    <Link
                                      href={`/leads/${sib.leadCode}`}
                                      className="px-2.5 py-1 bg-[#4F7D32] hover:bg-[#436A2B] text-white text-[11px] font-bold rounded transition-all shrink-0"
                                    >
                                      View →
                                    </Link>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })()}
                      <div className="col-span-2">
                        <p className="text-[10px] uppercase font-bold text-[var(--text-muted)] tracking-wider">Full Address</p>
                        <p className="text-xs sm:text-sm text-white mt-1 sm:mt-1.5 leading-relaxed">{lead.address}</p>
                      </div>
                      <div>
                        <p className="text-[10px] uppercase font-bold text-[var(--text-muted)] tracking-wider">Pincode / Location</p>
                        <p className="text-sm text-white mt-1.5 flex items-center gap-1.5 flex-wrap">
                          <span>{lead.pinCode} - {lead.city}, {lead.state}</span>
                          {lead.division && (
                            <span className="text-xs bg-[#4F7D32]/10 text-[#4F7D32] border border-[#4F7D32]/20 px-2 py-0.5 rounded-md font-mono">
                              {lead.division} Division
                            </span>
                          )}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] uppercase font-bold text-[var(--text-muted)] tracking-wider">Assigned To</p>
                        <p className="text-sm font-bold mt-1.5 text-[var(--text-primary)]">
                          {(() => {
                            const assigned = getLeadAssignedDisplay(lead, user);
                            return assigned ? (
                              <Link href={`/team?userId=${assigned.id}`} className="text-[var(--text-primary)] hover:text-[#4F7D32] hover:underline">
                                {assigned.name}
                              </Link>
                            ) : (
                              <span className="text-[var(--text-muted)] font-normal italic">Unassigned</span>
                            );
                          })()}
                        </p>
                      </div>

                      {lead.otherData && (() => {
                        try {
                          const parsed = JSON.parse(lead.otherData);
                          return (
                            <div className="col-span-2 pt-4 border-t border-[var(--border-color)]/80">
                              <p className="text-[10px] uppercase font-bold text-[var(--text-muted)] tracking-wider mb-2">CSV Metadata / Extra Fields</p>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-[var(--bg-main)] p-4 rounded-xl border border-[var(--border-color)]/40">
                                {Object.entries(parsed).map(([key, val]: [string, any]) => (
                                  <div key={key}>
                                    <span className="text-[10px] text-slate-450 font-bold block uppercase tracking-wide">{key}</span>
                                    <span className="text-xs text-white mt-1 block leading-normal">{val ? String(val) : '-'}</span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          );
                        } catch (e) {
                          return null;
                        }
                      })()}

                      {/* Single Member Assignment Panel */}
                      {(hasPermission('leads:assign') || user?.role === 'admin' || user?.role === 'director' || user?.role?.startsWith('admin:')) && (
                        <div className="col-span-2 pt-4 sm:pt-6 mt-2 sm:mt-6 border-t border-[var(--border-color)]/80 animate-fade-in">
                          <div className="bg-[#D1EDD3] border border-[var(--border-color)] rounded-2xl p-3.5 sm:p-5 space-y-2.5 sm:space-y-4 shadow-lg" style={{ backgroundColor: '#D1EDD3' }}>
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)] dark:!text-slate-900 flex items-center gap-2">
                                <UserCheck className="w-4 h-4 text-[#4F7D32] shrink-0" />
                                <span className="dark:!text-slate-900">Assign Lead to 1 Member</span>
                              </h4>
                              <span className="hidden sm:inline-block text-[10px] text-[var(--text-secondary)] dark:!text-slate-800 bg-[var(--bg-card)] dark:!bg-white/80 border border-[var(--border-color)] dark:!border-slate-300/80 px-2.5 py-0.5 rounded-full font-mono font-medium shadow-sm">
                                Visible to assigned member & hierarchy above
                              </span>
                            </div>
                            <p className="hidden sm:block text-[11px] text-[var(--text-secondary)] dark:!text-slate-800 leading-relaxed font-medium">
                              Select 1 team member to assign this lead to. The lead will automatically become visible to him and everyone above him in the reporting hierarchy.
                            </p>

                            <div className="flex flex-col sm:flex-row items-center gap-3 pt-1">
                              <div className="w-full sm:flex-1">
                                <UserSelect
                                  users={(() => {
                                    if (!user) return [];
                                    const isTopAdmin = user.role === 'admin' || user.role?.startsWith('admin:') || user.role === 'director' || user.department?.name?.toLowerCase().trim() === 'it';
                                    if (isTopAdmin) return employees;

                                    const descendants = new Set<number>();
                                    const queue: number[] = [user.id];
                                    while (queue.length > 0) {
                                      const currentId = queue.shift()!;
                                      employees.forEach(m => {
                                        if (m.reportsTo === currentId && !descendants.has(m.id)) {
                                          descendants.add(m.id);
                                          queue.push(m.id);
                                        }
                                      });
                                    }

                                    const allowedIds = new Set<number>([user.id, ...Array.from(descendants)]);
                                    return employees.filter(m => allowedIds.has(m.id));
                                  })()}
                                  value={lead.assignedConsultantId || lead.assignedTlId || lead.assignedManagerId || null}
                                  onChange={(val) => handleSingleMemberAssign(val ? String(val) : '')}
                                  placeholder="-- Select Sales Member --"
                                  disabled={assigningMember}
                                  triggerClassName="dark:!bg-white dark:!border-slate-300 dark:!text-slate-900 dark:[&_span]:!text-slate-800 dark:[&_svg]:!text-slate-700 shadow-sm"
                                />
                              </div>
                              {assigningMember && (
                                <div className="flex items-center gap-2 text-xs text-[#4F7D32] font-semibold shrink-0">
                                  <Loader2 className="w-4 h-4 animate-spin" />
                                  <span>Updating...</span>
                                </div>
                              )}
                            </div>


                          </div>
                        </div>
                      )}

                      {/* Edit Trigger */}
                      {hasPermission('leads:edit') && !isLeadLocked && (
                        <div className="md:col-span-2 pt-4 border-t border-[var(--border-color)]/80">
                          <button
                            onClick={() => setIsEditing(true)}
                            className="py-2 px-4 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] hover:border-[var(--border-color)] text-[var(--text-primary)] text-xs font-bold transition-all"
                          >
                            Edit Information
                          </button>
                        </div>
                      )}
                    </div>
                  ) : (
                    // Inline Edit Form A
                    <form onSubmit={handleEditSubmit} className="space-y-6">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Customer Name *</label>
                          <input
                            type="text"
                            required
                            value={editForm.customerName}
                            onChange={(e) => setEditForm({ ...editForm, customerName: e.target.value })}
                            className="block w-full px-3 py-2 bg-[var(--bg-main)] border border-[var(--border-color)] rounded-lg text-white text-xs focus:ring-blue-500"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Alternate Phone</label>
                          <input
                            type="text"
                            value={editForm.mobileAlt}
                            onChange={(e) => setEditForm({ ...editForm, mobileAlt: e.target.value })}
                            className="block w-full px-3 py-2 bg-[var(--bg-main)] border border-[var(--border-color)] rounded-lg text-white text-xs focus:ring-blue-500"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Connection Type</label>
                          <select
                            value={editForm.connectionType}
                            onChange={(e) => setEditForm({ ...editForm, connectionType: e.target.value })}
                            className="block w-full px-3 py-2 bg-[var(--bg-main)] border border-[var(--border-color)] rounded-lg text-white text-xs focus:ring-blue-500"
                          >
                            <option value="residential">Residential</option>
                            <option value="commercial">Commercial</option>
                            <option value="industrial">Industrial</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Sanctioned Load (kW)</label>
                          <input
                            type="number"
                            step="0.1"
                            value={editForm.sanctionedLoadKw}
                            onChange={(e) => setEditForm({ ...editForm, sanctionedLoadKw: e.target.value })}
                            className="block w-full px-3 py-2 bg-[var(--bg-main)] border border-[var(--border-color)] rounded-lg text-white text-xs focus:ring-blue-500"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">DisCom Name</label>
                          <input
                            type="text"
                            value={editForm.discomName}
                            onChange={(e) => setEditForm({ ...editForm, discomName: e.target.value })}
                            className="block w-full px-3 py-2 bg-[var(--bg-main)] border border-[var(--border-color)] rounded-lg text-white text-xs focus:ring-blue-500"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Account ID / Connection No / Consumer No</label>
                          <input
                            type="text"
                            value={editForm.connectionNumber}
                            onChange={(e) => setEditForm({ ...editForm, connectionNumber: e.target.value })}
                            placeholder="e.g. 7419012345 / CA Number"
                            className="block w-full px-3 py-2 bg-[var(--bg-main)] border border-[var(--border-color)] rounded-lg text-white text-xs focus:ring-blue-500 font-mono"
                          />
                        </div>
                        <div className="md:col-span-2">
                          <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Full Address</label>
                          <textarea
                            value={editForm.address}
                            onChange={(e) => setEditForm({ ...editForm, address: e.target.value })}
                            className="block w-full px-3 py-2 bg-[var(--bg-main)] border border-[var(--border-color)] rounded-lg text-white text-xs h-20 focus:ring-blue-500"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Pincode</label>
                          <input
                            type="text"
                            value={editForm.pinCode}
                            onChange={(e) => setEditForm({ ...editForm, pinCode: e.target.value })}
                            className="block w-full px-3 py-2 bg-[var(--bg-main)] border border-[var(--border-color)] rounded-lg text-white text-xs focus:ring-blue-500"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">City</label>
                          <input
                            type="text"
                            value={editForm.city}
                            onChange={(e) => setEditForm({ ...editForm, city: e.target.value })}
                            placeholder="e.g. Varanasi"
                            className="block w-full px-3 py-2 bg-[var(--bg-main)] border border-[var(--border-color)] rounded-lg text-white text-xs focus:ring-blue-500"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Division / Area</label>
                          <input
                            type="text"
                            value={editForm.division}
                            onChange={(e) => setEditForm({ ...editForm, division: e.target.value })}
                            placeholder="e.g. Bhelupur, Sigra, Naini"
                            className="block w-full px-3 py-2 bg-[var(--bg-main)] border border-[var(--border-color)] rounded-lg text-white text-xs focus:ring-blue-500"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">State</label>
                          <input
                            type="text"
                            value={editForm.state}
                            onChange={(e) => setEditForm({ ...editForm, state: e.target.value })}
                            placeholder="e.g. Uttar Pradesh"
                            className="block w-full px-3 py-2 bg-[var(--bg-main)] border border-[var(--border-color)] rounded-lg text-white text-xs focus:ring-blue-500"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Lead Source</label>
                          <select
                            value={editForm.leadSource}
                            onChange={(e) => setEditForm({ ...editForm, leadSource: e.target.value })}
                            className="block w-full px-3 py-2 bg-[var(--bg-main)] border border-[var(--border-color)] rounded-lg text-white text-xs focus:ring-blue-500"
                          >
                            <option value="meta">Meta</option>
                            <option value="discom">Discom</option>
                            <option value="offline_campaign">Offline Campaign</option>
                            <option value="inbound">Inbound</option>
                            <option value="whatsapp">WhatsApp</option>
                            <option value="cold_call">Cold Call</option>
                          </select>
                        </div>

                      </div>

                      <div className="flex gap-3 border-t border-[var(--border-color)]/80 pt-4">
                        <button
                          type="submit"
                          className="py-2 px-4 bg-[#4F7D32] hover:bg-[#436A2B] text-white rounded-lg font-bold text-xs shadow-md shadow-[#4F7D32]/20 transition-all cursor-pointer font-sans"
                        >
                          Save Changes
                        </button>
                        <button
                          type="button"
                          onClick={handleCancelEdit}
                          className="py-2 px-4 bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-secondary)] rounded-lg font-bold text-xs hover:text-white"
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              )}


              {/* 3. MEETING TAB */}
              {activeTab === 'meeting' && (
                <div className="space-y-4 sm:space-y-6">
                  {lead.meetings.length === 0 ? (
                    <div className="p-5 sm:p-6 text-center text-[var(--text-muted)] text-xs italic bg-[var(--bg-card)] border border-[var(--border-color)] rounded-xl">
                      No meetings booked for this lead.
                    </div>
                  ) : (
                    lead.meetings.map((meet, index) => (
                      <div
                        key={meet.id}
                        className="p-3.5 sm:p-5 bg-[var(--bg-card)] border border-[var(--border-color)] rounded-xl space-y-3 sm:space-y-4 shadow-sm"
                      >
                        <div className="flex flex-wrap justify-between items-center gap-2 border-b border-[var(--border-color)] pb-2 sm:pb-2.5">
                          <h4 className="text-xs font-bold text-[#4F7D32] uppercase tracking-wider">
                            Meeting Booking #{lead.meetings.length - index}
                          </h4>
                          {meet.meetingStartedAt && meet.meetingEndedAt && (
                            <span className="text-[10px] bg-[#4F7D32]/10 text-[#4F7D32] border border-[#4F7D32]/20 rounded-full px-2 py-0.5 font-bold uppercase tracking-wider">
                              Completed
                            </span>
                          )}
                          {meet.meetingStartedAt && !meet.meetingEndedAt && (
                            <span className="text-[10px] bg-[#4F7D32]/10 text-[#4F7D32] border border-[#4F7D32]/20 rounded-full px-2 py-0.5 font-bold uppercase tracking-wider flex items-center gap-1.5 animate-pulse">
                              <span className="w-1.5 h-1.5 rounded-full bg-[#4F7D32]" />
                              <span>Active Session</span>
                            </span>
                          )}
                        </div>

                        <div className="grid grid-cols-2 gap-2.5 sm:gap-4 text-xs">
                          <div className="min-w-0">
                            <span className="text-[10px] sm:text-xs text-[var(--text-muted)] uppercase tracking-wider font-semibold block">Scheduled Date / Time</span>
                            <p className="text-xs sm:text-sm font-semibold text-[var(--text-primary)] mt-0.5 sm:mt-1 break-words">
                              {new Date(meet.meetingDate).toLocaleDateString('en-IN', {
                                day: '2-digit',
                                month: 'short',
                                year: 'numeric',
                              })}{' '}
                              at {meet.meetingTime}
                            </p>
                          </div>
                          <div className="min-w-0">
                            <span className="text-[10px] sm:text-xs text-[var(--text-muted)] uppercase tracking-wider font-semibold block">Monthly Bill</span>
                            <p className="text-xs sm:text-sm font-bold text-[var(--text-primary)] mt-0.5 sm:mt-1">₹ {meet.avgMonthlyBill.toLocaleString('en-IN')}</p>
                          </div>
                          <div className="min-w-0">
                            <span className="text-[10px] sm:text-xs text-[var(--text-muted)] uppercase tracking-wider font-semibold block">Meeting Contact</span>
                            <p className="text-xs sm:text-sm text-[var(--text-primary)] mt-0.5 sm:mt-1 font-mono break-all">{meet.mobile}</p>
                          </div>
                          <div className="min-w-0">
                            <span className="text-[10px] sm:text-xs text-[var(--text-muted)] uppercase tracking-wider font-semibold block">Connection Class</span>
                            <p className="text-xs sm:text-sm text-[var(--text-primary)] mt-0.5 sm:mt-1 capitalize">{meet.connectionType}</p>
                          </div>
                          <div className="col-span-2 min-w-0">
                            <span className="text-[10px] sm:text-xs text-[var(--text-muted)] uppercase tracking-wider font-semibold block">Visit Address</span>
                            <p className="text-xs sm:text-sm text-[var(--text-primary)] mt-0.5 sm:mt-1 leading-relaxed break-words">{meet.address} ({meet.pinCode})</p>
                          </div>
                          {meet.notes && (
                            <div className="col-span-2 min-w-0">
                              <span className="text-[10px] sm:text-xs text-[var(--text-muted)] uppercase tracking-wider font-semibold block">Special Instructions</span>
                              <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-1 leading-normal italic bg-[var(--bg-main)] p-2 sm:p-2.5 rounded-lg border border-[var(--border-color)] break-words">
                                "{meet.notes}"
                              </p>
                            </div>
                          )}
                          
                          {/* Assigned Sales Team Member Info & Assignment Button */}
                          <div className="col-span-2 pt-2.5 sm:pt-3 border-t border-[var(--border-color)]/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3">
                            <div className="min-w-0">
                              <span className="text-[var(--text-muted)] uppercase tracking-wider font-semibold text-[10px] block">
                                Assigned Sales Executive
                              </span>
                              {lead.consultant || lead.tl || lead.manager ? (
                                <div className="flex items-center gap-2 mt-1">
                                  <span className="w-2 h-2 rounded-full bg-[#4F7D32] animate-pulse shrink-0" />
                                  <span className="text-xs font-bold text-[var(--text-primary)] break-words">
                                    {getLeadAssignedDisplay(lead, user)?.name || lead.consultant?.name || lead.tl?.name || lead.manager?.name} ({getLeadAssignedDisplay(lead, user)?.role || 'Sales'})
                                  </span>
                                </div>
                              ) : (
                                <div className="flex items-center gap-2 mt-1">
                                  <span className="w-2 h-2 rounded-full bg-amber-400 shrink-0" />
                                  <span className="text-xs text-amber-500 dark:text-amber-300 italic font-medium">
                                    Unassigned (No Sales Member Assigned)
                                  </span>
                                </div>
                              )}
                            </div>

                            {canAssignSalesTeam && (
                              <button
                                type="button"
                                onClick={() => setShowPostMeetingAssignModal(true)}
                                className="w-full sm:w-auto justify-center py-2 sm:py-1.5 px-3.5 bg-[#4F7D32] hover:bg-[#436A2B] text-white rounded-xl text-xs font-bold transition-all shadow-md flex items-center gap-1.5 cursor-pointer shrink-0"
                              >
                                <UserCheck className="w-3.5 h-3.5" />
                                <span>{hasAssignedSalesMember ? 'Reassign Sales Team' : 'Assign Sales Team'}</span>
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Interactive Meeting Controls for Active Lead Meeting */}
                        {canRecordMeeting && lead.status === 8 && index === 0 && (
                          <div className="border-t border-[var(--border-color)]/80 pt-3 sm:pt-4 space-y-3 sm:space-y-4">
                            <h5 className="text-[11px] font-bold text-slate-700 dark:text-slate-350 uppercase tracking-wide">
                              Live Meeting Tracker
                            </h5>
                            
                             {!meet.meetingStartedAt ? (
                              !hasAssignedSalesMember ? (
                                <div className="p-3 sm:p-4 bg-amber-500/10 border border-amber-500/20 rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5 sm:gap-4">
                                  <div className="text-left space-y-0.5">
                                    <span className="text-xs font-bold text-amber-600 dark:text-amber-400 flex items-center gap-1.5">
                                      <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 animate-pulse" />
                                      <span>Sales Team Member Assignment Required</span>
                                    </span>
                                    <p className="text-[11px] text-[var(--text-secondary)]">
                                      A sales team member must be assigned to this lead before the site meeting can be started or audio recorded.
                                    </p>
                                  </div>
                                  {canAssignSalesTeam && (
                                    <button
                                      type="button"
                                      onClick={() => setShowPostMeetingAssignModal(true)}
                                      className="w-full sm:w-auto py-2 px-4 bg-[#4F7D32] hover:bg-[#436A2B] text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-[#4F7D32]/20 cursor-pointer shrink-0"
                                    >
                                      Assign Sales Member →
                                    </button>
                                  )}
                                </div>
                              ) : (
                                <div className="p-4 bg-slate-955/45 border border-slate-855 rounded-xl flex flex-col sm:flex-row items-center justify-between gap-4">
                                  <div className="text-left">
                                    <span className="text-xs font-bold text-white block">Ready to start the site visit?</span>
                                    <p className="text-[10px] text-[var(--text-secondary)] mt-0.5">
                                      This will request microphone and location permissions to log coordinates and record meeting audio.
                                    </p>
                                  </div>
                                  <button
                                    type="button"
                                    disabled={isStartingMeeting}
                                    onClick={() => handleStartMeeting(meet.id)}
                                    className="w-full sm:w-auto py-2.5 px-5 bg-[#4F7D32] hover:bg-[#436A2B] text-white rounded-lg font-bold text-xs flex items-center justify-center gap-1.5 shadow-md shadow-[#4F7D32]/10 disabled:opacity-50 transition-all cursor-pointer"
                                  >
                                    {isStartingMeeting ? (
                                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                    ) : (
                                      <Mic className="w-3.5 h-3.5" />
                                    )}
                                    <span>Start Meeting</span>
                                  </button>
                                </div>
                              )
                            ) : !meet.meetingEndedAt ? (
                              <div className="p-3 sm:p-4 rounded-xl space-y-3 sm:space-y-4 border border-[#C7C078] shadow-xs" style={{ backgroundColor: '#D9D28B' }}>
                                <div className="flex items-center justify-between flex-wrap gap-2 sm:gap-3">
                                  <div className="flex items-center gap-2 min-w-0">
                                    <span className="relative flex h-2 w-2 shrink-0">
                                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                                      <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
                                    </span>
                                    <span className="text-[11px] sm:text-xs font-extrabold text-slate-900 uppercase tracking-wider leading-tight">
                                      Meeting Session In Progress
                                    </span>
                                  </div>
                                  {isRecording && !unsavedAudioPreview && (
                                    <div className="text-xs sm:text-sm font-mono font-bold text-[#4F7D32] bg-white/60 px-2 py-0.5 rounded-md">
                                      {Math.floor(recordingElapsed / 60).toString().padStart(2, '0')}:
                                      {(recordingElapsed % 60).toString().padStart(2, '0')}
                                    </div>
                                  )}
                                  <div className="flex flex-col sm:flex-row flex-wrap gap-2 sm:gap-2.5 items-stretch sm:items-center w-full">
                                    {canRecordMeeting ? (
                                      <>
                                        {/* Unsaved Audio Recording Preview Card */}
                                        {unsavedAudioPreview && unsavedAudioPreview.meetingId === meet.id ? (
                                          <div 
                                            className="w-full p-3 sm:p-4 rounded-xl space-y-2.5 sm:space-y-3 shadow-md border border-[#55634A]" 
                                            style={{ backgroundColor: '#6A795D' }}
                                          >
                                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                              <div className="flex items-center justify-between gap-1.5 w-full sm:w-auto">
                                                <span className="text-[10px] sm:text-xs font-bold text-white uppercase tracking-normal sm:tracking-wider flex items-center gap-1 sm:gap-1.5 drop-shadow-2xs whitespace-nowrap">
                                                  <Mic className="w-3 h-3 sm:w-4 sm:h-4 text-white animate-pulse shrink-0" />
                                                  <span>Audio Preview (Unsaved)</span>
                                                </span>
                                                <div className="sm:hidden text-[10px] font-mono font-bold text-white bg-black/30 px-1.5 py-0.5 rounded-md border border-white/20 shadow-2xs shrink-0">
                                                  {Math.floor(unsavedAudioPreview.durationSec / 60).toString().padStart(2, '0')}:
                                                  {(unsavedAudioPreview.durationSec % 60).toString().padStart(2, '0')}
                                                </div>
                                              </div>
                                              <div className="flex items-center justify-between sm:justify-end gap-2">
                                                <span className="text-[9px] sm:text-[10px] font-extrabold px-2 sm:px-2.5 py-0.5 rounded-full bg-amber-400 text-amber-950 border border-amber-300 shadow-2xs tracking-wide">
                                                  Review Before Saving
                                                </span>
                                                <div className="hidden sm:block text-xs font-mono font-bold text-white bg-black/30 px-2.5 py-0.5 rounded-md border border-white/20 shadow-2xs">
                                                  {Math.floor(unsavedAudioPreview.durationSec / 60).toString().padStart(2, '0')}:
                                                  {(unsavedAudioPreview.durationSec % 60).toString().padStart(2, '0')}
                                                </div>
                                              </div>
                                            </div>

                                            {/* Custom Audio Player with preview URL */}
                                            <BeautifulAudioPlayer
                                              src={unsavedAudioPreview.url}
                                              defaultDuration={unsavedAudioPreview.durationSec}
                                            />

                                            {/* Preview Action Buttons */}
                                            <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-1.5 sm:gap-2 pt-1">
                                              <button
                                                type="button"
                                                disabled={isUploadingAudio}
                                                onClick={handleSaveAudioPreview}
                                                className="col-span-2 sm:col-span-1 py-2 sm:py-2.5 px-3 sm:px-4 bg-[#4A943E] hover:bg-[#3E7D34] text-white rounded-lg font-bold text-[11px] sm:text-xs flex items-center justify-center gap-1.5 shadow-md border border-black/20 disabled:opacity-50 transition-all cursor-pointer"
                                              >
                                                {isUploadingAudio ? (
                                                  <Loader2 className="w-3 h-3 sm:w-3.5 sm:h-3.5 animate-spin text-white" />
                                                ) : (
                                                  <Save className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-white" />
                                                )}
                                                <span>{isUploadingAudio ? 'Uploading to Server...' : 'Save & Upload Audio'}</span>
                                              </button>

                                              <button
                                                type="button"
                                                disabled={isUploadingAudio}
                                                onClick={() => handleRestartFromPreview(meet.id)}
                                                className="py-1.5 sm:py-2.5 px-2 sm:px-3 bg-white hover:bg-slate-50 text-slate-800 border border-black/20 hover:border-amber-500/50 rounded-lg text-[11px] sm:text-xs font-semibold flex items-center justify-center gap-1 sm:gap-1.5 shadow-xs transition-all cursor-pointer whitespace-nowrap"
                                                title="Discard current recording and start fresh"
                                              >
                                                <RotateCcw className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-slate-700 shrink-0" />
                                                <span>Re-Record</span>
                                              </button>

                                              <button
                                                type="button"
                                                disabled={isUploadingAudio}
                                                onClick={handleDiscardAudioPreview}
                                                className="py-1.5 sm:py-2.5 px-2 sm:px-3 bg-white hover:bg-rose-50 text-slate-800 hover:text-rose-600 border border-black/20 hover:border-rose-400/50 rounded-lg text-[11px] sm:text-xs font-semibold flex items-center justify-center gap-1 sm:gap-1.5 shadow-xs transition-all cursor-pointer whitespace-nowrap"
                                                title="Discard this recording"
                                              >
                                                <Trash2 className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-slate-700 hover:text-rose-600 shrink-0" />
                                                <span>Discard</span>
                                              </button>
                                            </div>
                                          </div>
                                        ) : isRecording ? (
                                          <div className="flex items-center gap-1.5 sm:gap-2 w-full sm:w-auto">
                                            <button
                                              type="button"
                                              onClick={handleStopRecording}
                                              className="flex-1 sm:flex-none py-2 sm:py-2.5 px-3 sm:px-4 bg-red-600 hover:bg-red-500 text-white rounded-lg font-bold text-[11px] sm:text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-sm whitespace-nowrap"
                                            >
                                              <Square className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
                                              <span>Stop Recording</span>
                                            </button>

                                            {/* Restart Ongoing Recording (Icon only) */}
                                            <button
                                              type="button"
                                              onClick={() => handleRestartRecording(meet.id)}
                                              className="p-2 sm:p-2.5 bg-[var(--bg-card)] hover:bg-[var(--bg-card)]/80 text-[var(--text-secondary)] hover:text-[#4F7D32] border border-[var(--border-color)] rounded-lg transition-all shadow-sm flex items-center justify-center cursor-pointer active:scale-95 shrink-0"
                                              title="Restart Recording"
                                            >
                                              <RotateCcw className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                                            </button>

                                            {/* Discard / Delete Ongoing Recording (Icon only) */}
                                            <button
                                              type="button"
                                              onClick={() => handleDeleteMeetingAudio(meet.id)}
                                              className="p-2 sm:p-2.5 bg-[var(--bg-card)] hover:bg-red-500/10 text-[var(--text-secondary)] hover:text-red-400 border border-[var(--border-color)] hover:border-red-500/30 rounded-lg transition-all shadow-sm flex items-center justify-center cursor-pointer active:scale-95 shrink-0"
                                              title="Discard / Delete Recording"
                                            >
                                              <Trash2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                                            </button>
                                          </div>
                                        ) : !audioUploaded && !meet.audioRecordingPath ? (
                                          <button
                                            type="button"
                                            onClick={() => handleStartRecordingOnly(meet.id)}
                                            className="w-full sm:w-auto py-2 sm:py-2.5 px-3.5 sm:px-4 bg-[#4F7D32] hover:bg-[#436A2B] text-white rounded-lg font-bold text-[11px] sm:text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-sm"
                                          >
                                            <Mic className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
                                            <span>Start Audio Recording</span>
                                          </button>
                                        ) : (
                                          /* Audio is recorded/uploaded, but meeting is still ongoing (not completed) */
                                          <div className="flex items-center gap-1.5 sm:gap-2 w-full sm:w-auto">
                                            {/* Add New / Re-record Audio (Icon only) */}
                                            <button
                                              type="button"
                                              onClick={() => handleAddNewRecording(meet.id)}
                                              className="p-2 sm:p-2.5 bg-[var(--bg-card)] hover:bg-[var(--bg-card)]/80 text-[var(--text-secondary)] hover:text-[#4F7D32] border border-[var(--border-color)] rounded-lg transition-all shadow-sm flex items-center justify-center cursor-pointer active:scale-95"
                                              title="Record New / Additional Audio"
                                            >
                                              <Plus className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                                            </button>

                                            {/* Restart Recording (Icon only) */}
                                            <button
                                              type="button"
                                              onClick={() => handleRestartRecording(meet.id)}
                                              className="p-2 sm:p-2.5 bg-[var(--bg-card)] hover:bg-[var(--bg-card)]/80 text-[var(--text-secondary)] hover:text-[#4F7D32] border border-[var(--border-color)] rounded-lg transition-all shadow-sm flex items-center justify-center cursor-pointer active:scale-95"
                                              title="Restart Recording"
                                            >
                                              <RotateCcw className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                                            </button>

                                            {/* Delete Audio Recording (Icon only) */}
                                            <button
                                              type="button"
                                              onClick={() => handleDeleteMeetingAudio(meet.id)}
                                              className="p-2 sm:p-2.5 bg-[var(--bg-card)] hover:bg-red-500/10 text-[var(--text-secondary)] hover:text-red-400 border border-[var(--border-color)] hover:border-red-500/30 rounded-lg transition-all shadow-sm flex items-center justify-center cursor-pointer active:scale-95"
                                              title="Delete Audio Recording"
                                            >
                                              <Trash2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                                            </button>
                                          </div>
                                        )}

                                        {(audioUploaded || meet.audioRecordingPath || (!isRecording && !mediaRecorder)) && (
                                          <button
                                            type="button"
                                            disabled={isEndingMeeting || isUploadingAudio}
                                            onClick={() => handleStopMeeting(meet.id)}
                                            className="w-full sm:w-auto py-2 sm:py-2.5 px-3 sm:px-5 bg-[#4F7D32] hover:bg-[#436A2B] text-white rounded-lg font-bold text-[11px] sm:text-xs shadow-md shadow-[#4F7D32]/20 disabled:opacity-50 transition-all flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                                          >
                                            {isEndingMeeting ? (
                                              <Loader2 className="w-3 h-3 sm:w-3.5 sm:h-3.5 animate-spin shrink-0" />
                                            ) : (
                                              <Square className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
                                            )}
                                            <span>Stop Meeting & Log Outcome</span>
                                          </button>
                                        )}

                                        {isUploadingAudio && !unsavedAudioPreview && (
                                          <div className="text-[10px] text-[var(--text-secondary)] flex items-center justify-center gap-1.5 w-full sm:w-auto mt-1 sm:mt-0">
                                            <Loader2 className="w-3.5 h-3.5 animate-spin text-[#4F7D32]" />
                                            <span>Uploading audio file to server...</span>
                                          </div>
                                        )}
                                      </>
                                    ) : (
                                      <span className="text-[10px] text-[var(--text-muted)] italic">🔒 Restricted to Sales team</span>
                                    )}
                                  </div>
                                </div>
                              </div>
                            ) : null}
                          </div>
                        )}

                        {/* Completed Meeting Review & Playback */}
                        {meet.meetingStartedAt && (
                          <div className="border-t border-[var(--border-color)]/80 pt-3 sm:pt-4 space-y-2.5 sm:space-y-3">
                            <h5 className="text-[11px] font-extrabold text-slate-800 dark:text-slate-200 uppercase tracking-wider flex items-center gap-1">
                              <span>Meeting Session Details & Playback</span>
                            </h5>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 sm:gap-4 text-[11px] sm:text-xs bg-[var(--bg-main)] p-3 sm:p-4 border border-[var(--border-color)] rounded-xl">
                              <div>
                                <span className="text-slate-800 dark:text-slate-200 uppercase tracking-wider font-bold text-[10px] sm:text-[11px]">Location Tracked</span>
                                {meet.meetingLatitude && meet.meetingLongitude ? (
                                  <div className="mt-1">
                                    <a
                                      href={`https://www.google.com/maps/search/?api=1&query=${meet.meetingLatitude},${meet.meetingLongitude}`}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="text-[#3E6826] dark:text-[#6BB347] hover:underline inline-flex items-start gap-1.5 font-bold transition-colors duration-150"
                                      title="Open in Google Maps"
                                    >
                                      <MapPin className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#4F7D32] flex-shrink-0 mt-0.5" />
                                      <span className="text-slate-900 dark:text-white hover:text-[#3E6826] dark:hover:text-[#6BB347] font-bold leading-tight">
                                        <MeetingLocationDisplay
                                          latitude={meet.meetingLatitude}
                                          longitude={meet.meetingLongitude}
                                          dbLocality={meet.meetingLocality}
                                          dbCity={meet.meetingCity}
                                          dbPinCode={meet.meetingPinCode}
                                        />
                                      </span>
                                    </a>
                                    <span className="block text-[10px] sm:text-[11px] text-slate-700 dark:text-slate-300 font-semibold mt-0.5 sm:mt-1">({meet.meetingLatitude.toFixed(6)}, {meet.meetingLongitude.toFixed(6)})</span>
                                  </div>
                                ) : (
                                  <div className="flex items-center gap-2 mt-1 flex-wrap">
                                    <p className="text-xs text-slate-700 dark:text-slate-300 font-medium italic">Location permission was denied.</p>
                                    {canRecordMeeting && !meet.meetingEndedAt && (
                                      <button
                                        type="button"
                                        disabled={isRetryingLocation === meet.id}
                                        onClick={async () => {
                                          setIsRetryingLocation(meet.id);
                                          const ok = await syncMeetingLocation(meet.id);
                                          setIsRetryingLocation(null);
                                          if (!ok) {
                                            alert('Could not retrieve GPS location. Please ensure device GPS is turned ON and browser location permission is allowed.');
                                          }
                                        }}
                                        className="py-1 px-2.5 bg-[#4F7D32]/10 hover:bg-[#4F7D32]/20 text-[#4F7D32] border border-[#4F7D32]/30 rounded-md text-[10px] font-bold flex items-center gap-1 transition-all cursor-pointer"
                                        title="Retry fetching GPS location"
                                      >
                                        {isRetryingLocation === meet.id ? (
                                          <Loader2 className="w-3 h-3 animate-spin" />
                                        ) : (
                                          <MapPin className="w-3 h-3" />
                                        )}
                                        <span>Retry Location</span>
                                      </button>
                                    )}
                                  </div>
                                )}
                              </div>
                              <div>
                                <span className="text-slate-800 dark:text-slate-200 uppercase tracking-wider font-bold block text-[10px] sm:text-[11px]">Duration & Timing</span>
                                <div className="mt-1">
                                  <span className="font-extrabold text-[11px] sm:text-xs text-[#2E5A1E] dark:text-[#6BB347] bg-[#4F7D32]/20 border border-[#4F7D32]/40 px-2 sm:px-2.5 py-0.5 rounded-md inline-block shadow-xs">
                                    {meet.meetingDurationSec !== null && meet.meetingDurationSec !== undefined
                                      ? meet.meetingDurationSec >= 60
                                        ? `${Math.floor(meet.meetingDurationSec / 60)}m ${meet.meetingDurationSec % 60}s`
                                        : `${meet.meetingDurationSec}s`
                                      : 'Under 1 minute'}
                                  </span>
                                  <span className="block text-[10px] sm:text-[11px] text-slate-800 dark:text-slate-200 mt-1 font-mono font-bold">
                                    Started: {new Date(meet.meetingStartedAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                                    {meet.meetingEndedAt && (
                                      <>
                                        {' • '}
                                        Ended: {new Date(meet.meetingEndedAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                                      </>
                                    )}
                                  </span>
                                </div>
                              </div>
                              {meet.audioRecordingPath && (() => {
                                const recordings = getMeetingRecordings(meet.audioRecordingPath, meet.meetingDurationSec, meet.meetingStartedAt);
                                if (recordings.length === 0) return null;
                                return (
                                  <div className="md:col-span-2 space-y-2.5 sm:space-y-3 pt-2 border-t border-[var(--border-color)]/60">
                                    <div className="flex items-center justify-between gap-2">
                                      <span className="text-[var(--text-muted)] uppercase tracking-wider font-semibold block text-[11px] sm:text-xs">
                                        Recorded Audio Sessions ({recordings.length})
                                      </span>
                                      {!meet.meetingEndedAt && recordings.length > 1 && (
                                        <button
                                          type="button"
                                          onClick={() => handleDeleteMeetingAudio(meet.id)}
                                          className="text-[10px] text-slate-400 hover:text-red-400 flex items-center gap-1 transition-colors cursor-pointer shrink-0"
                                          title="Delete all recordings"
                                        >
                                          <Trash2 className="w-3 h-3" />
                                          <span>Delete All</span>
                                        </button>
                                      )}
                                    </div>

                                    <div className="space-y-2.5 sm:space-y-3">
                                      {recordings.map((rec, idx) => (
                                        <div
                                          key={rec.index ?? idx}
                                          className="p-2.5 sm:p-3.5 bg-[var(--bg-card)] border border-[var(--border-color)] rounded-xl space-y-2 sm:space-y-2.5"
                                        >
                                          <div className="flex items-center justify-between flex-wrap gap-1.5 sm:gap-2">
                                            <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                                              <span className="text-[10px] sm:text-[11px] font-bold px-2 sm:px-2.5 py-0.5 rounded-md bg-[var(--bg-main)] text-[var(--text-primary)] border border-[var(--border-color)]">
                                                Recording #{idx + 1}
                                              </span>
                                              {rec.durationSec ? (
                                                <span className="text-[10px] sm:text-[11px] text-[#4F7D32] font-mono font-bold">
                                                  {rec.durationSec >= 60
                                                    ? `${Math.floor(rec.durationSec / 60)}m ${rec.durationSec % 60}s`
                                                    : `${rec.durationSec}s`}
                                                </span>
                                              ) : null}
                                              {rec.createdAt ? (
                                                <span className="text-[10px] text-[var(--text-muted)]">
                                                  {new Date(rec.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                                                </span>
                                              ) : null}
                                            </div>

                                            <div className="flex items-center gap-1.5 sm:gap-2">
                                              {/* Download Recording */}
                                              <a
                                                href={`/api/v1/meetings/${meet.id}/audio?index=${rec.index}&download=true`}
                                                download={`meeting-${meet.id}-recording-${idx + 1}.webm`}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="text-[10px] sm:text-[11px] font-bold text-[#4F7D32] hover:underline flex items-center gap-1 cursor-pointer py-1 px-2 sm:px-2.5 rounded-lg bg-[var(--bg-main)] border border-[var(--border-color)] transition-all"
                                                title={`Download Recording #${idx + 1}`}
                                              >
                                                <Download className="w-3 h-3 text-[#4F7D32]" />
                                                <span>Download</span>
                                              </a>

                                              {/* Individual Grey Delete Button (Locked when meeting ended) */}
                                              {!meet.meetingEndedAt && (
                                                <button
                                                  type="button"
                                                  onClick={() => handleDeleteIndividualAudio(meet.id, rec.index)}
                                                  className="p-1.5 bg-[var(--bg-main)] hover:bg-slate-700/30 text-slate-400 hover:text-red-400 border border-[var(--border-color)] rounded-lg transition-all shadow-sm flex items-center justify-center cursor-pointer active:scale-95"
                                                  title={`Delete Recording #${idx + 1}`}
                                                >
                                                  <Trash2 className="w-3.5 h-3.5" />
                                                </button>
                                              )}
                                            </div>
                                          </div>

                                          <BeautifulAudioPlayer
                                            src={`/api/v1/meetings/${meet.id}/audio?index=${rec.index}`}
                                            defaultDuration={rec.durationSec}
                                          />
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                );
                              })()}
                            </div>
                          </div>
                        )}

                      </div>
                    ))
                  )}
                </div>
              )}
              

              {/* 4. ORDER PUNCHING TAB */}
              {activeTab === 'order' && lead.order && (
                <div className="space-y-5 sm:space-y-8">
                  {lead.order.status === 'draft' && lead.order.rejectionReason && (
                    <div className="p-3 sm:p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-450 text-[11px] sm:text-xs leading-normal flex items-start gap-2.5">
                      <AlertTriangle className="w-4 h-4 sm:w-5 sm:h-5 text-rose-500 shrink-0 animate-pulse mt-0.5" />
                      <div>
                        <strong className="text-[var(--text-primary)] block mb-1">⚠️ Order Rejected by Finance:</strong> 
                        <span className="text-[var(--text-primary)]">{lead.order.rejectionReason}</span>
                        <p className="mt-2 text-[var(--text-secondary)]">
                          Please rectify the details or documents below and click the **Submit Order for Approval** button at the bottom to send it back to the Finance team.
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Order Details form */}
                  <div>
                    <h3 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-[var(--text-primary)] mb-3 sm:mb-4 break-words">
                      Order Punching details (Order Code: {lead.order.orderCode})
                    </h3>
                    
                    {isOrderFormLocked ? (
                      <div className="mb-4 sm:mb-6 p-3 sm:p-4 rounded-xl bg-[var(--bg-main)] border border-[var(--border-color)] text-[var(--text-secondary)] text-[11px] sm:text-xs leading-normal flex items-start gap-2.5">
                        <Lock className="w-4 h-4 sm:w-5 sm:h-5 text-[#4F7D32] shrink-0 mt-0.5" />
                        <div>
                          <strong className="text-[var(--text-primary)]">Order Details Locked:</strong> This order has been submitted to Finance (Current Status: <span className="font-bold text-[#4F7D32] capitalize">{lead.order.status}</span>). You can no longer modify the punching fields unless sent back to draft by Finance.
                        </div>
                      </div>
                    ) : null}

                    <form onSubmit={handleOrderDetailsSave} className="space-y-4 sm:space-y-6">
                      <div className="grid grid-cols-2 md:grid-cols-2 gap-2.5 sm:gap-4">
                        <div className="col-span-2 sm:col-span-1">
                          <label className="block text-[10px] sm:text-xs font-semibold text-[var(--text-secondary)] mb-1">Account ID / Connection No / Consumer No *</label>
                          <input
                            type="text"
                            required
                            disabled={isOrderFormDisabled}
                            value={orderForm.connectionNumber}
                            onChange={(e) => setOrderForm({ ...orderForm, connectionNumber: e.target.value })}
                            className="lead-field block w-full px-2.5 py-1.5 sm:px-3 sm:py-2 bg-[var(--bg-main)] border !border-black dark:!border-[var(--border-color)] rounded-lg text-[var(--text-primary)] text-xs disabled:opacity-50 focus:border-[#4F7D32] focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] sm:text-xs font-semibold text-[var(--text-secondary)] mb-1">System Size (kW) *</label>
                          <input
                            type="number"
                            step="0.1"
                            required
                            disabled={isOrderFormDisabled}
                            value={orderForm.systemSizeKw}
                            onChange={(e) => setOrderForm({ ...orderForm, systemSizeKw: e.target.value })}
                            className="lead-field block w-full px-2.5 py-1.5 sm:px-3 sm:py-2 bg-[var(--bg-main)] border !border-black dark:!border-[var(--border-color)] rounded-lg text-[var(--text-primary)] text-xs disabled:opacity-50 focus:border-[#4F7D32] focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] sm:text-xs font-semibold text-[var(--text-secondary)] mb-1">Total Value (₹) *</label>
                          <input
                            type="number"
                            required
                            disabled={isOrderFormDisabled}
                            value={orderForm.totalValue}
                            onChange={(e) => setOrderForm({ ...orderForm, totalValue: e.target.value })}
                            className="lead-field block w-full px-2.5 py-1.5 sm:px-3 sm:py-2 bg-[var(--bg-main)] border !border-black dark:!border-[var(--border-color)] rounded-lg text-[var(--text-primary)] text-xs disabled:opacity-50 focus:border-[#4F7D32] focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] sm:text-xs font-semibold text-[var(--text-secondary)] mb-1">Down Payment (₹) *</label>
                          <input
                            type="number"
                            required
                            disabled={isOrderFormDisabled}
                            value={orderForm.downPayment}
                            onChange={(e) => setOrderForm({ ...orderForm, downPayment: e.target.value })}
                            className="lead-field block w-full px-2.5 py-1.5 sm:px-3 sm:py-2 bg-[var(--bg-main)] border !border-black dark:!border-[var(--border-color)] rounded-lg text-[var(--text-primary)] text-xs disabled:opacity-50 focus:border-[#4F7D32] focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] sm:text-xs font-semibold text-[var(--text-secondary)] mb-1">Transaction Method</label>
                          <CustomSelect
                            value={orderForm.paymentMethod}
                            disabled={isOrderFormDisabled}
                            onChange={(val) => setOrderForm({ ...orderForm, paymentMethod: val })}
                            options={[
                              { value: 'cash', label: 'Cash' },
                              { value: 'upi', label: 'UPI' },
                              { value: 'cheque', label: 'Cheque' },
                              { value: 'neft', label: 'NEFT / RTGS' },
                              { value: 'bank_transfer', label: 'Bank Transfer' },
                            ]}
                          />
                        </div>
                        <div className="col-span-2 sm:col-span-1">
                          <label className="block text-[10px] sm:text-xs font-semibold text-[var(--text-secondary)] mb-1">Transaction Reference</label>
                          <input
                            type="text"
                            disabled={isOrderFormDisabled}
                            value={orderForm.transactionRef}
                            onChange={(e) => setOrderForm({ ...orderForm, transactionRef: e.target.value })}
                            placeholder="UPI Reference / Cheque ID / NEFT number"
                            className="lead-field block w-full px-2.5 py-1.5 sm:px-3 sm:py-2 bg-[var(--bg-main)] border !border-black dark:!border-[var(--border-color)] rounded-lg text-[var(--text-primary)] text-xs disabled:opacity-50 focus:border-[#4F7D32] focus:outline-none"
                          />
                        </div>

                        <div className="col-span-2 p-3 sm:p-4 bg-[var(--bg-card)] border border-black dark:border-[var(--border-color)] rounded-xl space-y-2.5 sm:space-y-3">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] sm:text-xs font-bold text-slate-350 uppercase tracking-wider">Downpayment Receipt</span>
                            {getDocStatus('downpayment_receipt').uploaded && (
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#4F7D32]/10 text-[#4F7D32] border border-[#4F7D32]/20 uppercase tracking-wider shrink-0">
                                Uploaded
                              </span>
                            )}
                          </div>

                          {getDocStatus('downpayment_receipt').uploaded ? (
                            <div className="p-2.5 sm:p-3 bg-[var(--bg-main)] border border-[var(--border-color)] rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-3">
                              <div className="flex items-center gap-2 min-w-0">
                                <FileText className="w-4 h-4 text-[#4F7D32] shrink-0" />
                                <span className="text-xs text-slate-350 truncate">{getDocStatus('downpayment_receipt').fileName}</span>
                              </div>
                              <div className="flex items-center gap-2 shrink-0 justify-end">
                                <button
                                  type="button"
                                  onClick={() => handleDownloadDoc(
                                    `/api/v1/orders/${lead.order?.id}/documents/${getDocStatus('downpayment_receipt').id}`,
                                    getDocStatus('downpayment_receipt').fileName || 'downpayment_receipt'
                                  )}
                                  className="py-1 px-2.5 bg-[var(--bg-card)] hover:bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-primary)] hover:text-white rounded-lg text-[10px] font-semibold flex items-center gap-1.5 transition-all cursor-pointer"
                                  title="Download Receipt"
                                >
                                  <Download className="w-3 h-3 text-[#4F7D32]" />
                                  <span>Download</span>
                                </button>
                                {isPreviewable(getDocStatus('downpayment_receipt').fileName) && (
                                  <button
                                    type="button"
                                    onClick={() => handlePreviewDoc(
                                      `/api/v1/orders/${lead.order?.id}/documents/${getDocStatus('downpayment_receipt').id}`,
                                      getDocStatus('downpayment_receipt').fileName,
                                      `Downpayment Receipt: ${getDocStatus('downpayment_receipt').fileName}`
                                    )}
                                    className="py-1 px-2.5 bg-[var(--bg-card)] hover:bg-[var(--bg-card)] border border-[var(--border-color)] text-[#4F7D32] hover:text-[#4F7D32] dark:hover:text-[#4F7D32] rounded-lg text-[10px] font-semibold flex items-center gap-1 transition-all cursor-pointer"
                                    title="Preview Receipt"
                                  >
                                    <Eye className="w-3 h-3" />
                                    <span>Preview</span>
                                  </button>
                                )}
                                {!isOrderFormDisabled && (
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteDocument('downpayment_receipt', getDocStatus('downpayment_receipt').id!)}
                                    className="py-1 px-2 bg-[var(--bg-card)] hover:bg-red-950/20 border border-[var(--border-color)] hover:border-red-900/30 text-red-400 hover:text-red-300 rounded-lg text-[10px] font-semibold flex items-center gap-1 transition-all cursor-pointer"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </button>
                                )}
                              </div>
                            </div>
                          ) : (
                            <div className="flex flex-col sm:flex-row gap-2.5 sm:gap-3">
                              <label className={`flex-1 border-2 border-dashed rounded-xl p-3 sm:p-4 flex flex-col items-center justify-center text-center transition-all ${
                                isOrderFormDisabled 
                                  ? 'border-black/30 dark:border-[var(--border-color)] bg-[var(--bg-main)] cursor-not-allowed opacity-60' 
                                  : uploadingDoc === 'downpayment_receipt'
                                    ? 'border-blue-500/50 bg-[#4F7D32]/[0.02] cursor-wait' 
                                    : 'border-black dark:border-[var(--border-color)] hover:border-black dark:hover:border-[var(--border-color)] bg-[var(--bg-main)] hover:bg-[var(--bg-card)] cursor-pointer'
                              }`}>
                                {uploadingDoc === 'downpayment_receipt' ? (
                                  <div className="flex flex-col items-center gap-1.5 py-1">
                                    <Loader2 className="w-5 h-5 text-[#4F7D32] animate-spin" />
                                    <span className="text-xs font-semibold text-[#4F7D32]">Uploading receipt...</span>
                                  </div>
                                ) : (
                                  <div className="flex flex-col items-center gap-1.5 py-1">
                                    <Upload className="w-4 h-4 text-[var(--text-secondary)]" />
                                    <span className="text-xs font-semibold text-[var(--text-primary)]">Click to upload receipt</span>
                                    <span className="text-[10px] text-[var(--text-muted)]">PDF, JPG, or PNG (Max 5MB)</span>
                                  </div>
                                )}
                                <input
                                  type="file"
                                  className="hidden"
                                  disabled={uploadingDoc !== null || isOrderFormDisabled}
                                  onChange={(e) => handleFileChange('downpayment_receipt', e)}
                                />
                              </label>

                              {!isOrderFormDisabled && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setCameraModal({
                                      isOpen: true,
                                      onCapture: (file) => executeDocUpload('downpayment_receipt', file)
                                    });
                                  }}
                                  className="sm:w-48 py-2.5 sm:py-4 px-3 sm:px-4 bg-[#4A943E] hover:bg-[#3E7D34] border border-[#4A943E] text-white rounded-xl text-xs font-bold transition-all cursor-pointer flex flex-row sm:flex-col items-center justify-center gap-2 shadow-sm"
                                >
                                  <Camera className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
                                  <span>Open Camera</span>
                                </button>
                              )}
                            </div>
                          )}
                        </div>

                        {/* Order Confirmation Receipt (OCR) */}
                        <div className="col-span-2 p-3 sm:p-4 bg-[var(--bg-card)] border border-black dark:border-[var(--border-color)] rounded-xl space-y-2.5 sm:space-y-3">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] sm:text-xs font-bold text-slate-350 uppercase tracking-wider">Order Confirmation Receipt (OCR)</span>
                            {getDocStatus('order_confirmation_receipt').uploaded && (
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#4F7D32]/10 text-[#4F7D32] border border-[#4F7D32]/20 uppercase tracking-wider shrink-0">
                                Uploaded
                              </span>
                            )}
                          </div>

                          {getDocStatus('order_confirmation_receipt').uploaded ? (
                            <div className="p-2.5 sm:p-3 bg-[var(--bg-main)] border border-[var(--border-color)] rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-3">
                              <div className="flex items-center gap-2 min-w-0">
                                <FileText className="w-4 h-4 text-[#4F7D32] shrink-0" />
                                <span className="text-xs text-slate-350 truncate">{getDocStatus('order_confirmation_receipt').fileName}</span>
                              </div>
                              <div className="flex items-center gap-2 shrink-0 justify-end">
                                <button
                                  type="button"
                                  onClick={() => handleDownloadDoc(
                                    `/api/v1/orders/${lead.order?.id}/documents/${getDocStatus('order_confirmation_receipt').id}`,
                                    getDocStatus('order_confirmation_receipt').fileName || 'order_confirmation_receipt'
                                  )}
                                  className="py-1 px-2.5 bg-[var(--bg-card)] hover:bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-primary)] hover:text-white rounded-lg text-[10px] font-semibold flex items-center gap-1.5 transition-all cursor-pointer"
                                  title="Download Receipt"
                                >
                                  <Download className="w-3 h-3 text-[#4F7D32]" />
                                  <span>Download</span>
                                </button>
                                {isPreviewable(getDocStatus('order_confirmation_receipt').fileName) && (
                                  <button
                                    type="button"
                                    onClick={() => handlePreviewDoc(
                                      `/api/v1/orders/${lead.order?.id}/documents/${getDocStatus('order_confirmation_receipt').id}`,
                                      getDocStatus('order_confirmation_receipt').fileName,
                                      `Order Confirmation Receipt (OCR): ${getDocStatus('order_confirmation_receipt').fileName}`
                                    )}
                                    className="py-1 px-2.5 bg-[var(--bg-card)] hover:bg-[var(--bg-card)] border border-[var(--border-color)] text-[#4F7D32] hover:text-[#4F7D32] dark:hover:text-[#4F7D32] rounded-lg text-[10px] font-semibold flex items-center gap-1 transition-all cursor-pointer"
                                    title="Preview Receipt"
                                  >
                                    <Eye className="w-3 h-3" />
                                    <span>Preview</span>
                                  </button>
                                )}
                                {!isOrderFormDisabled && (
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteDocument('order_confirmation_receipt', getDocStatus('order_confirmation_receipt').id!)}
                                    className="py-1 px-2 bg-[var(--bg-card)] hover:bg-red-950/20 border border-[var(--border-color)] hover:border-red-900/30 text-red-400 hover:text-red-300 rounded-lg text-[10px] font-semibold flex items-center gap-1 transition-all cursor-pointer"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </button>
                                )}
                              </div>
                            </div>
                          ) : (
                            <div className="flex flex-col sm:flex-row gap-2.5 sm:gap-3">
                              <label className={`flex-1 border-2 border-dashed rounded-xl p-3 sm:p-4 flex flex-col items-center justify-center text-center transition-all ${
                                isOrderFormDisabled 
                                  ? 'border-black/30 dark:border-[var(--border-color)] bg-[var(--bg-main)] cursor-not-allowed opacity-60' 
                                  : uploadingDoc === 'order_confirmation_receipt'
                                    ? 'border-blue-500/50 bg-[#4F7D32]/[0.02] cursor-wait' 
                                    : 'border-black dark:border-[var(--border-color)] hover:border-black dark:hover:border-[var(--border-color)] bg-[var(--bg-main)] hover:bg-[var(--bg-card)] cursor-pointer'
                              }`}>
                                {uploadingDoc === 'order_confirmation_receipt' ? (
                                  <div className="flex flex-col items-center gap-1.5 py-1">
                                    <Loader2 className="w-5 h-5 text-[#4F7D32] animate-spin" />
                                    <span className="text-xs font-semibold text-[#4F7D32]">Uploading receipt...</span>
                                  </div>
                                ) : (
                                  <div className="flex flex-col items-center gap-1.5 py-1">
                                    <Upload className="w-4 h-4 text-[var(--text-secondary)]" />
                                    <span className="text-xs font-semibold text-[var(--text-primary)]">Click to upload OCR receipt</span>
                                    <span className="text-[10px] text-[var(--text-muted)]">PDF, JPG, or PNG (Max 5MB)</span>
                                  </div>
                                )}
                                <input
                                  type="file"
                                  className="hidden"
                                  disabled={uploadingDoc !== null || isOrderFormDisabled}
                                  onChange={(e) => handleFileChange('order_confirmation_receipt', e)}
                                />
                              </label>

                              {!isOrderFormDisabled && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setCameraModal({
                                      isOpen: true,
                                      onCapture: (file) => executeDocUpload('order_confirmation_receipt', file)
                                    });
                                  }}
                                  className="sm:w-48 py-2.5 sm:py-4 px-3 sm:px-4 bg-[#4A943E] hover:bg-[#3E7D34] border border-[#4A943E] text-white rounded-xl text-xs font-bold transition-all cursor-pointer flex flex-row sm:flex-col items-center justify-center gap-2 shadow-sm"
                                >
                                  <Camera className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
                                  <span>Open Camera</span>
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                        <div>
                          <label className="block text-[10px] sm:text-xs font-semibold text-[var(--text-secondary)] mb-1">Remaining Payment</label>
                          <CustomSelect
                            value={orderForm.remainingMethod}
                            disabled={isOrderFormDisabled}
                            onChange={(val) => setOrderForm({ ...orderForm, remainingMethod: val })}
                            options={[
                              { value: 'cash', label: 'Direct Cash/UPI' },
                              { value: 'finance', label: 'Finance Loan' },
                              { value: 'emi', label: 'EMI Plan' },
                            ]}
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] sm:text-xs font-semibold text-[var(--text-secondary)] mb-1">Finance Provider</label>
                          <input
                            type="text"
                            disabled={isOrderFormDisabled}
                            value={orderForm.financeProvider}
                            onChange={(e) => setOrderForm({ ...orderForm, financeProvider: e.target.value })}
                            placeholder="Bank / NBFC Name"
                            className="lead-field block w-full px-2.5 py-1.5 sm:px-3 sm:py-2 bg-[var(--bg-main)] border !border-black dark:!border-[var(--border-color)] rounded-lg text-[var(--text-primary)] text-xs disabled:opacity-50 focus:border-[#4F7D32] focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] sm:text-xs font-semibold text-[var(--text-secondary)] mb-1">Client Setup Type</label>
                          <CustomSelect
                            value={orderForm.clientType}
                            disabled={isOrderFormDisabled}
                            onChange={(val) => setOrderForm({ ...orderForm, clientType: val })}
                            options={[
                              { value: 'on_grid', label: 'On-Grid (Connected to Net Metering)' },
                              { value: 'off_grid', label: 'Off-Grid (Connected to Battery Banks)' },
                              { value: 'hybrid', label: 'Hybrid (Both)' },
                            ]}
                          />
                        </div>
                        <div className="flex items-center gap-2 pt-4 sm:pt-6">
                          <input
                            type="checkbox"
                            id="subsidyApplicable"
                            disabled={isOrderFormDisabled}
                            checked={orderForm.subsidyApplicable}
                            onChange={(e) => setOrderForm({ ...orderForm, subsidyApplicable: e.target.checked })}
                            className="lead-field w-4 h-4 rounded border !border-black dark:!border-[var(--border-color)] bg-[var(--bg-main)] text-[#4F7D32] focus:ring-[#4F7D32]/20 cursor-pointer disabled:opacity-50"
                          />
                          <label
                            htmlFor="subsidyApplicable"
                            className={`text-xs font-semibold text-[var(--text-primary)] select-none ${isOrderFormDisabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
                          >
                            Subsidy Eligible
                          </label>
                        </div>
                        <div className="col-span-2">
                          <label className="block text-[10px] sm:text-xs font-semibold text-[var(--text-secondary)] mb-1">Terrestrial/Structural Notes</label>
                          <textarea
                            value={orderForm.additionalNotes}
                            disabled={isOrderFormDisabled}
                            onChange={(e) => setOrderForm({ ...orderForm, additionalNotes: e.target.value })}
                            className="lead-field block w-full px-2.5 py-1.5 sm:px-3 sm:py-2 bg-[var(--bg-main)] border !border-black dark:!border-[var(--border-color)] rounded-lg text-[var(--text-primary)] text-xs h-14 sm:h-20 disabled:opacity-50 focus:border-[#4F7D32] focus:outline-none"
                          />
                        </div>
                      </div>

                      {/* Display calculations */}
                      {orderForm.totalValue && orderForm.downPayment && (
                        <div className="p-3 sm:p-4 bg-[var(--bg-card)] border border-[var(--border-color)] rounded-lg text-xs flex flex-wrap gap-x-8 gap-y-2 justify-between max-w-lg">
                          <div>
                            <span className="text-[var(--text-muted)]">Remaining Balance:</span>
                            <span className="text-sm font-bold text-[var(--text-primary)] ml-2">
                              ₹ {(parseFloat(orderForm.totalValue) - parseFloat(orderForm.downPayment)).toLocaleString('en-IN')}
                            </span>
                          </div>
                        </div>
                      )}

                      {/* Button */}
                      {!isOrderFormDisabled && (
                        <div className="border-t border-[var(--border-color)]/80 pt-4">
                          <button
                            type="submit"
                            className="w-full sm:w-auto py-2.5 px-6 bg-[#4F7D32] hover:bg-[#436A2B] text-white rounded-lg font-bold text-xs shadow-md flex items-center justify-center transition-all"
                          >
                            Save Punching Details
                          </button>
                        </div>
                      )}
                    </form>
                  </div>
                     {/* Document Vault Header */}
                  <div className="border-t border-[var(--border-color)]/80 pt-5 sm:pt-8 space-y-4 sm:space-y-6">
                    <div className="p-3.5 sm:p-5 bg-gradient-to-r from-slate-900/80 via-[#131b2e] to-slate-900/80 border border-[var(--border-color)] rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-3 sm:gap-4 shadow-lg">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <FileCheck className="w-4 h-4 sm:w-5 sm:h-5 text-[#4F7D32] shrink-0" />
                          <h3 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-white">
                            Client KYC & Verification Vault
                          </h3>
                        </div>
                        <p className="text-[11px] sm:text-xs text-[var(--text-secondary)]">
                          Securely upload required verification documents. Supports PDF, JPG, and PNG (Max 5MB per file).
                        </p>
                      </div>
                      <div className="flex items-center justify-between sm:justify-start gap-3 bg-[var(--bg-main)] px-3.5 sm:px-4 py-2 sm:py-2.5 border border-[var(--border-color)] rounded-xl w-full sm:w-fit">
                        <div className="text-left sm:text-right">
                          <span className="text-[10px] text-[var(--text-secondary)] uppercase tracking-wider font-semibold block">Verification Progress</span>
                          <span className="text-xs font-bold text-white font-mono">
                            {docsChecklist.filter(item => getDocStatus(item.type).uploaded).length} / {docsChecklist.length} Verified
                          </span>
                        </div>
                        <div className={`w-3 h-3 rounded-full shrink-0 ${
                          docsChecklist.every(item => getDocStatus(item.type).uploaded) 
                            ? 'bg-[#4F7D32] shadow-sm shadow-[#4F7D32]/30 animate-pulse' 
                            : 'bg-[#4F7D32]'
                        }`} />
                      </div>
                    </div>

                    {/* Smooth 2-Column Document Dropzones Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-5">
                      {docsChecklist.map((item) => {
                        const { uploaded, fileName, id } = getDocStatus(item.type);
                        const isUploading = uploadingDoc === item.type;

                        return (
                          <div
                            key={item.type}
                            className={`p-3.5 sm:p-5 rounded-2xl border transition-all duration-300 flex flex-col justify-between space-y-3 sm:space-y-4 ${
                              uploaded
                                ? 'bg-gradient-to-br from-[#4F7D32]/10 via-slate-900/30 to-slate-950/40 border-[#4F7D32]/30 shadow-md shadow-[#4F7D32]/10'
                                : 'bg-[var(--bg-main)] border-black dark:border-[var(--border-color)]/80 hover:border-black dark:hover:border-[var(--border-color)]'
                            }`}
                          >
                            {/* Card Header: Title & Status Badge */}
                            <div className="flex items-start justify-between gap-2.5 sm:gap-3">
                              <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                                <div className={`w-8 h-8 sm:w-10 sm:h-10 shrink-0 rounded-xl flex items-center justify-center border ${
                                  uploaded 
                                    ? 'bg-[#4F7D32]/10 border-[#4F7D32]/20 text-[#4F7D32]' 
                                    : 'bg-[var(--bg-card)] border border-black/30 dark:border-[var(--border-color)] text-[var(--text-secondary)]'
                                }`}>
                                  <FileText className="w-4 h-4 sm:w-5 sm:h-5" />
                                </div>
                                <div className="min-w-0">
                                  <h4 className="text-xs font-bold text-[var(--text-primary)] tracking-wide truncate">{item.label}</h4>
                                  <span className="text-[10px] text-[var(--text-muted)] block leading-snug">{item.sublabel}</span>
                                </div>
                              </div>

                              <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full border uppercase tracking-wider flex items-center gap-1 shrink-0 ${
                                uploaded
                                  ? 'bg-[#4F7D32]/10 text-[#4F7D32] border-[#4F7D32]/20'
                                  : 'bg-[var(--bg-card)] text-[var(--text-secondary)] border border-black/30 dark:border-[var(--border-color)]'
                              }`}>
                                {uploaded ? (
                                  <>
                                    <CheckCircle2 className="w-3 h-3 text-[#4F7D32]" />
                                    <span>Uploaded</span>
                                  </>
                                ) : (
                                  <span>Required</span>
                                )}
                              </span>
                            </div>

                            {/* Card Content & Upload Area */}
                            <div className="flex-1 flex flex-col justify-center min-h-[70px]">
                              {uploaded ? (
                                <div className="p-2.5 sm:p-3.5 bg-[var(--bg-main)] border border-black dark:border-[var(--border-color)] rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-3">
                                  <div className="flex items-center gap-2 min-w-0">
                                    <File className="w-4 h-4 text-[#4F7D32] shrink-0" />
                                    <span className="text-xs text-[var(--text-primary)] truncate font-medium">{fileName}</span>
                                  </div>
                                  <div className="flex items-center gap-2 shrink-0 justify-end">
                                    <button
                                      type="button"
                                      onClick={() => handleDownloadDoc(
                                        `/api/v1/orders/${lead.order?.id}/documents/${id}`,
                                        fileName || item.label
                                      )}
                                      className="py-1.5 px-2.5 bg-[var(--bg-card)] hover:bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-primary)] hover:text-white rounded-lg text-[11px] font-semibold flex items-center gap-1.5 transition-all cursor-pointer"
                                      title="Download Document"
                                    >
                                      <Download className="w-3.5 h-3.5 text-[#4F7D32]" />
                                      <span>Download</span>
                                    </button>
                                    {isPreviewable(fileName) && (
                                      <button
                                        type="button"
                                        onClick={() => handlePreviewDoc(
                                          `/api/v1/orders/${lead.order?.id}/documents/${id}`,
                                          fileName,
                                          `${item.label}: ${fileName}`
                                        )}
                                        className="py-1.5 px-2.5 bg-[var(--bg-card)] hover:bg-[var(--bg-card)] border border-[var(--border-color)] text-[#4F7D32] hover:text-[#4F7D32] dark:hover:text-[#4F7D32] rounded-lg text-[11px] font-semibold flex items-center gap-1 transition-all cursor-pointer"
                                        title="Preview Document"
                                      >
                                        <Eye className="w-3.5 h-3.5" />
                                        <span>Preview</span>
                                      </button>
                                    )}
                                  </div>
                                </div>
                              ) : (
                                <div className="space-y-2">
                                  <label className={`border-2 border-dashed rounded-xl p-4 flex flex-col items-center justify-center text-center transition-all ${
                                    isOrderFormDisabled 
                                      ? 'border-black/30 dark:border-[var(--border-color)] bg-[var(--bg-main)] cursor-not-allowed opacity-60' 
                                      : isUploading 
                                        ? 'border-blue-500/50 bg-[#4F7D32]/[0.02] cursor-wait' 
                                        : 'border-black dark:border-[var(--border-color)] hover:border-black dark:hover:border-[var(--border-color)] bg-[var(--bg-main)] hover:bg-[var(--bg-card)] cursor-pointer'
                                  }`}>
                                    {isUploading ? (
                                      <div className="flex flex-col items-center gap-2 py-1">
                                        <Loader2 className="w-5 h-5 text-[#4F7D32] animate-spin" />
                                        <span className="text-xs font-semibold text-[#4F7D32]">Uploading document...</span>
                                      </div>
                                    ) : (
                                      <div className="flex flex-col items-center gap-1.5 py-1">
                                        <Upload className="w-5 h-5 text-[var(--text-secondary)]" />
                                        <span className="text-xs font-semibold text-[var(--text-primary)]">Click to upload {item.label}</span>
                                        <span className="text-[10px] text-[var(--text-muted)]">PDF, JPG, or PNG (Max 5MB)</span>
                                      </div>
                                    )}
                                    <input
                                      type="file"
                                      className="hidden"
                                      disabled={uploadingDoc !== null || isOrderFormDisabled}
                                      onChange={(e) => handleFileChange(item.type, e)}
                                    />
                                  </label>

                                  {!isOrderFormDisabled && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setCameraModal({
                                          isOpen: true,
                                          onCapture: (file) => executeDocUpload(item.type, file)
                                        });
                                      }}
                                      className="w-full py-1.5 bg-[#4A943E] hover:bg-[#3E7D34] border border-[#4A943E] text-white rounded-lg text-[10px] font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 shadow-sm"
                                    >
                                      <Camera className="w-3.5 h-3.5 text-white" />
                                      <span>Or Open Camera</span>
                                    </button>
                                  )}
                                </div>
                              )}
                            </div>

                            {/* Card Footer Actions (Replace / Remove) */}
                            {uploaded && !isOrderFormDisabled && (
                              <div className="flex items-center justify-end gap-4 pt-2 border-t border-[var(--border-color)]">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setCameraModal({
                                      isOpen: true,
                                      onCapture: (file) => executeDocUpload(item.type, file)
                                    });
                                  }}
                                  className="text-xs font-semibold text-[var(--text-secondary)] hover:text-[#4F7D32] transition-all flex items-center gap-1.5 cursor-pointer"
                                >
                                  <Camera className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                                  <span>Snap Photo</span>
                                </button>
                                <label className="cursor-pointer text-xs font-semibold text-[var(--text-secondary)] hover:text-[#4F7D32] transition-all flex items-center gap-1.5">
                                  {isUploading ? (
                                    <Loader2 className="w-3.5 h-3.5 animate-spin text-[#4F7D32]" />
                                  ) : (
                                    <Upload className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                                  )}
                                  <span>Replace</span>
                                  <input
                                    type="file"
                                    className="hidden"
                                    disabled={uploadingDoc !== null}
                                    onChange={(e) => handleFileChange(item.type, e)}
                                  />
                                </label>
                                {id !== null && (
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteDocument(item.type, id)}
                                    className="text-xs font-semibold text-[var(--text-secondary)] hover:text-red-400 transition-all flex items-center gap-1.5 focus:outline-none cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                    <span>Remove</span>
                                  </button>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                    {/* Hard backend disabled submission button */}
                    {lead.order.status === 'draft' && (
                      <div className="p-3.5 sm:p-5 bg-[var(--bg-card)] border border-[var(--border-color)] rounded-xl flex flex-col md:flex-row md:items-center justify-between gap-3 sm:gap-4">
                        <div>
                          <h4 className="text-xs font-bold text-white uppercase tracking-wide">Submit to Finance</h4>
                          <p className="text-[11px] text-[var(--text-secondary)] mt-1">
                            Verify order details are saved before submitting. Document upload is optional.
                          </p>
                        </div>
                        <div className="w-full md:w-auto">
                          {hasPermission('sales:finance_assign') || hasPermission('orders:assign_finance') || hasPermission('sales:order_punch') || hasPermission('orders:create') ? (
                            <button
                              onClick={() => handleSubmitOrderToFinance()}
                              className="w-full md:w-auto py-2.5 px-5 rounded-lg font-bold text-xs shadow-lg transition-all bg-[#4F7D32] hover:bg-[#436A2B] text-white cursor-pointer shadow-[#4F7D32]/10 focus:outline-none"
                            >
                              Submit Order for Approval
                            </button>
                          ) : (
                            <span className="text-[10px] text-[var(--text-muted)] italic">🔒 Restricted: Requires 'Assign Finance Member' permission</span>
                          )}
                        </div>
                      </div>
                    )}

                  </div>
                )}
            </div>
          </div>

      {/* ============================================================== */}
      {/* Form B Modal: Meeting Booking Form */}
      {mounted && showFormB && createPortal(
        <div className="fixed inset-0 z-[9999] flex items-stretch sm:items-center justify-center bg-[var(--bg-main)] sm:bg-black/80 sm:backdrop-blur-md p-0 sm:px-4 overflow-y-auto">
          <div className="w-full min-h-screen sm:min-h-0 sm:max-w-xl bg-[var(--bg-main)] sm:bg-[#161B22] border-0 sm:border sm:border-[var(--border-color)] rounded-none sm:rounded-2xl shadow-none sm:shadow-2xl overflow-y-auto sm:overflow-hidden animate-fade-in-up sm:my-auto flex flex-col">
            <div className="p-3.5 sm:p-6 border-b border-[var(--border-color)] bg-[var(--bg-card)] flex justify-between items-center gap-2.5 sticky top-0 z-10 sm:static shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <button
                  type="button"
                  onClick={handleCancelFormB}
                  aria-label="Back"
                  className="sm:hidden p-2 -ml-1 rounded-lg bg-[var(--bg-main)] border border-[var(--border-color)] text-[var(--text-primary)] active:scale-95 transition-all cursor-pointer shrink-0"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <h3 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-[var(--text-primary)] sm:text-white leading-tight truncate">Form B: Schedule Meeting / Site Visit</h3>
              </div>
              <button type="button" onClick={handleCancelFormB} className="hidden sm:block text-[var(--text-secondary)] hover:text-white cursor-pointer shrink-0">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleFormBSubmit} className="p-3.5 sm:p-6 space-y-3.5 sm:space-y-4 flex-1 flex flex-col justify-between">
              <div className="grid grid-cols-2 gap-2.5 sm:gap-4">
                <div>
                  <label className="block text-[10px] font-semibold uppercase text-[var(--text-secondary)] mb-1">Meeting Date *</label>
                  <input
                    type="date"
                    required
                    value={formBData.meetingDate}
                    onChange={(e) => setFormBData({ ...formBData, meetingDate: e.target.value })}
                    className="lead-field block w-full px-2.5 py-1.5 sm:px-3 sm:py-2 bg-[var(--bg-main)] border !border-black dark:!border-[var(--border-color)] rounded-lg text-[var(--text-primary)] text-xs focus:border-[#4F7D32] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold uppercase text-[var(--text-secondary)] mb-1">Meeting Time *</label>
                  <input
                    type="time"
                    required
                    value={formBData.meetingTime}
                    onChange={(e) => setFormBData({ ...formBData, meetingTime: e.target.value })}
                    className="lead-field block w-full px-2.5 py-1.5 sm:px-3 sm:py-2 bg-[var(--bg-main)] border !border-black dark:!border-[var(--border-color)] rounded-lg text-[var(--text-primary)] text-xs focus:border-[#4F7D32] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold uppercase text-[var(--text-secondary)] mb-1 truncate">Avg Monthly Bill (₹) *</label>
                  <input
                    type="number"
                    required
                    value={formBData.avgMonthlyBill}
                    onChange={(e) => setFormBData({ ...formBData, avgMonthlyBill: e.target.value })}
                    className="lead-field block w-full px-2.5 py-1.5 sm:px-3 sm:py-2 bg-[var(--bg-main)] border !border-black dark:!border-[var(--border-color)] rounded-lg text-[var(--text-primary)] text-xs focus:border-[#4F7D32] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold uppercase text-[var(--text-secondary)] mb-1">Connection Type</label>
                  <CustomSelect
                    value={formBData.connectionType}
                    onChange={(val) => setFormBData({ ...formBData, connectionType: val })}
                    options={[
                      { value: 'residential', label: 'Residential' },
                      { value: 'commercial', label: 'Commercial' },
                      { value: 'industrial', label: 'Industrial' },
                    ]}
                  />
                </div>
                <div className="col-span-2">
                  <label className="block text-[10px] font-semibold uppercase text-[var(--text-secondary)] mb-1">Visit Full Address *</label>
                  <textarea
                    required
                    value={formBData.address}
                    onChange={(e) => setFormBData({ ...formBData, address: e.target.value })}
                    className="lead-field block w-full px-2.5 py-1.5 sm:px-3 sm:py-2 bg-[var(--bg-main)] border !border-black dark:!border-[var(--border-color)] rounded-lg text-[var(--text-primary)] text-xs h-12 sm:h-16 focus:border-[#4F7D32] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold uppercase text-[var(--text-secondary)] mb-1">City Pincode *</label>
                  <input
                    type="text"
                    required
                    value={formBData.pinCode}
                    onChange={(e) => setFormBData({ ...formBData, pinCode: e.target.value })}
                    className="lead-field block w-full px-2.5 py-1.5 sm:px-3 sm:py-2 bg-[var(--bg-main)] border !border-black dark:!border-[var(--border-color)] rounded-lg text-[var(--text-primary)] text-xs font-mono focus:border-[#4F7D32] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold uppercase text-[var(--text-secondary)] mb-1">Contact Mobile *</label>
                  <input
                    type="text"
                    required
                    value={formBData.mobile}
                    onChange={(e) => setFormBData({ ...formBData, mobile: e.target.value })}
                    className="lead-field block w-full px-2.5 py-1.5 sm:px-3 sm:py-2 bg-[var(--bg-main)] border !border-black dark:!border-[var(--border-color)] rounded-lg text-[var(--text-primary)] text-xs font-mono focus:border-[#4F7D32] focus:outline-none"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block text-[10px] font-semibold uppercase text-[var(--text-secondary)] mb-1">Special Executive Instructions</label>
                  <textarea
                    value={formBData.notes}
                    onChange={(e) => setFormBData({ ...formBData, notes: e.target.value })}
                    placeholder="Terrace accessibility details, shading objects information, etc."
                    className="lead-field block w-full px-2.5 py-1.5 sm:px-3 sm:py-2 bg-[var(--bg-main)] border !border-black dark:!border-[var(--border-color)] rounded-lg text-[var(--text-primary)] text-xs h-12 sm:h-16 focus:border-[#4F7D32] focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex gap-2.5 sm:gap-3 border-t border-[var(--border-color)]/80 pt-3.5 sm:pt-4 justify-end mt-auto">
                <button
                  type="button"
                  onClick={handleCancelFormB}
                  className="flex-1 sm:flex-none py-2.5 sm:py-2 px-4 bg-[var(--bg-card)] border border-black/20 dark:border-[var(--border-color)] text-[var(--text-primary)] rounded-lg font-bold text-xs cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isFormBSubmitting}
                  className="flex-[2] sm:flex-none py-2.5 sm:py-2 px-4 sm:px-5 bg-[#4F7D32] hover:bg-[#436A2B] text-white rounded-lg font-bold text-xs shadow-md disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {isFormBSubmitting ? (
                    <>
                      <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      <span>Booking Meeting...</span>
                    </>
                  ) : (
                    'Confirm Meeting Booking'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* Finance Allocation Modal */}
      {mounted && showFinanceModal && createPortal(
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/80 backdrop-blur-md px-4 overflow-y-auto">
          <div className="w-full max-w-lg bg-[#161B22] border border-[var(--border-color)] rounded-2xl shadow-2xl overflow-hidden animate-fade-in-up my-auto">
            <div className="p-6 border-b border-[var(--border-color)] bg-[var(--bg-card)] flex justify-between items-center">
              <h3 className="text-sm font-bold uppercase tracking-wider text-white">Assign Finance Team</h3>
              <button onClick={() => setShowFinanceModal(false)} className="text-[var(--text-secondary)] hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={(e) => {
              e.preventDefault();
              handleSubmitOrderToFinance(financeManagerId, financeTlId, financeConsultantId);
            }} className="p-6 space-y-4">
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                Please assign the Finance department team members who will verify the down-payment and punch details for this order.
              </p>

              <div>
                <label className="block text-[10px] font-semibold uppercase text-[var(--text-secondary)] mb-1">Assign Finance Operator *</label>
                <UserSelect
                  users={employees.filter((emp) => {
                    const deptName = (emp.department?.name || '').toLowerCase();
                    const roleLower = (emp.role || '').toLowerCase();
                    const isFinanceDept = deptName.includes('finance');
                    const isFinanceRole = roleLower.includes('finance');
                    return isFinanceDept || isFinanceRole;
                  })}
                  value={financeConsultantId || financeTlId || financeManagerId}
                  onChange={(val) => handleSelectFinanceAssignee(val ? String(val) : '')}
                  placeholder="Select Finance Member"
                />
              </div>

              <div className="flex gap-3 border-t border-[var(--border-color)]/80 pt-4 justify-end">
                <button
                  type="button"
                  onClick={() => setShowFinanceModal(false)}
                  className="py-2 px-4 bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-secondary)] rounded-lg font-bold text-xs cursor-pointer hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="py-2 px-5 bg-[#4F7D32] hover:bg-[#436A2B] text-white rounded-lg font-bold text-xs shadow-md cursor-pointer"
                >
                  Submit Order to Finance
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* ============================================================== */}
      {/* Form C Modal: Meeting Done Outcomes */}
      {mounted && showFormC && createPortal(
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/80 backdrop-blur-md px-4 overflow-y-auto">
          <div className="w-full max-w-lg bg-[#161B22] border border-[var(--border-color)] rounded-2xl shadow-2xl overflow-visible animate-fade-in-up my-auto">
            <div className="p-6 border-b border-[var(--border-color)] bg-[var(--bg-card)] flex justify-between items-center rounded-t-2xl">
              <h3 className="text-sm font-bold uppercase tracking-wider text-white">Form C: Document Meeting Outcome</h3>
              <button onClick={handleCancelFormC} className="text-[var(--text-secondary)] hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleFormCSubmit} className="p-6 space-y-4">
              {/* Select Outcome */}
              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-2">Meeting Outcome</label>
                <CustomSelect
                  value={formCOutcome}
                  onChange={(val) => setFormCOutcome(val)}
                  buttonClassName="!border-black dark:!border-black"
                  buttonStyle={{ border: '1.5px solid #000000', borderColor: '#000000' }}
                  options={[
                    { value: 'meeting_done', label: 'Meeting Done (Stay in Negotiation)' },
                    { value: 're_meeting', label: 'Re-Meeting (Schedule Next Visit)' },
                    { value: 'follow_up', label: 'Follow Up' },
                    { value: 'sale_done', label: 'Sale Done' },
                    { value: 'not_interested', label: 'Not Interested' },
                  ]}
                />
              </div>

              {/* Re-Meeting Notice */}
              {formCOutcome === 're_meeting' && (
                <div className="p-3 bg-[#4F7D32]/15 border border-[#4F7D32]/30 rounded-lg text-xs text-[#4F7D32] animate-fade-in">
                  <span>📅 Submitting will open the Meeting Scheduler (Form B) to set the date and time for Visit #2.</span>
                </div>
              )}

              {/* Conditional outcome fields */}
              {(formCOutcome === 'follow_up' || formCOutcome === 'meeting_done') && (
                <div className="space-y-4 p-3 bg-[var(--bg-main)] border border-[var(--border-color)] rounded-lg">
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-450 mb-1">Sub-Type</label>
                    <CustomSelect
                      value={formCSubStatus}
                      onChange={(val) => setFormCSubStatus(val)}
                      buttonClassName="!border-black dark:!border-black"
                      buttonStyle={{ border: '1.5px solid #000000', borderColor: '#000000' }}
                      options={[
                        { value: 'warm', label: 'Warm Lead' },
                        { value: 'hot', label: 'Hot Lead' },
                      ]}
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-455 mb-1">Follow-Up Date & Time *</label>
                    <input
                      type="datetime-local"
                      required
                      value={formCFollowUpAt}
                      onChange={(e) => setFormCFollowUpAt(e.target.value)}
                      className="lead-field block w-full px-3 py-1.5 bg-white dark:bg-[var(--bg-main)] !border !border-black dark:!border-black rounded text-[var(--text-primary)] text-[11px]"
                      style={{ border: '1.5px solid #000000', borderColor: '#000000' }}
                    />
                  </div>
                </div>
              )}

              {formCOutcome === 'not_interested' && (
                <div className="p-3 bg-[var(--bg-main)] border border-[var(--border-color)] rounded-lg">
                  <label className="block text-[10px] font-semibold text-slate-450 mb-1">Reason for Disinterest</label>
                  <CustomSelect
                    value={formCSubStatus}
                    onChange={(val) => setFormCSubStatus(val)}
                    buttonClassName="!border-black dark:!border-black"
                    buttonStyle={{ border: '1.5px solid #000000', borderColor: '#000000' }}
                    options={[
                      { value: 'Price', label: 'Price too high' },
                      { value: 'Not Convinced', label: 'Not convinced of ROI' },
                      { value: 'Competitor', label: 'Chose a competitor' },
                      { value: 'Other', label: 'Other' },
                    ]}
                  />
                </div>
              )}

              {/* Remarks */}
              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-2">Remarks / Meeting Summary *</label>
                <textarea
                  required
                  value={formCRemark}
                  onChange={(e) => setFormCRemark(e.target.value)}
                  placeholder="Summarize the site visit inspection and client discussions..."
                  className="lead-field block w-full px-3 py-2 bg-white dark:bg-[var(--bg-main)] !border !border-black dark:!border-black rounded-lg text-slate-900 dark:text-white text-xs h-24 focus:outline-none focus:!border-black focus:ring-1 focus:ring-black"
                  style={{ border: '1.5px solid #000000', borderColor: '#000000' }}
                />
              </div>

              <div className="flex gap-3 border-t border-[var(--border-color)]/80 pt-4 justify-end">
                <button
                  type="button"
                  disabled={isFormCSubmitting}
                  onClick={handleCancelFormC}
                  className="py-2 px-4 bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-secondary)] rounded-lg font-bold text-xs disabled:opacity-50 cursor-pointer hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isFormCSubmitting}
                  className="py-2 px-5 bg-[#4F7D32] hover:bg-[#436A2B] text-white rounded-lg font-bold text-xs shadow-md disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {isFormCSubmitting ? (
                    <>
                      <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      <span>Saving Outcome...</span>
                    </>
                  ) : (
                    'Save Meeting Outcome'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* Photo Lightbox Modal */}
      {mounted && previewImage && createPortal(
        <div
          className="fixed inset-0 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 z-[9999] animate-fade-in overflow-y-auto"
          onClick={() => setPreviewImage(null)}
        >
          <button
            type="button"
            onClick={() => setPreviewImage(null)}
            className="absolute top-4 right-4 p-2 rounded-full bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-white hover:bg-[var(--bg-card)] transition-all cursor-pointer shadow-lg z-[10000]"
            title="Close Preview"
          >
            <X className="w-5 h-5" />
          </button>
          
          <div
            className="relative max-w-4xl max-h-[85vh] overflow-hidden rounded-2xl border border-[var(--border-color)] bg-[var(--bg-main)] shadow-2xl flex flex-col items-center justify-center my-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {previewImage.isPdf ? (
              <iframe
                src={previewImage.src}
                className="w-[80vw] max-w-4xl h-[70vh] border-0 rounded-t-2xl bg-[var(--bg-main)]"
                title={previewImage.title}
              />
            ) : (
              <img
                src={previewImage.src}
                alt={previewImage.title}
                className="max-w-full max-h-[80vh] object-contain rounded-t-2xl"
              />
            )}
            {previewImage.title && (
              <div className="w-full bg-[var(--bg-card)] backdrop-blur-sm border-t border-[var(--border-color)]/60 p-3 text-xs font-semibold text-[var(--text-primary)] text-center tracking-wide rounded-b-2xl">
                {previewImage.title}
              </div>
            )}
          </div>
        </div>,
        document.body
      )}

      {/* WebRTC Camera Modal */}
      {mounted && cameraModal.isOpen && createPortal(
        <div className="fixed inset-0 z-[9999] flex items-stretch sm:items-center justify-center bg-black sm:bg-black/85 p-0 sm:px-4 sm:backdrop-blur-md overflow-hidden sm:overflow-y-auto">
          <div className="bg-black sm:bg-[var(--bg-card)] border-0 sm:border sm:border-[var(--border-color)] rounded-none sm:rounded-xl p-0 sm:p-5 shadow-none sm:shadow-2xl w-full h-[100dvh] sm:h-auto sm:max-w-md flex flex-col sm:block justify-between sm:space-y-4 text-center text-white animate-fade-in-up sm:my-auto relative">
            <div className="flex justify-between items-center px-4 py-3 sm:px-0 sm:py-0 sm:pb-2 border-b border-white/10 sm:border-[var(--border-color)] bg-black/80 sm:bg-transparent z-10 shrink-0">
              <button
                type="button"
                onClick={() => setCameraModal(prev => ({ ...prev, isOpen: false }))}
                aria-label="Back"
                className="sm:hidden p-2 -ml-1 rounded-full bg-white/10 text-white active:scale-95 transition-all cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <span className="text-xs font-bold uppercase tracking-wider text-white sm:text-[var(--text-primary)]">Capture Proof Photo</span>
              <div className="w-8 sm:hidden" />
              <button 
                type="button" 
                onClick={() => setCameraModal(prev => ({ ...prev, isOpen: false }))}
                className="hidden sm:block text-[var(--text-secondary)] hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            
            <div className="flex-1 sm:flex-none relative w-full sm:aspect-video overflow-hidden rounded-none sm:rounded-lg bg-black sm:bg-[var(--bg-main)] border-0 sm:border sm:border-[var(--border-color)] flex items-center justify-center">
              {capturedPhoto ? (
                <img 
                  src={capturedPhoto} 
                  alt="Captured Preview" 
                  className="w-full h-full object-contain"
                />
              ) : (
                <video 
                  ref={videoRef}
                  autoPlay 
                  playsInline 
                  className="w-full h-full object-cover"
                />
              )}
            </div>

            <div className="relative flex gap-3 justify-center items-center px-4 py-5 sm:p-0 sm:pt-2 bg-black/85 sm:bg-transparent border-t border-white/10 sm:border-0 shrink-0">
              {capturedPhoto ? (
                <>
                  <button
                    type="button"
                    onClick={retakePhoto}
                    className="w-1/2 py-2.5 sm:py-2 bg-white/15 sm:bg-[var(--bg-card)] hover:bg-white/25 sm:hover:bg-slate-750 text-white sm:text-slate-350 hover:text-white rounded-xl sm:rounded-lg text-xs font-bold transition-all cursor-pointer"
                  >
                    Retake
                  </button>
                  <button
                    type="button"
                    onClick={confirmPhoto}
                    className="w-1/2 py-2.5 sm:py-2 bg-[#4F7D32] hover:bg-[#436A2B] text-white rounded-xl sm:rounded-lg text-xs font-bold transition-all cursor-pointer shadow-md shadow-[#4F7D32]/10"
                  >
                    Use Photo
                  </button>
                </>
              ) : (
                <>
                  {/* Mobile native-like shutter bar */}
                  <div className="flex sm:hidden items-center justify-center w-full relative">
                    <button
                      type="button"
                      onClick={() => setCameraModal(prev => ({ ...prev, isOpen: false }))}
                      className="absolute left-1 text-xs font-semibold text-white/85 px-3 py-1.5 rounded-full bg-white/10 active:scale-95 transition-all cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={capturePhoto}
                      aria-label="Capture Photo"
                      className="w-16 h-16 rounded-full border-4 border-white/90 p-1 flex items-center justify-center active:scale-90 transition-transform cursor-pointer shadow-lg"
                    >
                      <span className="w-full h-full rounded-full bg-white block" />
                    </button>
                    <button
                      type="button"
                      onClick={toggleCameraFacing}
                      aria-label="Switch Camera"
                      title={cameraFacing === 'environment' ? 'Switch to Front Camera' : 'Switch to Back Camera'}
                      className="absolute right-1 p-3 rounded-full bg-white/15 text-white active:scale-90 transition-all cursor-pointer"
                    >
                      <SwitchCamera className="w-5 h-5" />
                    </button>
                  </div>

                  {/* Desktop buttons */}
                  <button
                    type="button"
                    onClick={() => setCameraModal(prev => ({ ...prev, isOpen: false }))}
                    className="hidden sm:block w-1/3 py-2 bg-[var(--bg-card)] hover:bg-slate-750 text-[var(--text-secondary)] hover:text-slate-250 rounded-lg text-xs cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={capturePhoto}
                    className="hidden sm:flex w-2/3 py-2 bg-[#4F7D32] hover:bg-[#436A2B] text-white rounded-lg text-xs font-bold transition-all cursor-pointer shadow-md shadow-[#4F7D32]/10 items-center justify-center gap-1.5"
                  >
                    <Camera className="w-4 h-4" />
                    <span>Capture Photo</span>
                  </button>
                </>
              )}
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Separate Post-Meeting Sales Team Assign Modal */}
      {mounted && showPostMeetingAssignModal && createPortal(
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-fade-in overflow-y-auto">
          <div className="w-full max-w-lg bg-[#161B22] border border-[#4F7D32]/30 rounded-2xl shadow-2xl overflow-hidden transform animate-fade-in-up my-auto">
            <div className="px-6 py-4 border-b border-[var(--border-color)] bg-[var(--bg-card)] flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-[#4F7D32]/20 border border-[#4F7D32]/30 rounded-xl">
                  <UserCheck className="w-5 h-5 text-[#4F7D32]" />
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#4F7D32]/20 text-[#4F7D32] border border-[#4F7D32]/30">
                    Meeting Booked Successfully
                  </span>
                  <h3 className="text-sm font-bold text-white tracking-wide mt-0.5">Assign Sales Team Member</h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowPostMeetingAssignModal(false)}
                className="text-[var(--text-secondary)] hover:text-white p-1 rounded-lg hover:bg-[var(--bg-card)] transition-all cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="p-3.5 bg-[var(--bg-main)] border border-[var(--border-color)] rounded-xl flex items-center justify-between text-xs">
                <div>
                  <span className="text-[var(--text-secondary)] text-[10px] font-semibold uppercase block">Lead</span>
                  <span className="font-mono font-bold text-[#4F7D32]">{lead?.leadCode}</span>
                  {lead?.customerName && <span className="text-[var(--text-primary)] ml-1.5">({lead.customerName})</span>}
                </div>
                <div>
                  <span className="text-[var(--text-secondary)] text-[10px] font-semibold uppercase block">Current Status</span>
                  <span className="font-bold text-[#4F7D32]">Stage 8: Meeting Booked</span>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-[var(--text-primary)]">
                  Select Sales Team Member to Assign *
                </label>
                <UserSelect
                  users={(() => {
                    if (!user) return [];
                    const isTopAdmin = user.role === 'admin' || 
                                       user.role?.startsWith('admin:') || 
                                       user.role === 'director' ||
                                       user.department?.name?.toLowerCase().trim() === 'it';

                    const salesEmployees = employees.filter((emp) => {
                      const deptName = (emp.department?.name || '').toLowerCase().trim();
                      const roleLower = (emp.role || '').toLowerCase().trim();
                      const isSalesDept = deptName.includes('sales') || deptName.includes('psa') || deptName.includes('marketing');
                      const isSalesRole = ['sales_head', 'manager', 'tl', 'psa_tl', 'consultant', 'psa'].includes(roleLower) || roleLower.includes('sales') || roleLower.includes('psa');
                      return isSalesDept || isSalesRole;
                    });

                    if (isTopAdmin) return salesEmployees;

                    const descendants = new Set<number>();
                    const queue: number[] = [user.id];
                    while (queue.length > 0) {
                      const currentId = queue.shift()!;
                      employees.forEach(m => {
                        if (m.reportsTo === currentId && !descendants.has(m.id)) {
                          descendants.add(m.id);
                          queue.push(m.id);
                        }
                      });
                    }

                    return salesEmployees.filter(m => descendants.has(m.id));
                  })()}
                  value={postMeetingSelectedEmpId}
                  onChange={(val) => setPostMeetingSelectedEmpId(val ? String(val) : '')}
                  placeholder="-- Select 1 Sales Team Member --"
                />
              </div>

              <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
                Assigning a sales member allows them to conduct the site meeting, log recordings, and punch customer orders.
              </p>
            </div>

            <div className="px-6 py-4 border-t border-[var(--border-color)] bg-[var(--bg-card)] flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowPostMeetingAssignModal(false)}
                className="py-2 px-4 bg-[var(--bg-card)] hover:bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-white rounded-xl text-xs font-semibold transition-all cursor-pointer"
              >
                Skip for Now
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!postMeetingSelectedEmpId) {
                    alert('Please select a sales team member to assign.');
                    return;
                  }
                  setShowPostMeetingAssignModal(false);
                  handleSingleMemberAssign(postMeetingSelectedEmpId);
                }}
                className="py-2 px-5 bg-[#4F7D32] hover:bg-[#436A2B] text-white rounded-xl text-xs font-bold transition-all shadow-lg shadow-[#4F7D32]/20 cursor-pointer"
              >
                Assign Sales Member →
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {assignConfirmModal && (
        <ConfirmationModal
          isOpen={assignConfirmModal.isOpen}
          step={assignConfirmModal.step}
          totalSteps={2}
          title={assignConfirmModal.step === 1 ? "Assign Lead to Team Member" : "Pipeline Visibility Warning"}
          leadCode={lead?.leadCode}
          customerName={lead?.customerName}
          assigneeName={assignConfirmModal.targetName}
          message={
            assignConfirmModal.step === 1
              ? `Are you sure you want to assign Lead #${lead?.leadCode || leadId} (${lead?.customerName || ''}) to ${assignConfirmModal.targetName}?`
              : `If ${assignConfirmModal.targetName} is NOT below you in your direct line of hierarchy, this lead will DISAPPEAR from your lead pipeline view immediately once assigned.`
          }
          subMessage={
            assignConfirmModal.step === 1
              ? "This will update the lead assignment and send a notification to the assignee."
              : "Are you completely sure you want to proceed with this assignment?"
          }
          type={assignConfirmModal.step === 2 ? "warning" : "info"}
          confirmText={assignConfirmModal.step === 1 ? "Proceed to Step 2 →" : "Yes, Confirm Assignment"}
          cancelText={assignConfirmModal.step === 2 ? "Go Back" : "Cancel"}
          onClose={() => setAssignConfirmModal(null)}
          onConfirm={() => {
            if (assignConfirmModal.step === 1) {
              setAssignConfirmModal({ ...assignConfirmModal, step: 2 });
            } else {
              const idToAssign = assignConfirmModal.memberIdStr;
              setAssignConfirmModal(null);
              executeMemberAssign(idToAssign);
            }
          }}
        />
      )}

      {/* Revert to Fresh Lead Modal */}
      {mounted && showRevertFreshModal && createPortal(
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/80 backdrop-blur-md px-4 overflow-y-auto">
          <div className="w-full max-w-md bg-[#161B22] border border-[var(--border-color)] rounded-2xl shadow-2xl overflow-hidden animate-fade-in-up my-auto">
            <div className="p-5 border-b border-[var(--border-color)] bg-[var(--bg-card)] flex justify-between items-center">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-[#4F7D32]/10 border border-[#4F7D32]/20 flex items-center justify-center text-[#4F7D32]">
                  <RotateCcw className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold uppercase tracking-wider text-white">Revert to Fresh Lead</h3>
                  <p className="text-[11px] text-[var(--text-secondary)]">Reset lead status back to Fresh Lead (Stage 1)</p>
                </div>
              </div>
              <button
                onClick={() => setShowRevertFreshModal(false)}
                className="text-[var(--text-secondary)] hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleRevertFreshSubmit} className="p-5 space-y-4">
              <div className="p-3 bg-blue-500/5 border border-[#4F7D32]/20 rounded-xl text-xs text-[var(--text-primary)] leading-relaxed">
                <span className="font-bold text-[#4F7D32]">Note:</span> Reverting this lead to Fresh Lead will automatically clear its current sales assignments and return the lead to <span className="font-bold text-white">Unassigned</span>.
              </div>

              {/* History Deletion Option */}
              <label className="flex items-start gap-3 p-3 bg-[var(--bg-card)] border border-[var(--border-color)] rounded-xl cursor-pointer hover:border-[var(--border-color)] transition-all select-none">
                <input
                  type="checkbox"
                  checked={revertClearHistory}
                  onChange={(e) => setRevertClearHistory(e.target.checked)}
                  className="mt-0.5 w-4 h-4 rounded border-[var(--border-color)] bg-[var(--bg-main)] text-[#4F7D32] focus:ring-0 cursor-pointer"
                />
                <div>
                  <p className="text-xs font-bold text-white">Clear track journey history</p>
                  <p className="text-[10px] text-[var(--text-secondary)] mt-0.5 leading-normal">
                    {revertClearHistory 
                      ? "Yes — Delete previous activity logs and begin showing only the fresh lead entry in track journey." 
                      : "No — Preserve previous activity logs in the track journey history."}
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
                  value={revertRemark}
                  onChange={(e) => setRevertRemark(e.target.value)}
                  placeholder="Enter reason for reverting this lead to Fresh Lead..."
                  className="w-full px-3 py-2 bg-[var(--bg-main)] border border-[var(--border-color)] rounded-xl text-xs text-white h-20 focus:outline-none focus:border-[#4F7D32]"
                />
              </div>

              {/* Buttons */}
              <div className="pt-3 border-t border-[var(--border-color)]/80 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowRevertFreshModal(false)}
                  className="py-2 px-4 bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-secondary)] rounded-xl font-bold text-xs cursor-pointer hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={revertingFresh}
                  className="py-2 px-5 bg-[#4F7D32] hover:bg-[#436A2B] text-white rounded-xl font-bold text-xs cursor-pointer shadow-lg shadow-[#4F7D32]/20 flex items-center gap-1.5 disabled:opacity-50"
                >
                  {revertingFresh ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" style={{ color: '#ffffff' }} />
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
    </div>
  );
}

// Simple close widget SVG
function X({ className, ...props }: any) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth={2}
      stroke="currentColor"
      className={className}
      {...props}
    >
      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
    </svg>
  );
}
