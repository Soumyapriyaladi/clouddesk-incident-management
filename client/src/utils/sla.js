export const SLA_HOURS = {
  Critical: 4,
  High: 8,
  Medium: 24,
  Low: 72
};

export function formatDuration(ms) {
  const absMs = Math.abs(ms);
  const totalMinutes = Math.floor(absMs / 60000);
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const minutes = totalMinutes % 60;

  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${Math.max(1, minutes)}m`;
}

export function getSlaLabel(sla) {
  if (!sla) return 'N/A';

  if (sla.isCompleted) {
    return sla.isBreached
      ? `Breached by ${formatDuration(sla.remainingMs)}`
      : `Met (${formatDuration(sla.elapsedMs)})`;
  }

  if (sla.status === 'Breached') {
    return `Overdue ${formatDuration(sla.remainingMs)}`;
  }

  return `${formatDuration(sla.remainingMs)} left`;
}

export function getSlaBadgeClass(status) {
  switch (status) {
    case 'Met':
    case 'On Track':
      return 'sla-on-track';
    case 'At Risk':
      return 'sla-at-risk';
    case 'Breached':
      return 'sla-breached';
    default:
      return 'sla-neutral';
  }
}

export function getSlaTargetText(priority) {
  const hours = SLA_HOURS[priority] ?? SLA_HOURS.Medium;
  if (hours >= 24 && hours % 24 === 0) {
    const days = hours / 24;
    return `${days} day${days > 1 ? 's' : ''} (${hours}h)`;
  }
  return `${hours} hours`;
}
