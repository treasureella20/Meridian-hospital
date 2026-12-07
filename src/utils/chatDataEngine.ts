import type { FilterState, ForecastMetric, HospitalDatasets } from '../types/hospital';
import { computeHospitalAnalytics } from './analytics';
import { generateOperationalForecast } from './forecasting';

export function buildChatDataContext(
  datasets: HospitalDatasets,
  activeFilters: FilterState,
  userQuestion: string
): Record<string, unknown> {
  // Full-hospital baseline across all records so user questions about any department or month are always answerable
  const fullFilters: FilterState = {
    department: 'All',
    startDate: datasets.quality.dateMin,
    endDate: datasets.quality.dateMax,
  };

  const fullAnalytics = computeHospitalAnalytics(datasets, fullFilters);
  const filteredAnalytics = computeHospitalAnalytics(datasets, activeFilters);

  // Detect if user mentioned a specific department or forecast horizon
  const lowerQ = userQuestion.toLowerCase();
  const mentionedDept =
    datasets.quality.departments.find((d) => lowerQ.includes(d.toLowerCase())) ||
    activeFilters.department;

  const horizonMatch = lowerQ.match(/(\d+)\s*(day|days|week|weeks)/);
  let requestedHorizon = 14;
  if (horizonMatch) {
    const num = Number(horizonMatch[1]);
    const unit = horizonMatch[2];
    requestedHorizon = Math.max(7, Math.min(30, unit.startsWith('week') ? num * 7 : num));
  }

  const forecastMetrics: ForecastMetric[] = ['admissions', 'occupancy', 'staffing'];
  const forecastsForTarget = Object.fromEntries(
    forecastMetrics.map((m) => {
      const res = generateOperationalForecast(
        datasets.dailyOperations,
        datasets.departmentCapacity,
        mentionedDept,
        m,
        requestedHorizon
      );
      return [
        m,
        {
          department: res.department,
          horizonDays: res.horizonDays,
          unit: res.unit,
          recent14DayActualAvg: res.avgHistorical,
          projectedAvg: res.avgProjected,
          peakProjected: res.peakProjected,
          peakDate: res.peakDate,
          deltaPctVsRecent: res.deltaPct,
          confidenceMargin95: res.confidenceMargin,
          method: res.methodSummary,
          next7DayPoints: res.series
            .filter((p) => p.isForecast)
            .slice(0, 7)
            .map((p) => ({
              date: p.date,
              predicted: p.predicted,
              range95: [p.lowerBound, p.upperBound],
            })),
        },
      ];
    })
  );

  // Hourly arrival summary from full patient admissions
  const hourlyBuckets = Array.from({ length: 24 }, (_, hour) => {
    const rows = datasets.admissions.filter((a) => a.arrivalHour === hour);
    const waits = rows.map((r) => r.waitTimeMinutes).filter((w): w is number => w !== null);
    return {
      hour: `${String(hour).padStart(2, '0')}:00`,
      admissionsCount: rows.length,
      avgWaitMinutes:
        waits.length > 0 ? Number((waits.reduce((a, b) => a + b, 0) / waits.length).toFixed(1)) : 0,
    };
  });

  // Top 8 understaffed shift alerts
  const topUnderstaffed = fullAnalytics.understaffedAlerts.slice(0, 8).map((a) => ({
    date: a.date,
    day: a.dayOfWeek,
    department: a.department,
    staffOnDuty: a.staffOnDuty,
    targetStaff: a.targetStaff,
    ratio: a.ratio,
    avgWait: a.avgWait,
    bedOccupancy: a.bedOccupancy,
  }));

  return {
    datasetScope: {
      patientAdmissionsCount: datasets.quality.admissionsRows,
      dailyDepartmentLogCount: datasets.quality.dailyOpsRows,
      staffRosterCount: datasets.quality.staffRosterRows,
      departmentCapacityRows: datasets.quality.capacityRows,
      dateRange: {
        start: datasets.quality.dateMin,
        end: datasets.quality.dateMax,
      },
      departmentsAvailable: datasets.quality.departments,
      loadedFileNames: datasets.quality.loadedSources,
      activeDashboardFilters: activeFilters,
    },
    activeFilteredViewSummary: {
      filters: activeFilters,
      patientRecordsInFilter: filteredAnalytics.kpis.patientRecordCount,
      dailyLogRowsInFilter: filteredAnalytics.filteredDailyOps.length,
      kpis: filteredAnalytics.kpis,
    },
    hospitalWide2025Summary: {
      kpis: fullAnalytics.kpis,
      weekdayVsWeekend: fullAnalytics.weekdayVsWeekend,
      departmentBreakdown: fullAnalytics.departmentStats,
      monthlyTrends: fullAnalytics.monthlySeries,
      topDiagnoses: fullAnalytics.diagnosisBreakdown,
      insuranceMix: fullAnalytics.insuranceBreakdown,
      staffRoleMix: fullAnalytics.staffRoleBreakdown,
      hourlyArrivalWaitProfile: hourlyBuckets,
      topUnderstaffedAlerts: topUnderstaffed,
      dataQualityAnomalies: datasets.quality.anomalies,
    },
    forecastModelsReady: {
      targetDepartment: mentionedDept,
      horizonDays: requestedHorizon,
      forecasts: forecastsForTarget,
    },
  };
}
