import React from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  ArrowDownCircle,
  CheckCircle2,
  CircleDot,
  Clock3,
  Droplets,
  GraduationCap,
  HeartHandshake,
  Lightbulb,
  MinusCircle,
  Route,
  SearchCheck,
  Trash2,
} from 'lucide-react';
import { ReportCategory, ReportPriority, ReportStatus } from '../types/civic';
import { CATEGORY_LABELS, PRIORITY_LABELS, STATUS_LABELS } from '../data/constants';

export function StatusText({ status }: { status: ReportStatus }) {
  const config: Record<ReportStatus, { icon: React.ReactNode; textClass: string }> = {
    open: {
      icon: <CircleDot className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
      textClass: 'text-cyan-300',
    },
    verifying: {
      icon: <SearchCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
      textClass: 'text-amber-300',
    },
    in_progress: {
      icon: <Clock3 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
      textClass: 'text-sky-300',
    },
    closed: {
      icon: <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
      textClass: 'text-emerald-400',
    },
  };

  const current = config[status];
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap ${current.textClass}`}>
      {current.icon}
      <span>{STATUS_LABELS[status]}</span>
    </span>
  );
}

export function PriorityText({ priority }: { priority: ReportPriority }) {
  const config: Record<ReportPriority, { icon: React.ReactNode; textClass: string }> = {
    critical: {
      icon: <AlertOctagon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
      textClass: 'text-red-400',
    },
    high: {
      icon: <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
      textClass: 'text-amber-300',
    },
    medium: {
      icon: <MinusCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
      textClass: 'text-cyan-300',
    },
    low: {
      icon: <ArrowDownCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
      textClass: 'text-slate-400',
    },
  };

  const current = config[priority];
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap ${current.textClass}`}>
      {current.icon}
      <span>{PRIORITY_LABELS[priority]}</span>
    </span>
  );
}

export function CategoryText({ category }: { category: ReportCategory }) {
  const icons: Record<ReportCategory, React.ReactNode> = {
    water: <Droplets className="h-3.5 w-3.5 text-cyan-400 shrink-0" aria-hidden="true" />,
    lighting: <Lightbulb className="h-3.5 w-3.5 text-amber-300 shrink-0" aria-hidden="true" />,
    waste: <Trash2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" aria-hidden="true" />,
    education: <GraduationCap className="h-3.5 w-3.5 text-sky-300 shrink-0" aria-hidden="true" />,
    infrastructure: <Route className="h-3.5 w-3.5 text-slate-300 shrink-0" aria-hidden="true" />,
    social_support: <HeartHandshake className="h-3.5 w-3.5 text-teal-300 shrink-0" aria-hidden="true" />,
  };

  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-slate-300 whitespace-nowrap">
      {icons[category]}
      <span>{CATEGORY_LABELS[category]}</span>
    </span>
  );
}
