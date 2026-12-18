'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';

interface LandingHeaderProps {
  portalLink?: string;
  showButton?: boolean;
}

export default function LandingHeader({ 
  portalLink = '/dashboard', 
  showButton = true 
}: LandingHeaderProps) {
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 8);
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <header 
      className={`sticky top-0 z-50 transition-all duration-300 border-b ${
        isScrolled 
          ? 'border-white/20 shadow-[0_10px_25px_-5px_rgba(0,0,0,0.2),0_8px_10px_-6px_rgba(0,0,0,0.15)]' 
          : 'border-white/15 shadow-none'
      }`}
      style={{ 
        background: 'linear-gradient(110deg, #0e876a 0%, #1a7e8b 26%, #2874af 58%, #c79522 100%)' 
      }}
    >
      <div className="w-full px-4 sm:px-10 lg:px-14 h-14 sm:h-16 flex items-center justify-between gap-2 relative z-10">
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
          <div className="relative w-7 h-7 overflow-hidden rounded-md flex items-center justify-center bg-white p-0.5 shadow-xs shrink-0">
            <Image 
              src="/logo.png" 
              alt="Santori Solar Logo" 
              width={28} 
              height={28} 
              className="object-contain"
              priority
            />
          </div>
          <span className="text-sm font-bold tracking-tight text-white truncate">
            Santori Solar CRM
          </span>
        </div>

        {showButton && (
          <div className="hidden sm:block shrink-0">
            <Link 
              href={portalLink}
              aria-label="Launch CRM Portal"
              className="w-8 h-8 sm:w-auto sm:h-auto sm:px-4 sm:py-2 text-xs font-semibold rounded-full sm:rounded-lg bg-white text-slate-900 hover:bg-slate-100 shadow-xs transition-colors flex items-center justify-center sm:gap-1.5"
            >
              <span className="hidden sm:inline">Launch CRM Portal</span>
              <span className="text-sm sm:text-xs leading-none">→</span>
            </Link>
          </div>
        )}
      </div>

      {/* Subtle fade strip underneath the header on scroll */}
      <div 
        className={`absolute left-0 right-0 top-full h-9 pointer-events-none transition-opacity duration-300 ${
          isScrolled ? 'opacity-100' : 'opacity-0'
        }`}
        style={{
          background: 'linear-gradient(to bottom, rgba(0, 0, 0, 0.15) 0%, rgba(0, 0, 0, 0.05) 50%, transparent 100%)',
        }}
      />
    </header>
  );
}
