'use client';

import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Search, ChevronDown, Check, X, User } from 'lucide-react';

export interface UserOption {
  id: number | string;
  name: string;
  email?: string;
  role?: string;
  department?: string | { name: string };
  designation?: string | { name: string };
  photograph?: string | null;
}

interface UserSelectProps {
  users: UserOption[];
  value: number | string | null | undefined;
  onChange: (value: number | string | null) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  triggerClassName?: string;
}

export default function UserSelect({
  users = [],
  value,
  onChange,
  placeholder = 'Select Team Member...',
  disabled = false,
  className = '',
  triggerClassName = '',
}: UserSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [coords, setCoords] = useState({ top: 0, left: 0, width: 0, openUpwards: false });
  const [mounted, setMounted] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const updateCoords = () => {
    if (containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom;
      const spaceAbove = rect.top;
      const openUpwards = spaceBelow < 280 && spaceAbove > spaceBelow;

      setCoords({
        top: openUpwards ? rect.top - 6 : rect.bottom + 6,
        left: rect.left,
        width: rect.width,
        openUpwards,
      });
    }
  };

  useEffect(() => {
    if (isOpen) {
      updateCoords();
      window.addEventListener('scroll', updateCoords, true);
      window.addEventListener('resize', updateCoords);
    }
    return () => {
      window.removeEventListener('scroll', updateCoords, true);
      window.removeEventListener('resize', updateCoords);
    };
  }, [isOpen]);

  // Find currently selected user
  const selectedUser = users.find((u) => String(u.id) === String(value));

  // Filter users by search
  const filteredUsers = users.filter((u) => {
    const term = search.toLowerCase();
    const desName = typeof u.designation === 'object' ? u.designation?.name : u.designation;
    const deptName = typeof u.department === 'object' ? u.department?.name : u.department;
    return (
      u.name.toLowerCase().includes(term) ||
      (u.email && u.email.toLowerCase().includes(term)) ||
      (u.role && u.role.toLowerCase().includes(term)) ||
      (desName && desName.toLowerCase().includes(term)) ||
      (deptName && deptName.toLowerCase().includes(term))
    );
  });

  // Handle click outside to close dropdown
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      const insideTrigger = containerRef.current && containerRef.current.contains(target);
      const insideDropdown = dropdownRef.current && dropdownRef.current.contains(target);

      if (!insideTrigger && !insideDropdown) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  const getDesignationText = (u: UserOption) => {
    let des = '';
    if (typeof u.designation === 'object' && u.designation?.name) des = u.designation.name;
    else if (typeof u.designation === 'string' && u.designation) des = u.designation;
    else if (u.role) des = u.role.replace(/_/g, ' ').toUpperCase();

    let dept = '';
    if (typeof u.department === 'object' && u.department?.name) dept = u.department.name;
    else if (typeof u.department === 'string' && u.department) dept = u.department;

    if (des && dept && !des.toLowerCase().includes(dept.toLowerCase())) {
      return `${dept} • ${des}`;
    }
    return des || dept || 'Staff';
  };

  return (
    <div ref={containerRef} className={`relative w-full ${className}`}>
      {/* Trigger Button */}
      <button
        type="button"
        disabled={disabled}
        onClick={() => setIsOpen(!isOpen)}
        className={`w-full py-2 px-3 rounded-lg border text-left flex items-center justify-between gap-2 transition-all outline-none cursor-pointer text-xs font-semibold ${
          disabled
            ? 'bg-[var(--bg-main)] border-[var(--border-color)] text-[var(--text-muted)] cursor-not-allowed'
            : isOpen
            ? 'bg-[var(--bg-card-solid)] border-slate-700 ring-1 ring-slate-800/40 text-[var(--text-primary)]'
            : 'bg-[var(--bg-card-solid)] hover:bg-[var(--border-color)] border-[var(--border-color)] text-[var(--text-primary)]'
        } ${triggerClassName}`}
      >
        <div className="flex items-center gap-2 min-w-0">
          {selectedUser ? (
            <>
              <div className="w-5 h-5 rounded-full bg-slate-800 border border-slate-700 text-slate-300 font-bold text-[10px] flex items-center justify-center shrink-0 uppercase">
                {selectedUser.name.charAt(0)}
              </div>
              <span className="font-semibold text-slate-900 dark:text-[var(--text-primary)] truncate">{selectedUser.name}</span>
              <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-900 dark:bg-emerald-950/70 dark:text-emerald-300 capitalize font-extrabold tracking-wide truncate hidden sm:inline-block">
                {getDesignationText(selectedUser)}
              </span>
            </>
          ) : (
            <span className="text-[var(--text-muted)] italic font-semibold">{placeholder}</span>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {selectedUser && !disabled && (
            <span
              onClick={(e) => {
                e.stopPropagation();
                onChange(null);
              }}
              className="p-0.5 text-[var(--text-secondary)] hover:text-white hover:bg-[var(--bg-card)] rounded cursor-pointer"
              title="Clear selection"
            >
              <X className="w-3.5 h-3.5" />
            </span>
          )}
          <ChevronDown className={`w-3.5 h-3.5 text-[var(--text-secondary)] transition-transform ${isOpen ? 'rotate-180' : ''}`} />
        </div>
      </button>

      {/* Dropdown Popup via Portal */}
      {mounted && isOpen && createPortal(
        <div
          ref={dropdownRef}
          style={{
            position: 'fixed',
            top: coords.openUpwards ? undefined : `${coords.top}px`,
            bottom: coords.openUpwards ? `${window.innerHeight - coords.top}px` : undefined,
            left: `${coords.left}px`,
            width: `${coords.width}px`,
          }}
          className="z-[99999] bg-white border border-slate-200 rounded-xl shadow-2xl overflow-hidden animate-fade-in"
        >
          {/* Search Header */}
          <div className="p-2 border-b border-slate-200 bg-white relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-4 top-3.5" />
            <input
              type="text"
              autoFocus
              placeholder="Search by name, role..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 focus:border-[#4F7D32] focus:outline-none rounded-lg text-xs text-slate-900 placeholder-slate-400 font-semibold"
            />
          </div>

          {/* User List */}
          <div className="max-h-56 overflow-y-auto p-1 divide-y divide-slate-100 bg-white custom-scrollbar">
            {filteredUsers.length === 0 ? (
              <div className="p-4 text-center text-xs text-slate-400 italic font-semibold">
                No matching team members
              </div>
            ) : (
              filteredUsers.map((u) => {
                const isSelected = String(u.id) === String(value);
                const des = getDesignationText(u);

                return (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => {
                      onChange(u.id);
                      setIsOpen(false);
                      setSearch('');
                    }}
                    className={`w-full p-2 text-left rounded-lg transition-colors flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5 sm:gap-2 cursor-pointer text-xs font-semibold group ${
                      isSelected
                        ? 'bg-[#B8CFB3]/40 text-black font-bold hover:bg-[#B8CFB3]'
                        : 'text-slate-800 hover:bg-[#B8CFB3] hover:text-black'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 min-w-0 w-full sm:w-auto">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-6 h-6 rounded-full bg-slate-100 border border-slate-200 text-slate-700 font-bold text-[10px] flex items-center justify-center shrink-0 uppercase">
                          {u.name.charAt(0)}
                        </div>
                        <div className="min-w-0 font-semibold">
                          <span className={`text-xs font-semibold block truncate ${isSelected ? 'text-black font-bold' : 'text-slate-900 group-hover:text-black'}`}>{u.name}</span>
                          {u.email && <span className="text-[10px] text-slate-500 group-hover:text-slate-700 block truncate font-medium">{u.email}</span>}
                        </div>
                      </div>
                      {isSelected && <Check className="w-3.5 h-3.5 text-black shrink-0 sm:hidden" />}
                    </div>

                    <div className="flex items-center gap-1.5 pl-8 sm:pl-0 sm:shrink-0 min-w-0">
                      <span
                        className="text-[9px] px-1.5 py-0.5 rounded font-semibold font-mono text-white truncate max-w-full"
                        style={{ backgroundColor: '#4F7D32', border: 'none', color: '#ffffff' }}
                      >
                        {des}
                      </span>
                      {isSelected && <Check className="hidden sm:block w-3.5 h-3.5 text-black shrink-0" />}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
