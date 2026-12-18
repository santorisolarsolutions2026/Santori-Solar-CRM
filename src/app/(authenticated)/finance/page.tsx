'use client';

import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useAuth } from '@/context/AuthContext';
import { compressImageClient } from '@/lib/image-compress';
import {
  CreditCard,
  Search,
  Eye,
  CheckCircle,
  XCircle,
  Loader2,
  AlertTriangle,
  X,
  PlusCircle,
  IndianRupee,
  Calendar,
  FileText,
  User,
  ArrowDownLeft,
  Camera,
  Upload,
  Trash2,
  Image,
  SlidersHorizontal,
  PieChart as PieChartIcon,
  UsersRound,
  ChevronDown,
  Phone,
  MapPin,
  Hash,
  ArrowLeft,
  SwitchCamera,
  BarChart3,
} from 'lucide-react';
import Link from 'next/link';
import CustomSelect from '@/components/CustomSelect';
import {
  PieChart,
  Pie,
  Cell,
  Tooltip as ChartTooltip,
  ResponsiveContainer,
} from 'recharts';

interface Payment {
  id: number;
  amount: number;
  paymentMethod: string;
  transactionRef: string | null;
  paymentDate: string;
  remarks: string | null;
  recordedBy: { id: number; name: string };
  receiptUrl?: string | null;
  isDiscarded?: boolean;
  discardReason?: string | null;
  changeReason?: string | null;
}

interface Order {
  id: number;
  leadId: number;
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
  status: string;
  createdAt: string;
  lead: {
    id: number;
    customerName: string;
    mobile: string;
    city: string;
    leadCode: string;
  };
  submittedBy: { id: number; name: string };
  financeProcessedBy: { id: number; name: string } | null;
  assignedFinance?: { id: number; name: string } | null;
  assignedOps?: { id: number; name: string } | null;
  payments: Payment[];
  totalPaid: number;
  balanceOutstanding: number;
  documents: {
    id: number;
    docType: string;
    fileName: string;
    mimeType: string;
  }[];
}

const PAYMENT_METHODS = [
  { value: 'cash', label: 'Cash' },
  { value: 'upi', label: 'UPI' },
  { value: 'cheque', label: 'Cheque' },
  { value: 'neft', label: 'NEFT' },
  { value: 'bank_transfer', label: 'Bank Transfer' },
];

const METHOD_LABELS: Record<string, string> = {
  cash: 'Cash 💵',
  upi: 'UPI 📱',
  cheque: 'Cheque ✍️',
  neft: 'NEFT 🏦',
  bank_transfer: 'Bank Transfer 🏛️',
};

const DOC_TYPES: Record<string, string> = {
  aadhaar: 'Aadhaar Card',
  pan: 'PAN Card',
  electricity_bill: 'Electricity Bill',
  bank_passbook: 'Bank Passbook',
  downpayment_receipt: 'Downpayment Receipt',
  order_confirmation_receipt: 'Order Confirmation Receipt (OCR)',
};

