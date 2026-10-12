'use client';

import React, { useState, useEffect } from 'react';
import { Clock, AlertTriangle, CheckCircle } from 'lucide-react';

interface CountdownTimerProps {
  expirationTimestamp: number;
  onExpire?: () => void;
  showIcon?: boolean;
  className?: string;
}

export function CountdownTimer({
  expirationTimestamp,
  onExpire,
  showIcon = true,
  className = '',
}: CountdownTimerProps) {
  const [timeLeft, setTimeLeft] = useState<{
    days: number;
    hours: number;
    minutes: number;
    seconds: number;
    isExpired: boolean;
    totalMs: number;
  }>({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
    isExpired: false,
    totalMs: 0,
  });

  useEffect(() => {
    function calculate() {
      const now = Date.now();
      const diff = expirationTimestamp - now;

      if (diff <= 0) {
        setTimeLeft({
          days: 0,
          hours: 0,
          minutes: 0,
          seconds: 0,
          isExpired: true,
          totalMs: 0,
        });
        onExpire?.();
        return;
      }

      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
      const minutes = Math.floor((diff / 1000 / 60) % 60);
      const seconds = Math.floor((diff / 1000) % 60);

      setTimeLeft({
        days,
        hours,
        minutes,
        seconds,
        isExpired: false,
        totalMs: diff,
      });
    }

    calculate();
    const interval = setInterval(calculate, 1000);
    return () => clearInterval(interval);
  }, [expirationTimestamp, onExpire]);

  if (timeLeft.isExpired) {
    return (
      <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-rose-500/10 text-rose-400 border border-rose-500/20 ${className}`}>
        {showIcon && <AlertTriangle className="w-3 h-3 text-rose-400 shrink-0" />}
        <span>EXPIRED (REFUND ELIGIBLE)</span>
      </span>
    );
  }

  const isUrgent = timeLeft.totalMs < 86400 * 1000; // less than 24h

  const pad = (n: number) => n.toString().padStart(2, '0');

  const formatted = timeLeft.days > 0
    ? `${timeLeft.days}d ${pad(timeLeft.hours)}h ${pad(timeLeft.minutes)}m ${pad(timeLeft.seconds)}s`
    : `${pad(timeLeft.hours)}h ${pad(timeLeft.minutes)}m ${pad(timeLeft.seconds)}s`;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[10px] font-mono font-bold border transition-colors ${
        isUrgent
          ? 'bg-amber-500/10 text-amber-400 border-amber-500/30'
          : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
      } ${className}`}
    >
      {showIcon && <Clock className={`w-3 h-3 shrink-0 ${isUrgent ? 'animate-pulse' : ''}`} />}
      <span>{formatted}</span>
    </span>
  );
}
