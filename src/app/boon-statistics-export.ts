export interface BoonStatisticsMetric {
  logs: number;
  uptime: number | null;
}

export interface BoonStatisticsPlayer {
  account: string;
  quicknessDps: BoonStatisticsMetric;
  quicknessHeal: BoonStatisticsMetric;
  alacrityDps: BoonStatisticsMetric;
  alacrityHeal: BoonStatisticsMetric;
}

export interface BoonStatisticsExport {
  schemaVersion: 1;
  exportedAt: string;
  players: BoonStatisticsPlayer[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isMetric(value: unknown): value is BoonStatisticsMetric {
  if (!isRecord(value) || typeof value.logs !== "number" || !Number.isSafeInteger(value.logs) || value.logs < 0) return false;
  const uptime = value.uptime;
  return uptime === null || (typeof uptime === "number" && Number.isFinite(uptime) && uptime >= 0 && uptime <= 1 && value.logs > 0);
}

export function isBoonStatisticsExport(value: unknown): value is BoonStatisticsExport {
  if (!isRecord(value) || value.schemaVersion !== 1 || typeof value.exportedAt !== "string" || !Array.isArray(value.players)) return false;
  const date = new Date(value.exportedAt);
  if (!Number.isFinite(date.getTime()) || date.toISOString() !== value.exportedAt) return false;

  const accounts = new Set<string>();
  for (const player of value.players) {
    if (
      !isRecord(player) ||
      typeof player.account !== "string" ||
      player.account.length === 0 ||
      player.account.length > 128 ||
      player.account.includes("\0") ||
      accounts.has(player.account) ||
      !isMetric(player.quicknessDps) ||
      !isMetric(player.quicknessHeal) ||
      !isMetric(player.alacrityDps) ||
      !isMetric(player.alacrityHeal)
    )
      return false;
    accounts.add(player.account);
  }
  return true;
}