export default function FinancePage() {
  const { user, loading: authLoading, hasPermission } = useAuth();

  const canVerifyOrder = hasPermission('orders:verify') || hasPermission('finance:order_verify_reject') || user?.role === 'admin' || user?.role === 'director' || user?.department?.name === 'IT';
  const canMaintainLedger = hasPermission('finance:ledger_record') || hasPermission('finance:manage_ledger') || user?.role === 'admin' || user?.role === 'director' || user?.department?.name === 'IT';
  const canAssignFinance = hasPermission('finance:order_assign') || hasPermission('sales:finance_assign') || hasPermission('orders:assign_finance') || user?.role === 'admin' || user?.role === 'director' || user?.department?.name === 'IT';

  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="animate-spin rounded-full h-6 w-6 sm:h-8 sm:w-8 border-b-2 border-[#6FAF4F]"></div>
      </div>
    );
  }

  if (!hasPermission('orders:finance_access')) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] p-8 text-center bg-[var(--bg-card)] border border-[var(--border-color)] rounded-xl shadow-lg mt-6">
        <div className="w-16 h-16 bg-red-500/10 border border-red-500/20 text-red-500 rounded-full flex items-center justify-center mb-4 animate-pulse">
          <AlertTriangle className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold text-white mb-2">Access Denied</h2>
        <p className="text-sm text-[var(--text-secondary)] max-w-md">
          You do not have the required permissions to view Finance & Payments details. Please contact your administrator if you believe this is in error.
        </p>
      </div>
    );
  }
  
  const [activeTab, setActiveTab] = useState<'pending' | 'ledger'>('pending');
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  
  // Modals & Panels
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [modalMode, setModalMode] = useState<'verify' | 'ledger_detail'>('verify');
  const [showMobileAnalytics, setShowMobileAnalytics] = useState(false);
  
  // Verification action inputs
  const [financeRemark, setFinanceRemark] = useState('');
  const [actionLoading, setActionLoading] = useState<'approve' | 'reject' | null>(null);

  // Edit payment states
  const [editingPayment, setEditingPayment] = useState<any | null>(null);
  const [editPaymentAmt, setEditPaymentAmt] = useState('');
  const [editPaymentMethod, setEditPaymentMethod] = useState('cash');
  const [editPaymentRef, setEditPaymentRef] = useState('');
  const [editPaymentRemarks, setEditPaymentRemarks] = useState('');
  const [editPaymentReason, setEditPaymentReason] = useState('');
  
  // Discard payment states
  const [discardingPayment, setDiscardingPayment] = useState<any | null>(null);
  const [discardPaymentReason, setDiscardPaymentReason] = useState('');

  const [employees, setEmployees] = useState<any[]>([]);
  const [showOpsModal, setShowOpsModal] = useState(false);
  const [opsManagerId, setOpsManagerId] = useState('');
  const [opsTlId, setOpsTlId] = useState('');
  const [opsConsultantId, setOpsConsultantId] = useState('');

  // Bulk assign states
  const [selectedOrderIds, setSelectedOrderIds] = useState<number[]>([]);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [assignTargetUserId, setAssignTargetUserId] = useState('');
  const [assignLoading, setAssignLoading] = useState(false);

  // Lead info popover
  const [leadInfoOrder, setLeadInfoOrder] = useState<Order | null>(null);

  // Helper to check if employee belongs to Operations department
  const isOpsOrAdmin = (emp: any) => {
    const deptName = emp.department?.name || '';
    const isOps = deptName === 'Operations';
    const isAdmin = emp.role === 'admin' || emp.designation?.name === 'Admin';
    return isOps || isAdmin;
  };

  const opsManagers = employees.filter((emp) => {
    if (!isOpsOrAdmin(emp)) return false;
    const desName = emp.designation?.name || '';
    return desName.includes('Manager') || desName.includes('Head') || desName.includes('Admin') || emp.role === 'admin';
  });

  const opsTls = employees.filter((emp) => {
    if (!isOpsOrAdmin(emp)) return false;
    const desName = emp.designation?.name || '';
    return desName.includes('TL') || desName.includes('Team Leader') || desName.includes('Manager') || desName.includes('Head') || desName.includes('Admin') || emp.role === 'admin';
  });

  const opsConsultants = employees.filter((emp) => {
    if (!isOpsOrAdmin(emp)) return false;
    const desName = emp.designation?.name || '';
    return desName.includes('Consultant') || desName.includes('TL') || desName.includes('Team Leader') || desName.includes('Manager') || desName.includes('Head') || desName.includes('Admin') || emp.role === 'admin';
  });
  
  const handleSelectOpsAssignee = (userIdStr: string) => {
    if (!userIdStr) {
      setOpsManagerId('');
      setOpsTlId('');
      setOpsConsultantId('');
      return;
    }

    const userId = parseInt(userIdStr, 10);
    const targetUser = employees.find(u => u.id === userId);
    if (!targetUser) return;

    const level = targetUser.designation?.level ?? 6;
    if (level <= 3) {
      setOpsManagerId(userIdStr);
      setOpsTlId('');
      setOpsConsultantId('');
    } else if (level === 4) {
      setOpsManagerId('');
      setOpsTlId(userIdStr);
      setOpsConsultantId('');
    } else {
      setOpsManagerId('');
      setOpsTlId('');
      setOpsConsultantId(userIdStr);
    }
  };

  // Record new payment inputs
  const [newPaymentAmount, setNewPaymentAmount] = useState('');
  const [newPaymentMethod, setNewPaymentMethod] = useState('upi');
  const [newPaymentRef, setNewPaymentRef] = useState('');
  const [newPaymentRemarks, setNewPaymentRemarks] = useState('');
  const [paymentRecording, setPaymentRecording] = useState(false);
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [receiptUrl, setReceiptUrl] = useState('');
  const [receiptUploading, setReceiptUploading] = useState(false);
  const [previewImage, setPreviewImage] = useState<{ src: string; title: string; isPdf?: boolean } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  const isAnyModalOpen = Boolean(selectedOrder || editingPayment || discardingPayment || showAssignModal || previewImage);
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

  // Filter States
  const [showFilters, setShowFilters] = useState(false);
  const [filterDateRange, setFilterDateRange] = useState('all'); // all | today | yesterday | last7 | last30 | custom
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [filterPaymentMethod, setFilterPaymentMethod] = useState('all'); // all | cash | upi | cheque | neft | bank_transfer
  const [filterBalanceStatus, setFilterBalanceStatus] = useState('all'); // all | cleared | outstanding
  const [filterMinAmount, setFilterMinAmount] = useState('');
  const [filterMaxAmount, setFilterMaxAmount] = useState('');
  const [filterOrderStatus, setFilterOrderStatus] = useState('all'); // all | submitted | finance_verified | ops_assigned | completed
  const [filterSubmittedBy, setFilterSubmittedBy] = useState('all');
  const [filterVerifiedBy, setFilterVerifiedBy] = useState('all');

  const handleResetFilters = () => {
    setFilterDateRange('all');
    setStartDate('');
    setEndDate('');
    setFilterPaymentMethod('all');
    setFilterBalanceStatus('all');
    setFilterMinAmount('');
    setFilterMaxAmount('');
    setFilterOrderStatus('all');
    setFilterSubmittedBy('all');
    setFilterVerifiedBy('all');
  };

  const fetchLedgerData = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ search });
      const res = await fetch(`/api/v1/finance/ledger?${params.toString()}`);
      const data = await res.json();
      if (data.success && data.data) {
        setOrders(data.data);
      }
    } catch (err) {
      console.error('Error fetching ledger:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      fetchLedgerData();
    }
  }, [user, search]);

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

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchLedgerData();
  };

  // Get subordinate IDs from employees list for current user (client-side hierarchy traversal)
  const getClientSubordinateIds = (userId: number): number[] => {
    const result: number[] = [];
    const queue = [userId];
    while (queue.length > 0) {
      const current = queue.shift()!;
      for (const emp of employees) {
        if (emp.reportsTo === current && !result.includes(emp.id)) {
          result.push(emp.id);
          queue.push(emp.id);
        }
      }
    }
    return result;
  };

  const financeSubordinates = user ? employees.filter((emp) => {
    if (!user) return false;
    const subIds = getClientSubordinateIds(user.id);
    return subIds.includes(emp.id) && emp.isActive;
  }) : [];

  // Toggle single order selection
  const toggleOrderSelection = (orderId: number) => {
    setSelectedOrderIds(prev =>
      prev.includes(orderId) ? prev.filter(id => id !== orderId) : [...prev, orderId]
    );
  };

  // Toggle all orders selection
  const toggleAllOrders = () => {
    const currentList = activeTab === 'pending' ? pendingOrders : verifiedOrders;
    if (selectedOrderIds.length === currentList.length && currentList.length > 0) {
      setSelectedOrderIds([]);
    } else {
      setSelectedOrderIds(currentList.map(o => o.id));
    }
  };

  // Bulk assign handler
  const handleBulkAssign = async () => {
    if (!assignTargetUserId || selectedOrderIds.length === 0) return;
    setAssignLoading(true);
    try {
      const res = await fetch('/api/v1/orders/bulk-assign', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderIds: selectedOrderIds,
          targetUserId: assignTargetUserId,
          department: 'finance',
        }),
      });
      const data = await res.json();
      if (data.success) {
        alert(data.message || 'Orders assigned successfully!');
        setSelectedOrderIds([]);
        setShowAssignModal(false);
        setAssignTargetUserId('');
        fetchLedgerData();
      } else {
        alert(data.message || 'Failed to assign orders.');
      }
    } catch (err) {
      console.error(err);
      alert('Error assigning orders.');
    } finally {
      setAssignLoading(false);
    }
  };

  // Verify/Reject action
  const handleVerifyOrder = async (approve: boolean, opsMgrId?: string, opsTld?: string, opsConsId?: string) => {
    if (!selectedOrder) return;
    if (!approve && !financeRemark) {
      alert('Please provide a rejection reason in the remarks field.');
      return;
    }

    setActionLoading(approve ? 'approve' : 'reject');
    try {
      const res = await fetch(`/api/v1/orders/${selectedOrder.id}/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          approve,
          remark: financeRemark,
          opsManagerId: opsMgrId || null,
          opsTlId: opsTld || null,
          opsConsultantId: opsConsId || null,
        }),
      });

      const data = await res.json();
      if (data.success) {
        setSelectedOrder(null);
        setFinanceRemark('');
        setShowOpsModal(false);
        setOpsManagerId('');
        setOpsTlId('');
        setOpsConsultantId('');
        fetchLedgerData();
        alert(approve ? 'Order successfully verified!' : 'Order rejected and returned to sales draft.');
      } else {
        alert(data.message || 'Failed to complete action.');
      }
    } catch (err) {
      console.error(err);
      alert('Error updating order.');
    } finally {
      setActionLoading(null);
    }
  };

  // Live WebRTC Camera states for Receipt Capture
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const [capturedPhoto, setCapturedPhoto] = useState<string | null>(null);
  const [cameraFacing, setCameraFacing] = useState<'environment' | 'user'>('environment');
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const startCamera = async (facing: 'environment' | 'user' = cameraFacing) => {
    try {
      if (cameraStream) {
        cameraStream.getTracks().forEach((track) => track.stop());
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: facing },
      });
      setCameraStream(stream);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      console.error(err);
      alert('Could not access camera. Please check permissions.');
      setCameraOpen(false);
    }
  };

  const stopCamera = () => {
    if (cameraStream) {
      cameraStream.getTracks().forEach((track) => track.stop());
      setCameraStream(null);
    }
    setCapturedPhoto(null);
  };

  const toggleCameraFacing = async () => {
    const nextFacing = cameraFacing === 'environment' ? 'user' : 'environment';
    setCameraFacing(nextFacing);
    await startCamera(nextFacing);
  };

  useEffect(() => {
    if (cameraOpen) {
      startCamera();
    } else {
      stopCamera();
    }
    return () => {
      stopCamera();
    };
  }, [cameraOpen]);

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
        cameraStream.getVideoTracks().forEach((track) => { track.enabled = false; });
      }
    }
  };

  const retakePhoto = () => {
    setCapturedPhoto(null);
    if (cameraStream) {
      cameraStream.getVideoTracks().forEach((track) => { track.enabled = true; });
    }
  };

  // Upload receipt image helper (shared by file input & live camera)
  const uploadReceiptFile = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      alert('Only image files are allowed as receipt copies.');
      return;
    }

    setReceiptUploading(true);
    setReceiptUrl('');

    try {
      const fileToUpload = await compressImageClient(file);
      setReceiptFile(fileToUpload);

      const formData = new FormData();
      formData.append('file', fileToUpload);

      const res = await fetch('/api/v1/finance/receipt-upload', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (data.success) {
        setReceiptUrl(data.url);
      } else {
        alert(data.message || 'Failed to upload receipt copy.');
        setReceiptFile(null);
      }
    } catch (err) {
      console.error(err);
      alert('Error uploading receipt copy.');
      setReceiptFile(null);
    } finally {
      setReceiptUploading(false);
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
    const file = new window.File([blob], `receipt_camera_${Date.now()}.jpg`, { type: 'image/jpeg' });
    setCameraOpen(false);
    uploadReceiptFile(file);
  };

  // Handle receipt image upload
  const handleReceiptFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await uploadReceiptFile(file);
  };

  // Add ledger payment action
  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrder) return;

    const amt = parseFloat(newPaymentAmount);
    if (isNaN(amt) || amt <= 0) {
      alert('Please enter a valid amount greater than 0.');
      return;
    }

    setPaymentRecording(true);
    try {
      const res = await fetch('/api/v1/finance/ledger', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: selectedOrder.id,
          amount: amt,
          paymentMethod: newPaymentMethod,
          transactionRef: newPaymentRef,
          remarks: newPaymentRemarks,
          receiptUrl: receiptUrl || null,
        }),
      });

      const data = await res.json();
      if (data.success) {
        // Update local selectedOrder state with the new payment
        const newPayment: Payment = data.data;
        const updatedOrder = {
          ...selectedOrder,
          payments: [newPayment, ...selectedOrder.payments],
          totalPaid: selectedOrder.totalPaid + amt,
          balanceOutstanding: Math.max(0, selectedOrder.balanceOutstanding - amt),
        };
        setSelectedOrder(updatedOrder);
        
        // Reset form
        setNewPaymentAmount('');
        setNewPaymentRef('');
        setNewPaymentRemarks('');
        setReceiptFile(null);
        setReceiptUrl('');
        
        // Refresh full list
        fetchLedgerData();
        alert('Payment successfully recorded in ledger.');
      } else {
        alert(data.message || 'Failed to record payment.');
      }
    } catch (err) {
      console.error(err);
      alert('Error recording payment.');
    } finally {
      setPaymentRecording(false);
    }
  };

  // Modify ledger payment action
  const handleModifyPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrder || !editingPayment) return;

    const amt = parseFloat(editPaymentAmt);
    if (isNaN(amt) || amt <= 0) {
      alert('Please enter a valid amount greater than 0.');
      return;
    }
    if (!editPaymentReason.trim()) {
      alert('Please enter a reason for this payment modification.');
      return;
    }

    try {
      const res = await fetch('/api/v1/finance/ledger', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          paymentId: editingPayment.id,
          amount: amt,
          paymentMethod: editPaymentMethod,
          transactionRef: editPaymentRef,
          remarks: editPaymentRemarks,
          reason: editPaymentReason,
        }),
      });

      const data = await res.json();
      if (data.success) {
        // Refresh local order payments list
        const updatedPayments = selectedOrder.payments.map((p) =>
          p.id === editingPayment.id ? data.data : p
        );
        const totalPaid = updatedPayments.filter(p => !p.isDiscarded).reduce((sum, p) => sum + p.amount, 0);
        const balanceOutstanding = Math.max(0, selectedOrder.totalValue - totalPaid);

        const updatedOrder = {
          ...selectedOrder,
          payments: updatedPayments,
          totalPaid,
          balanceOutstanding,
        };
        setSelectedOrder(updatedOrder);

        // Reset editing state
        setEditingPayment(null);
        setEditPaymentReason('');
        
        fetchLedgerData();
        alert('Payment modified successfully.');
      } else {
        alert(data.message || 'Failed to modify payment.');
      }
    } catch (err) {
      console.error(err);
      alert('Error modifying payment.');
    }
  };

  // Discard ledger payment action
  const handleDiscardPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrder || !discardingPayment) return;

    if (!discardPaymentReason.trim()) {
      alert('Please enter a reason for discarding this payment.');
      return;
    }

    try {
      const res = await fetch(`/api/v1/finance/ledger?paymentId=${discardingPayment.id}&reason=${encodeURIComponent(discardPaymentReason)}`, {
        method: 'DELETE',
      });

      const data = await res.json();
      if (data.success) {
        // Refresh local order payments list by marking discarded
        const updatedPayments = selectedOrder.payments.map((p) =>
          p.id === discardingPayment.id ? { ...p, isDiscarded: true, discardReason: discardPaymentReason } : p
        );
        const totalPaid = updatedPayments.filter(p => !p.isDiscarded).reduce((sum, p) => sum + p.amount, 0);
        const balanceOutstanding = Math.max(0, selectedOrder.totalValue - totalPaid);

        const updatedOrder = {
          ...selectedOrder,
          payments: updatedPayments,
          totalPaid,
          balanceOutstanding,
        };
        setSelectedOrder(updatedOrder);

        // Reset discarding state
        setDiscardingPayment(null);
        setDiscardPaymentReason('');

        fetchLedgerData();
        alert('Payment successfully discarded.');
      } else {
        alert(data.message || 'Failed to discard payment.');
      }
    } catch (err) {
      console.error(err);
      alert('Error discarding payment.');
    }
  };

  const filteredOrders = orders.filter((order) => {
    // 1. Order Status Filter
    if (filterOrderStatus !== 'all') {
      if (order.status !== filterOrderStatus) return false;
    }

    // 2. Payment Method Filter
    if (filterPaymentMethod !== 'all') {
      const hasMatchingPayment = order.payments.some(p => p.paymentMethod === filterPaymentMethod);
      const matchesDownPayment = order.paymentMethod === filterPaymentMethod;
      if (!hasMatchingPayment && !matchesDownPayment) return false;
    }

    // 3. Outstanding Balance Status Filter
    if (filterBalanceStatus !== 'all') {
      if (filterBalanceStatus === 'cleared' && order.balanceOutstanding > 0) return false;
      if (filterBalanceStatus === 'outstanding' && order.balanceOutstanding === 0) return false;
    }

    // 4. Amount Range Filter
    const val = order.totalValue;
    if (filterMinAmount) {
      const min = parseFloat(filterMinAmount);
      if (!isNaN(min) && val < min) return false;
    }
    if (filterMaxAmount) {
      const max = parseFloat(filterMaxAmount);
      if (!isNaN(max) && val > max) return false;
    }

    // 5. Date Filter
    if (filterDateRange !== 'all') {
      const orderDate = new Date(order.createdAt);
      const now = new Date();
      const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      
      if (filterDateRange === 'today') {
        if (orderDate < startOfToday) return false;
      } else if (filterDateRange === 'yesterday') {
        const startOfYesterday = new Date(startOfToday.getTime() - 24 * 60 * 60 * 1000);
        if (orderDate < startOfYesterday || orderDate >= startOfToday) return false;
      } else if (filterDateRange === 'last7') {
        const sevenDaysAgo = new Date(startOfToday.getTime() - 7 * 24 * 60 * 60 * 1000);
        if (orderDate < sevenDaysAgo) return false;
      } else if (filterDateRange === 'last30') {
        const thirtyDaysAgo = new Date(startOfToday.getTime() - 30 * 24 * 60 * 60 * 1000);
        if (orderDate < thirtyDaysAgo) return false;
      } else if (filterDateRange === 'custom') {
        if (startDate) {
          const start = new Date(startDate);
          start.setHours(0,0,0,0);
          if (orderDate < start) return false;
        }
        if (endDate) {
          const end = new Date(endDate);
          end.setHours(23,59,59,999);
          if (orderDate > end) return false;
        }
      }
    }

    // 6. Submitted By Filter
    if (filterSubmittedBy !== 'all') {
      if (!order.submittedBy || order.submittedBy.id !== parseInt(filterSubmittedBy, 10)) return false;
    }

    // 7. Verified By Filter
    if (filterVerifiedBy !== 'all') {
      if (!order.financeProcessedBy || order.financeProcessedBy.id !== parseInt(filterVerifiedBy, 10)) return false;
    }

    return true;
  });

  const pendingOrders = filteredOrders.filter(o => o.status === 'submitted');
  const verifiedOrders = filteredOrders.filter(o => o.status !== 'submitted');

  // Stats calculation (across all orders visible in the portal view)
  const totalValue = filteredOrders.reduce((sum, o) => sum + o.totalValue, 0);
  const totalCollected = filteredOrders.reduce((sum, o) => sum + o.totalPaid, 0);
  const totalOutstanding = filteredOrders.reduce((sum, o) => sum + o.balanceOutstanding, 0);

  const renderAnalyticsSummary = () => {
    const methodAmounts = filteredOrders.reduce((acc: Record<string, number>, order) => {
      order.payments.forEach(p => {
        if (p.isDiscarded) return;
        const m = p.paymentMethod || 'other';
        acc[m] = (acc[m] || 0) + p.amount;
      });
      return acc;
    }, {});

    const pieChartData = Object.entries(methodAmounts).map(([method, amount]) => ({
      name: METHOD_LABELS[method] || method.toUpperCase(),
      value: amount,
    })).filter(item => item.value > 0);

    const PIE_COLORS = ['#6FAF4F', '#3B82F6', '#F59E0B', '#8B5CF6', '#EF4444', '#EC4899'];
    const totalPaymentSum = pieChartData.reduce((acc, item) => acc + item.value, 0);

    return (
      <div className="space-y-4">
        {/* Top Key Metric Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-4">
          <div className="p-3 sm:p-4 bg-[var(--bg-card)] border border-[var(--border-color)] rounded-xl flex items-center justify-between gap-2 shadow-lg hover:shadow-[0_12px_24px_-10px_rgba(111,175,79,0.12)] hover:border-[#6FAF4F]/25 md:hover:-translate-y-1 transition-all duration-350 ease-out">
            <div className="min-w-0">
              <span className="text-[10px] text-[var(--text-secondary)] font-bold uppercase tracking-wider block">Total Order Value</span>
              <span className="text-lg sm:text-xl font-extrabold text-[var(--text-primary)] sm:text-white mt-0.5 sm:mt-1 block break-words">₹{totalValue.toLocaleString('en-IN')}</span>
            </div>
            <div className="w-9 h-9 sm:w-10 sm:h-10 shrink-0 rounded-lg bg-[#6FAF4F]/10 border border-[#6FAF4F]/20 flex items-center justify-center text-[#6FAF4F]">
              <FileText className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
          </div>

          <div className="p-3 sm:p-4 bg-[var(--bg-card)] border border-[var(--border-color)] rounded-xl flex items-center justify-between gap-2 shadow-lg hover:shadow-[0_12px_24px_-10px_rgba(111,175,79,0.12)] hover:border-[#6FAF4F]/25 md:hover:-translate-y-1 transition-all duration-350 ease-out">
            <div className="min-w-0">
              <span className="text-[10px] text-[var(--text-secondary)] font-bold uppercase tracking-wider block">Payments Collected</span>
              <span className="text-lg sm:text-xl font-extrabold text-[#6FAF4F] mt-0.5 sm:mt-1 block break-words">₹{totalCollected.toLocaleString('en-IN')}</span>
            </div>
            <div className="w-9 h-9 sm:w-10 sm:h-10 shrink-0 rounded-lg bg-[#6FAF4F]/10 border border-[#6FAF4F]/20 flex items-center justify-center text-[#6FAF4F]">
              <IndianRupee className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
          </div>

          <div className="p-3 sm:p-4 bg-[var(--bg-card)] border border-[var(--border-color)] rounded-xl flex items-center justify-between gap-2 shadow-lg hover:shadow-[0_12px_24px_-10px_rgba(111,175,79,0.12)] hover:border-[#6FAF4F]/25 md:hover:-translate-y-1 transition-all duration-350 ease-out">
            <div className="min-w-0">
              <span className="text-[10px] text-[var(--text-secondary)] font-bold uppercase tracking-wider block">Outstanding Balance</span>
              <span className="text-lg sm:text-xl font-extrabold text-[#6FAF4F] mt-0.5 sm:mt-1 block break-words">₹{totalOutstanding.toLocaleString('en-IN')}</span>
            </div>
            <div className="w-9 h-9 sm:w-10 sm:h-10 shrink-0 rounded-lg bg-[#6FAF4F]/10 border border-[#6FAF4F]/20 flex items-center justify-center text-[#6FAF4F]">
              <ArrowDownLeft className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
          </div>
        </div>

        {/* Payment Methods Breakdown Card */}
        <div className="p-3.5 sm:p-5 bg-[var(--bg-card)] border border-[var(--border-color)] rounded-xl shadow-xl space-y-2.5 sm:space-y-3 hover:shadow-[0_12px_24px_-10px_rgba(111,175,79,0.10)] hover:border-[#6FAF4F]/20 md:hover:-translate-y-0.5 transition-all duration-350 ease-out">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-2 border-b border-[var(--border-color)] pb-2 sm:pb-2.5">
            <div className="flex items-center gap-2">
              <PieChartIcon className="w-4 h-4 text-[#6FAF4F] shrink-0" />
              <span className="text-[11px] sm:text-xs text-[var(--text-primary)] font-bold uppercase tracking-wider">Verified Payment Methods Breakdown</span>
            </div>
            <span className="text-[10px] text-[var(--text-secondary)] font-mono">
              Total Collected: <strong className="text-[#6FAF4F] font-bold">₹{totalPaymentSum.toLocaleString('en-IN')}</strong>
            </span>
          </div>

          {pieChartData.length === 0 ? (
            <div className="py-6 text-center text-[var(--text-muted)] text-xs italic">
              No verified payments recorded in selected timeline
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center pt-1">
              {/* Donut Ring Chart */}
              <div className="md:col-span-5 h-[160px] relative flex items-center justify-center">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieChartData}
                      cx="50%"
                      cy="50%"
                      innerRadius={42}
                      outerRadius={65}
                      paddingAngle={4}
                      dataKey="value"
                      stroke="none"
                    >
                      {pieChartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <ChartTooltip
                      contentStyle={{
                        backgroundColor: 'var(--bg-card)',
                        border: '1px solid var(--border-color)',
                        borderRadius: '8px',
                        padding: '8px',
                        boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.12)',
                      }}
                      itemStyle={{ fontSize: '11px', color: 'var(--text-primary)' }}
                      formatter={(value: any) => [`₹${Number(value).toLocaleString('en-IN')}`, 'Amount']}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="text-[10px] text-[var(--text-secondary)] font-bold uppercase">Methods</span>
                  <span className="text-xs font-black text-[var(--text-primary)]">{pieChartData.length}</span>
                </div>
              </div>

              {/* Legend Cards with Rupee values & Percentages */}
              <div className="md:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-2.5">
                {pieChartData.map((item, index) => {
                  const color = PIE_COLORS[index % PIE_COLORS.length];
                  const pct = totalPaymentSum > 0 ? Math.round((item.value / totalPaymentSum) * 100) : 0;
                  return (
                    <div key={item.name} className="p-2.5 bg-slate-955/80 border border-[var(--border-color)] rounded-lg flex items-center justify-between gap-2 sm:gap-3 min-w-0">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full shrink-0" style={{ backgroundColor: color }} />
                        <span className="text-xs text-[var(--text-primary)] font-bold break-words">{item.name}</span>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="text-xs font-black text-[var(--text-primary)] sm:text-white block">₹{item.value.toLocaleString('en-IN')}</span>
                        <span className="text-[10px] text-[var(--text-secondary)] font-mono block">{pct}% share</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header and Stats */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 sm:gap-4">
        <div>
          <h1 className="text-lg sm:text-2xl font-bold text-[var(--text-primary)] sm:text-white tracking-wide">Finance & Payments Ledger</h1>
          <p className="text-[11px] sm:text-xs text-[var(--text-secondary)] mt-0.5 sm:mt-1">Verify incoming sales orders and maintain the financial transaction ledger.</p>
        </div>
        
        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 sm:gap-3 w-full sm:w-auto">
          <form onSubmit={handleSearchSubmit} className="relative w-full sm:w-64">
            <input
              type="text"
              placeholder="Search client, order, ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-8 sm:pl-9 pr-3 py-2 bg-[var(--bg-card)] border border-[var(--border-color)] rounded-lg text-[var(--text-primary)] text-xs focus:outline-none focus:border-[var(--border-color)] placeholder-slate-500"
            />
            <Search className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[var(--text-muted)] absolute left-2.5 sm:left-3 top-2.5" />
          </form>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={() => setShowFilters(!showFilters)}
              className={`flex-1 sm:flex-none justify-center px-3 py-2 border rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap ${
                showFilters || filterDateRange !== 'all' || filterPaymentMethod !== 'all' || filterBalanceStatus !== 'all' || filterMinAmount || filterMaxAmount || filterOrderStatus !== 'all' || filterSubmittedBy !== 'all' || filterVerifiedBy !== 'all'
                  ? 'bg-[#6FAF4F]/10 border-[#6FAF4F]/30 text-[#6FAF4F]'
                  : 'bg-[var(--bg-card)] border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-slate-750'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span className="relative">
                Filters
                {(filterDateRange !== 'all' || filterPaymentMethod !== 'all' || filterBalanceStatus !== 'all' || filterMinAmount || filterMaxAmount || filterOrderStatus !== 'all' || filterSubmittedBy !== 'all' || filterVerifiedBy !== 'all') && (
                  <span className="absolute -top-1 -right-2 w-1.5 h-1.5 bg-[#6FAF4F] rounded-full animate-ping" />
                )}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setShowMobileAnalytics(true)}
              className="sm:hidden flex-1 justify-center px-3 py-2 bg-[#6FAF4F] hover:bg-[#5ea140] text-white rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap shadow-sm active:scale-95"
            >
              <BarChart3 className="w-3.5 h-3.5 text-white shrink-0" />
              <span>Finance Analytics</span>
            </button>
          </div>
        </div>
      </div>

      {/* Advanced Filter Panel */}
      {showFilters && (
        <div className="p-3.5 sm:p-4 bg-[var(--bg-card)]/40 border border-slate-805 rounded-xl shadow-xl space-y-3.5 sm:space-y-4">
          <div className="flex justify-between items-center border-b border-[var(--border-color)] pb-2 sm:pb-2.5">
            <h3 className="text-xs font-bold text-[var(--text-primary)] sm:text-white uppercase tracking-wider flex items-center gap-1.5">
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#6FAF4F]" />
              <span>Advanced Filters</span>
            </h3>
            <button
              type="button"
              onClick={handleResetFilters}
              className="text-[10px] text-rose-450 hover:text-rose-400 hover:underline font-bold"
            >
              Clear Filters
            </button>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2.5 sm:gap-3.5">
            {/* Date Range Filter */}
            <div className="space-y-1">
              <label className="block text-[9px] font-bold text-[var(--text-secondary)] uppercase tracking-wider mb-1">Date Created</label>
              <CustomSelect
                options={[
                  { value: 'all', label: 'All Time' },
                  { value: 'today', label: 'Today' },
                  { value: 'yesterday', label: 'Yesterday' },
                  { value: 'last7', label: 'Last 7 Days' },
                  { value: 'last30', label: 'Last 30 Days' },
                  { value: 'custom', label: 'Custom Range...' }
                ]}
                value={filterDateRange}
                onChange={(val) => setFilterDateRange(val)}
                className="w-full"
              />
            </div>

            {/* Payment Method Filter */}
            <div className="space-y-1">
              <label className="block text-[9px] font-bold text-[var(--text-secondary)] uppercase tracking-wider mb-1">Payment Method</label>
              <CustomSelect
                options={[
                  { value: 'all', label: 'All Methods' },
                  ...PAYMENT_METHODS.map((m) => ({ value: m.value, label: m.label }))
                ]}
                value={filterPaymentMethod}
                onChange={(val) => setFilterPaymentMethod(val)}
                className="w-full"
              />
            </div>

            {/* Outstanding Balance Filter */}
            <div className="space-y-1">
              <label className="block text-[9px] font-bold text-[var(--text-secondary)] uppercase tracking-wider mb-1">Balance Status</label>
              <CustomSelect
                options={[
                  { value: 'all', label: 'All Ledgers' },
                  { value: 'cleared', label: 'Fully Cleared (Paid)' },
                  { value: 'outstanding', label: 'Outstanding Balance' }
                ]}
                value={filterBalanceStatus}
                onChange={(val) => setFilterBalanceStatus(val)}
                className="w-full"
              />
            </div>

            {/* Order Status Filter */}
            <div className="space-y-1">
              <label className="block text-[9px] font-bold text-[var(--text-secondary)] uppercase tracking-wider mb-1">Order Status</label>
              <CustomSelect
                options={[
                  { value: 'all', label: 'All Statuses' },
                  { value: 'submitted', label: 'Submitted (Awaiting)' },
                  { value: 'finance_verified', label: 'Verified' },
                  { value: 'ops_assigned', label: 'Scheduled' },
                  { value: 'completed', label: 'Completed' }
                ]}
                value={filterOrderStatus}
                onChange={(val) => setFilterOrderStatus(val)}
                className="w-full"
              />
            </div>

            {/* Submitted By Filter */}
            <div className="space-y-1">
              <label className="block text-[9px] font-bold text-[var(--text-secondary)] uppercase tracking-wider mb-1">Submitted By</label>
              <CustomSelect
                options={[
                  { value: 'all', label: 'All Submitters' },
                  ...Array.from(new Map(orders.filter(o => o.submittedBy).map(o => [o.submittedBy.id, o.submittedBy])).values()).map(sub => ({
                    value: sub.id.toString(),
                    label: sub.name
                  }))
                ]}
                value={filterSubmittedBy}
                onChange={(val) => setFilterSubmittedBy(val)}
                className="w-full"
              />
            </div>

            {/* Verified By Filter */}
            <div className="space-y-1">
              <label className="block text-[9px] font-bold text-[var(--text-secondary)] uppercase tracking-wider mb-1">Verified By</label>
              <CustomSelect
                options={[
                  { value: 'all', label: 'All Verifiers' },
                  ...Array.from(new Map(orders.filter(o => o.financeProcessedBy).map(o => [o.financeProcessedBy!.id, o.financeProcessedBy!])).values()).map(ver => ({
                    value: ver.id.toString(),
                    label: ver.name
                  }))
                ]}
                value={filterVerifiedBy}
                onChange={(val) => setFilterVerifiedBy(val)}
                className="w-full"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-[var(--border-color)]">
            {/* Custom Date Inputs */}
            {filterDateRange === 'custom' ? (
              <div className="space-y-1 min-w-0">
                <label className="block text-[9px] font-bold text-[var(--text-secondary)] uppercase tracking-wider">Custom Date Range</label>
                <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full min-w-0 flex-1 px-2 sm:px-2.5 py-1.5 bg-[var(--bg-main)] border border-black dark:border-[var(--border-color)] rounded-lg text-xs text-[var(--text-primary)] focus:outline-none focus:border-[#4F7D32]"
                  />
                  <span className="text-[var(--text-muted)] text-xs shrink-0">to</span>
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full min-w-0 flex-1 px-2 sm:px-2.5 py-1.5 bg-[var(--bg-main)] border border-black dark:border-[var(--border-color)] rounded-lg text-xs text-[var(--text-primary)] focus:outline-none focus:border-[#4F7D32]"
                  />
                </div>
              </div>
            ) : (
              <div className="hidden md:block" />
            )}

            {/* Contract Value Range */}
            <div className="space-y-1 min-w-0">
              <label className="block text-[9px] font-bold text-[var(--text-secondary)] uppercase tracking-wider">Contract Value Range (₹)</label>
              <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                <input
                  type="number"
                  placeholder="Min Value"
                  value={filterMinAmount}
                  onChange={(e) => setFilterMinAmount(e.target.value)}
                  className="w-full min-w-0 flex-1 px-2.5 py-1.5 bg-[var(--bg-main)] border border-black dark:border-[var(--border-color)] rounded-lg text-xs text-[var(--text-primary)] focus:outline-none focus:border-[#4F7D32] placeholder:text-[var(--text-muted)]"
                />
                <span className="text-[var(--text-muted)] text-xs shrink-0">to</span>
                <input
                  type="number"
                  placeholder="Max Value"
                  value={filterMaxAmount}
                  onChange={(e) => setFilterMaxAmount(e.target.value)}
                  className="w-full min-w-0 flex-1 px-2.5 py-1.5 bg-[var(--bg-main)] border border-black dark:border-[var(--border-color)] rounded-lg text-xs text-[var(--text-primary)] focus:outline-none focus:border-[#4F7D32] placeholder:text-[var(--text-muted)]"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Analytics Summary (Desktop inline; Mobile via Finance Analytics button) */}
      <div className="hidden sm:block">
        {renderAnalyticsSummary()}
      </div>

      {/* Tabs */}
      <div className="flex border border-slate-200 dark:border-[var(--border-color)] relative w-full sm:w-fit p-1 bg-slate-100/90 dark:bg-[var(--bg-card)]/60 rounded-xl gap-1 shadow-xs">
        <button
          onClick={() => { setActiveTab('pending'); setSelectedOrderIds([]); }}
          className={`flex-1 sm:flex-none px-2.5 sm:px-6 py-2 sm:py-2.5 text-[11px] sm:text-xs font-extrabold uppercase tracking-normal sm:tracking-wider transition-all duration-200 rounded-lg flex items-center justify-center gap-1.5 sm:gap-2 relative z-10 cursor-pointer whitespace-nowrap ${
            activeTab === 'pending'
              ? 'text-[#2B6119] dark:text-[#6FAF4F] bg-[#6FAF4F]/20 dark:bg-[#6FAF4F]/15 border border-[#6FAF4F]/60 dark:border-[#6FAF4F]/40 shadow-sm'
              : 'border border-transparent text-slate-600 dark:text-[var(--text-secondary)] hover:text-slate-900 dark:hover:text-[var(--text-primary)] hover:bg-slate-200/60 dark:hover:bg-white/5'
          }`}
        >
          <span>Awaiting Verification</span>
          {pendingOrders.length > 0 && (
            <span className="bg-[#6FAF4F] text-white text-[10px] px-1.5 py-0.5 rounded-full font-extrabold shadow-sm">
              {pendingOrders.length}
            </span>
          )}
        </button>
        <button
          onClick={() => { setActiveTab('ledger'); setSelectedOrderIds([]); }}
          className={`flex-1 sm:flex-none px-2.5 sm:px-6 py-2 sm:py-2.5 text-[11px] sm:text-xs font-extrabold uppercase tracking-normal sm:tracking-wider transition-all duration-200 rounded-lg flex items-center justify-center gap-1.5 sm:gap-2 relative z-10 cursor-pointer whitespace-nowrap ${
            activeTab === 'ledger'
              ? 'text-[#2B6119] dark:text-[#6FAF4F] bg-[#6FAF4F]/20 dark:bg-[#6FAF4F]/15 border border-[#6FAF4F]/60 dark:border-[#6FAF4F]/40 shadow-sm'
              : 'border border-transparent text-slate-600 dark:text-[var(--text-secondary)] hover:text-slate-900 dark:hover:text-[var(--text-primary)] hover:bg-slate-200/60 dark:hover:bg-white/5'
          }`}
        >
          <span>Active Ledgers</span>
          <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-extrabold transition-colors ${
            activeTab === 'ledger'
              ? 'bg-[#6FAF4F] text-white shadow-sm'
              : 'bg-slate-200 dark:bg-white/10 text-slate-700 dark:text-slate-300'
          }`}>
            {verifiedOrders.length}
          </span>
        </button>
      </div>

      {/* Bulk assign toolbar */}
      {canAssignFinance && selectedOrderIds.length > 0 && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-3 bg-[#6FAF4F]/5 border border-[#6FAF4F]/20 rounded-xl animate-fade-in-up">
          <span className="text-xs font-bold text-[#6FAF4F]">
            {selectedOrderIds.length} order{selectedOrderIds.length > 1 ? 's' : ''} selected
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setSelectedOrderIds([])}
              className="px-3 py-1.5 bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-primary)] rounded font-bold text-[11px] transition-all cursor-pointer"
            >
              Clear
            </button>
            <button
              onClick={() => setShowAssignModal(true)}
              className="px-3 py-1.5 bg-[#6FAF4F] hover:bg-[#5ea140] text-white rounded font-bold text-[11px] transition-all cursor-pointer inline-flex items-center gap-1.5 shadow-md shadow-[#6FAF4F]/10"
            >
              <UsersRound className="w-3.5 h-3.5" />
              <span>Assign Finance Member</span>
            </button>
          </div>
        </div>
      )}

      {/* Content */}
      {loading ? (
        <div className="py-24 flex flex-col items-center justify-center gap-3">
          <Loader2 className="w-8 h-8 text-[#6FAF4F] animate-spin" />
          <p className="text-xs text-[var(--text-secondary)]">Loading ledger data...</p>
        </div>
      ) : activeTab === 'pending' ? (
        // Awaiting Verification Table
        pendingOrders.length === 0 ? (
          <div className="py-16 text-center bg-[var(--bg-card)]/30 border border-[var(--border-color)] rounded-xl">
            <CheckCircle className="w-12 h-12 text-slate-600 mx-auto mb-3" />
            <p className="text-[var(--text-primary)] font-semibold text-sm">All Clean! No Pending Orders</p>
            <p className="text-xs text-[var(--text-muted)] mt-1">Incoming orders punched by the sales team will appear here for review.</p>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="md:bg-[var(--bg-card)] md:border md:border-[var(--border-color)] md:rounded-xl md:overflow-hidden md:shadow-xl">
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[var(--border-color)] bg-[var(--bg-card)]/40 text-[var(--text-secondary)] font-semibold">
                      {canAssignFinance && (
                        <th className="py-4 px-3 w-10">
                          <input
                            type="checkbox"
                            checked={pendingOrders.length > 0 && selectedOrderIds.length === pendingOrders.length}
                            onChange={toggleAllOrders}
                            className="accent-[#6FAF4F] w-3.5 h-3.5 cursor-pointer"
                          />
                        </th>
                      )}
                      <th className="py-4 px-4">Order Code</th>
                      <th className="py-4 px-4">Client Name</th>
                      <th className="py-4 px-4">System Size</th>
                      <th className="py-4 px-4">Total Contract Value</th>
                      <th className="py-4 px-4">Down Payment</th>
                      <th className="py-4 px-4">Submitted By</th>
                      <th className="py-4 px-4">Assigned To</th>
                      {(canVerifyOrder || canMaintainLedger) && <th className="py-4 px-4 text-right">Actions</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {pendingOrders.map((order) => (
                      <tr key={order.id} className={`hover:bg-[var(--bg-card)]/30 transition-all text-[var(--text-primary)] ${selectedOrderIds.includes(order.id) ? 'bg-[#6FAF4F]/5' : ''}`}>
                        {canAssignFinance && (
                          <td className="py-4 px-3">
                            <input
                              type="checkbox"
                              checked={selectedOrderIds.includes(order.id)}
                              onChange={() => toggleOrderSelection(order.id)}
                              className="accent-[#6FAF4F] w-3.5 h-3.5 cursor-pointer"
                            />
                          </td>
                        )}
                        <td className="py-4 px-4 font-mono font-bold text-[var(--text-primary)]">{order.orderCode}</td>
                        <td className="py-4 px-4 font-semibold relative">
                          <button
                            type="button"
                            onClick={() => setLeadInfoOrder(leadInfoOrder?.id === order.id ? null : order)}
                            className="text-black dark:text-[#6FAF4F] hover:underline cursor-pointer text-left"
                          >
                            {order.lead.customerName}
                            {order.subsidyApplicable && (
                              <span 
                                title="Subsidy Eligible" 
                                className="inline-flex items-center justify-center w-3.5 h-3.5 rounded-full bg-yellow-500 text-black text-[9px] font-medium ml-1.5 align-top select-none"
                              >
                                S
                              </span>
                            )}
                          </button>
                          {/* Lead Info Popover */}
                          {leadInfoOrder?.id === order.id && (
                            <div className="absolute z-30 top-full left-0 mt-1 w-72 bg-[var(--bg-main)] border border-[var(--border-color)] rounded-xl shadow-2xl p-4 space-y-2.5 animate-fade-in-up">
                              <div className="flex items-center justify-between">
                                <span className="text-[10px] text-[var(--text-muted)] font-bold uppercase tracking-wider">Lead Details</span>
                                <button type="button" onClick={() => setLeadInfoOrder(null)} className="text-[var(--text-muted)] hover:text-white cursor-pointer">
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              </div>
                              <div className="space-y-1.5">
                                <div className="flex items-center gap-2 text-xs">
                                  <User className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                                  <span className="font-bold text-white">{order.lead.customerName}</span>
                                </div>
                                <div className="flex items-center gap-2 text-xs">
                                  <Hash className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                                  <span className="text-[var(--text-primary)] font-mono">{order.lead.leadCode}</span>
                                </div>
                                <div className="flex items-center gap-2 text-xs">
                                  <Phone className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                                  <a href={`tel:${order.lead.mobile}`} className="text-[#6FAF4F] hover:underline font-semibold">{order.lead.mobile}</a>
                                </div>
                                <div className="flex items-center gap-2 text-xs">
                                  <MapPin className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                                  <span className="text-[var(--text-primary)]">{order.lead.city}</span>
                                </div>
                              </div>
                              <Link
                                href={`/leads/${order.lead.id}`}
                                className="block w-full text-center py-1.5 bg-[#6FAF4F]/10 border border-[#6FAF4F]/20 text-[#6FAF4F] rounded-lg text-[10px] font-bold hover:bg-[#6FAF4F]/20 transition-all mt-2"
                              >
                                Open Full Lead →
                              </Link>
                            </div>
                          )}
                        </td>
                        <td className="py-4 px-4 font-semibold text-[var(--text-secondary)]">{order.systemSizeKw} kW</td>
                        <td className="py-4 px-4 font-extrabold text-white">₹{order.totalValue.toLocaleString('en-IN')}</td>
                        <td className="py-4 px-4 font-bold text-[#6FAF4F]">
                          ₹{order.downPayment.toLocaleString('en-IN')}
                          <span className="block text-[10px] text-[var(--text-muted)] font-normal">Method: {order.paymentMethod.toUpperCase()}</span>
                        </td>
                        <td className="py-4 px-4 text-[var(--text-secondary)]">
                          <Link href={`/team?userId=${order.submittedBy.id}`} className="text-[#6FAF4F] hover:underline font-bold">
                            {order.submittedBy.name}
                          </Link>
                        </td>
                        <td className="py-4 px-4 font-medium text-[var(--text-primary)]">
                          {order.assignedFinance ? (
                            <span className="inline-flex items-center gap-1.5 text-[#6FAF4F] font-semibold text-xs">
                              <User className="w-3.5 h-3.5 text-[#6FAF4F] shrink-0" />
                              <span>{order.assignedFinance.name}</span>
                            </span>
                          ) : (
                            <span className="text-slate-600 italic text-xs">Unassigned</span>
                          )}
                        </td>
                        {(canVerifyOrder || canMaintainLedger) && (
                          <td className="py-4 px-4 text-right">
                            {canVerifyOrder && (
                              <button
                                onClick={() => { setSelectedOrder(order); setModalMode('verify'); }}
                                className="px-3 py-1.5 bg-[#6FAF4F] hover:bg-[#5ea140] text-white rounded font-bold text-[11px] transition-all cursor-pointer inline-flex items-center gap-1 shadow-sm"
                              >
                                <Eye className="w-3.5 h-3.5" />
                                <span>Verify Order</span>
                              </button>
                            )}
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile Cards Fallback Layout */}
              <div className="flex flex-col gap-3 md:hidden text-sm">
                {pendingOrders.map((order) => {
                  const assignedName = order.assignedFinance ? order.assignedFinance.name : 'Unassigned';
                  return (
                    <div
                      key={order.id}
                      className="p-3.5 bg-[var(--bg-card)] border border-[var(--border-color)] rounded-xl shadow-sm hover:border-[#6FAF4F]/40 active:bg-[var(--bg-card)]/80 transition-all flex flex-col gap-2.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono font-bold text-xs text-[var(--text-primary)]">
                          {order.orderCode}
                        </span>
                        <span className="text-xs text-[var(--text-secondary)] font-semibold">
                          {order.systemSizeKw} kW
                        </span>
                      </div>

                      <div>
                        <h4 className="font-bold text-[var(--text-primary)] text-base">
                          {order.lead.customerName}
                          {order.subsidyApplicable && (
                            <span 
                              title="Subsidy Eligible" 
                              className="inline-flex items-center justify-center w-3.5 h-3.5 rounded-full bg-yellow-500 text-black text-[9px] font-medium ml-1.5 align-top select-none"
                            >
                              S
                            </span>
                          )}
                        </h4>
                        <p className="text-xs text-[var(--text-muted)] mt-0.5 flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-[#6FAF4F]" /> {order.lead.city}
                        </p>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-xs py-2 border-t border-[var(--border-color)]/40">
                        <div className="flex flex-col gap-0.5">
                          <span className="text-[9px] font-bold uppercase tracking-wider text-[var(--text-muted)]">Contract Value</span>
                          <span className="text-xs font-black text-white">₹{order.totalValue.toLocaleString('en-IN')}</span>
                        </div>
                        <div className="flex flex-col gap-0.5 items-end">
                          <span className="text-[9px] font-bold uppercase tracking-wider text-[var(--text-muted)]">Down Payment</span>
                          <span className="text-xs font-bold text-[#6FAF4F]">₹{order.downPayment.toLocaleString('en-IN')}</span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--border-color)]/40">
                        <div className="flex flex-col gap-0.5">
                          <span className="text-[9px] font-bold uppercase tracking-wider text-[var(--text-muted)]">Assigned Finance</span>
                          <span className="text-xs font-semibold text-white">
                            {assignedName}
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          {canVerifyOrder && (
                            <button
                              onClick={() => { setSelectedOrder(order); setModalMode('verify'); }}
                              className="px-3 py-1.5 bg-[#6FAF4F] hover:bg-[#5ea140] text-white rounded font-bold text-[11px] transition-all cursor-pointer inline-flex items-center gap-1 shadow-sm active:scale-95"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>Verify Order</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )
      ) : (
        // Active Ledger Table
        verifiedOrders.length === 0 ? (
          <div className="py-16 text-center bg-[var(--bg-card)]/30 border border-[var(--border-color)] rounded-xl">
            <AlertTriangle className="w-12 h-12 text-slate-600 mx-auto mb-3" />
            <p className="text-[var(--text-primary)] font-semibold text-sm">No Active Ledgers</p>
            <p className="text-xs text-[var(--text-muted)] mt-1">Verified orders will display here to manage ledger entries and payment schedules.</p>
          </div>
        ) : (
          <div className="md:bg-[var(--bg-card)] md:border md:border-[var(--border-color)] md:rounded-xl md:overflow-hidden md:shadow-xl">
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[var(--border-color)] bg-[var(--bg-card)]/40 text-[var(--text-secondary)] font-semibold">
                    {canAssignFinance && (
                      <th className="py-4 px-3 w-10">
                        <input
                          type="checkbox"
                          checked={verifiedOrders.length > 0 && selectedOrderIds.length === verifiedOrders.length}
                          onChange={toggleAllOrders}
                          className="accent-[#6FAF4F] w-3.5 h-3.5 cursor-pointer"
                        />
                      </th>
                    )}
                    <th className="py-4 px-4">Order Code</th>
                    <th className="py-4 px-4">Client Name</th>
                    <th className="py-4 px-4">Total Value</th>
                    <th className="py-4 px-4">Down Payment</th>
                    <th className="py-4 px-4">Total Paid</th>
                    <th className="py-4 px-4">Outstanding Balance</th>
                    <th className="py-4 px-4">Assigned To</th>
                    <th className="py-4 px-4">Status</th>
                    <th className="py-4 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {verifiedOrders.map((order) => (
                    <tr key={order.id} className={`hover:bg-[var(--bg-card)]/30 transition-all text-[var(--text-primary)] ${selectedOrderIds.includes(order.id) ? 'bg-[#6FAF4F]/5' : ''}`}>
                      {canAssignFinance && (
                        <td className="py-4 px-3">
                          <input
                            type="checkbox"
                            checked={selectedOrderIds.includes(order.id)}
                            onChange={() => toggleOrderSelection(order.id)}
                            className="accent-[#6FAF4F] w-3.5 h-3.5 cursor-pointer"
                          />
                        </td>
                      )}
                      <td className="py-4 px-4 font-mono font-bold text-[var(--text-primary)]">{order.orderCode}</td>
                      <td className="py-4 px-4 font-semibold relative">
                        <button
                          type="button"
                          onClick={() => setLeadInfoOrder(leadInfoOrder?.id === order.id ? null : order)}
                          className="text-black dark:text-[#6FAF4F] hover:underline cursor-pointer text-left"
                        >
                          {order.lead.customerName}
                          {order.subsidyApplicable && (
                            <span 
                              title="Subsidy Eligible" 
                              className="inline-flex items-center justify-center w-3.5 h-3.5 rounded-full bg-yellow-500 text-black text-[9px] font-medium ml-1.5 align-top select-none"
                            >
                              S
                            </span>
                          )}
                        </button>
                        {/* Lead Info Popover */}
                        {leadInfoOrder?.id === order.id && (
                          <div className="absolute z-30 top-full left-0 mt-1 w-72 bg-[var(--bg-main)] border border-[var(--border-color)] rounded-xl shadow-2xl p-4 space-y-2.5 animate-fade-in-up">
                            <div className="flex items-center justify-between">
                              <span className="text-[10px] text-[var(--text-muted)] font-bold uppercase tracking-wider">Lead Details</span>
                              <button type="button" onClick={() => setLeadInfoOrder(null)} className="text-[var(--text-muted)] hover:text-white cursor-pointer">
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                            <div className="space-y-1.5">
                              <div className="flex items-center gap-2 text-xs">
                                <User className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                                <span className="font-bold text-white">{order.lead.customerName}</span>
                              </div>
                              <div className="flex items-center gap-2 text-xs">
                                <Hash className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                                <span className="text-[var(--text-primary)] font-mono">{order.lead.leadCode}</span>
                              </div>
                              <div className="flex items-center gap-2 text-xs">
                                <Phone className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                                <a href={`tel:${order.lead.mobile}`} className="text-[#6FAF4F] hover:underline font-semibold">{order.lead.mobile}</a>
                              </div>
                              <div className="flex items-center gap-2 text-xs">
                                <MapPin className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                                <span className="text-[var(--text-primary)]">{order.lead.city}</span>
                              </div>
                            </div>
                            <Link
                              href={`/leads/${order.lead.id}`}
                              className="block w-full text-center py-1.5 bg-[#6FAF4F]/10 border border-[#6FAF4F]/20 text-[#6FAF4F] rounded-lg text-[10px] font-bold hover:bg-[#6FAF4F]/20 transition-all mt-2"
                            >
                              Open Full Lead →
                            </Link>
                          </div>
                        )}
                      </td>
                      <td className="py-4 px-4 font-extrabold text-white">₹{order.totalValue.toLocaleString('en-IN')}</td>
                      <td className="py-4 px-4 font-bold text-[var(--text-secondary)]">₹{order.downPayment.toLocaleString('en-IN')}</td>
                      <td className="py-4 px-4 font-extrabold text-black dark:text-[#6FAF4F]">₹{order.totalPaid.toLocaleString('en-IN')}</td>
                      <td className="py-4 px-4 font-extrabold text-black dark:text-[#6FAF4F]">
                        ₹{order.balanceOutstanding.toLocaleString('en-IN')}
                        {order.balanceOutstanding === 0 && (
                          <span className="inline-block text-[9px] bg-[#6FAF4F]/10 text-[#6FAF4F] px-1.5 py-0.5 rounded-md ml-2 font-bold">Paid</span>
                        )}
                      </td>
                      <td className="py-4 px-4 font-medium text-[var(--text-primary)]">
                        {order.assignedFinance ? (
                          <span className="inline-flex items-center gap-1.5 text-[#6FAF4F] font-semibold text-xs">
                            <User className="w-3.5 h-3.5 text-[#6FAF4F] shrink-0" />
                            <span>{order.assignedFinance.name}</span>
                          </span>
                        ) : order.assignedOps ? (
                          <span className="inline-flex items-center gap-1.5 text-purple-400 font-semibold text-xs">
                            <User className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                            <span>{order.assignedOps.name}</span>
                          </span>
                        ) : order.submittedBy ? (
                          <span className="inline-flex items-center gap-1.5 text-[var(--text-secondary)] text-xs">
                            <User className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
                            <span>{order.submittedBy.name}</span>
                          </span>
                        ) : (
                          <span className="text-slate-600 italic text-xs">Unassigned</span>
                        )}
                      </td>
                      <td className="py-4 px-4 capitalize">
                        <span className={`inline-block text-[9px] font-extrabold px-2.5 py-1 rounded-lg ${
                          order.status === 'finance_verified' 
                            ? 'bg-[#6FAF4F]/10 text-[#6FAF4F]'
                            : order.status === 'ops_assigned'
                              ? 'bg-purple-500/10 text-purple-400'
                              : 'bg-[#6FAF4F]/10 text-[#6FAF4F]'
                        }`}>
                          {order.status === 'finance_verified' ? 'verified' : order.status === 'ops_assigned' ? 'scheduled' : order.status}
                        </span>
                      </td>
                      <td className="py-4 px-4 text-right">
                        {canMaintainLedger ? (
                          <button
                            onClick={() => { setSelectedOrder(order); setModalMode('ledger_detail'); }}
                            className="px-3 py-1.5 bg-[var(--bg-card)] hover:bg-[var(--bg-card)] border border-[var(--border-color)] hover:border-slate-600 text-[var(--text-primary)] rounded font-bold text-[11px] transition-all cursor-pointer inline-flex items-center gap-1"
                          >
                            <CreditCard className="w-3.5 h-3.5 text-[#6FAF4F]" />
                            <span>View Ledger</span>
                          </button>
                        ) : null}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards Fallback Layout */}
            <div className="flex flex-col gap-3 md:hidden text-sm">
              {verifiedOrders.map((order) => {
                const assignedName = order.assignedFinance 
                  ? order.assignedFinance.name 
                  : order.assignedOps 
                    ? order.assignedOps.name 
                    : order.submittedBy 
                      ? order.submittedBy.name 
                      : 'Unassigned';

                const statusText = order.status === 'finance_verified' ? 'verified' : order.status === 'ops_assigned' ? 'scheduled' : order.status;
                const statusClass = order.status === 'finance_verified' 
                  ? 'bg-[#6FAF4F]/10 text-[#6FAF4F]'
                  : order.status === 'ops_assigned'
                    ? 'bg-purple-500/10 text-purple-400'
                    : 'bg-[#6FAF4F]/10 text-[#6FAF4F]';

                return (
                  <div
                    key={order.id}
                    className="p-3.5 bg-[var(--bg-card)] border border-[var(--border-color)] rounded-xl shadow-sm hover:border-[#6FAF4F]/40 active:bg-[var(--bg-card)]/80 transition-all flex flex-col gap-2.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-bold text-xs text-[var(--text-primary)]">
                        {order.orderCode}
                      </span>
                      <span className={`inline-block text-[9px] font-extrabold px-2.5 py-1 rounded-lg capitalize ${statusClass}`}>
                        {statusText}
                      </span>
                    </div>

                    <div>
                      <h4 className="font-bold text-[var(--text-primary)] text-base">
                        {order.lead.customerName}
                        {order.subsidyApplicable && (
                          <span 
                            title="Subsidy Eligible" 
                            className="inline-flex items-center justify-center w-3.5 h-3.5 rounded-full bg-yellow-500 text-black text-[9px] font-medium ml-1.5 align-top select-none"
                          >
                            S
                          </span>
                        )}
                      </h4>
                      <p className="text-xs text-[var(--text-muted)] mt-0.5 flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-[#6FAF4F]" /> {order.lead.city}
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs py-2 border-t border-[var(--border-color)]/40">
                      <div className="flex flex-col gap-0.5">
                        <span className="text-[9px] font-bold uppercase tracking-wider text-[var(--text-muted)]">Total Contract</span>
                        <span className="text-xs font-black text-white">₹{order.totalValue.toLocaleString('en-IN')}</span>
                      </div>
                      <div className="flex flex-col gap-0.5 items-end">
                        <span className="text-[9px] font-bold uppercase tracking-wider text-[var(--text-muted)]">Outstanding Balance</span>
                        <span className="text-xs font-black text-[#6FAF4F]">
                          ₹{order.balanceOutstanding.toLocaleString('en-IN')}
                          {order.balanceOutstanding === 0 && <span className="text-[8px] bg-[#6FAF4F]/10 text-[#6FAF4F] border border-[#6FAF4F]/25 px-1 py-0.25 ml-1 rounded">Paid</span>}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--border-color)]/40">
                      <div className="flex flex-col gap-0.5">
                        <span className="text-[9px] font-bold uppercase tracking-wider text-[var(--text-muted)]">Assigned To</span>
                        <span className="text-xs font-semibold text-white">
                          {assignedName}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        {canMaintainLedger && (
                          <button
                            onClick={() => { setSelectedOrder(order); setModalMode('ledger_detail'); }}
                            className="px-2.5 py-1 bg-[#6FAF4F] hover:bg-[#5ea140] text-white rounded-md font-bold text-[10px] transition-all cursor-pointer inline-flex items-center gap-1 shadow-sm active:scale-95"
                          >
                            <CreditCard className="w-3 h-3 text-white" />
                            <span>View Ledger</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )
      )}

      {/* Modal dialogs */}
      {mounted && selectedOrder && createPortal(
        <div className="fixed inset-0 z-[9999] flex items-stretch sm:items-center justify-center bg-[var(--bg-main)] sm:bg-black/80 sm:backdrop-blur-md p-0 sm:px-4 overflow-y-auto">
          <div className="w-full h-[100dvh] sm:h-auto sm:max-w-4xl bg-[var(--bg-main)] sm:bg-[var(--bg-card)] border-0 sm:border sm:border-[var(--border-color)] rounded-none sm:rounded-2xl shadow-none sm:shadow-2xl overflow-hidden animate-fade-in-up flex flex-col sm:max-h-[90vh] sm:my-auto">
            
            {/* Header */}
            <div className="p-3.5 sm:p-5 border-b border-[var(--border-color)] bg-[var(--bg-card)] sm:bg-[var(--bg-card)]/30 flex justify-between items-center gap-2.5 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <button
                  type="button"
                  onClick={() => setSelectedOrder(null)}
                  aria-label="Back"
                  className="sm:hidden p-2 -ml-1 rounded-lg bg-[var(--bg-main)] border border-[var(--border-color)] text-[var(--text-primary)] active:scale-95 transition-all cursor-pointer shrink-0"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <div className="min-w-0">
                  <h3 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-[var(--text-primary)] sm:text-white truncate">
                    {modalMode === 'verify' ? 'Review & Verify Order' : `Financial Ledger — Order ${selectedOrder.orderCode}`}
                  </h3>
                  <p className="text-[11px] text-[var(--text-secondary)] mt-0.5 truncate">
                    Client:{' '}
                    <Link href={`/leads/${selectedOrder.lead.id}`} className="text-[#6FAF4F] hover:underline font-bold">
                      {selectedOrder.lead.customerName}
                      {selectedOrder.subsidyApplicable && (
                        <span 
                          title="Subsidy Eligible" 
                          className="inline-flex items-center justify-center w-3.5 h-3.5 rounded-full bg-yellow-500 text-black text-[9px] font-medium ml-1.5 align-top select-none"
                        >
                          S
                        </span>
                      )}
                    </Link>{' '}
                    ({selectedOrder.lead.city})
                  </p>
                </div>
              </div>
              <button 
                onClick={() => setSelectedOrder(null)} 
                className="hidden sm:block text-[var(--text-secondary)] hover:text-white cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto p-3.5 sm:p-6 space-y-4 sm:space-y-6">
              
              {/* Common details */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-4 p-3 sm:p-4 bg-[var(--bg-card)] sm:bg-[var(--bg-main)] border border-[var(--border-color)] rounded-xl text-xs">
                <div>
                  <span className="text-[var(--text-secondary)] block font-semibold">Total Contract Value</span>
                  <span className="text-sm font-extrabold text-white">₹{selectedOrder.totalValue.toLocaleString('en-IN')}</span>
                </div>
                <div>
                  <span className="text-[var(--text-secondary)] block font-semibold">Down Payment Punched</span>
                  <span className="text-sm font-bold text-[#6FAF4F]">₹{selectedOrder.downPayment.toLocaleString('en-IN')}</span>
                </div>
                <div>
                  <span className="text-[var(--text-secondary)] block font-semibold">Total Payments Cleared</span>
                  <span className="text-sm font-extrabold text-[#6FAF4F]">₹{selectedOrder.totalPaid.toLocaleString('en-IN')}</span>
                </div>
                <div>
                  <span className="text-[var(--text-secondary)] block font-semibold">Outstanding Balance</span>
                  <span className="text-sm font-extrabold text-[#6FAF4F]">₹{selectedOrder.balanceOutstanding.toLocaleString('en-IN')}</span>
                </div>
              </div>

              {modalMode === 'verify' ? (
                // Verify Mode Content
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  
                  {/* Left Column: Order Details and Documents */}
                  <div className="space-y-6">
                    <div className="space-y-3.5 bg-[var(--bg-card)]/20 p-4 border border-[var(--border-color)] rounded-xl text-xs">
                      <h4 className="text-xs font-bold text-white uppercase tracking-wider border-b border-[var(--border-color)] pb-2">Order Punching Fields</h4>
                      
                      <div className="grid grid-cols-2 gap-y-3 gap-x-2">
                        <div>
                          <span className="text-slate-450 block font-semibold">Electricity Connection No.</span>
                          <span className="font-mono text-slate-205">{selectedOrder.connectionNumber}</span>
                        </div>
                        <div>
                          <span className="text-slate-450 block font-semibold">System Size (kW)</span>
                          <span className="text-slate-205">{selectedOrder.systemSizeKw} kW</span>
                        </div>
                        <div>
                          <span className="text-slate-450 block font-semibold">Client Type</span>
                          <span className="text-slate-205 capitalize">{selectedOrder.clientType.replace('_', ' ')}</span>
                        </div>
                        <div>
                          <span className="text-slate-450 block font-semibold">Remaining Amount Method</span>
                          <span className="text-slate-205 capitalize">{selectedOrder.remainingMethod}</span>
                        </div>
                        {selectedOrder.financeProvider && (
                          <div className="col-span-2">
                            <span className="text-slate-450 block font-semibold">Finance Provider</span>
                            <span className="text-slate-205">{selectedOrder.financeProvider}</span>
                          </div>
                        )}
                        <div>
                          <span className="text-slate-450 block font-semibold">Govt. Subsidy Applicable</span>
                          <span className="text-slate-205">{selectedOrder.subsidyApplicable ? 'Yes' : 'No'}</span>
                        </div>
                        {selectedOrder.subsidyAmount && (
                          <div>
                            <span className="text-slate-450 block font-semibold">Subsidy Amount</span>
                            <span className="text-slate-205 font-bold text-[#6FAF4F]">₹{selectedOrder.subsidyAmount.toLocaleString('en-IN')}</span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Uploaded Documents List */}
                    <div className="bg-[var(--bg-card)]/20 p-4 border border-[var(--border-color)] rounded-xl text-xs space-y-3">
                      <h4 className="text-xs font-bold text-white uppercase tracking-wider border-b border-[var(--border-color)] pb-2">Mandatory Documents</h4>
                      
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {['aadhaar', 'pan', 'electricity_bill', 'bank_passbook', 'downpayment_receipt'].map((type) => {
                          const doc = selectedOrder.documents?.find(d => d.docType === type);
                          return (
                            <div key={type} className="p-2.5 bg-[var(--bg-main)] border border-[var(--border-color)] rounded-lg flex items-center justify-between">
                              <div>
                                <span className="text-[10px] text-[var(--text-muted)] font-semibold block">{DOC_TYPES[type]}</span>
                                <span className={`text-[10px] font-bold ${doc ? 'text-[#6FAF4F]' : 'text-rose-450'}`}>
                                  {doc ? '✓ Uploaded' : '✗ Missing'}
                                </span>
                              </div>
                              {doc && (
                                <a
                                  href={`/api/v1/orders/${selectedOrder.id}/documents/${doc.id}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-[10px] text-[#6FAF4F] hover:underline font-bold"
                                >
                                  View File
                                </a>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Right Column: Approval Action */}
                  <div className="bg-[var(--bg-card)]/20 p-5 border border-[var(--border-color)] rounded-xl flex flex-col justify-between h-full">
                    <div className="space-y-4">
                      <h4 className="text-xs font-bold text-white uppercase tracking-wider border-b border-[var(--border-color)] pb-2">Verification Action</h4>
                      
                      <div className="p-3 bg-[#6FAF4F]/5 border border-[#6FAF4F]/10 rounded-lg text-[var(--text-primary)] text-xs leading-normal">
                        Please inspect all file uploads, client load capacity, connection numbers, and initial payment methods. 
                        Approving moves this order to **Operations** and records the initial down payment in the active ledger.
                      </div>

                      <div className="space-y-2">
                        <label className="block text-[11px] font-bold text-[var(--text-secondary)] uppercase tracking-wider">Remarks / Rejection Reason</label>
                        <textarea
                          placeholder="Provide approval notes or a detailed rejection reason if declining..."
                          value={financeRemark}
                          onChange={(e) => setFinanceRemark(e.target.value)}
                          className="w-full h-24 p-3 bg-[var(--bg-card)] border border-[var(--border-color)] rounded-lg text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--border-color)] placeholder-slate-500"
                        />
                      </div>
                    </div>

                    {canVerifyOrder ? (
                      <div className="flex gap-3 mt-6">
                        <button
                          type="button"
                          onClick={() => handleVerifyOrder(false)}
                          disabled={actionLoading !== null}
                          className="flex-1 py-2.5 bg-rose-950/20 hover:bg-rose-950/40 text-rose-400 border border-rose-900/30 rounded-lg font-bold text-xs shadow-md transition-all cursor-pointer disabled:opacity-50 inline-flex items-center justify-center gap-1.5"
                        >
                          {actionLoading === 'reject' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <XCircle className="w-3.5 h-3.5" />}
                          <span>Reject Order</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleVerifyOrder(true)}
                          disabled={actionLoading !== null}
                          className="flex-1 py-2.5 bg-[#6FAF4F] hover:bg-[#5ea140] text-white rounded-lg font-bold text-xs shadow-md shadow-[#6FAF4F]/10 transition-all cursor-pointer disabled:opacity-50 inline-flex items-center justify-center gap-1.5"
                        >
                          {actionLoading === 'approve' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle className="w-3.5 h-3.5" />}
                          <span>Approve & Verify</span>
                        </button>
                      </div>
                    ) : (
                      <div className="p-3.5 mt-6 bg-[var(--bg-main)] border border-[var(--border-color)] rounded-lg text-center">
                        <span className="text-[11px] text-[var(--text-muted)] italic">🔒 Restricted: Requires 'Verify Order' permission to approve or reject</span>
                      </div>
                    )}
                  </div>

                </div>
              ) : (
                // Ledger Detail Mode Content
                <div className="grid grid-cols-1 md:grid-cols-5 gap-6">
                  
                  {/* Ledger list: 3 columns */}
                  <div className="md:col-span-3 space-y-4">
                    <h4 className="text-xs font-bold text-white uppercase tracking-wider border-b border-[var(--border-color)] pb-2">Payment Transaction History</h4>
                    
                    {selectedOrder.payments.length === 0 ? (
                      <div className="py-8 text-center text-[var(--text-muted)] text-xs">No payments recorded.</div>
                    ) : (
                      <div className="space-y-3.5 max-h-[45vh] overflow-y-auto pr-1">
                        {(() => {
                          const downpaymentDoc = selectedOrder.documents?.find(d => d.docType === 'downpayment_receipt');
                          return selectedOrder.payments.map((pmt) => (
                            <div key={pmt.id} className={`p-3.5 border rounded-xl text-xs space-y-1.5 transition-all ${pmt.isDiscarded ? 'bg-red-950/10 border-red-900/20 opacity-60' : 'bg-[var(--bg-card)]/40 border-[var(--border-color)] hover:bg-[var(--bg-card)]/60'}`}>
                              <div className="flex justify-between items-center">
                                <div className="flex items-center gap-2">
                                  <span className={`font-extrabold text-sm ${pmt.isDiscarded ? 'line-through text-[var(--text-muted)]' : 'text-white'}`}>
                                    ₹{pmt.amount.toLocaleString('en-IN')}
                                  </span>
                                  {pmt.isDiscarded && (
                                    <span className="text-[9px] bg-rose-950/80 border border-rose-900/50 text-rose-450 px-1.5 py-0.5 rounded font-bold uppercase tracking-wide">
                                      Discarded
                                    </span>
                                  )}
                                </div>
                                <div className="flex items-center gap-2">
                                  <span className="font-mono text-[9px] bg-[var(--bg-main)] border border-[var(--border-color)] px-2 py-0.5 rounded text-[var(--text-secondary)] capitalize">
                                    {METHOD_LABELS[pmt.paymentMethod] || pmt.paymentMethod}
                                  </span>
                                  {!pmt.isDiscarded && canMaintainLedger && (
                                    <div className="flex items-center gap-1">
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setEditingPayment(pmt);
                                          setEditPaymentAmt(pmt.amount.toString());
                                          setEditPaymentMethod(pmt.paymentMethod);
                                          setEditPaymentRef(pmt.transactionRef || '');
                                          setEditPaymentRemarks(pmt.remarks || '');
                                          setEditPaymentReason('');
                                        }}
                                        title="Modify Payment"
                                        className="text-[var(--text-secondary)] hover:text-[#6FAF4F] p-1 hover:bg-[var(--bg-card)] rounded transition-all cursor-pointer border border-transparent"
                                      >
                                        <SlidersHorizontal className="w-3.5 h-3.5" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setDiscardingPayment(pmt);
                                          setDiscardPaymentReason('');
                                        }}
                                        title="Discard Payment"
                                        className="text-[var(--text-secondary)] hover:text-rose-500 p-1 hover:bg-[var(--bg-card)] rounded transition-all cursor-pointer border border-transparent"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                  )}
                                </div>
                              </div>
                              
                              {pmt.transactionRef && (
                                <p className="text-[10px] text-slate-450 font-mono">Ref: {pmt.transactionRef}</p>
                              )}
                              {pmt.remarks && (
                                <p className="text-[11px] text-slate-350 italic">"{pmt.remarks}"</p>
                              )}
                              {pmt.isDiscarded && pmt.discardReason && (
                                <p className="text-[10px] text-rose-400 italic bg-rose-950/20 border border-rose-900/30 p-2 rounded-lg mt-1.5">
                                  <strong>Discard Reason:</strong> {pmt.discardReason}
                                </p>
                              )}
                              {pmt.changeReason && (
                                <p className="text-[10px] text-[#6FAF4F] italic bg-[#6FAF4F]/10 border border-[#6FAF4F]/20 p-2 rounded-lg mt-1.5">
                                  <strong>Edit Reason:</strong> {pmt.changeReason}
                                </p>
                              )}
                              {(pmt.receiptUrl || (pmt.remarks?.includes('Initial Down Payment') && downpaymentDoc)) ? (
                                <div className="flex items-center gap-1.5 pt-0.5">
                                  <span className="text-[10px] text-[var(--text-secondary)]">Receipt copy:</span>
                                  <button 
                                    type="button"
                                    onClick={() => {
                                      const url = pmt.receiptUrl ? `/api/v1/finance/payments/${pmt.id}/receipt` : `/api/v1/orders/${selectedOrder.id}/documents/${downpaymentDoc?.id}`;
                                      const fileName = pmt.receiptUrl ? pmt.receiptUrl : (downpaymentDoc?.fileName || 'receipt.pdf');
                                      const ext = fileName.split('.').pop()?.toLowerCase();
                                      const isPdf = ext === 'pdf';
                                      setPreviewImage({
                                        src: url,
                                        title: pmt.receiptUrl ? 'Payment Receipt' : 'Downpayment Receipt',
                                        isPdf,
                                      });
                                    }}
                                    className="text-[10px] text-[#6FAF4F] hover:underline font-bold flex items-center gap-1 cursor-pointer bg-transparent border-0 p-0"
                                  >
                                    <FileText className="w-3 h-3 text-[#6FAF4F]" />
                                    <span>{pmt.receiptUrl ? 'View Image' : 'View Receipt'}</span>
                                  </button>
                                </div>
                              ) : null}

                              <div className="flex items-center justify-between text-[9px] text-[var(--text-muted)] font-medium pt-1.5 border-t border-[var(--border-color)]">
                                <span className="flex items-center gap-1">
                                  <User className="w-2.5 h-2.5 text-[var(--text-muted)]" />
                                  Recorded by{' '}
                                  <Link href={`/team?userId=${pmt.recordedBy.id}`} className="text-[#6FAF4F] hover:underline font-bold">
                                    {pmt.recordedBy.name}
                                  </Link>
                                </span>
                                <span className="flex items-center gap-1 font-mono">
                                  <Calendar className="w-2.5 h-2.5 text-[var(--text-muted)]" />
                                  {new Date(pmt.paymentDate).toLocaleDateString('en-IN', {
                                    day: '2-digit',
                                    month: 'short',
                                    year: 'numeric',
                                    hour: '2-digit',
                                    minute: '2-digit',
                                  })}
                                </span>
                              </div>
                            </div>
                          ));
                      })()}
                      </div>
                    )}
                  </div>

                  {/* Record Payment Form: 2 columns */}
                  {canMaintainLedger ? (
                    <div className="md:col-span-2 bg-[var(--bg-card)]/20 p-4 border border-[var(--border-color)] rounded-xl">
                      <h4 className="text-xs font-bold text-white uppercase tracking-wider border-b border-[var(--border-color)] pb-2 mb-4">Record Payment Receipt</h4>
                      
                      <form onSubmit={handleRecordPayment} className="space-y-4">
                        <div>
                          <label className="block text-[10px] font-bold text-[var(--text-secondary)] uppercase tracking-wider mb-1">Receipt Amount *</label>
                          <div className="relative">
                            <input
                              type="number"
                              required
                              min="1"
                              step="any"
                              placeholder="Amount in INR"
                              value={newPaymentAmount}
                              onChange={(e) => setNewPaymentAmount(e.target.value)}
                              disabled={selectedOrder.balanceOutstanding === 0}
                              className="w-full pl-8 pr-3 py-2 bg-[var(--bg-main)] border border-[var(--border-color)] rounded-lg text-xs text-white focus:outline-none focus:border-[var(--border-color)] placeholder-slate-600 font-extrabold"
                            />
                            <span className="absolute left-3 top-2 text-[var(--text-muted)] font-bold">₹</span>
                          </div>
                        </div>

                        <div>
                          <label className="block text-[10px] font-bold text-[var(--text-secondary)] uppercase tracking-wider mb-1">Payment Method *</label>
                          <CustomSelect
                            options={PAYMENT_METHODS}
                            value={newPaymentMethod}
                            onChange={(val) => setNewPaymentMethod(val)}
                            disabled={selectedOrder.balanceOutstanding === 0}
                            className="w-full"
                          />
                        </div>

                        <div>
                          <label className="block text-[10px] font-bold text-[var(--text-secondary)] uppercase tracking-wider mb-1">Transaction Ref / Cheque No.</label>
                          <input
                            type="text"
                            placeholder="Ref ID, Cheque No, Bank Details"
                            value={newPaymentRef}
                            onChange={(e) => setNewPaymentRef(e.target.value)}
                            disabled={selectedOrder.balanceOutstanding === 0}
                            className="w-full px-3 py-2 bg-[var(--bg-main)] border border-[var(--border-color)] rounded-lg text-xs text-white focus:outline-none focus:border-[var(--border-color)] placeholder-slate-600 font-mono"
                          />
                        </div>

                        <div>
                          <label className="block text-[10px] font-bold text-[var(--text-secondary)] uppercase tracking-wider mb-1">Remarks / Note</label>
                          <textarea
                            placeholder="e.g. 2nd Milestone payment, Loan Disbursal part, etc."
                            value={newPaymentRemarks}
                            onChange={(e) => setNewPaymentRemarks(e.target.value)}
                            disabled={selectedOrder.balanceOutstanding === 0}
                            className="w-full h-20 p-3 bg-[var(--bg-main)] border border-[var(--border-color)] rounded-lg text-xs text-white focus:outline-none focus:border-[var(--border-color)] placeholder-slate-600"
                          />
                        </div>

                        <div>
                          <label className="block text-[10px] font-bold text-[var(--text-secondary)] uppercase tracking-wider mb-2">Receipt Image</label>
                          
                          {/* Hidden file inputs */}
                          <input
                            type="file"
                            accept="image/*"
                            ref={fileInputRef}
                            onChange={handleReceiptFileChange}
                            disabled={selectedOrder.balanceOutstanding === 0 || receiptUploading}
                            className="hidden"
                          />
                          <input
                            type="file"
                            accept="image/*"
                            capture="environment"
                            ref={cameraInputRef}
                            onChange={handleReceiptFileChange}
                            disabled={selectedOrder.balanceOutstanding === 0 || receiptUploading}
                            className="hidden"
                          />

                          {/* State 1: Uploading */}
                          {receiptUploading && (
                            <div className="flex flex-col items-center justify-center p-6 bg-[var(--bg-main)] border border-dashed border-[#6FAF4F]/40 rounded-xl space-y-2 animate-pulse">
                              <Loader2 className="w-6 h-6 text-[#6FAF4F] animate-spin" />
                              <span className="text-[11px] font-bold text-[#6FAF4F] uppercase tracking-wider">Receipt is Uploading</span>
                            </div>
                          )}

                          {/* State 2: Uploaded (Success Preview) */}
                          {!receiptUploading && receiptUrl && (
                            <div className="p-3 bg-[var(--bg-main)] border border-[#6FAF4F]/30 rounded-xl space-y-3 relative group overflow-hidden">
                              <div className="absolute top-2 right-2 z-10">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setReceiptUrl('');
                                    setReceiptFile(null);
                                  }}
                                  className="p-1.5 bg-rose-500/10 border border-rose-500/20 text-rose-450 hover:bg-rose-500/25 rounded-lg transition-all cursor-pointer"
                                  title="Remove Receipt"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                              <div className="flex items-center gap-3">
                                <div className="w-12 h-12 bg-[var(--bg-card)] border border-[var(--border-color)] rounded-lg flex items-center justify-center overflow-hidden bg-cover bg-center" style={{ backgroundImage: `url(${receiptUrl})` }}>
                                  {!receiptUrl && <Image className="w-5 h-5 text-[var(--text-muted)]" />}
                                </div>
                                <div className="flex-1 min-w-0">
                                  <p className="text-[11px] font-bold text-[#6FAF4F] truncate flex items-center gap-1">
                                    <span>✓ Uploaded Successfully</span>
                                  </p>
                                  <a 
                                    href={receiptUrl} 
                                    target="_blank" 
                                    rel="noopener noreferrer" 
                                    className="text-[10px] text-[#6FAF4F] hover:text-[#6FAF4F] font-bold underline mt-0.5 inline-block"
                                  >
                                    View Full Receipt Image
                                  </a>
                                </div>
                              </div>
                            </div>
                          )}

                          {/* State 3: Ready to Upload (Empty Form) */}
                          {!receiptUploading && !receiptUrl && (
                            <div className="grid grid-cols-2 gap-3">
                              <button
                                type="button"
                                onClick={() => fileInputRef.current?.click()}
                                disabled={selectedOrder.balanceOutstanding === 0}
                                className="flex flex-col items-center justify-center p-4 bg-[var(--bg-main)] hover:bg-[var(--bg-card)] border border-[var(--border-color)] hover:border-[#6FAF4F]/30 rounded-xl space-y-1.5 transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed group"
                              >
                                <div className="w-8 h-8 bg-[var(--bg-card)] border border-[var(--border-color)] group-hover:border-[#6FAF4F]/20 rounded-lg flex items-center justify-center transition-all">
                                  <Upload className="w-4 h-4 text-[var(--text-secondary)] group-hover:text-[#6FAF4F] transition-colors" />
                                </div>
                                <span className="text-[10px] font-bold text-[var(--text-primary)] group-hover:text-white transition-colors">Upload File</span>
                                <span className="text-[8px] text-[var(--text-muted)]">From Device</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => setCameraOpen(true)}
                                disabled={selectedOrder.balanceOutstanding === 0}
                                className="flex flex-col items-center justify-center p-4 bg-[var(--bg-main)] hover:bg-[var(--bg-card)] border border-[var(--border-color)] hover:border-[#6FAF4F]/30 rounded-xl space-y-1.5 transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed group"
                              >
                                <div className="w-8 h-8 bg-[var(--bg-card)] border border-[var(--border-color)] group-hover:border-[#6FAF4F]/20 rounded-lg flex items-center justify-center transition-all">
                                  <Camera className="w-4 h-4 text-[var(--text-secondary)] group-hover:text-[#6FAF4F] transition-colors" />
                                </div>
                                <span className="text-[10px] font-bold text-[var(--text-primary)] group-hover:text-white transition-colors">Take Photo</span>
                                <span className="text-[8px] text-[var(--text-muted)]">Open Camera</span>
                              </button>
                            </div>
                          )}
                        </div>

                        {selectedOrder.balanceOutstanding === 0 ? (
                          <div className="p-3 bg-[#6FAF4F]/10 border border-[#6FAF4F]/20 text-[#6FAF4F] text-xs rounded-lg font-bold text-center">
                            ✓ This ledger has been fully cleared.
                          </div>
                        ) : (
                          <button
                            type="submit"
                            disabled={paymentRecording || receiptUploading}
                            className="w-full py-2.5 bg-[#6FAF4F] hover:bg-[#5ea140] text-white rounded-lg font-bold text-xs shadow-md shadow-[#6FAF4F]/10 flex items-center justify-center gap-1.5 transition-all cursor-pointer disabled:opacity-50"
                          >
                            {paymentRecording ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <PlusCircle className="w-3.5 h-3.5" />}
                            <span>Record Receipt</span>
                          </button>
                        )}
                      </form>
                    </div>
                  ) : (
                    <div className="md:col-span-2 bg-[var(--bg-card)]/20 p-6 border border-[var(--border-color)] rounded-xl flex items-center justify-center text-center">
                      <p className="text-[11px] text-[var(--text-muted)] italic">🔒 Maintaining ledger is restricted: You do not have permission to record or modify payments.</p>
                    </div>
                  )}

                </div>
              )}

            </div>

          </div>
        </div>,
        document.body
      )}

      {/* Edit Payment Modal */}
      {mounted && editingPayment && createPortal(
        <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/80 backdrop-blur-md px-4 overflow-y-auto">
          <div className="w-full max-w-md bg-[var(--bg-card)] border border-[var(--border-color)] rounded-2xl shadow-2xl overflow-hidden animate-fade-in-up my-auto">
            <div className="p-6 border-b border-[var(--border-color)] bg-[var(--bg-card)]/20 flex justify-between items-center">
              <h3 className="text-sm font-bold uppercase tracking-wider text-white">Modify Payment Record</h3>
              <button type="button" onClick={() => setEditingPayment(null)} className="text-[var(--text-secondary)] hover:text-white cursor-pointer border border-transparent">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleModifyPayment} className="p-6 space-y-4">
              <div>
                <label className="block text-[10px] font-semibold uppercase text-[var(--text-secondary)] mb-1">Receipt Amount (₹) *</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={editPaymentAmt}
                  onChange={(e) => setEditPaymentAmt(e.target.value)}
                  className="block w-full px-3 py-2 bg-slate-955 border border-[var(--border-color)] rounded-lg text-white text-xs focus:ring-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] font-semibold uppercase text-[var(--text-secondary)] mb-1">Payment Method *</label>
                <CustomSelect
                  options={PAYMENT_METHODS}
                  value={editPaymentMethod}
                  onChange={(val) => setEditPaymentMethod(val)}
                  className="w-full"
                />
              </div>

              <div>
                <label className="block text-[10px] font-semibold uppercase text-[var(--text-secondary)] mb-1">Transaction Reference</label>
                <input
                  type="text"
                  value={editPaymentRef}
                  onChange={(e) => setEditPaymentRef(e.target.value)}
                  placeholder="e.g. Bank TXN, UPI ID, Cheque number"
                  className="block w-full px-3 py-2 bg-slate-955 border border-[var(--border-color)] rounded-lg text-white text-xs focus:ring-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] font-semibold uppercase text-[var(--text-secondary)] mb-1">Remarks</label>
                <textarea
                  value={editPaymentRemarks}
                  onChange={(e) => setEditPaymentRemarks(e.target.value)}
                  rows={2}
                  className="block w-full px-3 py-2 bg-slate-955 border border-[var(--border-color)] rounded-lg text-white text-xs focus:ring-emerald-500 focus:outline-none resize-none"
                />
              </div>

              <div>
                <label className="block text-[10px] font-semibold uppercase text-[#6FAF4F] mb-1">Reason for Modification *</label>
                <textarea
                  required
                  value={editPaymentReason}
                  onChange={(e) => setEditPaymentReason(e.target.value)}
                  placeholder="Explain why this payment record is being changed..."
                  rows={2}
                  className="block w-full px-3 py-2 bg-slate-955 border border-[#6FAF4F]/40 rounded-lg text-white text-xs focus:ring-[#6FAF4F] focus:outline-none resize-none"
                />
              </div>

              <div className="flex gap-3 border-t border-[var(--border-color)] pt-4 justify-end">
                <button
                  type="button"
                  onClick={() => setEditingPayment(null)}
                  className="py-2 px-4 bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-secondary)] rounded-lg font-bold text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="py-2 px-5 bg-[#6FAF4F] hover:bg-[#5ea140] text-white rounded-lg font-bold text-xs shadow-md"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* Discard Payment Modal */}
      {mounted && discardingPayment && createPortal(
        <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/80 backdrop-blur-md px-4 overflow-y-auto">
          <div className="w-full max-w-md bg-[var(--bg-card)] border border-[var(--border-color)] rounded-2xl shadow-2xl overflow-hidden animate-fade-in-up my-auto">
            <div className="p-6 border-b border-[var(--border-color)] bg-[var(--bg-card)]/20 flex justify-between items-center">
              <h3 className="text-sm font-bold uppercase tracking-wider text-rose-500 flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-rose-500" />
                <span>Discard Payment Record</span>
              </h3>
              <button type="button" onClick={() => setDiscardingPayment(null)} className="text-[var(--text-secondary)] hover:text-white cursor-pointer border border-transparent">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleDiscardPayment} className="p-6 space-y-4">
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed bg-rose-950/20 border border-rose-900/30 p-3 rounded-lg text-rose-350">
                Are you sure you want to discard the payment of <strong>₹{discardingPayment.amount.toLocaleString('en-IN')}</strong>? This action cannot be undone, and the order balance outstanding will be automatically adjusted.
              </p>

              <div>
                <label className="block text-[10px] font-semibold uppercase text-rose-500 mb-1">Reason for Discarding *</label>
                <textarea
                  required
                  value={discardPaymentReason}
                  onChange={(e) => setDiscardPaymentReason(e.target.value)}
                  placeholder="Provide a mandatory reason why this payment is being discarded..."
                  rows={3}
                  className="block w-full px-3 py-2 bg-slate-955 border border-rose-900/60 rounded-lg text-white text-xs focus:ring-[#6FAF4F] focus:outline-none resize-none"
                />
              </div>

              <div className="flex gap-3 border-t border-[var(--border-color)] pt-4 justify-end">
                <button
                  type="button"
                  onClick={() => setDiscardingPayment(null)}
                  className="py-2 px-4 bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-secondary)] rounded-lg font-bold text-xs font-sans"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="py-2 px-5 bg-rose-600 hover:bg-rose-500 text-white rounded-lg font-bold text-xs shadow-md font-sans"
                >
                  Confirm Discard
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* Bulk Assign Finance Member Modal */}
      {mounted && showAssignModal && createPortal(
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/80 backdrop-blur-md px-4 overflow-y-auto">
          <div className="w-full max-w-lg bg-[var(--bg-card)] border border-[var(--border-color)] rounded-2xl shadow-2xl overflow-hidden animate-fade-in-up my-auto">
            <div className="p-6 border-b border-[var(--border-color)] bg-[var(--bg-card)]/20 flex justify-between items-center">
              <h3 className="text-sm font-bold uppercase tracking-wider text-white flex items-center gap-2">
                <UsersRound className="w-4 h-4 text-[#6FAF4F]" />
                Assign Finance Team Member
              </h3>
              <button onClick={() => { setShowAssignModal(false); setAssignTargetUserId(''); }} className="text-[var(--text-secondary)] hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                Assign <strong className="text-white">{selectedOrderIds.length}</strong> selected order{selectedOrderIds.length > 1 ? 's' : ''} to a finance team member in your reporting hierarchy.
              </p>

              <div>
                <label className="block text-[10px] font-semibold uppercase text-[var(--text-secondary)] mb-1">Select Team Member *</label>
                <select
                  required
                  value={assignTargetUserId}
                  onChange={(e) => setAssignTargetUserId(e.target.value)}
                  className="block w-full px-3 py-2 bg-[var(--bg-main)] border border-[var(--border-color)] rounded-lg text-white text-xs focus:ring-[#6FAF4F] focus:outline-none"
                >
                  <option value="">Select a team member...</option>
                  {financeSubordinates.map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.name} ({emp.department?.name || 'N/A'} — {emp.designation?.name || emp.role})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex gap-3 border-t border-[var(--border-color)] pt-4 justify-end">
                <button
                  type="button"
                  onClick={() => { setShowAssignModal(false); setAssignTargetUserId(''); }}
                  className="py-2 px-4 bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-secondary)] rounded-lg font-bold text-xs cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleBulkAssign}
                  disabled={!assignTargetUserId || assignLoading}
                  className="py-2 px-5 bg-[#6FAF4F] hover:bg-[#5ea140] text-white rounded-lg font-bold text-xs shadow-md cursor-pointer disabled:opacity-50 inline-flex items-center gap-1.5"
                >
                  {assignLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <UsersRound className="w-3.5 h-3.5" />}
                  <span>Confirm Assignment</span>
                </button>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Photo Lightbox Modal */}
      {mounted && previewImage && createPortal(
        <div
          className="fixed inset-0 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 z-[10001] animate-fade-in"
          onClick={() => setPreviewImage(null)}
        >
          <button
            type="button"
            onClick={() => setPreviewImage(null)}
            className="absolute top-4 right-4 p-2 rounded-full bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-white hover:bg-[var(--bg-card)] transition-all cursor-pointer shadow-lg z-[1000]"
            title="Close Preview"
          >
            <X className="w-5 h-5" />
          </button>
          
          <div
            className="relative max-w-4xl max-h-[85vh] overflow-hidden rounded-2xl border border-[var(--border-color)] bg-[var(--bg-main)] shadow-2xl flex flex-col items-center justify-center"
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

      {/* Live WebRTC Camera Modal for Receipt Photo */}
      {mounted && cameraOpen && createPortal(
        <div className="fixed inset-0 z-[10002] flex items-stretch sm:items-center justify-center bg-black sm:bg-black/85 p-0 sm:px-4 sm:backdrop-blur-md overflow-hidden sm:overflow-y-auto">
          <div className="bg-black sm:bg-[var(--bg-card)] border-0 sm:border sm:border-[var(--border-color)] rounded-none sm:rounded-xl p-0 sm:p-5 shadow-none sm:shadow-2xl w-full h-[100dvh] sm:h-auto sm:max-w-md flex flex-col sm:block justify-between sm:space-y-4 text-center text-white animate-fade-in-up sm:my-auto relative">
            <div className="flex justify-between items-center px-4 py-3 sm:px-0 sm:py-0 sm:pb-2 border-b border-white/10 sm:border-[var(--border-color)] bg-black/80 sm:bg-transparent z-10 shrink-0">
              <button
                type="button"
                onClick={() => setCameraOpen(false)}
                aria-label="Back"
                className="sm:hidden p-2 -ml-1 rounded-full bg-white/10 text-white active:scale-95 transition-all cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <span className="text-xs font-bold uppercase tracking-wider text-white sm:text-[var(--text-primary)]">Capture Receipt Photo</span>
              <div className="w-8 sm:hidden" />
              <button
                type="button"
                onClick={() => setCameraOpen(false)}
                className="hidden sm:block text-[var(--text-secondary)] hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 sm:flex-none relative w-full sm:aspect-video overflow-hidden rounded-none sm:rounded-lg bg-black sm:bg-[var(--bg-main)] border-0 sm:border sm:border-[var(--border-color)] flex items-center justify-center">
              {capturedPhoto ? (
                <img
                  src={capturedPhoto}
                  alt="Captured Receipt Preview"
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
                    className="w-1/2 py-2.5 sm:py-2 bg-[#6FAF4F] hover:bg-[#5ea140] text-white rounded-xl sm:rounded-lg text-xs font-bold transition-all cursor-pointer shadow-md shadow-[#6FAF4F]/10"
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
                      onClick={() => setCameraOpen(false)}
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
                    onClick={() => setCameraOpen(false)}
                    className="hidden sm:block w-1/3 py-2 bg-[var(--bg-card)] hover:bg-slate-750 text-[var(--text-secondary)] hover:text-slate-250 rounded-lg text-xs cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={capturePhoto}
                    className="hidden sm:flex w-2/3 py-2 bg-[#6FAF4F] hover:bg-[#5ea140] text-white rounded-lg text-xs font-bold transition-all cursor-pointer shadow-md shadow-[#6FAF4F]/10 items-center justify-center gap-1.5"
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

      {/* Mobile Full-Screen Finance Analytics Modal */}
      {mounted && showMobileAnalytics && createPortal(
        <div className="sm:hidden fixed inset-0 z-[9999] bg-[var(--bg-main)] flex flex-col h-[100dvh] animate-fade-in-up">
          <div className="p-3.5 border-b border-[var(--border-color)] bg-[var(--bg-card)] flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setShowMobileAnalytics(false)}
              aria-label="Back"
              className="p-2 -ml-1 rounded-lg bg-[var(--bg-main)] border border-[var(--border-color)] text-[var(--text-primary)] active:scale-95 transition-all cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2 min-w-0">
              <PieChartIcon className="w-4 h-4 text-[#6FAF4F] shrink-0" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)] truncate">
                Finance Analytics
              </h3>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-3.5">
            {renderAnalyticsSummary()}
          </div>
        </div>,
        document.body
      )}

    </div>
  );
}
