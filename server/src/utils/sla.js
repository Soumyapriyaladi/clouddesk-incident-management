// SLA target durations (in hours) by incident priority
const SLA_HOURS = {
  Critical: 4,
  High: 8,
  Medium: 24,
  Low: 72
};

const HOUR_MS = 60 * 60 * 1000;

/**
 * Compute real-time SLA metrics for an incident without mutating DB schema.
 * Works identically for both existing and newly created documents.
 */
function computeSLA(incident, now = new Date()) {
  const createdAt = incident?.createdAt ? new Date(incident.createdAt) : now;
  const targetHours = SLA_HOURS[incident?.priority] ?? SLA_HOURS.Medium;
  const targetMs = targetHours * HOUR_MS;
  const dueAt = new Date(createdAt.getTime() + targetMs);

  const isCompleted =
    incident?.status === 'Resolved' || incident?.status === 'Closed';

  if (isCompleted) {
    const completedAtRaw = incident.resolvedAt || incident.closedAt || incident.updatedAt;
    const completedAt = completedAtRaw ? new Date(completedAtRaw) : now;
    const elapsedMs = Math.max(0, completedAt.getTime() - createdAt.getTime());
    const met = completedAt.getTime() <= dueAt.getTime();

    return {
      targetHours,
      dueAt: dueAt.toISOString(),
      status: met ? 'Met' : 'Breached',
      isBreached: !met,
      isCompleted: true,
      elapsedMs,
      remainingMs: dueAt.getTime() - completedAt.getTime()
    };
  }

  const remainingMs = dueAt.getTime() - now.getTime();
  const elapsedMs = Math.max(0, now.getTime() - createdAt.getTime());
  const progressRatio = targetMs > 0 ? elapsedMs / targetMs : 0;

  let status = 'On Track';
  if (remainingMs < 0) {
    status = 'Breached';
  } else if (progressRatio >= 0.75) {
    status = 'At Risk';
  }

  return {
    targetHours,
    dueAt: dueAt.toISOString(),
    status,
    isBreached: remainingMs < 0,
    isCompleted: false,
    elapsedMs,
    remainingMs
  };
}

module.exports = {
  SLA_HOURS,
  computeSLA
};
