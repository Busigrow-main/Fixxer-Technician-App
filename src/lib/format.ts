import type { Job, JobDetail } from './api/types';

/** ₹ currency formatting for INR amounts. */
export function inr(amount?: number | null): string {
  const value = Number.isFinite(amount) ? Number(amount) : 0;
  return `₹${value.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
}

export function customerName(job: Job | JobDetail): string {
  const detail = job as JobDetail;
  return (
    detail.customer?.fullName ||
    job.userId?.fullName ||
    detail.customer?.name ||
    'Customer'
  );
}

export function serviceName(job: Job | JobDetail): string {
  return job.serviceId?.name || (job as JobDetail).problem || job.description || 'Service Job';
}

export function jobAddress(job: Job | JobDetail): string {
  const addr = (job as JobDetail).address ?? job.addressData;
  if (!addr) return 'Address unavailable';
  return [addr.text || addr.line1, addr.city, addr.zip].filter(Boolean).join(', ') || 'Address on file';
}

export function formatTime(value?: string): string {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
}

export function formatDate(value?: string | Date): string {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleDateString('en-IN', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });
}

/** The next status action for the job workflow, or null when complete. */
export function nextJobAction(status?: string): { next: string; label: string } | null {
  switch (status) {
    case 'ASSIGNED':
      return { next: 'EN_ROUTE', label: 'Start Travel' };
    case 'EN_ROUTE':
      return { next: 'IN_PROGRESS', label: 'Start Job' };
    case 'IN_PROGRESS':
      return { next: 'COMPLETED', label: 'Mark Work Complete' };
    default:
      return null;
  }
}
