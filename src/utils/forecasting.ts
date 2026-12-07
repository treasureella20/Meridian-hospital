import type {
  DailyOpRecord,
  DepartmentCapacityRecord,
  ForecastMetric,
  ForecastPoint,
  ForecastResult,
} from '../types/hospital';

function addDays(dateStr: string, days: number): string {
  const d = new Date(`${dateStr}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function formatShortDate(dateStr: string): string {
  const d = new Date(`${dateStr}T00:00:00Z`);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
}

interface DailyAgg {
  date: string;
  dow: number;
  admissions: number;
  occupancy: number;
  patientsHandled: number;
  actualStaff: number;
  recommendedStaff: number;
}

export function generateOperationalForecast(
  dailyOps: DailyOpRecord[],
  capacities: DepartmentCapacityRecord[],
  department: string,
  metric: ForecastMetric,
  horizonDays: number
): ForecastResult {
  const clampedHorizon = Math.max(7, Math.min(30, Math.round(horizonDays || 14)));
  const filteredOps =
    department === 'All' ? dailyOps : dailyOps.filter((d) => d.department === department);

  const relevantCaps =
    department === 'All' ? capacities : capacities.filter((c) => c.department === department);
  const targetFloorStaff = relevantCaps.reduce((sum, c) => sum + c.targetTotalStaff, 0);

  // Aggregate by date
  const byDate = new Map<string, DailyOpRecord[]>();
  for (const row of filteredOps) {
    const list = byDate.get(row.date);
    if (list) list.push(row);
    else byDate.set(row.date, [row]);
  }

  const sortedDates = Array.from(byDate.keys()).sort();
  if (sortedDates.length === 0) {
    return {
      metric,
      horizonDays: clampedHorizon,
      department,
      unit: metric === 'occupancy' ? '%' : metric === 'staffing' ? 'staff' : 'patients/day',
      series: [],
      avgHistorical: 0,
      avgProjected: 0,
      peakProjected: 0,
      peakDate: '',
      deltaPct: 0,
      confidenceMargin: 0,
      methodSummary: 'Insufficient historical observations for the active filter.',
    };
  }

  // Build daily aggregated series
  const dailySeries: DailyAgg[] = sortedDates.map((date) => {
    const rows = byDate.get(date)!;
    const admissions = rows.reduce((s, r) => s + r.patientsAdmitted, 0);
    const totalBeds = rows.reduce((s, r) => s + r.bedsAvailable, 0);
    const totalOccBeds = rows.reduce((s, r) => s + r.bedsOccupied, 0);
    const occupancy =
      totalBeds > 0
        ? (totalOccBeds / totalBeds) * 100
        : rows.reduce((s, r) => s + r.bedOccupancyRate, 0) / rows.length;
    const patientsHandled = rows.reduce((s, r) => s + r.patientsHandledTotal, 0);
    const actualStaff = rows.reduce((s, r) => s + r.totalStaffOnDuty, 0);
    // Safe staffing benchmark: 0.72 patients/staff or 90% of target roster floor, whichever provides safer coverage
    const demandBasedStaff = Math.ceil(patientsHandled / 0.72);
    const recommendedStaff = Math.max(demandBasedStaff, Math.round(targetFloorStaff * 0.88));
    const dow = new Date(`${date}T00:00:00Z`).getUTCDay();
    return { date, dow, admissions, occupancy, patientsHandled, actualStaff, recommendedStaff };
  });

  // Use trailing 90 days for trend & seasonality fit so recent operational shifts carry realistic weight
  const trainWindow = dailySeries.slice(-90);
  const values = trainWindow.map((d) =>
    metric === 'admissions'
      ? d.admissions
      : metric === 'occupancy'
      ? d.occupancy
      : d.recommendedStaff
  );

  // Weighted OLS linear regression (recency weight 0.5 -> 1.5)
  const n = values.length;
  let sumW = 0;
  let sumWX = 0;
  let sumWY = 0;
  let sumWXX = 0;
  let sumWXY = 0;

  for (let i = 0; i < n; i++) {
    const w = 0.5 + (i / Math.max(1, n - 1));
    sumW += w;
    sumWX += w * i;
    sumWY += w * values[i];
    sumWXX += w * i * i;
    sumWXY += w * i * values[i];
  }

  const denom = sumW * sumWXX - sumWX * sumWX;
  const slope = denom !== 0 ? (sumW * sumWXY - sumWX * sumWY) / denom : 0;
  const intercept = (sumWY - slope * sumWX) / sumW;

  // Compute day-of-week seasonal additive/multiplicative offsets
  const dowResiduals: number[][] = [[], [], [], [], [], [], []];
  for (let i = 0; i < n; i++) {
    const trendVal = intercept + slope * i;
    dowResiduals[trainWindow[i].dow].push(values[i] - trendVal);
  }
  const dowOffset = dowResiduals.map((arr) =>
    arr.length > 0 ? arr.reduce((a, b) => a + b, 0) / arr.length : 0
  );

  // Residual std dev after removing trend + DOW seasonality
  const finalResiduals: number[] = [];
  for (let i = 0; i < n; i++) {
    const fitted = intercept + slope * i + dowOffset[trainWindow[i].dow];
    finalResiduals.push(values[i] - fitted);
  }
  const variance =
    finalResiduals.reduce((acc, r) => acc + r * r, 0) / Math.max(1, finalResiduals.length - 2);
  const sigma = Math.sqrt(variance);

  // Display trailing 28 actual days + projected N days
  const historyDisplay = dailySeries.slice(-28);
  const series: ForecastPoint[] = historyDisplay.map((d) => {
    const actualVal =
      metric === 'admissions'
        ? Math.round(d.admissions)
        : metric === 'occupancy'
        ? Number(d.occupancy.toFixed(1))
        : Math.round(d.recommendedStaff);
    return {
      date: d.date,
      label: formatShortDate(d.date),
      actual: actualVal,
      predicted: null,
      lowerBound: null,
      upperBound: null,
      isForecast: false,
    };
  });

  // Bridge final actual point into the forecast line so the chart connects seamlessly
  const lastActual = series[series.length - 1];
  if (lastActual && lastActual.actual !== null) {
    lastActual.predicted = lastActual.actual;
    lastActual.lowerBound = lastActual.actual;
    lastActual.upperBound = lastActual.actual;
  }

  const lastDate = dailySeries[dailySeries.length - 1].date;
  const projectedValues: { date: string; val: number; margin: number }[] = [];

  const clampMetric = (v: number) => {
    if (metric === 'occupancy') return Number(Math.max(10, Math.min(100, v)).toFixed(1));
    if (metric === 'staffing') return Math.max(4, Math.round(v));
    return Math.max(1, Math.round(v));
  };

  for (let h = 1; h <= clampedHorizon; h++) {
    const nextDate = addDays(lastDate, h);
    const dow = new Date(`${nextDate}T00:00:00Z`).getUTCDay();
    const rawPred = intercept + slope * (n - 1 + h) + dowOffset[dow];
    const horizonExpand = Math.sqrt(1 + h / 21);
    const margin = 1.96 * sigma * horizonExpand;

    const predicted = clampMetric(rawPred);
    const lowerBound = clampMetric(rawPred - margin);
    const upperBound = clampMetric(rawPred + margin);

    projectedValues.push({ date: nextDate, val: predicted, margin });
    series.push({
      date: nextDate,
      label: formatShortDate(nextDate),
      actual: null,
      predicted,
      lowerBound,
      upperBound,
      isForecast: true,
    });
  }

  const recent14 = historyDisplay.slice(-14);
  const avgHistorical =
    recent14.reduce((s, d) => s + (metric === 'admissions' ? d.admissions : metric === 'occupancy' ? d.occupancy : d.recommendedStaff), 0) /
    Math.max(1, recent14.length);
  const avgProjected =
    projectedValues.reduce((s, p) => s + p.val, 0) / Math.max(1, projectedValues.length);
  const peakEntry = projectedValues.reduce(
    (best, cur) => (cur.val > best.val ? cur : best),
    projectedValues[0]
  );
  const avgMargin =
    projectedValues.reduce((s, p) => s + p.margin, 0) / Math.max(1, projectedValues.length);
  const deltaPct = avgHistorical > 0 ? ((avgProjected - avgHistorical) / avgHistorical) * 100 : 0;

  return {
    metric,
    horizonDays: clampedHorizon,
    department,
    unit: metric === 'occupancy' ? '%' : metric === 'staffing' ? 'staff/day' : 'admissions/day',
    series,
    avgHistorical: Number(avgHistorical.toFixed(1)),
    avgProjected: Number(avgProjected.toFixed(1)),
    peakProjected: peakEntry.val,
    peakDate: peakEntry.date,
    deltaPct: Number(deltaPct.toFixed(1)),
    confidenceMargin: Number(avgMargin.toFixed(1)),
    methodSummary: `Recency-weighted OLS regression + 7-day seasonal index fitted on trailing ${n} days (±95% confidence band).`,
  };
}
