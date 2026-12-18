'use client';

import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useAuth } from '@/context/AuthContext';
import Link from 'next/link';
import CustomDropdown from '@/components/CustomDropdown';
import CustomSelect from '@/components/CustomSelect';
import { compressImageClient } from '@/lib/image-compress';
import {
  Wrench,
  Search,
  Eye,
  CheckCircle,
  Clock,
  Loader2,
  Calendar,
  X,
  Camera,
  Upload,
  Trash2,
  MapPin,
  Truck,
  Activity,
  Zap,
  Phone,
  User,
  Info,
  DollarSign,
  Gift,
  Plus,
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
  Users,
  ChevronDown,
  Check,
  ExternalLink,
  ArrowLeft,
  SlidersHorizontal,
  SwitchCamera,
} from 'lucide-react';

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
  status: string;
  deliveryDate: string | null;
  deliveryTime: string | null;
  isDelivered: boolean;
  actualDeliveryAt: string | null;
  installationDate: string | null;
  installationTime: string | null;
  isInstalled: boolean;
  actualInstallationAt: string | null;
  isMeterInstalled: boolean;
  actualMeterInstalledAt: string | null;
  isCommissioned: boolean;
  actualCommissionedAt: string | null;
  isSubsidyApplied: boolean;
  actualSubsidyAppliedAt: string | null;
  subsidyApplicable: boolean;
  subsidyAmount: number | null;
  latitude?: number | null;
  longitude?: number | null;
  createdAt: string;
  assignedOpsId?: number | null;
  assignedOps?: { id?: number; name: string; role?: string; designation?: { name: string } | null } | null;
  lead: {
    id: number;
    customerName: string;
    mobile: string;
    city: string;
    division?: string | null;
    state: string;
    address: string;
    pinCode: string;
    leadCode: string;
  };
  payments?: {
    id: number;
    amount: number;
    paymentMethod: string;
    paymentDate: string;
  }[];
}

interface InstallationImage {
  id: number;
  status: string;
  filePath: string;
  fileName: string;
  uploadedAt: string;
}



