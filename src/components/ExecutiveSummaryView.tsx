import {
  Activity,
  AlertTriangle,
  BedDouble,
  Clock,
  DollarSign,
  Download,
  Printer,
  ShieldAlert,
  TrendingUp,
  Users,
} from 'lucide-react';
import type { ComputedAnalytics } from '../utils/analytics';
import type { DashboardTab, DataQualityReport } from '../types/hospital';
import { SectionHeader } from './SectionHeader';
import { TealKpiCard } from './TealKpiCard';

interface ExecutiveSummaryViewProps {
  analytics: ComputedAnalytics;
  quality: DataQualityReport;
  onNavigateTab: (tab: DashboardTab) => void;
}

export function ExecutiveSummaryView({
  analytics,
  quality,
  onNavigateTab,
}: ExecutiveSummaryViewProps) {
  const { kpis, narratives, departmentStats } = analytics;

  const handleExportSummaryCsv = () => {
    const headers = [
      'Department',
      'AdmissionsLogged',
      'PatientRecords',
      'AvgWait_Min',
      'MaxWait_Min',
      'AvgBedOccupancy_%',
      'PeakBedOccupancy_%',
      'SpikeDays90+',
      'AvgStaffOnDuty',
      'TargetStaff',
      'AvgPatientToStaffRatio',
      'AvgEfficiencyScore',
      'LoggedOvertime_Hrs',
      'EstOvertimeExposure_Hrs',
    ];
    const lines = [
      headers.join(','),
      ...departmentStats.map((d) =>
        [
          `"${d.department}"`,
          d.admissionsLogged,
          d.patientRecords,
          d.avgWaitMinutes,
          d.maxWaitMinutes,
          d.avgBedOccupancy,
          d.peakBedOccupancy,
          d.spikeDays90Plus,
          d.avgStaffOnDuty,
          d.targetStaff,
          d.avgRatio,
          d.avgEfficiency,
          d.loggedOvertimeHours,
          d.estimatedOvertimeHours,
        ].join(',')
      ),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'hospital_executive_summary.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-10">
      <div>
        <SectionHeader
          eyebrow="04"
          title="Executive Insights & Operational Dashboards"
          subtitle="Leadership synthesis converting admissions, workforce ratios, and bed saturation metrics into prioritized interventions."
          action={
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={handleExportSummaryCsv}
                className="inline-flex items-center gap-2 rounded-md border border-neutral-300 bg-white px-3.5 py-2 text-xs font-semibold text-[#1B1B2F] transition-colors hover:bg-neutral-50"
              >
                <Download className="h-3.5 w-3.5 text-[#02808F]" />
                Export CSV
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 rounded-md bg-[#0A2E36] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#02808F]"
              >
                <Printer className="h-3.5 w-3.5" />
                Print Brief
              </button>
            </div>
          }
        />

        {/* Row 1: 4 Alternating Executive KPI Tiles */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <TealKpiCard
            variant="dark"
            icon={<Activity className="h-5 w-5" />}
            title="Total Admissions"
            value={kpis.totalDailyAdmissions.toLocaleString()}
            subtitle={`${kpis.totalPatientsHandled.toLocaleString()} total inpatient/acute encounters · ${kpis.patientRecordCount.toLocaleString()} detailed patient records`}
          />
          <TealKpiCard
            variant="light"
            icon={<Clock className="h-5 w-5" />}
            title="Average Wait Time"
            value={`${kpis.avgWaitMinutes} min`}
            subtitle={`90th percentile reaches ${kpis.p90WaitMinutes} min · Satisfaction ${kpis.avgSatisfactionScore !== null ? `${kpis.avgSatisfactionScore}/5.0` : 'N/A'}`}
          />
          <TealKpiCard
            variant="dark"
            icon={<BedDouble className="h-5 w-5" />}
            title="Bed Occupancy Rate"
            value={`${kpis.avgBedOccupancyPct}%`}
            subtitle={`Peak saturation ${kpis.peakBedOccupancyPct}% · ${kpis.spikeDaysCount.toLocaleString()} department-days at >= 90% capacity`}
          />
          <TealKpiCard
            variant="light"
            icon={<DollarSign className="h-5 w-5" />}
            title="Overtime Cost Estimate"
            value={`₦${(kpis.estimatedOvertimeCostNGN / 1_000_000).toFixed(2)}M`}
            subtitle={`Logged overtime: ${kpis.loggedOvertimeHours} hrs · Est. ${kpis.estimatedOvertimeHours.toLocaleString()} unlogged strain hrs`}
          />
        </div>
      </div>

      {/* Four Core Capabilities Navigation Cards (Alternating Pattern) */}
      <div>
        <div className="mb-4 flex items-baseline justify-between">
          <h3 className="font-serif-display text-xl font-bold text-[#1B1B2F]">
            Core Operational Pillars
          </h3>
          <span className="text-xs italic text-[#6B7280]">
            Select any capability card to inspect granular charts and alerts
          </span>
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <TealKpiCard
            variant="dark"
            icon={<Activity className="h-5 w-5" />}
            title="01 · Admissions, Wait Times & Demand"
            value={`${kpis.patientRecordCount.toLocaleString()} Case Arrivals`}
            subtitle={`Explore hourly arrival heatmaps, departmental queue delays, and 30-day readmission (${kpis.readmissionRatePct}%) drivers.`}
            onClick={() => onNavigateTab('admissions')}
          />
          <TealKpiCard
            variant="light"
            icon={<Users className="h-5 w-5" />}
            title="02 · Staff Workload & Efficiency"
            value={`${kpis.avgRatio} Patient/Staff Ratio`}
            subtitle={`Track ${kpis.totalRosteredStaff} rostered clinicians, weekend staffing drops, and ${kpis.avgEfficiencyScore}/100 efficiency scorecards.`}
            onClick={() => onNavigateTab('workload')}
          />
          <TealKpiCard
            variant="dark"
            icon={<TrendingUp className="h-5 w-5" />}
            title="03 · Bottlenecks & Forecasting"
            value={`${kpis.spikeDaysCount.toLocaleString()} Capacity Spikes`}
            subtitle="Inspect 90%+ bed spikes, understaffed shift alerts, and 7–30 day statistical projections with 95% confidence bands."
            onClick={() => onNavigateTab('forecast')}
          />
          <TealKpiCard
            variant="light"
            icon={<ShieldAlert className="h-5 w-5" />}
            title="04 · Data Quality & Audit Trail"
            value={`${quality.anomalies.length} Findings Flagged`}
            subtitle={`Null-safe ingestion across ${quality.admissionsRows.toLocaleString()} patient rows & ${quality.dailyOpsRows.toLocaleString()} daily logs (${quality.dateMin} to ${quality.dateMax}).`}
          />
        </div>
      </div>

      {/* Auto-generated Narrative Insights + Data Quality Audit */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-md border border-neutral-200 bg-white p-6 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between border-b border-neutral-200 pb-3">
            <div>
              <h3 className="font-serif-display text-lg font-bold text-[#1B1B2F]">
                Auto-Generated Leadership Insights
              </h3>
              <p className="text-xs italic text-[#6B7280]">
                Computed directly from active filtered hospital records
              </p>
            </div>
            <span className="font-mono-data text-xs font-medium text-[#02808F]">
              {narratives.length} INSIGHTS
            </span>
          </div>

          <div className="divide-y divide-neutral-200">
            {narratives.map((item) => (
              <div key={item.id} className="py-4 first:pt-1 last:pb-1">
                <div className="font-mono-data text-[11px] font-semibold tracking-wider text-[#02808F] uppercase">
                  {item.category}
                </div>
                <h4 className="mt-1 text-sm font-bold text-[#1B1B2F]">{item.headline}</h4>
                <p className="mt-1 text-xs leading-relaxed text-[#6B7280]">{item.detail}</p>
                <p className="mt-2 text-xs font-medium text-[#0A2E36]">
                  Recommended action: <span className="font-normal text-[#1B1B2F]">{item.recommendation}</span>
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Data Quality & Anomalies Panel */}
        <div className="rounded-md border border-neutral-200 bg-white p-6">
          <div className="mb-4 flex items-center gap-2 border-b border-neutral-200 pb-3">
            <AlertTriangle className="h-4 w-4 text-[#02808F]" />
            <div>
              <h3 className="font-serif-display text-lg font-bold text-[#1B1B2F]">
                Data Quality & Anomalies
              </h3>
              <p className="text-xs italic text-[#6B7280]">
                Automated validation notes
              </p>
            </div>
          </div>

          <div className="space-y-4">
            {quality.anomalies.map((anom) => (
              <div
                key={anom.id}
                className="rounded-md border border-neutral-200 bg-neutral-50/70 p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`font-mono-data text-[11px] font-semibold uppercase ${
                      anom.severity === 'critical'
                        ? 'text-red-700'
                        : anom.severity === 'warning'
                        ? 'text-amber-700'
                        : 'text-[#02808F]'
                    }`}
                  >
                    {anom.severity}
                  </span>
                  <span className="font-mono-data text-[11px] text-[#6B7280]">
                    {anom.affectedCount.toLocaleString()} records
                  </span>
                </div>
                <div className="mt-1 text-xs font-semibold text-[#1B1B2F]">{anom.title}</div>
                <p className="mt-1 text-xs leading-relaxed text-[#6B7280]">{anom.detail}</p>
              </div>
            ))}

            <div className="border-t border-neutral-200 pt-3 text-xs text-[#6B7280]">
              <div className="font-semibold text-[#1B1B2F]">Loaded Sources</div>
              <div className="font-mono-data mt-1 space-y-1 text-[11px]">
                <div>Admissions: {quality.loadedSources.admissions}</div>
                <div>Operations: {quality.loadedSources.dailyOperations}</div>
                <div>Roster: {quality.loadedSources.staffRoster}</div>
                <div>Capacity: {quality.loadedSources.departmentCapacity}</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Department Performance Scorecard Table */}
      <div className="rounded-md border border-neutral-200 bg-white p-6">
        <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="font-serif-display text-lg font-bold text-[#1B1B2F]">
              Department Performance Matrix
            </h3>
            <p className="text-xs italic text-[#6B7280]">
              Cross-functional summary across active filters
            </p>
          </div>
          <span className="font-mono-data text-xs text-[#6B7280]">
            {departmentStats.length} departments · Total treatment billing ₦{(kpis.totalTreatmentCostNGN / 1_000_000).toFixed(1)}M
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-neutral-200 text-[#6B7280]">
                <th className="py-2.5 pr-4 font-semibold">Department</th>
                <th className="px-3 py-2.5 text-right font-semibold">Admissions</th>
                <th className="px-3 py-2.5 text-right font-semibold">Avg Wait</th>
                <th className="px-3 py-2.5 text-right font-semibold">Bed Occ %</th>
                <th className="px-3 py-2.5 text-right font-semibold">90%+ Spikes</th>
                <th className="px-3 py-2.5 text-right font-semibold">Staff / Target</th>
                <th className="px-3 py-2.5 text-right font-semibold">Pt:Staff</th>
                <th className="px-3 py-2.5 text-right font-semibold">Efficiency</th>
                <th className="pl-3 py-2.5 text-right font-semibold">Readmit %</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200">
              {departmentStats.map((row) => (
                <tr key={row.department} className="hover:bg-neutral-50/80">
                  <td className="py-2.5 pr-4 font-semibold text-[#1B1B2F]">{row.department}</td>
                  <td className="font-mono-data px-3 py-2.5 text-right text-[#1B1B2F]">
                    {row.admissionsLogged.toLocaleString()}
                  </td>
                  <td
                    className={`font-mono-data px-3 py-2.5 text-right font-medium ${
                      row.avgWaitMinutes >= 55 ? 'text-red-700' : 'text-[#1B1B2F]'
                    }`}
                  >
                    {row.avgWaitMinutes}m
                  </td>
                  <td
                    className={`font-mono-data px-3 py-2.5 text-right ${
                      row.avgBedOccupancy >= 85 ? 'font-semibold text-amber-700' : 'text-[#1B1B2F]'
                    }`}
                  >
                    {row.avgBedOccupancy}%
                  </td>
                  <td className="font-mono-data px-3 py-2.5 text-right text-[#1B1B2F]">
                    {row.spikeDays90Plus}
                  </td>
                  <td className="font-mono-data px-3 py-2.5 text-right text-[#6B7280]">
                    {row.avgStaffOnDuty} / {row.targetStaff}
                  </td>
                  <td className="font-mono-data px-3 py-2.5 text-right text-[#1B1B2F]">
                    {row.avgRatio}
                  </td>
                  <td
                    className={`font-mono-data px-3 py-2.5 text-right font-semibold ${
                      row.avgEfficiency < 70 ? 'text-amber-700' : 'text-[#02808F]'
                    }`}
                  >
                    {row.avgEfficiency}
                  </td>
                  <td className="font-mono-data pl-3 py-2.5 text-right text-[#1B1B2F]">
                    {row.readmissionRatePct}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