export default function OperationsPage() {
  const { user, loading: authLoading, hasPermission } = useAuth();

  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="animate-spin rounded-full h-6 w-6 sm:h-8 sm:w-8 border-b-2 border-emerald-500"></div>
      </div>
    );
  }

  if (!hasPermission('orders:operations')) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] p-8 text-center bg-[var(--bg-card)] border border-[var(--border-color)] rounded-xl shadow-lg mt-6">
        <div className="w-16 h-16 bg-red-500/10 border border-red-500/20 text-red-500 rounded-full flex items-center justify-center mb-4 animate-pulse">
          <AlertTriangle className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold text-white mb-2">Access Denied</h2>
        <p className="text-sm text-[var(--text-secondary)] max-w-md">
          You do not have the required permissions to view Operations details. Please contact your administrator if you believe this is in error.
        </p>
      </div>
    );
  }
  
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterManagerId, setFilterManagerId] = useState<string>('all');
  const [filterStage, setFilterStage] = useState<string>('all');
  const [filterDateFrom, setFilterDateFrom] = useState<string>('');
  const [filterDateTo, setFilterDateTo] = useState<string>('');

  const [stateFilter, setStateFilter] = useState('');
  const [cityFilter, setCityFilter] = useState('');
  const [divisionFilter, setDivisionFilter] = useState('');
  const [dateShortcut, setDateShortcut] = useState('all');

  const [employees, setEmployees] = useState<any[]>([]);
  const [showFilters, setShowFilters] = useState(false);
  const [opsModalTab, setOpsModalTab] = useState<'workflow' | 'client'>('workflow');
  const [phaseGallery, setPhaseGallery] = useState<{
    title: string;
    images: { id: number; fileName: string; status: string }[];
    index: number;
    canDelete: boolean;
  } | null>(null);
  const [selectedOrderIds, setSelectedOrderIds] = useState<number[]>([]);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [assignTargetUserId, setAssignTargetUserId] = useState('');
  const [assignLoading, setAssignLoading] = useState(false);
  const [isMounted, setIsMounted] = useState(false);

  const canAssignOps = user?.role === 'admin' || user?.role === 'director' || user?.department?.name === 'IT' || user?.permissions?.includes('ops:order_assign') || user?.permissions?.includes('finance:ops_assign');
  const hasUpdateStages = user?.role === 'admin' || user?.role === 'director' || user?.department?.name === 'IT' || user?.permissions?.includes('ops:update_stages');

  useEffect(() => {
    setIsMounted(true);
    if (user) {
      fetchOrders();
      const fetchUsers = async () => {
        try {
          const res = await fetch('/api/v1/users');
          const data = await res.json();
          if (data.success) {
            setEmployees(data.data);
          }
        } catch (err) {
          console.error(err);
        }
      };
      fetchUsers();
    }
  }, [user]);

  const applyDateShortcut = (shortcut: string) => {
    setDateShortcut(shortcut);

    if (shortcut === 'all' || shortcut === 'custom') {
      if (shortcut === 'all') {
        setFilterDateFrom('');
        setFilterDateTo('');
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
      setFilterDateFrom(dateStr);
      setFilterDateTo(dateStr);
    } else if (shortcut === 'this_week') {
      const dayOfWeek = today.getDay();
      const diff = today.getDate() - dayOfWeek + (dayOfWeek === 0 ? -6 : 1);
      const startOfWeek = new Date(today.setDate(diff));
      const endOfWeek = new Date();
      setFilterDateFrom(formatDate(startOfWeek));
      setFilterDateTo(formatDate(endOfWeek));
    } else if (shortcut === 'this_month') {
      const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
      const endOfMonth = new Date();
      setFilterDateFrom(formatDate(startOfMonth));
      setFilterDateTo(formatDate(endOfMonth));
    }
  };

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

  const isITOrAdmin = user?.role === 'admin' || user?.role === 'director' || user?.department?.name === 'IT';
  const eligibleAssignees = isITOrAdmin
    ? employees
    : user
      ? employees.filter((emp) => {
          const subIds = getClientSubordinateIds(user.id);
          return (subIds.includes(emp.id) || emp.id === user.id) && emp.isActive;
        })
      : [];

  const handleSingleAssign = async (orderId: number, targetUserId: string) => {
    try {
      const res = await fetch('/api/v1/orders/bulk-assign', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderIds: [orderId],
          targetUserId,
          department: 'ops',
        }),
      });
      const data = await res.json();
      if (data.success) {
        fetchOrders();
      } else {
        alert(data.message || 'Failed to assign order.');
      }
    } catch (err) {
      console.error(err);
      alert('An error occurred during assignment.');
    }
  };

  const toggleOrderSelection = (orderId: number) => {
    setSelectedOrderIds(prev =>
      prev.includes(orderId) ? prev.filter(id => id !== orderId) : [...prev, orderId]
    );
  };

  const toggleAllOrders = () => {
    if (selectedOrderIds.length === orders.length) {
      setSelectedOrderIds([]);
    } else {
      setSelectedOrderIds(filteredOrders.map(o => o.id));
    }
  };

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
          department: 'ops',
        }),
      });
      const data = await res.json();
      if (data.success) {
        alert(data.message || 'Orders assigned successfully!');
        setSelectedOrderIds([]);
        setShowAssignModal(false);
        setAssignTargetUserId('');
        fetchOrders(); // re-fetch orders after assignment
      } else {
        alert(data.message || 'Failed to assign orders.');
      }
    } catch (err) {
      console.error(err);
      alert('An error occurred during assignment.');
    } finally {
      setAssignLoading(false);
    }
  };

  
  // Selected order details panel/modal
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  
  // Delivery Schedule Form State
  const [showScheduleForm, setShowScheduleForm] = useState(false);
  const [scheduleDate, setScheduleDate] = useState('');
  const [scheduleTime, setScheduleTime] = useState('');
  const [schedulingLoading, setSchedulingLoading] = useState(false);

  // Actual Delivery Form State
  const [showActualDeliveryForm, setShowActualDeliveryForm] = useState(false);
  const [actualDeliveryDate, setActualDeliveryDate] = useState('');
  const [actualDeliveryTime, setActualDeliveryTime] = useState('');

  // Installation Schedule Form State
  const [showInstallForm, setShowInstallForm] = useState(false);
  const [installDate, setInstallDate] = useState('');
  const [installTime, setInstallTime] = useState('');
  const [installLoading, setInstallLoading] = useState(false);

  // Actual Installation Form State
  const [showActualInstallForm, setShowActualInstallForm] = useState(false);
  const [actualInstallDate, setActualInstallDate] = useState('');
  const [actualInstallTime, setActualInstallTime] = useState('');

  // Actual Meter Form State
  const [showActualMeterForm, setShowActualMeterForm] = useState(false);
  const [actualMeterDate, setActualMeterDate] = useState('');
  const [actualMeterTime, setActualMeterTime] = useState('');
  const [meterLoading, setMeterLoading] = useState(false);

  // Actual Commissioning Form State
  const [showActualCommissionForm, setShowActualCommissionForm] = useState(false);
  const [actualCommissionDate, setActualCommissionDate] = useState('');
  const [actualCommissionTime, setActualCommissionTime] = useState('');
  const [commissionLoading, setCommissionLoading] = useState(false);

  // Actual Subsidy Form State
  const [actualSubsidyDate, setActualSubsidyDate] = useState('');
  const [actualSubsidyTime, setActualSubsidyTime] = useState('');
  const [subsidyLoading, setSubsidyLoading] = useState(false);
  const [newSubsidyAmount, setNewSubsidyAmount] = useState('');

  // Plant GPS Coordinates State
  const [orderLat, setOrderLat] = useState('');
  const [orderLng, setOrderLng] = useState('');
  const [mapLinkInput, setMapLinkInput] = useState('');
  const [extractedSuccess, setExtractedSuccess] = useState(false);
  const [savingLocation, setSavingLocation] = useState(false);
  const [locatingDevice, setLocatingDevice] = useState(false);
  const [showLocationForm, setShowLocationForm] = useState(false);

  // Custom right-click Calendar / Time Picker State
  const [customPicker, setCustomPicker] = useState<{
    isOpen: boolean;
    type: 'date' | 'time';
    x: number;
    y: number;
    value: string;
    onChange: (val: string) => void;
  }>({
    isOpen: false,
    type: 'date',
    x: 0,
    y: 0,
    value: '',
    onChange: () => {},
  });

  // Calendar view state (for date type picker)
  const [calendarMonth, setCalendarMonth] = useState(new Date().getMonth());
  const [calendarYear, setCalendarYear] = useState(new Date().getFullYear());

  // Time picker selection state (for time type picker)
  const [selectedHour, setSelectedHour] = useState('12');
  const [selectedMinute, setSelectedMinute] = useState('00');

  useEffect(() => {
    if (customPicker.isOpen) {
      if (customPicker.type === 'date') {
        const d = customPicker.value ? new Date(customPicker.value) : new Date();
        if (!isNaN(d.getTime())) {
          setCalendarMonth(d.getMonth());
          setCalendarYear(d.getFullYear());
        } else {
          setCalendarMonth(new Date().getMonth());
          setCalendarYear(new Date().getFullYear());
        }
      } else if (customPicker.type === 'time') {
        if (customPicker.value && customPicker.value.includes(':')) {
          const parts = customPicker.value.split(':');
          setSelectedHour(parts[0].padStart(2, '0'));
          setSelectedMinute(parts[1].padStart(2, '0'));
        } else {
          setSelectedHour('12');
          setSelectedMinute('00');
        }
      }
    }
  }, [customPicker.isOpen, customPicker.type, customPicker.value]);

  const handleInputContextMenu = (e: React.MouseEvent, type: 'date' | 'time', currentVal: string, onChange: (val: string) => void) => {
    e.preventDefault();
    let posX = e.clientX;
    let posY = e.clientY;
    
    // Check viewport bounds
    if (posX + 260 > window.innerWidth) {
      posX = window.innerWidth - 280;
    }
    if (posY + 320 > window.innerHeight) {
      posY = window.innerHeight - 340;
    }
    
    setCustomPicker({
      isOpen: true,
      type,
      x: posX,
      y: posY,
      value: currentVal,
      onChange,
    });
  };

  // Custom Alert and Confirm States
  const [customAlert, setCustomAlert] = useState<{
    isOpen: boolean;
    message: string;
    type: 'success' | 'error' | 'info';
  }>({
    isOpen: false,
    message: '',
    type: 'info',
  });

  const [customConfirm, setCustomConfirm] = useState<{
    isOpen: boolean;
    message: string;
    onConfirm: () => void;
  }>({
    isOpen: false,
    message: '',
    onConfirm: () => {},
  });

  const showAlert = (message: string, type: 'success' | 'error' | 'info' = 'info') => {
    setCustomAlert({
      isOpen: true,
      message,
      type,
    });
  };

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
      showAlert('Could not access camera. Please check permissions.', 'error');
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
      if (videoRef.current) {
        videoRef.current.srcObject = cameraStream;
        videoRef.current.play().catch(() => {});
      }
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

  // Media items list
  const [allMedia, setAllMedia] = useState<InstallationImage[]>([]);
  const [loadingMedia, setLoadingMedia] = useState(false);
  const [uploadingFile, setUploadingFile] = useState(false);

  // Lightbox preview state
  const [previewImage, setPreviewImage] = useState<{ src: string; title: string } | null>(null);

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ search });
      const res = await fetch(`/api/v1/orders?${params.toString()}`);
      const data = await res.json();
      if (data.success && data.data) {
        const hasDeliveredPerm = hasPermission('ops:delivered_orders') || user?.role === 'admin' || user?.role === 'director';
        const allowedStatuses = hasDeliveredPerm 
          ? ['finance_verified', 'ops_assigned', 'completed'] 
          : ['finance_verified', 'ops_assigned'];
        // Only show orders that are allowed
        const opsOrders = data.data.filter((o: Order) => 
          allowedStatuses.includes(o.status)
        );
        setOrders(opsOrders);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      fetchOrders();
    }
  }, [user, search]);

  // Automatically select order from query parameters on load
  useEffect(() => {
    if (orders.length > 0) {
      const params = new URLSearchParams(window.location.search);
      const queryLeadId = params.get('leadId');
      const queryOrderId = params.get('orderId');
      
      if (queryOrderId) {
        const found = orders.find(o => o.id === parseInt(queryOrderId));
        if (found) {
          setSelectedOrder(found);
        }
      } else if (queryLeadId) {
        const found = orders.find(o => o.leadId === parseInt(queryLeadId));
        if (found) {
          setSelectedOrder(found);
        }
      }
    }
  }, [orders]);

  useEffect(() => {
    if (selectedOrder) {
      fetchMedia(selectedOrder.id);
      // Pre-fill schedule forms
      setScheduleDate(selectedOrder.deliveryDate || '');
      setScheduleTime(selectedOrder.deliveryTime || '');
      setInstallDate(selectedOrder.installationDate || '');
      setInstallTime(selectedOrder.installationTime || '');
      
      // Pre-fill actual dates with current local time
      const now = new Date();
      const localDate = now.toLocaleDateString('en-CA'); // YYYY-MM-DD
      const localTime = now.toTimeString().substring(0, 5); // HH:MM
      setActualDeliveryDate(localDate);
      setActualDeliveryTime(localTime);
      setActualInstallDate(localDate);
      setActualInstallTime(localTime);
      setActualMeterDate(localDate);
      setActualMeterTime(localTime);
      setActualCommissionDate(localDate);
      setActualCommissionTime(localTime);
      setActualSubsidyDate(localDate);
      setActualSubsidyTime(localTime);

      // Pre-fill GPS coordinates
      setOrderLat(selectedOrder.latitude !== null && selectedOrder.latitude !== undefined ? String(selectedOrder.latitude) : '');
      setOrderLng(selectedOrder.longitude !== null && selectedOrder.longitude !== undefined ? String(selectedOrder.longitude) : '');
      setShowLocationForm(false);
    } else {
      setAllMedia([]);
    }
  }, [selectedOrder]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchOrders();
  };

  const fetchMedia = async (orderId: number) => {
    try {
      setLoadingMedia(true);
      const res = await fetch(`/api/v1/orders/${orderId}/installation-images`);
      const data = await res.json();
      if (data.success && data.data) {
        setAllMedia(data.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingMedia(false);
    }
  };

  // Helper to format date strings nicely
  const formatDateTime = (isoString: string | null) => {
    if (!isoString) return 'N/A';
    try {
      const date = new Date(isoString);
      return date.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      });
    } catch {
      return isoString;
    }
  };

  // Filtered media items lists
  const deliveredImages = allMedia.filter(img => img.status === 'delivered_items');
  const installedImages = allMedia.filter(img => img.status === 'installation_done');
  const meterImages = allMedia.filter(img => img.status === 'meter_sealing_paper');
  const commissionedImages = allMedia.filter(img => img.status === 'plant_commissioned');

  // Submit delivery schedule form
  const handleSaveSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrder) return;

    setSchedulingLoading(true);
    try {
      const res = await fetch(`/api/v1/orders/${selectedOrder.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          deliveryDate: scheduleDate,
          deliveryTime: scheduleTime,
          status: 'ops_assigned',
        }),
      });
      const data = await res.json();
      if (data.success) {
        // Log transition in Lead history
        await fetch(`/api/v1/leads/${selectedOrder.leadId}/status`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            to_status: 13,
            remark: `[DELIVERY SCHEDULED] Date: ${scheduleDate}, Time: ${scheduleTime}`,
          }),
        });

        // Update local state
        const updated = {
          ...selectedOrder,
          deliveryDate: scheduleDate,
          deliveryTime: scheduleTime,
          status: 'ops_assigned',
        };
        setSelectedOrder(updated);
        setShowScheduleForm(false);
        fetchOrders();
        showAlert('Delivery schedule saved successfully!', 'success');
      } else {
        showAlert(data.message || 'Failed to save delivery schedule.', 'error');
      }
    } catch (err) {
      console.error(err);
      showAlert('Error saving delivery schedule.', 'error');
    } finally {
      setSchedulingLoading(false);
    }
  };

  // Confirm actual delivery completed
  const handleConfirmDelivery = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrder) return;

    // Combine date and time
    const actualDeliveryTimestamp = new Date(`${actualDeliveryDate}T${actualDeliveryTime}`).toISOString();

    setSchedulingLoading(true);
    try {
      const res = await fetch(`/api/v1/orders/${selectedOrder.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          isDelivered: true,
          actualDeliveryAt: actualDeliveryTimestamp,
        }),
      });
      const data = await res.json();
      if (data.success) {
        // Log transition in Lead history
        await fetch(`/api/v1/leads/${selectedOrder.leadId}/status`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            to_status: 13,
            remark: `[MATERIALS DELIVERED] Delivery verified. Actual Date/Time: ${formatDateTime(actualDeliveryTimestamp)}`,
          }),
        });

        // Update local state
        const updated = {
          ...selectedOrder,
          isDelivered: true,
          actualDeliveryAt: actualDeliveryTimestamp,
        };
        setSelectedOrder(updated);
        setShowActualDeliveryForm(false);
        fetchOrders();
        showAlert('Status updated: Materials Delivered!', 'success');
      } else {
        showAlert(data.message || 'Failed to mark as delivered.', 'error');
      }
    } catch (err) {
      console.error(err);
      showAlert('Error updating delivery status.', 'error');
    } finally {
      setSchedulingLoading(false);
    }
  };

  // Submit installation schedule form
  const handleSaveInstallSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrder) return;

    setInstallLoading(true);
    try {
      const res = await fetch(`/api/v1/orders/${selectedOrder.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          installationDate: installDate,
          installationTime: installTime,
        }),
      });
      const data = await res.json();
      if (data.success) {
        // Log transition in Lead history
        await fetch(`/api/v1/leads/${selectedOrder.leadId}/status`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            to_status: 13,
            remark: `[INSTALLATION SCHEDULED] Date: ${installDate}, Time: ${installTime}`,
          }),
        });

        // Update local state
        const updated = {
          ...selectedOrder,
          installationDate: installDate,
          installationTime: installTime,
        };
        setSelectedOrder(updated);
        setShowInstallForm(false);
        fetchOrders();
        showAlert('Installation schedule saved successfully!', 'success');
      } else {
        showAlert(data.message || 'Failed to save installation schedule.', 'error');
      }
    } catch (err) {
      console.error(err);
      showAlert('Error saving installation schedule.', 'error');
    } finally {
      setInstallLoading(false);
    }
  };

  // Confirm actual installation completed
  const handleConfirmInstallation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrder) return;

    // Combine date and time
    const actualInstallTimestamp = new Date(`${actualInstallDate}T${actualInstallTime}`).toISOString();

    setInstallLoading(true);
    try {
      const res = await fetch(`/api/v1/orders/${selectedOrder.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          isInstalled: true,
          actualInstallationAt: actualInstallTimestamp,
        }),
      });
      const data = await res.json();
      if (data.success) {
        // Log transition in Lead history
        await fetch(`/api/v1/leads/${selectedOrder.leadId}/status`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            to_status: 13,
            remark: `[INSTALLATION COMPLETED] Solar structure installed. Actual Date/Time: ${formatDateTime(actualInstallTimestamp)}`,
          }),
        });

        // Update local state
        const updated = {
          ...selectedOrder,
          isInstalled: true,
          actualInstallationAt: actualInstallTimestamp,
        };
        setSelectedOrder(updated);
        setShowActualInstallForm(false);
        fetchOrders();
        showAlert('Status updated: Installation Done!', 'success');
      } else {
        showAlert(data.message || 'Failed to mark installation as completed.', 'error');
      }
    } catch (err) {
      console.error(err);
      showAlert('Error updating installation status.', 'error');
    } finally {
      setInstallLoading(false);
    }
  };

  // Confirm actual Net Meter installed
  const handleConfirmMeterInstallation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrder) return;

    const actualMeterTimestamp = new Date(`${actualMeterDate}T${actualMeterTime}`).toISOString();

    setMeterLoading(true);
    try {
      const res = await fetch(`/api/v1/orders/${selectedOrder.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          isMeterInstalled: true,
          actualMeterInstalledAt: actualMeterTimestamp,
        }),
      });
      const data = await res.json();
      if (data.success) {
        // Log transition in Lead history
        await fetch(`/api/v1/leads/${selectedOrder.leadId}/status`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            to_status: 13,
            remark: `[NET METER INSTALLED] Net meter successfully installed by Electricity Department. Actual Date/Time: ${formatDateTime(actualMeterTimestamp)}.`,
          }),
        });

        // Update local state
        const updated = {
          ...selectedOrder,
          isMeterInstalled: true,
          actualMeterInstalledAt: actualMeterTimestamp,
        };
        setSelectedOrder(updated);
        setShowActualMeterForm(false);
        fetchOrders();
        showAlert('Status updated: Net Meter Installed!', 'success');
      } else {
        showAlert(data.message || 'Failed to update meter status.', 'error');
      }
    } catch (err) {
      console.error(err);
      showAlert('Error updating meter status.', 'error');
    } finally {
      setMeterLoading(false);
    }
  };

  // Confirm actual plant commissioned
  const handleConfirmPlantCommissioning = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrder) return;

    const actualCommissionTimestamp = new Date(`${actualCommissionDate}T${actualCommissionTime}`).toISOString();

    setCommissionLoading(true);
    try {
      // If subsidy is NOT applicable, this commissioned confirmation completes the order immediately!
      const shouldCompleteOrder = !selectedOrder.subsidyApplicable;

      const patchBody: any = {
        isCommissioned: true,
        actualCommissionedAt: actualCommissionTimestamp,
      };

      if (shouldCompleteOrder) {
        patchBody.status = 'completed';
      }

      const res = await fetch(`/api/v1/orders/${selectedOrder.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patchBody),
      });
      const data = await res.json();
      if (data.success) {
        // Log transition in Lead history
        await fetch(`/api/v1/leads/${selectedOrder.leadId}/status`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            to_status: 13,
            remark: `[PLANT COMMISSIONED] Plant is properly working and commissioned. Actual Date/Time: ${formatDateTime(actualCommissionTimestamp)}.${shouldCompleteOrder ? ' Order completed.' : ''}`,
          }),
        });

        // Update local state
        const updated = {
          ...selectedOrder,
          isCommissioned: true,
          actualCommissionedAt: actualCommissionTimestamp,
          status: shouldCompleteOrder ? 'completed' : selectedOrder.status,
        };
        setSelectedOrder(updated);
        setShowActualCommissionForm(false);
        fetchOrders();
        showAlert(`Status updated: Plant Commissioned!${shouldCompleteOrder ? ' Order completed.' : ''}`, 'success');
      } else {
        showAlert(data.message || 'Failed to update commissioning status.', 'error');
      }
    } catch (err) {
      console.error(err);
      showAlert('Error updating commissioning status.', 'error');
    } finally {
      setCommissionLoading(false);
    }
  };

  // Confirm actual subsidy applied
  const handleConfirmSubsidy = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrder || !newSubsidyAmount) return;

    const amountNum = parseFloat(newSubsidyAmount);
    if (isNaN(amountNum) || amountNum <= 0) {
      showAlert('Please enter a valid subsidy amount.', 'error');
      return;
    }

    const actualSubsidyTimestamp = new Date(`${actualSubsidyDate}T${actualSubsidyTime}`).toISOString();

    setSubsidyLoading(true);
    try {
      const res = await fetch(`/api/v1/orders/${selectedOrder.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          isSubsidyApplied: true,
          actualSubsidyAppliedAt: actualSubsidyTimestamp,
          subsidyApplicable: true,
          subsidyAmount: amountNum,
          status: 'completed', // Complete the overall order lifecycle
        }),
      });
      const data = await res.json();
      if (data.success) {
        // Log transition in Lead history
        await fetch(`/api/v1/leads/${selectedOrder.leadId}/status`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            to_status: 13,
            remark: `[SUBSIDY APPLIED] Government subsidy registered as applied. Actual Date/Time: ${formatDateTime(actualSubsidyTimestamp)}. Expected Amount: ₹${amountNum.toLocaleString('en-IN')}. Order completed successfully.`,
          }),
        });

        // Update local state
        const updated = {
          ...selectedOrder,
          isSubsidyApplied: true,
          actualSubsidyAppliedAt: actualSubsidyTimestamp,
          subsidyApplicable: true,
          subsidyAmount: amountNum,
          status: 'completed',
        };
        setSelectedOrder(updated);
        setNewSubsidyAmount('');
        fetchOrders();
        showAlert('Status updated: Subsidy Registered! Order completed successfully.', 'success');
      } else {
        showAlert(data.message || 'Failed to update subsidy status.', 'error');
      }
    } catch (err) {
      console.error(err);
      showAlert('Error updating subsidy status.', 'error');
    } finally {
      setSubsidyLoading(false);
    }
  };

  const extractLatLngFromText = (text: string): { lat: string; lng: string } | null => {
    if (!text) return null;
    try {
      const decoded = decodeURIComponent(text.trim());

      // Pattern 1: @lat,lng e.g. /@25.319987,82.967901
      const atMatch = decoded.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
      if (atMatch) {
        return { lat: atMatch[1], lng: atMatch[2] };
      }

      // Pattern 2: ?q=lat,lng or &query=lat,lng or ?ll=lat,lng or ?daddr=lat,lng
      const queryMatch = decoded.match(/[?&](?:q|query|ll|daddr)=(-?\d+\.\d+),(-?\d+\.\d+)/);
      if (queryMatch) {
        return { lat: queryMatch[1], lng: queryMatch[2] };
      }

      // Pattern 3: !3dlat!4dlng (Google Maps internal coordinates in URL)
      const protoMatch = decoded.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/);
      if (protoMatch) {
        return { lat: protoMatch[1], lng: protoMatch[2] };
      }

      // Pattern 4: Raw coordinates "25.319987, 82.967901" or "25.319987 82.967901"
      const rawMatch = decoded.match(/(-?\d{1,2}\.\d+)[,\s]+(-?\d{1,3}\.\d+)/);
      if (rawMatch) {
        return { lat: rawMatch[1], lng: rawMatch[2] };
      }
    } catch (e) {
      console.error('Error parsing coordinates from link:', e);
    }
    return null;
  };

  const handleMapLinkInput = (value: string) => {
    setMapLinkInput(value);
    const extracted = extractLatLngFromText(value);
    if (extracted) {
      setOrderLat(extracted.lat);
      setOrderLng(extracted.lng);
      setExtractedSuccess(true);
      setTimeout(() => setExtractedSuccess(false), 3500);
    }
  };

  const handleGetDeviceLocation = () => {
    if (typeof window === 'undefined' || !navigator.geolocation) {
      alert('Geolocation is not supported by your browser.');
      return;
    }
    setLocatingDevice(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setOrderLat(pos.coords.latitude.toFixed(6));
        setOrderLng(pos.coords.longitude.toFixed(6));
        setLocatingDevice(false);
      },
      (err) => {
        console.error('Geolocation error:', err);
        alert(`Could not fetch device location: ${err.message || 'Permission denied or GPS unavailable'}`);
        setLocatingDevice(false);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  const handleSavePlantLocation = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!selectedOrder) return;
    try {
      setSavingLocation(true);
      const parsedLat = orderLat.trim() ? parseFloat(orderLat.trim()) : null;
      const parsedLng = orderLng.trim() ? parseFloat(orderLng.trim()) : null;

      if (parsedLat !== null && (isNaN(parsedLat) || parsedLat < -90 || parsedLat > 90)) {
        alert('Please enter a valid Latitude between -90 and 90.');
        setSavingLocation(false);
        return;
      }
      if (parsedLng !== null && (isNaN(parsedLng) || parsedLng < -180 || parsedLng > 180)) {
        alert('Please enter a valid Longitude between -180 and 180.');
        setSavingLocation(false);
        return;
      }

      const res = await fetch(`/api/v1/orders/${selectedOrder.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          latitude: parsedLat,
          longitude: parsedLng,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setSelectedOrder((prev: any) => prev ? { ...prev, latitude: parsedLat, longitude: parsedLng } : null);
        setOrders((prev) => prev.map((o) => o.id === selectedOrder.id ? { ...o, latitude: parsedLat, longitude: parsedLng } : o));
        setShowLocationForm(false);
        showAlert('Plant GPS location saved successfully!', 'success');
      } else {
        showAlert(data.message || 'Failed to save location.', 'error');
      }
    } catch (err) {
      console.error('Error saving plant location:', err);
      showAlert('Error saving plant location.', 'error');
    } finally {
      setSavingLocation(false);
    }
  };



  const executeUpload = async (file: File, uploadStatus: 'delivered_items' | 'installation_done' | 'meter_sealing_paper' | 'plant_commissioned') => {
    if (!selectedOrder) return;
    setUploadingFile(true);
    try {
      const fileToUpload = await compressImageClient(file);
      const formData = new FormData();
      formData.append('file', fileToUpload);
      formData.append('status', uploadStatus);

      const res = await fetch(`/api/v1/orders/${selectedOrder.id}/installation-images`, {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (data.success) {
        fetchMedia(selectedOrder.id);
        showAlert('File uploaded successfully.', 'success');
      } else {
        showAlert(data.message || 'Failed to upload file.', 'error');
      }
    } catch (err) {
      console.error(err);
      showAlert('Error uploading file.', 'error');
    } finally {
      setUploadingFile(false);
    }
  };

  // Upload photo/video file
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, uploadStatus: 'delivered_items' | 'installation_done' | 'meter_sealing_paper' | 'plant_commissioned') => {
    const file = e.target.files?.[0];
    if (!file || !selectedOrder) return;
    await executeUpload(file, uploadStatus);
  };

  // Delete uploaded proof file
  const handleDeleteFile = async (imageId: number) => {
    if (!selectedOrder) return;
    setCustomConfirm({
      isOpen: true,
      message: 'Are you sure you want to delete this file proof?',
      onConfirm: () => executeDeleteFile(imageId),
    });
  };

  const executeDeleteFile = async (imageId: number) => {
    try {
      const res = await fetch(`/api/v1/orders/${selectedOrder!.id}/installation-images/${imageId}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (data.success) {
        fetchMedia(selectedOrder!.id);
      } else {
        showAlert(data.message || 'Failed to remove file.', 'error');
      }
    } catch (err) {
      console.error(err);
    }
  };


  // Derived Data
  const uniqueManagers = Array.from(new Set(orders.map(o => o.assignedOps?.name).filter(Boolean))).map(name => {
    const order = orders.find(o => o.assignedOps?.name === name);
    return { id: order?.assignedOpsId, name };
  });

  const filteredOrders = orders.filter(o => {
    // 1. Search Filter
    if (search) {
      const q = search.toLowerCase();
      if (!o.orderCode?.toLowerCase().includes(q) && !o.lead.customerName?.toLowerCase().includes(q)) {
        return false;
      }
    }
    
    // 2. Manager Filter
    if (filterManagerId !== 'all') {
      if (o.assignedOpsId?.toString() !== filterManagerId) return false;
    }
    
    // 3. Stage Filter
    if (filterStage !== 'all') {
      if (filterStage === 'delivery_scheduled' && !o.isDelivered && o.deliveryDate) {}
      else if (filterStage === 'delivered' && o.isDelivered && !o.isInstalled) {}
      else if (filterStage === 'installation_scheduled' && !o.isInstalled && o.installationDate) {}
      else if (filterStage === 'installed' && o.isInstalled && !o.isMeterInstalled) {}
      else if (filterStage === 'meter_installed' && o.isMeterInstalled && !o.isCommissioned) {}
      else if (filterStage === 'commissioned' && o.isCommissioned && (!o.subsidyApplicable || (o.subsidyApplicable && !o.isSubsidyApplied))) {}
      else if (filterStage === 'subsidy_applied' && o.isSubsidyApplied) {}
      else { return false; }
    }
    
    // 4. Date Filter (Order Created At)
    if (filterDateFrom) {
      const orderDate = new Date(o.createdAt);
      const fromDate = new Date(filterDateFrom);
      if (orderDate < fromDate) return false;
    }
    if (filterDateTo) {
      const orderDate = new Date(o.createdAt);
      const toDate = new Date(filterDateTo);
      toDate.setHours(23, 59, 59, 999);
      if (orderDate > toDate) return false;
    }

    // 5. State Filter
    if (stateFilter.trim()) {
      const sf = stateFilter.trim().toLowerCase();
      if (!o.lead.state?.toLowerCase().includes(sf)) return false;
    }

    // 6. City Filter
    if (cityFilter.trim()) {
      const cf = cityFilter.trim().toLowerCase();
      if (!o.lead.city?.toLowerCase().includes(cf)) return false;
    }

    // 7. Division Filter
    if (divisionFilter.trim()) {
      const df = divisionFilter.trim().toLowerCase();
      if (!o.lead.division || !o.lead.division.toLowerCase().includes(df)) return false;
    }
    
    return true;
  });

  const portalNode = isMounted && typeof window !== 'undefined' ? document.body : null;

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 sm:gap-4">
        <div>
          <h1 className="text-lg sm:text-2xl font-bold text-[var(--text-primary)] sm:text-white tracking-wide">Operations & Delivery</h1>
          <p className="text-[11px] sm:text-xs text-[var(--text-secondary)] mt-0.5 sm:mt-1">Manage delivery, solar structure installation, net meter installation, plant commissioning, subsidies, and track completion logs.</p>
        </div>
        

      </div>

      {/* Filter Bar */}
      <div className="bg-[var(--bg-card)] border border-[var(--border-color)] rounded-xl p-3 sm:p-4 space-y-3 sm:space-y-4 shadow-lg animate-fade-in">
        <div className="flex flex-col sm:flex-row sm:flex-wrap gap-3 sm:gap-4 sm:items-end">
          <div className="flex items-end gap-2 w-full sm:flex-1 sm:min-w-[200px]">
            <div className="flex-1 min-w-0">
              <label className="block text-[10px] font-bold text-[var(--text-secondary)] uppercase tracking-wider mb-1">Search Orders</label>
              <div className="relative">
                <input
                  type="text"
                  placeholder="Search client or order code..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full pl-8 sm:pl-9 pr-3 py-2 bg-[var(--bg-main)] border border-black dark:border-[var(--border-color)] rounded-lg text-[var(--text-primary)] text-xs focus:outline-none focus:border-[#4F7D32] placeholder-slate-500 outline-none"
                />
                <Search className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[var(--text-muted)] absolute left-2.5 sm:left-3 top-2.5" />
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowFilters(!showFilters)}
              className={`sm:hidden px-3 py-2 border rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap ${
                showFilters || filterManagerId !== 'all' || filterStage !== 'all' || dateShortcut !== 'all' || stateFilter || cityFilter || divisionFilter
                  ? 'bg-[#4F7D32]/15 border-[#4F7D32] text-[#4F7D32]'
                  : 'bg-[var(--bg-main)] border-black dark:border-[var(--border-color)] text-[var(--text-secondary)]'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Filters</span>
            </button>
          </div>

          <div className={`${showFilters ? 'grid' : 'hidden sm:flex'} grid-cols-2 sm:flex-wrap gap-2.5 sm:gap-4 items-end w-full sm:w-auto sm:contents`}>

          <div className="w-full sm:w-auto min-w-0 sm:min-w-[150px]">
            <label className="block text-[10px] font-bold text-[var(--text-secondary)] uppercase tracking-wider mb-1">Assigned To</label>
            <CustomSelect
              value={filterManagerId}
              onChange={(val) => setFilterManagerId(val)}
              options={[
                { value: 'all', label: 'All Managers' },
                ...uniqueManagers.map(m => ({
                  value: String(m.id || 'unassigned'),
                  label: m.name || 'Unassigned'
                }))
              ]}
              className="w-full"
            />
          </div>

          <div className="w-full sm:w-auto min-w-0 sm:min-w-[190px]">
            <label className="block text-[10px] font-bold text-[var(--text-secondary)] uppercase tracking-wider mb-1">Current Stage</label>
            <CustomSelect
              value={filterStage}
              onChange={(val) => setFilterStage(val)}
              options={[
                { value: 'all', label: 'All Stages' },
                { value: 'delivery_scheduled', label: 'Delivery Scheduled' },
                { value: 'delivered', label: 'Materials Delivered' },
                { value: 'installation_scheduled', label: 'Installation Scheduled' },
                { value: 'installed', label: 'Solar Installed' },
                { value: 'meter_installed', label: 'Net Meter Installed' },
                { value: 'commissioned', label: 'Plant Commissioned' },
                { value: 'subsidy_applied', label: 'Subsidy Applied' }
              ]}
              className="w-full"
            />
          </div>

          <div className="w-full sm:w-auto min-w-0 sm:min-w-[140px]">
            <label className="block text-[10px] font-bold text-[var(--text-secondary)] uppercase tracking-wider mb-1">Date Shortcut</label>
            <CustomSelect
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
          <div className="w-full sm:w-auto min-w-0 sm:min-w-[130px]">
            <label className="block text-[10px] font-bold text-[var(--text-secondary)] uppercase tracking-wider mb-1">State</label>
            <div className="relative">
              <input
                type="text"
                placeholder="Filter State..."
                value={stateFilter}
                onChange={(e) => setStateFilter(e.target.value)}
                className="w-full pl-3 pr-7 py-2 bg-[var(--bg-main)] border border-black dark:border-[var(--border-color)] rounded-lg text-[var(--text-primary)] text-xs focus:outline-none focus:border-[#4F7D32] placeholder-slate-500 outline-none ops-filter-input"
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
          <div className="w-full sm:w-auto min-w-0 sm:min-w-[130px]">
            <label className="block text-[10px] font-bold text-[var(--text-secondary)] uppercase tracking-wider mb-1">City</label>
            <div className="relative">
              <input
                type="text"
                placeholder="Filter City..."
                value={cityFilter}
                onChange={(e) => setCityFilter(e.target.value)}
                className="w-full pl-3 pr-7 py-2 bg-[var(--bg-main)] border border-black dark:border-[var(--border-color)] rounded-lg text-[var(--text-primary)] text-xs focus:outline-none focus:border-[#4F7D32] placeholder-slate-500 outline-none ops-filter-input"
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
          <div className="w-full sm:w-auto min-w-0 sm:min-w-[140px]">
            <label className="block text-[10px] font-bold text-[var(--text-secondary)] uppercase tracking-wider mb-1">Division / Area</label>
            <div className="relative">
              <input
                type="text"
                placeholder="Filter Division..."
                value={divisionFilter}
                onChange={(e) => setDivisionFilter(e.target.value)}
                className="w-full pl-3 pr-7 py-2 bg-[var(--bg-main)] border border-black dark:border-[var(--border-color)] rounded-lg text-[var(--text-primary)] text-xs focus:outline-none focus:border-[#4F7D32] placeholder-slate-500 outline-none ops-filter-input"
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
        </div>

        {/* Custom Date Range Picker inputs (Only shown when dateShortcut === 'custom') */}
        {dateShortcut === 'custom' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs pt-3 border-t border-[var(--border-color)]/60 animate-fade-in">
            <div>
              <label className="block text-[10px] font-bold text-[var(--text-secondary)] uppercase tracking-wider mb-1">Order Date From</label>
              <input
                type="date"
                value={filterDateFrom}
                onChange={(e) => setFilterDateFrom(e.target.value)}
                className="w-full bg-[var(--bg-main)] border border-black dark:border-[var(--border-color)] rounded-lg px-3 py-2 text-[var(--text-primary)] text-xs focus:outline-none focus:border-[#4F7D32] outline-none"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-[var(--text-secondary)] uppercase tracking-wider mb-1">Order Date To</label>
              <input
                type="date"
                value={filterDateTo}
                onChange={(e) => setFilterDateTo(e.target.value)}
                className="w-full bg-[var(--bg-main)] border border-black dark:border-[var(--border-color)] rounded-lg px-3 py-2 text-[var(--text-primary)] text-xs focus:outline-none focus:border-[#4F7D32] outline-none"
              />
            </div>
          </div>
        )}
      </div>

      {/* List View */}
      {loading ? (
        <div className="py-24 flex flex-col items-center justify-center gap-3">
          <Loader2 className="w-8 h-8 text-emerald-600 dark:text-emerald-400 animate-spin" />
          <p className="text-xs text-[var(--text-secondary)]">Loading operations queue...</p>
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="py-16 text-center bg-[var(--bg-card)] border border-[var(--border-color)] rounded-xl shadow-lg">
          <Wrench className="w-12 h-12 text-slate-600 mx-auto mb-3" />
          <p className="text-[var(--text-primary)] font-semibold text-sm">No Orders Found</p>
          <p className="text-xs text-[var(--text-muted)] mt-1">Try adjusting your filters or search query.</p>
        </div>
      ) : (
        <>
          {/* Bulk Assign Operations Member Bar */}
          {canAssignOps && selectedOrderIds.length > 0 && (
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 bg-[#4F7D32]/10 border border-[#4F7D32]/20 px-3.5 py-2.5 sm:px-4 sm:py-3 rounded-xl mb-4 text-xs">
              <div className="flex items-center gap-2 text-[#4F7D32] font-bold">
                <Users className="w-4 h-4 text-[#4F7D32]" />
                <span>Selected {selectedOrderIds.length} order{selectedOrderIds.length > 1 ? 's' : ''}</span>
              </div>
              <button
                onClick={() => setShowAssignModal(true)}
                className="w-full sm:w-auto justify-center px-4 py-2 bg-[#4F7D32] hover:bg-[#436A2B] text-white font-bold rounded-lg transition-all shadow-md shadow-[#4F7D32]/20 flex items-center gap-1.5 cursor-pointer"
              >
                <Users className="w-3.5 h-3.5" />
                <span>Assign / Reassign Operations Member</span>
              </button>
            </div>
          )}
          <div className="md:bg-[var(--bg-card)] md:border md:border-[var(--border-color)] md:rounded-xl md:overflow-hidden md:shadow-2xl">
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[var(--bg-card)]/50 border-b border-[var(--border-color)]">
                    {canAssignOps && (
                      <th className="px-3 py-3 w-10 text-center">
                        <input
                          type="checkbox"
                          checked={filteredOrders.length > 0 && selectedOrderIds.length === filteredOrders.length}
                          onChange={toggleAllOrders}
                          className="accent-[#4F7D32] w-3.5 h-3.5 cursor-pointer"
                        />
                      </th>
                    )}
                    <th className="px-5 py-3 text-[10px] uppercase tracking-wider text-[var(--text-secondary)] font-bold">Order Details</th>
                    <th className="px-5 py-3 text-[10px] uppercase tracking-wider text-[var(--text-secondary)] font-bold">Assigned To</th>
                    <th className="px-5 py-3 text-[10px] uppercase tracking-wider text-[var(--text-secondary)] font-bold">Current Stage</th>
                    <th className="px-5 py-3 text-[10px] uppercase tracking-wider text-[var(--text-secondary)] font-bold">Order Date</th>
                    {hasUpdateStages && (
                      <th className="px-5 py-3 text-[10px] uppercase tracking-wider text-[var(--text-secondary)] font-bold text-right">Actions</th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {filteredOrders.map((order) => {
                    let stageText = 'Awaiting Schedule';
                    let stageClass = 'bg-slate-100 text-slate-700 border border-slate-300/80 dark:border-slate-600/60 dark:bg-slate-700/40 dark:text-slate-200';

                    if (order.isSubsidyApplied || (order.isCommissioned && !order.subsidyApplicable)) {
                      stageText = 'Completed';
                      stageClass = 'bg-emerald-500/10 text-emerald-500 font-bold';
                    } else if (order.isCommissioned) {
                      stageText = 'Subsidy Pending';
                      stageClass = 'bg-purple-600/10 text-purple-400';
                    } else if (order.isMeterInstalled) {
                      stageText = 'Commissioning Pending';
                      stageClass = 'bg-emerald-600/10 text-emerald-405';
                    } else if (order.isInstalled) {
                      stageText = 'Meter Pending';
                      stageClass = 'bg-blue-500/10 text-blue-400';
                    } else if (order.isDelivered) {
                      stageText = 'Delivered';
                      stageClass = 'bg-teal-500/10 text-teal-450';
                    } else if (order.deliveryDate) {
                      stageText = 'Scheduled';
                      stageClass = 'bg-teal-600/10 text-teal-400';
                    }

                    return (
                      <tr key={order.id} className={`hover:bg-[var(--bg-card)]/30 transition-colors group ${selectedOrderIds.includes(order.id) ? 'bg-[#4F7D32]/10 dark:bg-[#4F7D32]/10' : ''}`}>
                        {canAssignOps && (
                          <td className="px-3 py-4 text-center">
                            <input
                              type="checkbox"
                              checked={selectedOrderIds.includes(order.id)}
                              onChange={() => toggleOrderSelection(order.id)}
                              className="accent-[#4F7D32] w-3.5 h-3.5 cursor-pointer"
                            />
                          </td>
                        )}
                        <td className="px-5 py-4">
                          <div className="flex flex-col">
                            <span className="font-mono font-bold text-white text-xs">{order.orderCode}</span>
                            <Link href={`/leads/${order.lead.id}`} className="text-sm font-bold text-emerald-400 dark:text-[#4F7D32] hover:underline mt-1">
                              {order.lead.customerName}
                              {order.subsidyApplicable && (
                                <span 
                                  title="Subsidy Eligible" 
                                  className="inline-flex items-center justify-center w-3.5 h-3.5 rounded-full bg-yellow-500 text-black text-[9px] font-medium ml-1.5 align-top select-none"
                                >
                                  S
                                </span>
                              )}
                            </Link>
                            <p className="text-[10px] text-[var(--text-muted)] flex items-center gap-1 mt-1 truncate max-w-[250px]">
                              <MapPin className="w-3 h-3 text-emerald-500 dark:text-[#4F7D32]" />
                              <span>{order.lead.address}{order.lead.division ? ` (${order.lead.division})` : ''}, {order.lead.city}</span>
                            </p>
                          </div>
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-2">
                            <div className="w-7 h-7 rounded-full bg-[var(--bg-card)] flex items-center justify-center border border-[var(--border-color)] shrink-0">
                              <User className="w-3 h-3 text-[var(--text-secondary)]" />
                            </div>
                            <div className="flex flex-col gap-1">
                              {canAssignOps ? (
                                <CustomDropdown
                                  options={[
                                    { value: '', label: '-- Unassigned --' },
                                    ...eligibleAssignees.map((emp) => ({
                                      value: String(emp.id),
                                      label: `${emp.name} ${emp.designation?.name ? `(${emp.designation.name})` : emp.role ? `(${emp.role.toUpperCase()})` : ''} ${emp.id === user?.id ? '(You)' : ''}`
                                    }))
                                  ]}
                                  value={order.assignedOpsId ? String(order.assignedOpsId) : ''}
                                  onChange={(val) => handleSingleAssign(order.id, val)}
                                  className="w-full min-w-[170px]"
                                />
                              ) : (
                                <span className="text-xs font-semibold text-[var(--text-primary)]">
                                  {order.assignedOps?.name || 'Unassigned'}
                                </span>
                              )}
                              {(() => {
                                const currentAssignee = employees.find(e => e.id === order.assignedOpsId) || (order.assignedOps as any);
                                const desig = currentAssignee?.designation?.name || currentAssignee?.role;
                                if (!desig || !order.assignedOpsId) return null;
                                return (
                                  <span className="inline-block text-[9px] font-bold text-emerald-400 dark:text-[#4F7D32] bg-emerald-500/10 dark:bg-[#4F7D32]/15 px-2 py-0.5 rounded-md w-fit">
                                    {desig}
                                  </span>
                                );
                              })()}
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-4">
                          <span className={`text-[10px] font-extrabold px-2.5 py-1 rounded-lg whitespace-nowrap ${stageClass}`}>
                            {stageText}
                          </span>
                          {order.deliveryDate && !order.isDelivered && (
                            <div className="text-[10px] text-[var(--text-secondary)] mt-2">
                              Scheduled: {order.deliveryDate} {order.deliveryTime}
                            </div>
                          )}
                          {order.installationDate && !order.isInstalled && order.isDelivered && (
                            <div className="text-[10px] text-[var(--text-secondary)] mt-2">
                              Install: {order.installationDate} {order.installationTime}
                            </div>
                          )}
                        </td>
                        <td className="px-5 py-4 text-xs text-[var(--text-secondary)] font-mono">
                          {order.createdAt ? new Date(order.createdAt).toLocaleDateString() : ''}
                        </td>
                        {hasUpdateStages && (
                          <td className="px-5 py-4 text-right">
                            <button
                              onClick={() => { 
                                if (!hasUpdateStages) {
                                  showAlert('Forbidden. You do not have permission to manage operations stages.', 'error');
                                  return;
                                }
                                setSelectedOrder(order); 
                                setShowScheduleForm(false); 
                                setShowInstallForm(false); 
                                setShowActualDeliveryForm(false); 
                                setShowActualInstallForm(false); 
                                setShowActualMeterForm(false); 
                                setShowActualCommissionForm(false); 
                                setNewSubsidyAmount(''); 
                              }}
                              className="px-3 py-1.5 bg-[var(--bg-card)] border border-black dark:border-[var(--border-color)] hover:bg-[var(--bg-card)] text-emerald-400 dark:text-[#4F7D32] rounded-lg font-bold text-xs transition-all cursor-pointer inline-flex items-center gap-1.5"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>Manage</span>
                            </button>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards Fallback Layout */}
            <div className="flex flex-col gap-3 md:hidden text-sm">
              {filteredOrders.map((order) => {
                let stageText = 'Awaiting Schedule';
                let stageClass = 'bg-slate-100 text-slate-700 border border-slate-300/80 dark:border-slate-600/60 dark:bg-slate-700/40 dark:text-slate-200';

                if (order.isSubsidyApplied || (order.isCommissioned && !order.subsidyApplicable)) {
                  stageText = 'Completed';
                  stageClass = 'bg-emerald-500/10 text-emerald-500 font-bold';
                } else if (order.isCommissioned) {
                  stageText = 'Subsidy Pending';
                  stageClass = 'bg-purple-600/10 text-purple-400';
                } else if (order.isMeterInstalled) {
                  stageText = 'Commissioning Pending';
                  stageClass = 'bg-emerald-600/10 text-emerald-405';
                } else if (order.isInstalled) {
                  stageText = 'Meter Pending';
                  stageClass = 'bg-blue-500/10 text-blue-400';
                } else if (order.isDelivered) {
                  stageText = 'Delivered';
                  stageClass = 'bg-teal-500/10 text-teal-450';
                } else if (order.deliveryDate) {
                  stageText = 'Scheduled';
                  stageClass = 'bg-teal-600/10 text-teal-400';
                }

                const assignedName = order.assignedOps?.name || 'Unassigned';

                return (
                  <div
                    key={order.id}
                    className="p-3.5 bg-[var(--bg-card)] border border-[var(--border-color)] rounded-xl shadow-sm hover:border-[#4F7D32]/40 active:bg-[var(--bg-card)]/80 transition-all flex flex-col gap-2.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-bold text-xs text-[var(--text-primary)]">
                        {order.orderCode}
                      </span>
                      <span className={`text-[10px] font-extrabold px-2.5 py-1 rounded-lg whitespace-nowrap ${stageClass}`}>
                        {stageText}
                      </span>
                    </div>

                    <div>
                      <Link href={`/leads/${order.lead.id}`} className="font-bold text-[#4F7D32] dark:text-[#6BB347] hover:underline text-base block">
                        {order.lead.customerName}
                        {order.subsidyApplicable && (
                          <span 
                            title="Subsidy Eligible" 
                            className="inline-flex items-center justify-center w-3.5 h-3.5 rounded-full bg-yellow-500 text-black text-[9px] font-medium ml-1.5 align-top select-none"
                          >
                            S
                          </span>
                        )}
                      </Link>
                      <p className="text-xs text-[var(--text-secondary)] mt-0.5 flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-emerald-500 dark:text-[#4F7D32]" /> {order.lead.address}{order.lead.division ? ` (${order.lead.division})` : ''}, {order.lead.city}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--border-color)]/40">
                      <div className="flex flex-col gap-0.5">
                        <span className="text-[9px] font-bold uppercase tracking-wider text-[var(--text-muted)]">Assigned Ops</span>
                        <span className="text-xs font-semibold text-[var(--text-primary)]">
                          {assignedName}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        {hasUpdateStages && (
                          <button
                            onClick={() => {
                              setSelectedOrder(order);
                              setOpsModalTab('workflow');
                              setShowScheduleForm(false);
                              setShowInstallForm(false);
                              setShowActualDeliveryForm(false);
                              setShowActualInstallForm(false);
                              setShowActualMeterForm(false);
                              setShowActualCommissionForm(false);
                              setNewSubsidyAmount('');
                            }}
                            className="px-2.5 py-1 bg-[#4F7D32] hover:bg-[#436A2B] text-white rounded-md font-bold text-[10px] transition-all cursor-pointer inline-flex items-center gap-1 shadow-sm active:scale-95"
                          >
                            <Eye className="w-3 h-3 text-white" />
                            <span>Manage</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}

      {/* Selected Order Detail Modal - Widescreen dual column layout */}
      {portalNode && selectedOrder && createPortal((() => {
        // Calculate financial state
        const totalPaid = selectedOrder.payments ? selectedOrder.payments.reduce((sum, p) => sum + p.amount, 0) : selectedOrder.downPayment;
        const balanceOutstanding = Math.max(0, selectedOrder.totalValue - totalPaid);
        const isAdmin = user?.role === 'admin';
        
        // Subsidy can only be applied when balance outstanding is 0
        const canApplySubsidy = balanceOutstanding <= 0;

        const renderPhaseGalleryTrigger = (
          images: { id: number; fileName: string; status: string }[],
          title: string,
          emptyText: string,
          canDelete: boolean
        ) => {
          if (images.length === 0) {
            return (
              <div className="py-4 text-center text-[10px] text-[var(--text-muted)] bg-slate-955/10 rounded-lg">
                {emptyText}
              </div>
            );
          }

          const hero = images[0];
          const heroUrl = `/api/v1/orders/${selectedOrder.id}/installation-images/${hero.id}`;
          const isVideo = /\.(mp4|mov|webm|avi)$/i.test(hero.fileName);
          const isPdf = /\.pdf$/i.test(hero.fileName);

          return (
            <div className="flex items-center gap-3 p-2.5 bg-[var(--bg-main)] border border-[var(--border-color)] rounded-xl">
              <button
                type="button"
                onClick={() => setPhaseGallery({ title, images, index: 0, canDelete })}
                className="relative group cursor-pointer w-24 h-14 sm:w-28 sm:h-16 rounded-lg overflow-hidden border border-black/20 dark:border-white/20 bg-slate-900 shrink-0 transition-all hover:border-[#6FAF4F] hover:ring-2 hover:ring-[#6FAF4F]/30 shadow-xs"
                title={`Click to view ${images.length} ${title.toLowerCase()}`}
              >
                {isVideo ? (
                  <div className="w-full h-full flex items-center justify-center bg-slate-900 text-[#6FAF4F]">
                    <Camera className="w-4 h-4" />
                  </div>
                ) : isPdf ? (
                  <div className="w-full h-full flex flex-col items-center justify-center bg-slate-900 text-red-400 text-[9px] font-mono font-bold">
                    <span>📄 PDF</span>
                  </div>
                ) : (
                  <img
                    src={heroUrl}
                    alt={hero.fileName}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                    loading="lazy"
                  />
                )}

                <div className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-black/80 backdrop-blur-md text-[9px] font-mono font-bold !text-white flex items-center gap-1 border border-white/20 shadow-xs">
                  <Camera className="w-2.5 h-2.5 text-[#6FAF4F]" />
                  <span className="!text-white">{images.length}</span>
                </div>

                <div className="absolute inset-0 bg-black/35 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                  <Eye className="w-4 h-4 text-white drop-shadow" />
                </div>
              </button>

              <div className="min-w-0 flex-1">
                <button
                  type="button"
                  onClick={() => setPhaseGallery({ title, images, index: 0, canDelete })}
                  className="text-left cursor-pointer group"
                >
                  <span className="text-xs font-bold text-[var(--text-primary)] group-hover:text-[#4F7D32] transition-colors block">
                    {images.length} {images.length === 1 ? 'File' : 'Files'} Uploaded
                  </span>
                </button>
              </div>
            </div>
          );
        };

        return (
          <div className="fixed inset-0 z-50 flex items-stretch sm:items-center justify-center bg-[var(--bg-main)] sm:bg-black/60 sm:backdrop-blur-sm p-0 sm:px-4">
            <div className="w-full h-[100dvh] sm:h-auto sm:max-w-5xl bg-[var(--bg-main)] sm:bg-[var(--bg-card)] border-0 sm:border sm:border-[var(--border-color)] rounded-none sm:rounded-xl shadow-none sm:shadow-2xl overflow-hidden animate-fade-in-up flex flex-col sm:max-h-[90vh]">
              
              {/* Header */}
              <div className="p-3.5 sm:p-5 border-b border-[var(--border-color)]/60 bg-[var(--bg-card)] sm:bg-[var(--bg-card)]/10 flex justify-between items-center gap-2.5 shrink-0">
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
                    <h3 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-[var(--text-primary)] sm:text-white flex flex-wrap items-center gap-1.5 sm:gap-2">
                      <Wrench className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#4F7D32] shrink-0" />
                      <span>Operations Panel</span>
                      <span className="text-[var(--text-muted)] font-mono text-[11px] sm:text-xs font-normal">({selectedOrder.orderCode})</span>
                    </h3>
                    <p className="text-[10px] sm:text-[11px] text-[var(--text-secondary)] mt-0.5 truncate">Project manager view for solar deployment workflow.</p>
                  </div>
                </div>
                <button 
                  onClick={() => setSelectedOrder(null)} 
                  className="hidden sm:block text-[var(--text-secondary)] hover:text-white cursor-pointer shrink-0"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Mobile/Tablet Tabs (Material Delivery & Stages vs Client Info) */}
              <div className="lg:hidden flex border-b border-[var(--border-color)] bg-[var(--bg-card)]/60 px-3 pt-2 gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setOpsModalTab('workflow')}
                  className={`flex-1 py-2 px-3 text-[11px] font-bold uppercase tracking-wider rounded-t-lg border-b-2 transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                    opsModalTab === 'workflow'
                      ? 'border-[#4F7D32] text-[#4F7D32] bg-[#4F7D32]/10'
                      : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Truck className="w-3.5 h-3.5 shrink-0" />
                  <span>Material Delivery</span>
                </button>
                <button
                  type="button"
                  onClick={() => setOpsModalTab('client')}
                  className={`flex-1 py-2 px-3 text-[11px] font-bold uppercase tracking-wider rounded-t-lg border-b-2 transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                    opsModalTab === 'client'
                      ? 'border-[#4F7D32] text-[#4F7D32] bg-[#4F7D32]/10'
                      : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <User className="w-3.5 h-3.5 shrink-0" />
                  <span>Client Info</span>
                </button>
              </div>

              {/* Modal Body - Grid Dual Column Layout */}
              <div className="flex-1 overflow-y-auto p-3.5 sm:p-6">
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 sm:gap-8">
                  
                  {/* LEFT COLUMN: Operations Phase Stepper Workflow (Takes 2/3 space) */}
                  <div className={`${opsModalTab === 'workflow' ? 'block' : 'hidden'} lg:block lg:col-span-2 space-y-6 sm:space-y-8 pr-0 lg:pr-2`}>
                    
                    {/* ==================== 1. DELIVERY PHASE ==================== */}
                    <div className="space-y-4">
                      <h4 className="text-xs font-bold text-white uppercase tracking-wider border-b border-[var(--border-color)] pb-1.5 flex items-center gap-2">
                        <span className="w-5 h-5 rounded bg-[#4F7D32]/10 text-[#4F7D32] flex items-center justify-center font-mono text-[10px]">1</span>
                        <span>Material Delivery Phase</span>
                      </h4>
                      
                      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 text-xs">
                        <div>
                          <span className="text-[var(--text-muted)] block uppercase tracking-wider text-[8px] font-bold">Delivery Status</span>
                          <div className="flex items-center gap-2 mt-1">
                            <Truck className={`w-4 h-4 ${selectedOrder.isDelivered ? 'text-[#4F7D32]' : selectedOrder.deliveryDate ? 'text-[#4F7D32]' : 'text-[var(--text-muted)]'}`} />
                            <div className="flex flex-col">
                              <span className="text-sm font-bold text-[var(--text-primary)]">
                                {selectedOrder.isDelivered 
                                  ? 'Materials Delivered' 
                                  : selectedOrder.deliveryDate 
                                    ? `Scheduled: ${selectedOrder.deliveryDate} at ${selectedOrder.deliveryTime || 'N/A'}` 
                                    : 'Awaiting Schedule'}
                              </span>
                              {selectedOrder.isDelivered && (
                                <span className="text-[10px] text-[#4F7D32] mt-0.5">Delivered on: {formatDateTime(selectedOrder.actualDeliveryAt)}</span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex gap-2 w-full sm:w-auto">
                          {/* Delivery Schedule Action */}
                          {!selectedOrder.isDelivered && (
                            <button
                              onClick={() => { setShowScheduleForm(!showScheduleForm); setShowInstallForm(false); setShowActualDeliveryForm(false); setShowActualCommissionForm(false); }}
                              className="px-3 py-1.5 bg-[var(--bg-card)] hover:bg-[var(--bg-card)] border border-[var(--border-color)] text-slate-350 hover:text-white rounded-lg font-bold text-[10px] cursor-pointer flex items-center gap-1 transition-all"
                            >
                              <Calendar className="w-3.5 h-3.5 text-[#4F7D32]" />
                              <span>{selectedOrder.deliveryDate ? 'Re-schedule' : 'Schedule Delivery'}</span>
                            </button>
                          )}

                          {/* Delivered Action button */}
                          {selectedOrder.deliveryDate && !selectedOrder.isDelivered && !showActualDeliveryForm && (
                            <button
                              onClick={() => { setShowActualDeliveryForm(true); setShowScheduleForm(false); }}
                              disabled={schedulingLoading || deliveredImages.length === 0}
                              className={`px-4 py-1.5 text-white rounded-lg font-bold text-[10px] cursor-pointer shadow-md inline-flex items-center gap-1.5 transition-all ${
                                deliveredImages.length === 0
                                  ? 'bg-[#4A943E] opacity-75 cursor-not-allowed'
                                  : 'bg-[#4A943E] hover:bg-[#3E7D34] shadow-[#4A943E]/20'
                              }`}
                              title={deliveredImages.length === 0 ? "You must upload at least one Delivered Items proof file first." : "Mark as Delivered"}
                            >
                              <CheckCircle className="w-3.5 h-3.5" />
                              <span>Delivered</span>
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Delivery Schedule Form */}
                      {showScheduleForm && (
                        <form onSubmit={handleSaveSchedule} className="p-4 bg-[var(--bg-card)]/20 border border-[var(--border-color)] rounded-lg space-y-4">
                          <h5 className="text-[11px] font-bold text-white uppercase tracking-wider border-b border-[var(--border-color)] pb-1.5">Set Delivery Date & Time</h5>
                          
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                              <label className="block text-[9px] font-bold text-[var(--text-secondary)] uppercase tracking-wider mb-1">Delivery Date *</label>
                              <input
                                type="date"
                                required
                                value={scheduleDate}
                                onChange={(e) => setScheduleDate(e.target.value)}
                                onContextMenu={(e) => handleInputContextMenu(e, 'date', scheduleDate, setScheduleDate)}
                                className="w-full px-3 py-1.5 bg-slate-955 border border-[var(--border-color)] rounded-lg text-xs text-white focus:outline-none focus:border-[var(--border-color)]"
                              />
                            </div>
                            <div>
                              <label className="block text-[9px] font-bold text-[var(--text-secondary)] uppercase tracking-wider mb-1">Delivery Time *</label>
                              <input
                                type="time"
                                required
                                value={scheduleTime}
                                onChange={(e) => setScheduleTime(e.target.value)}
                                onContextMenu={(e) => handleInputContextMenu(e, 'time', scheduleTime, setScheduleTime)}
                                className="w-full px-3 py-1.5 bg-slate-955 border border-[var(--border-color)] rounded-lg text-xs text-white focus:outline-none focus:border-[var(--border-color)]"
                              />
                            </div>
                          </div>

                          <div className="flex justify-end gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() => setShowScheduleForm(false)}
                              className="px-3 py-1 bg-slate-955 border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] rounded text-xs cursor-pointer"
                            >
                              Cancel
                            </button>
                            <button
                              type="submit"
                              disabled={schedulingLoading}
                              className="px-3.5 py-1 bg-[#4A943E] hover:bg-[#3E7D34] text-white rounded font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              {schedulingLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
                              <span>Confirm Schedule</span>
                            </button>
                          </div>
                        </form>
                      )}

                      {/* Actual Delivery Logging Form */}
                      {showActualDeliveryForm && (
                        <form onSubmit={handleConfirmDelivery} className="p-4 bg-[var(--bg-card)]/20 border border-[var(--border-color)] rounded-lg space-y-4">
                          <div className="border-b border-[var(--border-color)] pb-1.5">
                            <h5 className="text-[11px] font-bold text-[#4F7D32] uppercase tracking-wider">Confirm Actual Material Delivery</h5>
                            <p className="text-[10px] text-[var(--text-muted)] mt-0.5">Please confirm the actual date and time when the materials were delivered at site.</p>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                              <label className="block text-[9px] font-bold text-[var(--text-secondary)] uppercase tracking-wider mb-1">Actual Delivery Date *</label>
                              <input
                                type="date"
                                required
                                value={actualDeliveryDate}
                                onChange={(e) => setActualDeliveryDate(e.target.value)}
                                onContextMenu={(e) => handleInputContextMenu(e, 'date', actualDeliveryDate, setActualDeliveryDate)}
                                className="w-full px-3 py-1.5 bg-slate-955 border border-[var(--border-color)] rounded-lg text-xs text-white focus:outline-none focus:border-[var(--border-color)]"
                              />
                            </div>
                            <div>
                              <label className="block text-[9px] font-bold text-[var(--text-secondary)] uppercase tracking-wider mb-1">Actual Delivery Time *</label>
                              <input
                                type="time"
                                required
                                value={actualDeliveryTime}
                                onChange={(e) => setActualDeliveryTime(e.target.value)}
                                onContextMenu={(e) => handleInputContextMenu(e, 'time', actualDeliveryTime, setActualDeliveryTime)}
                                className="w-full px-3 py-1.5 bg-slate-955 border border-[var(--border-color)] rounded-lg text-xs text-white focus:outline-none focus:border-[var(--border-color)]"
                              />
                            </div>
                          </div>

                          <div className="flex justify-end gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() => setShowActualDeliveryForm(false)}
                              className="px-3 py-1 bg-slate-955 border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] rounded text-xs cursor-pointer"
                            >
                              Cancel
                            </button>
                            <button
                              type="submit"
                              disabled={schedulingLoading}
                              className="px-3.5 py-1 bg-[#4A943E] hover:bg-[#3E7D34] text-white rounded font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer shadow-md"
                            >
                              {schedulingLoading ? <Loader2 className="w-3 h-3 animate-spin" /> : <CheckCircle className="w-3.5 h-3.5" />}
                              <span>Confirm Delivery</span>
                            </button>
                          </div>
                        </form>
                      )}

                      {/* Upload Delivered items proof and gallery */}
                      {(selectedOrder.deliveryDate || selectedOrder.isDelivered) && (
                        <div className="space-y-3">
                          <div className="flex justify-between items-center border-b border-[var(--border-color)] pb-2">
                            <div>
                              <h5 className="text-[10px] font-bold text-slate-350 uppercase tracking-wider">Delivered Items Photos & Videos</h5>
                              <p className="text-[10px] text-[var(--text-muted)]">Upload photos/videos of delivered solar inventory at the site.</p>
                            </div>

                            {/* Upload Button */}
                            {!selectedOrder.isDelivered && (
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setCameraModal({
                                      isOpen: true,
                                      onCapture: (file) => executeUpload(file, 'delivered_items')
                                    });
                                  }}
                                  className="px-2.5 py-1 bg-[var(--bg-card)] border border-[var(--border-color)] hover:border-[var(--border-color)] text-slate-350 hover:text-white rounded text-[10px] font-bold cursor-pointer transition-all inline-flex items-center gap-1.5"
                                >
                                  <Camera className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                                  <span>Open Camera</span>
                                </button>
                                <div className="relative">
                                  <input
                                    type="file"
                                    accept="image/*,video/*"
                                    onChange={(e) => handleFileUpload(e, 'delivered_items')}
                                    id="delivery-file-input"
                                    disabled={uploadingFile}
                                    className="hidden"
                                  />
                                  <label
                                    htmlFor="delivery-file-input"
                                    className="px-2.5 py-1 bg-[var(--bg-card)] border border-[var(--border-color)] hover:border-[var(--border-color)] text-slate-350 hover:text-white rounded text-[10px] font-bold cursor-pointer transition-all inline-flex items-center gap-1.5"
                                  >
                                    {uploadingFile ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5 text-[var(--text-muted)]" />}
                                    <span>Upload File</span>
                                  </label>
                                </div>
                              </div>
                            )}
                          </div>

                          {/* Delivery Media Grid */}
                          {renderPhaseGalleryTrigger(
                            deliveredImages,
                            'Material Delivery Photos',
                            'No delivered item files uploaded yet.',
                            !selectedOrder.isDelivered
                          )}
                        </div>
                      )}
                    </div>

                    {/* ==================== 2. INSTALLATION PHASE ==================== */}
                    {selectedOrder.isDelivered ? (
                      <div className="space-y-4 pt-2">
                        <h4 className="text-xs font-bold text-white uppercase tracking-wider border-b border-[var(--border-color)] pb-1.5 flex items-center gap-2">
                          <span className="w-5 h-5 rounded bg-[#4F7D32]/10 text-[#4F7D32] flex items-center justify-center font-mono text-[10px]">2</span>
                          <span>Solar Installation Phase</span>
                        </h4>
                        
                        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 text-xs">
                          <div>
                            <span className="text-[var(--text-muted)] block uppercase tracking-wider text-[8px] font-bold">Installation Status</span>
                            <div className="flex items-center gap-2 mt-1">
                              <Wrench className={`w-4 h-4 ${selectedOrder.isInstalled ? 'text-[#4F7D32]' : selectedOrder.installationDate ? 'text-[#4F7D32]' : 'text-[var(--text-muted)]'}`} />
                              <div className="flex flex-col">
                                <span className="text-sm font-bold text-[var(--text-primary)]">
                                  {selectedOrder.isInstalled 
                                    ? 'Installation Completed' 
                                    : selectedOrder.installationDate 
                                      ? `Scheduled: ${selectedOrder.installationDate} at ${selectedOrder.installationTime || 'N/A'}` 
                                      : 'Awaiting Schedule'}
                                </span>
                                {selectedOrder.isInstalled && (
                                  <span className="text-[10px] text-[#4F7D32] mt-0.5">Installed on: {formatDateTime(selectedOrder.actualInstallationAt)}</span>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="flex gap-2 w-full sm:w-auto">
                            {/* Installation Schedule Action */}
                            {!selectedOrder.isInstalled && (
                              <button
                                onClick={() => { setShowInstallForm(!showInstallForm); setShowScheduleForm(false); setShowActualInstallForm(false); setShowActualCommissionForm(false); }}
                                className="px-3 py-1.5 bg-[var(--bg-card)] hover:bg-[var(--bg-card)] border border-[var(--border-color)] text-slate-350 hover:text-white rounded-lg font-bold text-[10px] cursor-pointer flex items-center gap-1 transition-all"
                              >
                                <Calendar className="w-3.5 h-3.5 text-[#4F7D32]" />
                                <span>{selectedOrder.installationDate ? 'Re-schedule' : 'Schedule Installation'}</span>
                              </button>
                            )}

                            {/* Installation Done Action button */}
                            {selectedOrder.installationDate && !selectedOrder.isInstalled && !showActualInstallForm && (
                              <button
                                onClick={() => { setShowActualInstallForm(true); setShowInstallForm(false); }}
                                disabled={installLoading || installedImages.length === 0}
                                className={`px-4 py-1.5 text-white rounded-lg font-bold text-[10px] cursor-pointer shadow-md inline-flex items-center gap-1.5 transition-all ${
                                  installedImages.length === 0
                                    ? 'bg-[#4A943E] opacity-75 cursor-not-allowed'
                                    : 'bg-[#4A943E] hover:bg-[#3E7D34] shadow-[#4A943E]/20'
                                }`}
                                title={installedImages.length === 0 ? "You must upload at least one Completed Installation proof photo/video first." : "Mark Installation as Done"}
                              >
                                <CheckCircle className="w-3.5 h-3.5" />
                                <span>Installation Done</span>
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Installation Schedule Form */}
                        {showInstallForm && (
                          <form onSubmit={handleSaveInstallSchedule} className="p-4 bg-[var(--bg-card)]/20 border border-[var(--border-color)] rounded-lg space-y-4">
                            <h5 className="text-[11px] font-bold text-white uppercase tracking-wider border-b border-[var(--border-color)] pb-1.5">Set Installation Date & Time</h5>
                            
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                              <div>
                                <label className="block text-[9px] font-bold text-[var(--text-secondary)] uppercase tracking-wider mb-1">Installation Date *</label>
                                <input
                                  type="date"
                                  required
                                  value={installDate}
                                  onChange={(e) => setInstallDate(e.target.value)}
                                  onContextMenu={(e) => handleInputContextMenu(e, 'date', installDate, setInstallDate)}
                                  className="w-full px-3 py-1.5 bg-slate-955 border border-[var(--border-color)] rounded-lg text-xs text-white focus:outline-none focus:border-[var(--border-color)]"
                                />
                              </div>
                              <div>
                                <label className="block text-[9px] font-bold text-[var(--text-secondary)] uppercase tracking-wider mb-1">Installation Time *</label>
                                <input
                                  type="time"
                                  required
                                  value={installTime}
                                  onChange={(e) => setInstallTime(e.target.value)}
                                  onContextMenu={(e) => handleInputContextMenu(e, 'time', installTime, setInstallTime)}
                                  className="w-full px-3 py-1.5 bg-slate-955 border border-[var(--border-color)] rounded-lg text-xs text-white focus:outline-none focus:border-[var(--border-color)]"
                                />
                              </div>
                            </div>

                            <div className="flex justify-end gap-2 pt-1">
                              <button
                                type="button"
                                onClick={() => setShowInstallForm(false)}
                                className="px-3 py-1 bg-slate-955 border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] rounded text-xs"
                              >
                                Cancel
                              </button>
                              <button
                                type="submit"
                                disabled={installLoading}
                                className="px-3.5 py-1 bg-[#4A943E] hover:bg-[#3E7D34] text-white rounded font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer"
                              >
                                {installLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
                                <span>Confirm Schedule</span>
                              </button>
                            </div>
                          </form>
                        )}

                        {/* Actual Installation Logging Form */}
                        {showActualInstallForm && (
                          <form onSubmit={handleConfirmInstallation} className="p-4 bg-[var(--bg-card)]/20 border border-[var(--border-color)] rounded-lg space-y-4 animate-fade-in-up">
                            <div className="border-b border-[var(--border-color)] pb-1.5">
                              <h5 className="text-[11px] font-bold text-[#4F7D32] uppercase tracking-wider">Confirm Actual Installation Completed</h5>
                              <p className="text-[10px] text-[var(--text-muted)] mt-0.5">Please confirm the actual date and time when the solar structure was fully installed.</p>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                              <div>
                                <label className="block text-[9px] font-bold text-[var(--text-secondary)] uppercase tracking-wider mb-1">Actual Installation Date *</label>
                                <input
                                  type="date"
                                  required
                                  value={actualInstallDate}
                                  onChange={(e) => setActualInstallDate(e.target.value)}
                                  onContextMenu={(e) => handleInputContextMenu(e, 'date', actualInstallDate, setActualInstallDate)}
                                  className="w-full px-3 py-1.5 bg-slate-955 border border-[var(--border-color)] rounded-lg text-xs text-white focus:outline-none focus:border-[var(--border-color)]"
                                />
                              </div>
                              <div>
                                <label className="block text-[9px] font-bold text-[var(--text-secondary)] uppercase tracking-wider mb-1">Actual Installation Time *</label>
                                <input
                                  type="time"
                                  required
                                  value={actualInstallTime}
                                  onChange={(e) => setActualInstallTime(e.target.value)}
                                  onContextMenu={(e) => handleInputContextMenu(e, 'time', actualInstallTime, setActualInstallTime)}
                                  className="w-full px-3 py-1.5 bg-slate-955 border border-[var(--border-color)] rounded-lg text-xs text-white focus:outline-none focus:border-[var(--border-color)]"
                                />
                              </div>
                            </div>

                            <div className="flex justify-end gap-2 pt-1">
                              <button
                                type="button"
                                onClick={() => setShowActualInstallForm(false)}
                                className="px-3 py-1 bg-slate-955 border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] rounded text-xs cursor-pointer"
                              >
                                Cancel
                              </button>
                              <button
                                type="submit"
                                disabled={installLoading}
                                className="px-3.5 py-1 bg-[#4A943E] hover:bg-[#3E7D34] text-white rounded font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer shadow-md"
                              >
                                {installLoading ? <Loader2 className="w-3 h-3 animate-spin" /> : <CheckCircle className="w-3.5 h-3.5" />}
                                <span>Confirm Installation</span>
                              </button>
                            </div>
                          </form>
                        )}

                        {/* Upload Completed Installation proofs and gallery */}
                        {(selectedOrder.installationDate || selectedOrder.isInstalled) && (
                          <div className="space-y-3">
                            <div className="flex justify-between items-center border-b border-[var(--border-color)] pb-2">
                              <div>
                                <h5 className="text-[10px] font-bold text-[var(--text-primary)] uppercase tracking-wider">Installation Completion Photos & Videos</h5>
                                <p className="text-[10px] text-[var(--text-muted)]">Upload photos/videos of the final completed solar structure on-site.</p>
                              </div>

                              {/* Upload Button */}
                              {!selectedOrder.isInstalled && (
                                <div className="flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setCameraModal({
                                        isOpen: true,
                                        onCapture: (file) => executeUpload(file, 'installation_done')
                                      });
                                    }}
                                    className="px-2.5 py-1 bg-[var(--bg-card)] border border-[var(--border-color)] hover:border-[var(--border-color)] text-slate-350 hover:text-white rounded text-[10px] font-bold cursor-pointer transition-all inline-flex items-center gap-1.5"
                                  >
                                    <Camera className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                                    <span>Open Camera</span>
                                  </button>
                                  <div className="relative">
                                    <input
                                      type="file"
                                      accept="image/*,video/*"
                                      onChange={(e) => handleFileUpload(e, 'installation_done')}
                                      id="install-file-input"
                                      disabled={uploadingFile}
                                      className="hidden"
                                    />
                                    <label
                                      htmlFor="install-file-input"
                                      className="px-2.5 py-1 bg-[var(--bg-card)] border border-[var(--border-color)] hover:border-[var(--border-color)] text-slate-355 hover:text-white rounded text-[10px] font-bold cursor-pointer transition-all inline-flex items-center gap-1.5"
                                    >
                                      {uploadingFile ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5 text-[var(--text-muted)]" />}
                                      <span>Upload File</span>
                                    </label>
                                  </div>
                                </div>
                              )}
                            </div>

                            {/* Installation Media Grid */}
                            {renderPhaseGalleryTrigger(
                              installedImages,
                              'Solar Installation Photos',
                              'No installation completed files uploaded yet.',
                              !selectedOrder.isInstalled
                            )}
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="py-4 text-center text-[11px] text-slate-550 italic bg-slate-955/20 rounded-lg">
                        🔒 Installation phase will unlock once materials are marked as Delivered.
                      </div>
                    )}

                    {/* ==================== 3. NET METERING PHASE ==================== */}
                    {selectedOrder.isInstalled ? (
                      <div className="space-y-4 pt-2">
                        <h4 className="text-xs font-bold text-white uppercase tracking-wider border-b border-[var(--border-color)] pb-1.5 flex items-center gap-2">
                          <span className="w-5 h-5 rounded bg-[#4F7D32]/10 text-[#4F7D32] flex items-center justify-center font-mono text-[10px]">3</span>
                          <span>Net Metering Phase</span>
                        </h4>

                        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 text-xs">
                          <div>
                            <span className="text-[var(--text-muted)] block uppercase tracking-wider text-[8px] font-bold">Meter Status</span>
                            <div className="flex items-center gap-2 mt-1">
                              <Activity className={`w-4 h-4 ${selectedOrder.isMeterInstalled ? 'text-[#4F7D32]' : 'text-rose-400'}`} />
                              <div className="flex flex-col">
                                <span className="text-sm font-bold text-[var(--text-primary)]">
                                  {selectedOrder.isMeterInstalled 
                                    ? 'Net Meter Installed' 
                                    : 'Meter Installation Pending (Electricity Dept)'}
                                </span>
                                {selectedOrder.isMeterInstalled && (
                                  <span className="text-[10px] text-[#4F7D32] mt-0.5">Activated on: {formatDateTime(selectedOrder.actualMeterInstalledAt)}</span>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="flex gap-2 w-full sm:w-auto">
                            {/* Meter Installed Action button */}
                            {!selectedOrder.isMeterInstalled && !showActualMeterForm && (
                              <button
                                onClick={() => { setShowActualMeterForm(true); setShowInstallForm(false); setShowScheduleForm(false); setShowActualCommissionForm(false); }}
                                disabled={meterLoading || meterImages.length === 0}
                                className={`px-4 py-1.5 text-white rounded-lg font-bold text-[10px] cursor-pointer shadow-md inline-flex items-center gap-1.5 transition-all ${
                                  meterImages.length === 0
                                    ? 'bg-[#4A943E] opacity-75 cursor-not-allowed'
                                    : 'bg-[#4A943E] hover:bg-[#3E7D34] shadow-[#4A943E]/20'
                                }`}
                                title={meterImages.length === 0 ? "You must upload the Meter Sealing Paper first." : "Mark Meter as Installed"}
                              >
                                <CheckCircle className="w-3.5 h-3.5" />
                                <span>Meter Installed</span>
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Actual Meter Logging Form */}
                        {showActualMeterForm && (
                          <form onSubmit={handleConfirmMeterInstallation} className="p-4 bg-[var(--bg-card)]/20 border border-[var(--border-color)] rounded-lg space-y-4">
                            <div className="border-b border-[var(--border-color)] pb-1.5">
                              <h5 className="text-[11px] font-bold text-[#4F7D32] uppercase tracking-wider">Confirm Meter Installation Date & Time</h5>
                              <p className="text-[10px] text-[var(--text-muted)] mt-0.5">Please confirm when the Net Meter was officially sealed and activated by the department.</p>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                              <div>
                                <label className="block text-[9px] font-bold text-[var(--text-secondary)] uppercase tracking-wider mb-1">Activation Date *</label>
                                <input
                                  type="date"
                                  required
                                  value={actualMeterDate}
                                  onChange={(e) => setActualMeterDate(e.target.value)}
                                  onContextMenu={(e) => handleInputContextMenu(e, 'date', actualMeterDate, setActualMeterDate)}
                                  className="w-full px-3 py-1.5 bg-slate-955 border border-[var(--border-color)] rounded-lg text-xs text-white focus:outline-none focus:border-[var(--border-color)]"
                                />
                              </div>
                              <div>
                                <label className="block text-[9px] font-bold text-[var(--text-secondary)] uppercase tracking-wider mb-1">Activation Time *</label>
                                <input
                                  type="time"
                                  required
                                  value={actualMeterTime}
                                  onChange={(e) => setActualMeterTime(e.target.value)}
                                  onContextMenu={(e) => handleInputContextMenu(e, 'time', actualMeterTime, setActualMeterTime)}
                                  className="w-full px-3 py-1.5 bg-slate-955 border border-[var(--border-color)] rounded-lg text-xs text-white focus:outline-none focus:border-[var(--border-color)]"
                                />
                              </div>
                            </div>

                            <div className="flex justify-end gap-2 pt-1">
                              <button
                                type="button"
                                onClick={() => setShowActualMeterForm(false)}
                                className="px-3 py-1 bg-slate-955 border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] rounded text-xs cursor-pointer"
                              >
                                Cancel
                              </button>
                              <button
                                type="submit"
                                disabled={meterLoading}
                                className="px-3.5 py-1 bg-[#4A943E] hover:bg-[#3E7D34] text-white rounded font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer shadow-md"
                              >
                                {meterLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle className="w-3.5 h-3.5" />}
                                <span>Confirm Installed</span>
                              </button>
                            </div>
                          </form>
                        )}

                        {/* Upload Meter Sealing Paper proof and gallery */}
                        <div className="space-y-3">
                          <div className="flex justify-between items-center border-b border-[var(--border-color)] pb-2">
                            <div>
                              <h5 className="text-[10px] font-bold text-[var(--text-primary)] uppercase tracking-wider">Meter Sealing Paper</h5>
                              <p className="text-[10px] text-[var(--text-muted)]">Upload a scan/photo of the official Meter Sealing paper from the Electricity Dept.</p>
                            </div>

                            {/* Upload Button */}
                            {!selectedOrder.isMeterInstalled && (
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setCameraModal({
                                      isOpen: true,
                                      onCapture: (file) => executeUpload(file, 'meter_sealing_paper')
                                    });
                                  }}
                                  className="px-2.5 py-1 bg-[var(--bg-card)] border border-[var(--border-color)] hover:border-[var(--border-color)] text-slate-350 hover:text-white rounded text-[10px] font-bold cursor-pointer transition-all inline-flex items-center gap-1.5"
                                >
                                  <Camera className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                                  <span>Open Camera</span>
                                </button>
                                <div className="relative">
                                  <input
                                    type="file"
                                    accept="image/*,application/pdf"
                                    onChange={(e) => handleFileUpload(e, 'meter_sealing_paper')}
                                    id="meter-file-input"
                                    disabled={uploadingFile}
                                    className="hidden"
                                  />
                                  <label
                                    htmlFor="meter-file-input"
                                    className="px-2.5 py-1 bg-[var(--bg-card)] border border-[var(--border-color)] hover:border-[var(--border-color)] text-slate-350 hover:text-white rounded text-[10px] font-bold cursor-pointer transition-all inline-flex items-center gap-1.5"
                                  >
                                    {uploadingFile ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5 text-[var(--text-muted)]" />}
                                    <span>Upload Sealing Paper</span>
                                  </label>
                                </div>
                              </div>
                            )}
                          </div>

                          {/* Meter Media Grid */}
                          {renderPhaseGalleryTrigger(
                            meterImages,
                            'Net Meter Sealing Paper',
                            'No meter sealing paper uploaded yet. Upload required to complete stage.',
                            !selectedOrder.isMeterInstalled
                          )}
                        </div>
                      </div>

                    ) : (
                      <div className="py-4 text-center text-[11px] text-slate-550 italic bg-slate-955/20 rounded-lg">
                        🔒 Meter Installation phase will unlock once solar structure is marked as Installed.
                      </div>
                    )}

                    {/* ==================== 4. COMMISSIONING PHASE ==================== */}
                    {selectedOrder.isMeterInstalled ? (
                      <div className="space-y-4 pt-2">
                        <h4 className="text-xs font-bold text-white uppercase tracking-wider border-b border-[var(--border-color)] pb-1.5 flex items-center gap-2">
                          <span className="w-5 h-5 rounded bg-[#4F7D32]/10 text-[#4F7D32] flex items-center justify-center font-mono text-[10px]">4</span>
                          <span>Plant Commissioning Phase</span>
                        </h4>

                        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 text-xs">
                          <div>
                            <span className="text-slate-555 block uppercase tracking-wider text-[8px] font-bold">Commissioning Status</span>
                            <div className="flex items-center gap-2 mt-1">
                              <Zap className={`w-4 h-4 ${selectedOrder.isCommissioned ? 'text-[#4F7D32]' : 'text-[#4F7D32] animate-pulse'}`} />
                              <div className="flex flex-col">
                                <span className="text-sm font-bold text-[var(--text-primary)]">
                                  {selectedOrder.isCommissioned 
                                    ? 'Plant Commissioned' 
                                    : 'Plant Commissioning Pending'}
                                </span>
                                {selectedOrder.isCommissioned && (
                                  <span className="text-[10px] text-[#4F7D32] mt-0.5">Commissioned on: {formatDateTime(selectedOrder.actualCommissionedAt)}</span>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="flex gap-2 w-full sm:w-auto">
                            {/* Plant Commissioned Action button */}
                            {!selectedOrder.isCommissioned && !showActualCommissionForm && (
                              <button
                                onClick={() => { setShowActualCommissionForm(true); setShowInstallForm(false); setShowScheduleForm(false); setShowActualMeterForm(false); }}
                                disabled={commissionLoading || commissionedImages.length === 0}
                                className={`px-4 py-1.5 text-white rounded-lg font-bold text-[10px] cursor-pointer shadow-md inline-flex items-center gap-1.5 transition-all ${
                                  commissionedImages.length === 0
                                    ? 'bg-[#4A943E] opacity-75 cursor-not-allowed'
                                    : 'bg-[#4A943E] hover:bg-[#3E7D34] shadow-[#4A943E]/20'
                                }`}
                                title={commissionedImages.length === 0 ? "You must upload at least one commissioning photo/video of the working solar plant first." : "Mark Plant as Commissioned"}
                              >
                                <CheckCircle className="w-3.5 h-3.5" />
                                <span>Plant Commissioned</span>
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Actual Commissioning Logging Form */}
                        {showActualCommissionForm && (
                          <form onSubmit={handleConfirmPlantCommissioning} className="p-4 bg-[var(--bg-card)]/20 border border-[var(--border-color)] rounded-lg space-y-4">
                            <div className="border-b border-[var(--border-color)] pb-1.5">
                              <h5 className="text-[11px] font-bold text-[#4F7D32] uppercase tracking-wider">Confirm Commissioning Date & Time</h5>
                              <p className="text-[10px] text-[var(--text-muted)] mt-0.5">Please confirm when the plant was officially commissioned, powered up, and verified as fully functional.</p>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                              <div>
                                <label className="block text-[9px] font-bold text-[var(--text-secondary)] uppercase tracking-wider mb-1">Commission Date *</label>
                                <input
                                  type="date"
                                  required
                                  value={actualCommissionDate}
                                  onChange={(e) => setActualCommissionDate(e.target.value)}
                                  onContextMenu={(e) => handleInputContextMenu(e, 'date', actualCommissionDate, setActualCommissionDate)}
                                  className="w-full px-3 py-1.5 bg-slate-955 border border-[var(--border-color)] rounded-lg text-xs text-white focus:outline-none focus:border-[var(--border-color)]"
                                />
                              </div>
                              <div>
                                <label className="block text-[9px] font-bold text-[var(--text-secondary)] uppercase tracking-wider mb-1">Commission Time *</label>
                                <input
                                  type="time"
                                  required
                                  value={actualCommissionTime}
                                  onChange={(e) => setActualCommissionTime(e.target.value)}
                                  onContextMenu={(e) => handleInputContextMenu(e, 'time', actualCommissionTime, setActualCommissionTime)}
                                  className="w-full px-3 py-1.5 bg-slate-955 border border-[var(--border-color)] rounded-lg text-xs text-white focus:outline-none focus:border-[var(--border-color)]"
                                />
                              </div>
                            </div>

                            <div className="flex justify-end gap-2 pt-1">
                              <button
                                type="button"
                                onClick={() => setShowActualCommissionForm(false)}
                                className="px-3 py-1 bg-slate-955 border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] rounded text-xs cursor-pointer"
                              >
                                Cancel
                              </button>
                              <button
                                type="submit"
                                disabled={commissionLoading}
                                className="px-3.5 py-1 bg-[#4A943E] hover:bg-[#3E7D34] text-white rounded font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer shadow-md"
                              >
                                {commissionLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle className="w-3.5 h-3.5" />}
                                <span>Confirm Commissioned</span>
                              </button>
                            </div>
                          </form>
                        )}

                        {/* Upload Commissioning proof and gallery */}
                        <div className="space-y-3">
                          <div className="flex justify-between items-center border-b border-[var(--border-color)] pb-2">
                            <div>
                              <h5 className="text-[10px] font-bold text-[var(--text-primary)] uppercase tracking-wider">Commissioning Photos & Videos</h5>
                              <p className="text-[10px] text-[var(--text-muted)]">Upload photos/videos proving the solar plant is properly working (generation screen, inverter lights, etc.).</p>
                            </div>

                            {/* Upload Button */}
                            {!selectedOrder.isCommissioned && (
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setCameraModal({
                                      isOpen: true,
                                      onCapture: (file) => executeUpload(file, 'plant_commissioned')
                                    });
                                  }}
                                  className="px-2.5 py-1 bg-[var(--bg-card)] border border-[var(--border-color)] hover:border-[var(--border-color)] text-slate-350 hover:text-white rounded text-[10px] font-bold cursor-pointer transition-all inline-flex items-center gap-1.5"
                                >
                                  <Camera className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                                  <span>Open Camera</span>
                                </button>
                                <div className="relative">
                                  <input
                                    type="file"
                                    accept="image/*,video/*"
                                    onChange={(e) => handleFileUpload(e, 'plant_commissioned')}
                                    id="commission-file-input"
                                    disabled={uploadingFile}
                                    className="hidden"
                                  />
                                  <label
                                    htmlFor="commission-file-input"
                                    className="px-2.5 py-1 bg-[var(--bg-card)] border border-[var(--border-color)] hover:border-[var(--border-color)] text-slate-350 hover:text-white rounded text-[10px] font-bold cursor-pointer transition-all inline-flex items-center gap-1.5"
                                  >
                                    {uploadingFile ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5 text-[var(--text-muted)]" />}
                                    <span>Upload Proof</span>
                                  </label>
                                </div>
                              </div>
                            )}
                          </div>

                          {/* Commission Media Grid */}
                          {renderPhaseGalleryTrigger(
                            commissionedImages,
                            'Plant Commissioning Photos',
                            'No commissioning proof uploaded yet.',
                            !selectedOrder.isCommissioned
                          )}
                        </div>
                      </div>
                    ) : (
                      <div className="py-4 text-center text-[11px] text-slate-550 italic bg-slate-955/20 rounded-lg">
                        🔒 Plant Commissioning phase will unlock once Net Meter is marked as Installed.
                      </div>
                    )}

                    {/* ==================== 5. SUBSIDY PHASE ==================== */}
                    {selectedOrder.isCommissioned ? (
                      <div className="space-y-4 pt-2">
                        <h4 className="text-xs font-bold text-white uppercase tracking-wider border-b border-[var(--border-color)] pb-1.5 flex items-center gap-2">
                          <span className="w-5 h-5 rounded bg-[#4F7D32]/10 text-[#4F7D32] flex items-center justify-center font-mono text-[10px]">5</span>
                          <span>Government Subsidy Stage</span>
                        </h4>
                        {selectedOrder.isSubsidyApplied ? (
                          // Already Applied
                          <div className="p-4 bg-[var(--bg-card)]/10 border border-[var(--border-color)] rounded-lg text-xs space-y-2">
                            <div className="flex items-center gap-2 text-[#4F7D32] font-bold">
                              <Gift className="w-4 h-4 text-[#4F7D32]" />
                              <span>Government Subsidy Applied & Verified</span>
                            </div>
                            <div className="text-slate-350 text-[11px] space-y-1">
                              <div><span className="text-[var(--text-muted)]">Applied Date:</span> {formatDateTime(selectedOrder.actualSubsidyAppliedAt)}</div>
                              <div><span className="text-[var(--text-muted)]">Subsidy Amount:</span> ₹{selectedOrder.subsidyAmount?.toLocaleString('en-IN') || '0'}</div>
                            </div>
                          </div>
                        ) : balanceOutstanding > 0 ? (
                          // Money remaining -> cannot be applied
                          <div className="py-3 px-4 bg-[var(--bg-card)]/15 border border-red-500/20 text-red-400 rounded-lg text-xs flex items-center gap-2.5">
                            <Info className="w-4 h-4 shrink-0 text-red-400" />
                            <span>
                              ⚠️  Subsidy cannot be applied because there is an outstanding balance of <strong>₹{balanceOutstanding.toLocaleString('en-IN')}</strong>. Please clear all remaining payments first.
                            </span>
                          </div>
                        ) : (
                          // Dues paid -> Eligible for subsidy! Show the registration form.
                          <form onSubmit={handleConfirmSubsidy} className="p-4 bg-[var(--bg-card)]/20 border border-[var(--border-color)] rounded-lg space-y-4 animate-fade-in-up">
                            <div className="border-b border-[var(--border-color)] pb-1.5">
                              <h5 className="text-[11px] font-bold text-[#4F7D32] uppercase tracking-wider flex items-center gap-1.5">
                                <CheckCircle className="w-3.5 h-3.5 text-[#4F7D32]" />
                                <span>Apply Government Subsidy</span>
                              </h5>
                              <p className="text-[10px] text-[var(--text-muted)] mt-0.5">Dues are fully paid (₹0 outstanding). Please record the government subsidy details below.</p>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                              <div>
                                <label className="block text-[9px] font-bold text-[var(--text-secondary)] uppercase tracking-wider mb-1">Expected Subsidy Amount (₹) *</label>
                                <input
                                  type="number"
                                  required
                                  value={newSubsidyAmount}
                                  onChange={(e) => setNewSubsidyAmount(e.target.value)}
                                  placeholder="e.g. 78000"
                                  className="w-full px-3 py-1.5 bg-slate-955 border border-[var(--border-color)] rounded-lg text-xs text-white focus:outline-none focus:border-[var(--border-color)] font-mono"
                                />
                              </div>
                              <div>
                                <label className="block text-[9px] font-bold text-[var(--text-secondary)] uppercase tracking-wider mb-1">Registration Date *</label>
                                <input
                                  type="date"
                                  required
                                  value={actualSubsidyDate}
                                  onChange={(e) => setActualSubsidyDate(e.target.value)}
                                  onContextMenu={(e) => handleInputContextMenu(e, 'date', actualSubsidyDate, setActualSubsidyDate)}
                                  className="w-full px-3 py-1.5 bg-slate-955 border border-[var(--border-color)] rounded-lg text-xs text-white focus:outline-none focus:border-[var(--border-color)]"
                                />
                              </div>
                              <div>
                                <label className="block text-[9px] font-bold text-[var(--text-secondary)] uppercase tracking-wider mb-1">Registration Time *</label>
                                <input
                                  type="time"
                                  required
                                  value={actualSubsidyTime}
                                  onChange={(e) => setActualSubsidyTime(e.target.value)}
                                  onContextMenu={(e) => handleInputContextMenu(e, 'time', actualSubsidyTime, setActualSubsidyTime)}
                                  className="w-full px-3 py-1.5 bg-slate-955 border border-[var(--border-color)] rounded-lg text-xs text-white focus:outline-none focus:border-[var(--border-color)]"
                                />
                              </div>
                            </div>

                            <div className="flex justify-end gap-2 pt-1">
                              <button
                                type="submit"
                                disabled={subsidyLoading || !newSubsidyAmount}
                                className="px-4 py-1.5 bg-[#4A943E] hover:bg-[#3E7D34] text-white rounded-lg text-xs font-bold transition-all cursor-pointer shadow-md shadow-[#4A943E]/10 flex items-center gap-1.5"
                              >
                                {subsidyLoading ? (
                                  <>
                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                    <span>Saving...</span>
                                  </>
                                ) : (
                                  <>
                                    <Gift className="w-3.5 h-3.5" />
                                    <span>Apply Subsidy</span>
                                  </>
                                )}
                              </button>
                            </div>
                          </form>
                        )}
                      </div>
                    ) : (
                      <div className="py-4 text-center text-[11px] text-slate-550 italic bg-slate-955/20 rounded-lg">
                        🔒 Subsidy stage will unlock once solar plant is marked as Commissioned.
                      </div>
                    )}

                  </div>

                  {/* RIGHT COLUMN: Client Inspector Panel (Takes 1/3 space) */}
                  <div className={`${opsModalTab === 'client' ? 'block' : 'hidden'} lg:block lg:col-span-1 space-y-5 sm:space-y-6 lg:border-l lg:border-[var(--border-color)]/80 lg:pl-6`}>
                    
                    {/* Client Details Section */}
                    <div className="space-y-4">
                      <h4 className="text-xs font-bold text-white uppercase tracking-wider border-b border-[var(--border-color)] pb-1.5 flex items-center gap-1.5">
                        <User className="w-4 h-4 text-[var(--text-secondary)]" />
                        <span>Client Information</span>
                      </h4>
                      
                      <div className="space-y-3.5 text-xs">
                        <div>
                          <span className="text-[10px] text-[var(--text-muted)] font-bold block uppercase tracking-wider">Customer Name</span>
                          <span className="font-semibold text-[var(--text-primary)]">
                            <span className="text-white font-bold">
                              {selectedOrder.lead.customerName}
                              {selectedOrder.subsidyApplicable && (
                                <span 
                                  title="Subsidy Eligible" 
                                  className="inline-flex items-center justify-center w-3.5 h-3.5 rounded-full bg-yellow-500 text-black text-[9px] font-medium ml-1.5 align-top select-none"
                                >
                                  S
                                </span>
                              )}
                            </span>
                          </span>
                        </div>
                        <div>
                          <span className="text-[10px] text-[var(--text-muted)] font-bold block uppercase tracking-wider">Site Address</span>
                          <span className="font-medium text-[var(--text-primary)] leading-relaxed block mt-0.5">
                            {selectedOrder.lead.address}, {selectedOrder.lead.city}, {selectedOrder.lead.state} - {selectedOrder.lead.pinCode}
                          </span>
                        </div>
                        <div>
                          <span className="text-[10px] text-[var(--text-muted)] font-bold block uppercase tracking-wider">Mobile Number</span>
                          <span className="text-white font-bold block mt-0.5">
                            {selectedOrder.lead.mobile}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Plant GPS Location Section */}
                    <div className="space-y-3 pt-4 border-t border-[var(--border-color)]/60">
                      <div className="flex items-center justify-between border-b border-[var(--border-color)] pb-1.5">
                        <h4 className="text-xs font-bold text-[var(--text-primary)] dark:text-white uppercase tracking-wider flex items-center gap-1.5">
                          <MapPin className="w-4 h-4 text-[#4F7D32]" />
                          <span>Plant GPS Location</span>
                        </h4>
                        {!showLocationForm && (
                          <button
                            type="button"
                            onClick={() => {
                              setShowLocationForm(true);
                              setMapLinkInput('');
                              setExtractedSuccess(false);
                            }}
                            className="text-[10px] text-[#4F7D32] hover:text-[#436A2B] font-bold cursor-pointer transition-colors"
                          >
                            {selectedOrder.latitude && selectedOrder.longitude ? 'Edit Location' : '+ Add Location'}
                          </button>
                        )}
                      </div>

                      {/* View Coordinates Mode */}
                      {!showLocationForm && (
                        <div>
                          {selectedOrder.latitude && selectedOrder.longitude ? (
                            <div className="space-y-2">
                              <div className="p-2.5 bg-slate-955 border border-[var(--border-color)] rounded-lg text-xs space-y-1">
                                <div className="flex justify-between items-center text-[11px]">
                                  <span className="text-[var(--text-muted)]">Latitude:</span>
                                  <span className="font-mono text-[var(--text-primary)] dark:text-white font-bold">{selectedOrder.latitude}</span>
                                </div>
                                <div className="flex justify-between items-center text-[11px]">
                                  <span className="text-[var(--text-muted)]">Longitude:</span>
                                  <span className="font-mono text-[var(--text-primary)] dark:text-white font-bold">{selectedOrder.longitude}</span>
                                </div>
                              </div>
                              <a
                                href={`https://www.google.com/maps?q=${selectedOrder.latitude},${selectedOrder.longitude}`}
                                target="_blank"
                                rel="noreferrer"
                                className="w-full py-2 px-3 bg-slate-955 hover:bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-primary)] dark:text-white rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all shadow-xs"
                              >
                                <ExternalLink className="w-3.5 h-3.5 text-[#4F7D32]" />
                                <span>Open in Google Maps</span>
                              </a>
                            </div>
                          ) : (
                            <div className="p-3 bg-slate-955 border border-dashed border-[var(--border-color)] rounded-lg text-center">
                              <p className="text-[11px] text-[var(--text-muted)]">No GPS coordinates added yet.</p>
                              <button
                                type="button"
                                onClick={() => {
                                  setShowLocationForm(true);
                                  setMapLinkInput('');
                                  setExtractedSuccess(false);
                                }}
                                className="mt-2 py-1 px-3 bg-[#4F7D32]/10 hover:bg-[#4F7D32]/20 border border-[#4F7D32]/30 text-[#4F7D32] rounded-lg text-[10px] font-bold cursor-pointer inline-flex items-center gap-1 transition-all"
                              >
                                <MapPin className="w-3 h-3" />
                                <span>Set Coordinates</span>
                              </button>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Edit / Input Coordinates Mode */}
                      {showLocationForm && (
                        <form onSubmit={handleSavePlantLocation} className="p-3 bg-slate-955 border border-[var(--border-color)] rounded-lg space-y-3">
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] font-bold text-[var(--text-primary)] dark:text-white uppercase tracking-wider">Set Coordinates</span>
                            <button
                              type="button"
                              onClick={handleGetDeviceLocation}
                              disabled={locatingDevice}
                              className="text-[10px] font-bold text-[#4F7D32] hover:underline flex items-center gap-1 cursor-pointer disabled:opacity-50"
                              title="Fetch coordinates from device GPS"
                            >
                              {locatingDevice ? <Loader2 className="w-3 h-3 animate-spin" /> : <MapPin className="w-3 h-3" />}
                              <span>{locatingDevice ? 'Detecting...' : 'Use My GPS'}</span>
                            </button>
                          </div>

                          {/* Quick Paste Google Maps Link Option */}
                          <div className="space-y-1">
                            <div className="flex items-center justify-between">
                              <label className="text-[9px] font-bold text-[var(--text-secondary)] uppercase tracking-wider flex items-center gap-1">
                                <ExternalLink className="w-2.5 h-2.5 text-[#4F7D32]" />
                                <span>Paste Google Maps Link / Location</span>
                              </label>
                              {extractedSuccess && (
                                <span className="text-[9px] font-bold text-emerald-600 dark:text-emerald-400">
                                  ✓ Auto-Filled Lat & Lng!
                                </span>
                              )}
                            </div>
                            <input
                              type="text"
                              placeholder="Paste Google Maps URL or Lat, Lng here..."
                              value={mapLinkInput}
                              onChange={(e) => handleMapLinkInput(e.target.value)}
                              className="w-full px-2.5 py-1.5 bg-[var(--bg-card)] border border-[var(--border-color)] rounded text-xs text-[var(--text-primary)] dark:text-white placeholder-[var(--text-muted)] focus:outline-none focus:border-[#4F7D32]"
                            />
                          </div>

                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <label className="block text-[9px] font-bold text-[var(--text-secondary)] uppercase tracking-wider mb-1">Latitude</label>
                              <input
                                type="text"
                                placeholder="e.g. 25.3176"
                                value={orderLat}
                                onChange={(e) => setOrderLat(e.target.value)}
                                className="w-full px-2.5 py-1.5 bg-[var(--bg-card)] border border-[var(--border-color)] rounded text-xs text-[var(--text-primary)] dark:text-white focus:outline-none focus:border-[#4F7D32] font-mono"
                              />
                            </div>
                            <div>
                              <label className="block text-[9px] font-bold text-[var(--text-secondary)] uppercase tracking-wider mb-1">Longitude</label>
                              <input
                                type="text"
                                placeholder="e.g. 82.9739"
                                value={orderLng}
                                onChange={(e) => setOrderLng(e.target.value)}
                                className="w-full px-2.5 py-1.5 bg-[var(--bg-card)] border border-[var(--border-color)] rounded text-xs text-[var(--text-primary)] dark:text-white focus:outline-none focus:border-[#4F7D32] font-mono"
                              />
                            </div>
                          </div>

                          <div className="flex justify-end gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() => {
                                setOrderLat(selectedOrder.latitude ? String(selectedOrder.latitude) : '');
                                setOrderLng(selectedOrder.longitude ? String(selectedOrder.longitude) : '');
                                setMapLinkInput('');
                                setExtractedSuccess(false);
                                setShowLocationForm(false);
                              }}
                              className="px-2.5 py-1 bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] rounded text-[11px] cursor-pointer"
                            >
                              Cancel
                            </button>
                            <button
                              type="submit"
                              disabled={savingLocation}
                              className="px-3 py-1 bg-[#4A943E] hover:bg-[#3E7D34] text-white rounded font-bold text-[11px] inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                            >
                              {savingLocation ? <Loader2 className="w-3 h-3 animate-spin" /> : null}
                              <span>Save Location</span>
                            </button>
                          </div>
                        </form>
                      )}
                    </div>

                    {/* Project Details Section */}
                    <div className="space-y-4 pt-4 border-t border-[var(--border-color)]/60">
                      <h4 className="text-xs font-bold text-white uppercase tracking-wider border-b border-[var(--border-color)] pb-1.5 flex items-center gap-1.5">
                        <Info className="w-4 h-4 text-[var(--text-secondary)]" />
                        <span>Project Specs</span>
                      </h4>
                      
                      <div className="space-y-3.5 text-xs">
                        <div>
                          <span className="text-[10px] text-[var(--text-muted)] font-bold block uppercase tracking-wider">Capacity & Client Type</span>
                          <span className="font-bold text-[var(--text-primary)] block mt-0.5">
                            {selectedOrder.systemSizeKw} kW ({selectedOrder.clientType.toUpperCase().replace('_', ' ')})
                          </span>
                        </div>
                        <div>
                          <span className="text-[10px] text-[var(--text-muted)] font-bold block uppercase tracking-wider">Account ID / Connection No</span>
                          <span className="font-mono text-[var(--text-primary)] block mt-0.5">{selectedOrder.connectionNumber}</span>
                        </div>
                        <div>
                          <span className="text-[10px] text-[var(--text-muted)] font-bold block uppercase tracking-wider">Financial Status</span>
                          <div className="mt-1.5 space-y-1.5">
                            <div className="flex justify-between text-[var(--text-secondary)] text-[11px]">
                              <span>Contract Value:</span>
                              <span className="font-bold text-[var(--text-primary)]">₹{selectedOrder.totalValue.toLocaleString('en-IN')}</span>
                            </div>
                            <div className="flex justify-between text-[var(--text-secondary)] text-[11px]">
                              <span>Total Paid:</span>
                              <span className="text-[#4F7D32] font-bold">₹{totalPaid.toLocaleString('en-IN')}</span>
                            </div>
                            <div className="flex justify-between border-t border-[var(--border-color)]/60 pt-1.5 text-[11px]">
                              <span className="text-[var(--text-primary)] font-semibold">Remaining Balance:</span>
                              <span className="font-mono font-bold text-[#4F7D32]">
                                ₹{balanceOutstanding.toLocaleString('en-IN')}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                  </div>

                </div>
              </div>

            </div>
          </div>
        );
      })(), portalNode)}

      {/* Phase-Wise Site Photo Gallery Modal (Map Territory Style) */}
      {portalNode && phaseGallery && selectedOrder && phaseGallery.images[phaseGallery.index] && createPortal((() => {
        const currentImg = phaseGallery.images[phaseGallery.index];
        const mediaUrl = `/api/v1/orders/${selectedOrder.id}/installation-images/${currentImg.id}`;
        const isVideo = /\.(mp4|mov|webm|avi)$/i.test(currentImg.fileName);
        const isPdf = /\.pdf$/i.test(currentImg.fileName);
        const hasMultiple = phaseGallery.images.length > 1;

        const handlePrev = () => {
          setPhaseGallery((prev) => prev ? { ...prev, index: prev.index > 0 ? prev.index - 1 : prev.images.length - 1 } : null);
        };
        const handleNext = () => {
          setPhaseGallery((prev) => prev ? { ...prev, index: prev.index < prev.images.length - 1 ? prev.index + 1 : 0 } : null);
        };

        return (
          <div
            className="fixed inset-0 z-[99999] bg-black/95 backdrop-blur-md flex flex-col justify-between animate-fade-in"
            onClick={() => setPhaseGallery(null)}
          >
            {/* Top Bar */}
            <div
              className="flex items-center justify-between gap-2 px-3.5 py-3 sm:px-5 sm:py-4 border-b border-white/10 bg-black/60 shrink-0"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="min-w-0">
                <h4 className="text-xs sm:text-sm font-bold !text-white uppercase tracking-wider truncate">
                  {phaseGallery.title}
                </h4>
                <span className="text-[10px] sm:text-xs font-mono text-white/70">
                  {phaseGallery.index + 1} of {phaseGallery.images.length} • {currentImg.fileName}
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {phaseGallery.canDelete && (
                  <button
                    type="button"
                    onClick={async () => {
                      const deletedId = currentImg.id;
                      await handleDeleteFile(deletedId);
                      setPhaseGallery((prev) => {
                        if (!prev) return null;
                        const remaining = prev.images.filter((i) => i.id !== deletedId);
                        if (remaining.length === 0) return null;
                        return { ...prev, images: remaining, index: Math.min(prev.index, remaining.length - 1) };
                      });
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-red-600/80 hover:bg-red-600 !text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
                    title="Delete this file"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Delete</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setPhaseGallery(null)}
                  className="p-2 rounded-full bg-white/10 hover:bg-white/20 !text-white cursor-pointer transition-colors"
                  title="Close"
                >
                  <X className="w-4 h-4 sm:w-5 sm:h-5" />
                </button>
              </div>
            </div>

            {/* Center Media Viewer */}
            <div className="flex-1 relative flex items-center justify-center p-3 sm:p-6 min-h-0">
              {hasMultiple && (
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); handlePrev(); }}
                  className="absolute left-2 sm:left-5 z-10 p-2 sm:p-3 rounded-full bg-black/70 hover:bg-black border border-white/20 !text-white cursor-pointer transition-all"
                  title="Previous"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
              )}

              <div className="max-w-full max-h-full flex items-center justify-center" onClick={(e) => e.stopPropagation()}>
                {isVideo ? (
                  <video
                    src={mediaUrl}
                    controls
                    autoPlay
                    className="max-w-full max-h-[70vh] rounded-xl border border-white/15 shadow-2xl"
                  />
                ) : isPdf ? (
                  <div className="bg-slate-900 border border-white/20 rounded-xl p-6 text-center space-y-3">
                    <p className="text-sm font-bold !text-white">📄 {currentImg.fileName}</p>
                    <a
                      href={mediaUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#6FAF4F] hover:bg-[#5ea140] !text-white rounded-lg text-xs font-bold"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Open PDF Document</span>
                    </a>
                  </div>
                ) : (
                  <img
                    src={mediaUrl}
                    alt={currentImg.fileName}
                    className="max-w-full max-h-[72vh] rounded-xl border border-white/15 object-contain shadow-2xl"
                  />
                )}
              </div>

              {hasMultiple && (
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); handleNext(); }}
                  className="absolute right-2 sm:right-5 z-10 p-2 sm:p-3 rounded-full bg-black/70 hover:bg-black border border-white/20 !text-white cursor-pointer transition-all"
                  title="Next"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              )}
            </div>

            {/* Bottom Thumbnail Strip */}
            {hasMultiple && (
              <div
                className="flex items-center justify-start sm:justify-center gap-2 px-4 py-3 border-t border-white/10 bg-black/70 overflow-x-auto shrink-0"
                onClick={(e) => e.stopPropagation()}
              >
                {phaseGallery.images.map((img, idx) => {
                  const isCurrent = idx === phaseGallery.index;
                  const thumbUrl = `/api/v1/orders/${selectedOrder.id}/installation-images/${img.id}`;
                  const thumbVid = /\.(mp4|mov|webm|avi)$/i.test(img.fileName);
                  const thumbPdf = /\.pdf$/i.test(img.fileName);

                  return (
                    <button
                      key={img.id}
                      type="button"
                      onClick={() => setPhaseGallery((prev) => prev ? { ...prev, index: idx } : null)}
                      className={`w-14 h-10 sm:w-16 sm:h-11 rounded-lg overflow-hidden shrink-0 border-2 transition-all cursor-pointer ${
                        isCurrent ? 'border-[#6FAF4F] scale-105 shadow-md' : 'border-white/20 opacity-60 hover:opacity-100'
                      }`}
                    >
                      {thumbVid ? (
                        <div className="w-full h-full bg-slate-900 flex items-center justify-center text-[#6FAF4F]">
                          <Camera className="w-3.5 h-3.5" />
                        </div>
                      ) : thumbPdf ? (
                        <div className="w-full h-full bg-slate-900 flex items-center justify-center text-red-400 text-[9px] font-bold">
                          PDF
                        </div>
                      ) : (
                        <img src={thumbUrl} alt={img.fileName} className="w-full h-full object-cover" />
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        );
      })(), portalNode)}

      {/* Media Lightbox Preview */}
      {portalNode && previewImage && createPortal(
        <div 
          className="fixed inset-0 z-[99999] flex items-center justify-center bg-black/90 backdrop-blur"
          onClick={() => setPreviewImage(null)}
        >
          <button 
            className="absolute top-5 right-5 p-2 bg-[var(--bg-card)] rounded-full text-[var(--text-secondary)] hover:text-white cursor-pointer"
            onClick={() => setPreviewImage(null)}
          >
            <X className="w-6 h-6" />
          </button>
          <div className="max-w-[90vw] max-h-[85vh] flex flex-col items-center gap-3">
            <img 
              src={previewImage.src} 
              alt={previewImage.title}
              className="max-w-full max-h-[80vh] rounded-lg border border-[var(--border-color)] object-contain shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            />
            <span className="text-[var(--text-secondary)] text-xs font-mono">{previewImage.title}</span>
          </div>
        </div>,
        portalNode
      )}

      {/* Custom Right-Click Date / Time Picker Popup */}
      {customPicker.isOpen && (
        <>
          {/* Overlay to close on click outside */}
          <div 
            className="fixed inset-0 z-[999] bg-transparent" 
            onClick={() => setCustomPicker(prev => ({ ...prev, isOpen: false }))}
          />
          <div 
            style={{ top: customPicker.y, left: customPicker.x, position: 'fixed' }}
            className="z-[1000] backdrop-blur-md bg-[var(--bg-card)]/95 border border-[var(--border-color)] rounded-xl shadow-2xl p-4 w-64 animate-fade-in text-white"
          >
            {customPicker.type === 'date' ? (
              // Calendar Date Picker UI
              <div className="space-y-3">
                <div className="flex justify-between items-center pb-2 border-b border-[var(--border-color)]">
                  <button
                    type="button"
                    onClick={() => {
                      if (calendarMonth === 0) {
                        setCalendarMonth(11);
                        setCalendarYear(prev => prev - 1);
                      } else {
                        setCalendarMonth(prev => prev - 1);
                      }
                    }}
                    className="p-1 hover:bg-[var(--bg-card)] rounded text-[var(--text-secondary)] hover:text-white cursor-pointer"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                  <span className="text-xs font-bold text-[var(--text-primary)]">
                    {new Date(calendarYear, calendarMonth).toLocaleString('default', { month: 'long', year: 'numeric' })}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      if (calendarMonth === 11) {
                        setCalendarMonth(0);
                        setCalendarYear(prev => prev + 1);
                      } else {
                        setCalendarMonth(prev => prev + 1);
                      }
                    }}
                    className="p-1 hover:bg-[var(--bg-card)] rounded text-[var(--text-secondary)] hover:text-white cursor-pointer"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-bold text-[var(--text-muted)] uppercase">
                  {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map(d => (
                    <div key={d}>{d}</div>
                  ))}
                </div>

                <div className="grid grid-cols-7 gap-1">
                  {(() => {
                    const daysInMonth = new Date(calendarYear, calendarMonth + 1, 0).getDate();
                    const firstDay = new Date(calendarYear, calendarMonth, 1).getDay();
                    const cells = [];
                    for (let i = 0; i < firstDay; i++) {
                      cells.push(<div key={`pad-${i}`} className="w-7 h-7" />);
                    }
                    for (let day = 1; day <= daysInMonth; day++) {
                      const dateStr = `${calendarYear}-${String(calendarMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                      const isSelected = customPicker.value === dateStr;
                      cells.push(
                        <button
                          key={`day-${day}`}
                          type="button"
                          onClick={() => {
                            customPicker.onChange(dateStr);
                            setCustomPicker(prev => ({ ...prev, isOpen: false }));
                          }}
                          className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-semibold cursor-pointer transition-all hover:bg-[var(--bg-card)] ${
                            isSelected 
                              ? 'bg-[#4F7D32] text-white font-bold hover:bg-[#436A2B]' 
                              : 'text-slate-350 hover:text-white'
                          }`}
                        >
                          {day}
                        </button>
                      );
                    }
                    return cells;
                  })()}
                </div>
                
                <div className="flex justify-between items-center pt-2 border-t border-[var(--border-color)]">
                  <button
                    type="button"
                    onClick={() => {
                      const today = new Date();
                      const dateStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
                      customPicker.onChange(dateStr);
                      setCustomPicker(prev => ({ ...prev, isOpen: false }));
                    }}
                    className="text-[10px] text-[#4F7D32] hover:text-[#436A2B] font-bold cursor-pointer"
                  >
                    Today
                  </button>
                  <button
                    type="button"
                    onClick={() => setCustomPicker(prev => ({ ...prev, isOpen: false }))}
                    className="text-[10px] text-[var(--text-secondary)] hover:text-slate-350 cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              </div>
            ) : (
              // Time Picker UI
              <div className="space-y-3">
                <div className="text-xs font-bold text-[var(--text-primary)] pb-2 border-b border-[var(--border-color)] text-center uppercase tracking-wider">
                  Select Time
                </div>

                <div className="flex gap-4 justify-center py-2">
                  <div className="flex flex-col items-center">
                    <span className="text-[9px] text-[var(--text-muted)] uppercase tracking-wider font-bold mb-1">Hour</span>
                    <div className="h-32 overflow-y-auto w-14 bg-slate-955 border border-[var(--border-color)] rounded-lg py-1 scrollbar-thin">
                      {Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0')).map(h => (
                        <button
                          key={h}
                          type="button"
                          onClick={() => setSelectedHour(h)}
                          className={`w-full text-center py-0.5 text-xs cursor-pointer hover:bg-[var(--bg-card)] ${
                            selectedHour === h ? 'text-[#4F7D32] font-bold bg-[var(--bg-card)]' : 'text-slate-350 hover:text-white'
                          }`}
                        >
                          {h}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-col items-center">
                    <span className="text-[9px] text-[var(--text-muted)] uppercase tracking-wider font-bold mb-1">Minute</span>
                    <div className="h-32 overflow-y-auto w-14 bg-slate-955 border border-[var(--border-color)] rounded-lg py-1 scrollbar-thin">
                      {Array.from({ length: 12 }, (_, i) => String(i * 5).padStart(2, '0')).map(m => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setSelectedMinute(m)}
                          className={`w-full text-center py-0.5 text-xs cursor-pointer hover:bg-[var(--bg-card)] ${
                            selectedMinute === m ? 'text-[#4F7D32] font-bold bg-[var(--bg-card)]' : 'text-slate-350 hover:text-white'
                          }`}
                        >
                          {m}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2 border-t border-[var(--border-color)]">
                  <button
                    type="button"
                    onClick={() => setCustomPicker(prev => ({ ...prev, isOpen: false }))}
                    className="px-2.5 py-1 bg-[var(--bg-card)] hover:bg-slate-750 text-[var(--text-secondary)] hover:text-[var(--text-primary)] rounded text-[10px] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      customPicker.onChange(`${selectedHour}:${selectedMinute}`);
                      setCustomPicker(prev => ({ ...prev, isOpen: false }));
                    }}
                    className="px-3 py-1 bg-[#4F7D32] hover:bg-[#436A2B] text-white font-bold rounded text-[10px] cursor-pointer"
                  >
                    Confirm
                  </button>
                </div>
              </div>
            )}
          </div>
        </>
      )}
      {/* Custom Alert Modal */}
      {portalNode && customAlert.isOpen && createPortal(
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/70 backdrop-blur-sm px-4">
          <div className="bg-[var(--bg-card)] border border-[var(--border-color)] rounded-xl p-5 shadow-2xl max-w-sm w-full space-y-4 text-center animate-fade-in-up">
            <div className="flex justify-center">
              {customAlert.type === 'success' ? (
                <div className="w-12 h-12 rounded-full bg-[#4F7D32]/10 flex items-center justify-center text-[#4F7D32]">
                  <CheckCircle className="w-6 h-6" />
                </div>
              ) : customAlert.type === 'error' ? (
                <div className="w-12 h-12 rounded-full bg-red-500/10 flex items-center justify-center text-red-400">
                  <X className="w-6 h-6" />
                </div>
              ) : (
                <div className="w-12 h-12 rounded-full bg-[#4F7D32]/10 flex items-center justify-center text-[#4F7D32]">
                  <Info className="w-6 h-6" />
                </div>
              )}
            </div>
            
            <div className="space-y-1">
              <h4 className="text-sm font-bold text-white uppercase tracking-wider">
                {customAlert.type === 'success' ? 'Success' : customAlert.type === 'error' ? 'Error' : 'Notification'}
              </h4>
              <p className="text-xs text-[var(--text-primary)] leading-relaxed font-medium pt-1">
                {customAlert.message}
              </p>
            </div>

            <div className="pt-2">
              <button
                type="button"
                onClick={() => setCustomAlert(prev => ({ ...prev, isOpen: false }))}
                className={`w-full py-2 rounded-lg font-bold text-xs cursor-pointer shadow-md transition-all ${
                  customAlert.type === 'success'
                    ? 'bg-[#4F7D32] hover:bg-[#436A2B] text-white shadow-[#4F7D32]/10'
                    : customAlert.type === 'error'
                    ? 'bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-white shadow-rose-500/10'
                    : 'bg-[#4F7D32] hover:bg-[#436A2B] text-white shadow-[#4F7D32]/10'
                }`}
              >
                Dismiss
              </button>
            </div>
          </div>
        </div>,
        portalNode
      )}

      {/* Custom Confirm Modal */}
      {portalNode && customConfirm.isOpen && createPortal(
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/70 backdrop-blur-sm px-4">
          <div className="bg-[var(--bg-card)] border border-[var(--border-color)] rounded-xl p-5 shadow-2xl max-w-sm w-full space-y-4 text-center animate-fade-in-up">
            <div className="flex justify-center">
              <div className="w-12 h-12 rounded-full bg-red-500/10 flex items-center justify-center text-red-400">
                <Info className="w-6 h-6" />
              </div>
            </div>
            
            <div className="space-y-1">
              <h4 className="text-sm font-bold text-white uppercase tracking-wider">Confirm Action</h4>
              <p className="text-xs text-[var(--text-primary)] leading-relaxed font-medium pt-1">
                {customConfirm.message}
              </p>
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setCustomConfirm(prev => ({ ...prev, isOpen: false }))}
                className="w-1/2 py-2 bg-[var(--bg-card)] hover:bg-slate-750 text-[var(--text-secondary)] hover:text-[var(--text-primary)] rounded-lg text-xs font-bold transition-all cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  customConfirm.onConfirm();
                  setCustomConfirm(prev => ({ ...prev, isOpen: false }));
                }}
                className="w-1/2 py-2 bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white rounded-lg text-xs font-bold transition-all cursor-pointer shadow-md shadow-red-500/10"
              >
                Confirm
              </button>
            </div>
          </div>
        </div>,
        portalNode
      )}
      {/* WebRTC Camera Modal */}
      {portalNode && cameraModal.isOpen && createPortal(
        <div className="fixed inset-0 z-[9999] flex items-stretch sm:items-center justify-center bg-black sm:bg-black/85 p-0 sm:px-4 sm:backdrop-blur-sm overflow-hidden">
          <div className="bg-black sm:bg-[var(--bg-card)] border-0 sm:border sm:border-[var(--border-color)] rounded-none sm:rounded-xl p-0 sm:p-5 shadow-none sm:shadow-2xl w-full h-[100dvh] sm:h-auto sm:max-w-md flex flex-col sm:block justify-between sm:space-y-4 text-center text-white animate-fade-in-up relative">
            <div className="flex justify-between items-center px-4 py-3 sm:px-0 sm:py-0 sm:pb-2 border-b border-white/10 sm:border-[var(--border-color)] bg-black/80 sm:bg-transparent z-10 shrink-0">
              <button
                type="button"
                onClick={() => setCameraModal(prev => ({ ...prev, isOpen: false }))}
                aria-label="Back"
                className="sm:hidden p-2 -ml-1 rounded-full bg-white/10 text-white active:scale-95 transition-all cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <span className="text-xs font-bold uppercase tracking-wider !text-white sm:!text-[var(--text-primary)]">Capture Proof Photo</span>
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
              {capturedPhoto && (
                <img 
                  src={capturedPhoto} 
                  alt="Captured Preview" 
                  className="w-full h-full object-contain"
                />
              )}
              <video 
                ref={videoRef}
                autoPlay 
                playsInline 
                className={capturedPhoto ? 'hidden' : 'w-full h-full object-cover'}
              />
            </div>

            <div className="relative flex gap-3 justify-center items-center px-4 py-5 sm:p-0 sm:pt-2 bg-black/85 sm:bg-transparent border-t border-white/10 sm:border-0 shrink-0">
              {capturedPhoto ? (
                <>
                  <button
                    type="button"
                    onClick={retakePhoto}
                    className="w-1/2 py-2.5 sm:py-2 bg-slate-200 hover:bg-slate-300 dark:bg-white/15 dark:hover:bg-white/25 !text-slate-900 dark:!text-white border border-slate-300 dark:border-white/20 rounded-xl sm:rounded-lg text-xs font-bold transition-all cursor-pointer"
                  >
                    Retake
                  </button>
                  <button
                    type="button"
                    onClick={confirmPhoto}
                    className="w-1/2 py-2.5 sm:py-2 bg-[#6FAF4F] hover:bg-[#5ea140] !text-white rounded-xl sm:rounded-lg text-xs font-bold transition-all cursor-pointer shadow-md shadow-[#6FAF4F]/20"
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
                    className="hidden sm:flex w-2/3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition-all cursor-pointer shadow-md shadow-emerald-500/10 items-center justify-center gap-1.5"
                  >
                    <Camera className="w-4 h-4" />
                    <span>Capture Photo</span>
                  </button>
                </>
              )}
            </div>
          </div>
        </div>,
        portalNode
      )}

      {/* Bulk Assign Operations Member Modal */}
      {portalNode && showAssignModal && createPortal(
        <div className="fixed inset-0 z-[999] flex items-center justify-center bg-black/60 backdrop-blur-sm px-4">
          <div className="w-full max-w-md bg-[var(--bg-card)] border border-[var(--border-color)] rounded-xl shadow-2xl overflow-hidden p-6 animate-fade-in-up space-y-4">
            <div className="flex justify-between items-center pb-3 border-b border-[var(--border-color)]">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">Assign Operations Member</h3>
              <button onClick={() => { setShowAssignModal(false); setAssignTargetUserId(''); }} className="text-[var(--text-secondary)] hover:text-white cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-[var(--text-primary)]">
              Assign <strong className="text-white">{selectedOrderIds.length}</strong> selected order{selectedOrderIds.length > 1 ? 's' : ''} to an operations member in your reporting hierarchy.
            </p>

            <div className="space-y-1.5">
              <label className="block text-[10px] font-bold text-[var(--text-secondary)] uppercase tracking-wider">Select Team Member</label>
              <CustomDropdown
                options={[
                  { value: '', label: '-- Choose Team Member --' },
                  ...eligibleAssignees.map((emp) => ({
                    value: String(emp.id),
                    label: `${emp.name} ${emp.designation?.name ? `(${emp.designation.name})` : ''} ${emp.id === user?.id ? '(You)' : ''}`
                  }))
                ]}
                value={assignTargetUserId}
                onChange={(val) => setAssignTargetUserId(val)}
                className="w-full"
              />
            </div>

            <div className="flex justify-end gap-3 pt-3 border-t border-[var(--border-color)]">
              <button
                type="button"
                onClick={() => { setShowAssignModal(false); setAssignTargetUserId(''); }}
                className="px-4 py-2 bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-secondary)] rounded-lg text-xs font-bold hover:text-white transition-all cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleBulkAssign}
                disabled={!assignTargetUserId || assignLoading}
                className="px-4 py-2 bg-[#4F7D32] hover:bg-[#436A2B] text-white rounded-lg text-xs font-bold transition-all cursor-pointer disabled:opacity-50 flex items-center gap-1.5 shadow-md shadow-[#4F7D32]/20"
              >
                {assignLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Users className="w-3.5 h-3.5" />}
                <span>Confirm Assignment</span>
              </button>
            </div>
          </div>
        </div>,
        portalNode
      )}

    </div>
  );
}
