import { useMemo } from 'react';
import { AlertTriangle, BedDouble, CalendarClock, TrendingUp, Users } from 'lucide-react';
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { ComputedAnalytics } from '../utils/analytics';
import type { ForecastMetric, HospitalDatasets } from '../types/hospital';
import { generateOperationalForecast } from '../utils/forecasting';
import { SectionHeader } from './SectionHeader';
import { TealKpiCard } from './TealKpiCard';

interface ForecastViewProps {
  datasets: HospitalDatasets;
  analytics: ComputedAnalytics;
  department: string;
  forecastHorizon: number;
  forecastMetric: ForecastMetric;
  onChangeHorizon: (days: number) => void;
  onChangeMetric: (metric: ForecastMetric) => void;
}

export function ForecastView({
  datasets,
  analytics,
  department,
  forecastHorizon,
  forecastMetric,
  onChangeHorizon,
  onChangeMetric,
}: ForecastViewProps) {
  const forecast = useMemo(
    () =>
      generateOperationalForecast(
        datasets.dailyOperations,
        datasets.departmentCapacity,
        department,
        forecastMetric,
        forecastHorizon
      ),
    [datasets.dailyOperations, datasets.departmentCapacity, department, forecastMetric, forecastHorizon]
  );

  // Transform band into stacked range [lower, upper - lower] for clean confidence shading
  const chartData = forecast.series.map((pt) => ({
    ...pt,
    bandBase: pt.lowerBound,
    bandSpread:
      pt.upperBound !== null && pt.lowerBound !== null
        ? Number((pt.upperBound - pt.lowerBound).toFixed(2))
        : null,
  }));

  const occupancySeries = analytics.dailySeries.slice(-60);
  const { understaffedAlerts, kpis } = analytics;

  const metricLabel =
    forecastMetric === 'admissions'
      ? 'Daily Admissions'
      : forecastMetric === 'occupancy'
      ? 'Bed Occupancy %'
      : 'Recommended Staff / Day';

  return (
    <div className="space-y-10">
      <div>
        <SectionHeader
          eyebrow="03"
          title="Operational Bottlenecks & Resource Forecasting"
          subtitle="Detect 90%+ bed occupancy spikes, inspect understaffed shift alerts, and project 7–30 day demand and staffing estimates."
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <TealKpiCard
            variant="dark"
            icon={<TrendingUp className="h-5 w-5" />}
            title={`Est. ${forecastHorizon}d Avg (${metricLabel})`}
            value={`${forecast.avgProjected} ${forecast.unit === '%' ? '%' : ''}`}
            subtitle={`Estimate vs trailing 14d actual (${forecast.avgHistorical}): ${forecast.deltaPct >= 0 ? '+' : ''}${forecast.deltaPct}%`}
          />
          <TealKpiCard
            variant="light"
            icon={<CalendarClock className="h-5 w-5" />}
            title="Projected Peak Estimate"
            value={`${forecast.peakProjected}${forecast.unit === '%' ? '%' : ''}`}
            subtitle={`Peak expected on ${forecast.peakDate || 'N/A'} (±${forecast.confidenceMargin} 95% CI)`}
          />
          <TealKpiCard
            variant="dark"
            icon={<BedDouble className="h-5 w-5" />}
            title="Bed Spike Days (>= 90%)"
            value={kpis.spikeDaysCount.toLocaleString()}
            subtitle={`Peak logged occupancy: ${kpis.peakBedOccupancyPct}% across ${kpis.totalBedCapacity} beds`}
          />
          <TealKpiCard
            variant="light"
            icon={<AlertTriangle className="h-5 w-5" />}
            title="Understaffed Shift Alerts"
            value={understaffedAlerts.length.toLocaleString()}
            subtitle="Shifts with >= 20% staffing deficit or patient-to-staff ratio >= 0.88"
          />
        </div>
      </div>

      {/* Interactive Forecast Chart */}
      <div className="rounded-md border border-neutral-200 bg-white p-6">
        <div className="mb-5 flex flex-col gap-4 border-b border-neutral-200 pb-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex items-center gap-2.5">
              <h3 className="font-serif-display text-lg font-bold text-[#1B1B2F]">
                {forecastHorizon}-Day Resource Forecast ({department === 'All' ? 'All Departments' : department})
              </h3>
              <span className="font-mono-data text-[11px] font-semibold text-[#02808F] uppercase">
                ESTIMATE · ±95% CI
              </span>
            </div>
            <p className="mt-1 text-xs italic text-[#6B7280]">{forecast.methodSummary}</p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex overflow-hidden rounded-md border border-neutral-300">
              {(
                [
                  { id: 'admissions', label: 'Admissions' },
                  { id: 'occupancy', label: 'Bed Occupancy %' },
                  { id: 'staffing', label: 'Staffing Needs' },
                ] as { id: ForecastMetric; label: string }[]
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onChangeMetric(m.id)}
                  className={`px-3 py-1.5 text-xs font-semibold transition-colors ${
                    forecastMetric === m.id
                      ? 'bg-[#0A2E36] text-white'
                      : 'bg-white text-[#1B1B2F] hover:bg-neutral-50'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <label htmlFor="horizon-slider" className="text-xs font-semibold text-[#1B1B2F]">
                Horizon:
              </label>
              <input
                id="horizon-slider"
                type="range"
                min={7}
                max={30}
                value={forecastHorizon}
                onChange={(e) => onChangeHorizon(Number(e.target.value))}
                className="accent-[#02808F]"
              />
              <span className="font-mono-data w-10 text-xs font-semibold text-[#02808F]">
                {forecastHorizon}d
              </span>
            </div>
          </div>
        </div>

        <div className="h-80 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={chartData} margin={{ top: 10, right: 16, left: -10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
              <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#6B7280' }} minTickGap={14} />
              <YAxis
                tick={{ fontSize: 11, fill: '#6B7280' }}
                unit={forecastMetric === 'occupancy' ? '%' : ''}
                domain={forecastMetric === 'occupancy' ? [30, 100] : ['auto', 'auto']}
              />
              <Tooltip
                contentStyle={{ borderRadius: '6px', border: '1px solid #E5E7EB', fontSize: '12px' }}
              />
              <Legend wrapperStyle={{ fontSize: '11px' }} />

              {/* Stacked invisible base + confidence band */}
              <Area
                type="monotone"
                dataKey="bandBase"
                stackId="ci"
                stroke="none"
                fill="transparent"
                legendType="none"
                tooltipType="none"
              />
              <Area
                type="monotone"
                dataKey="bandSpread"
                stackId="ci"
                name="95% Confidence Band (Est.)"
                stroke="none"
                fill="#00A795"
                fillOpacity={0.22}
              />

              <Line
                type="monotone"
                dataKey="actual"
                name="Historical Actual"
                stroke="#0A2E36"
                strokeWidth={2.3}
                dot={false}
                connectNulls={false}
              />
              <Line
                type="monotone"
                dataKey="predicted"
                name="Projected Estimate"
                stroke="#02808F"
                strokeWidth={2.5}
                strokeDasharray="6 4"
                dot={{ r: 2.5, fill: '#02808F' }}
                connectNulls={false}
              />
              {forecastMetric === 'occupancy' ? (
                <ReferenceLine y={90} stroke="#DC2626" strokeDasharray="4 4" label="90% Spike" />
              ) : null}
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Bed Occupancy Spike Trend */}
      <div className="rounded-md border border-neutral-200 bg-white p-6">
        <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="font-serif-display text-lg font-bold text-[#1B1B2F]">
              Bed Occupancy Trend with Spike Highlighting (Trailing 60 Days)
            </h3>
            <p className="text-xs italic text-[#6B7280]">
              Red markers indicate days hitting ≥ 90% aggregate occupancy or ≥ 98% single-unit saturation
            </p>
          </div>
          <span className="font-mono-data text-xs font-semibold text-red-700">
            {kpis.spikeDaysCount} SPIKE LOGS TOTAL
          </span>
        </div>

        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={occupancySeries} margin={{ top: 8, right: 16, left: -12, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
              <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#6B7280' }} minTickGap={16} />
              <YAxis tick={{ fontSize: 11, fill: '#6B7280' }} domain={[40, 100]} unit="%" />
              <Tooltip
                contentStyle={{ borderRadius: '6px', border: '1px solid #E5E7EB', fontSize: '12px' }}
              />
              <ReferenceLine y={90} stroke="#DC2626" strokeDasharray="4 4" />
              <Line
                type="monotone"
                dataKey="bedOccupancy"
                name="Bed Occupancy %"
                stroke="#02808F"
                strokeWidth={2.2}
                dot={(props) => {
                  const { cx, cy, payload } = props;
                  if (!payload?.isSpike || cx === undefined || cy === undefined) {
                    return <g key={`dot-${payload?.date}`} />;
                  }
                  return (
                    <circle
                      key={`spike-${payload.date}`}
                      cx={cx}
                      cy={cy}
                      r={4}
                      fill="#DC2626"
                      stroke="#FFFFFF"
                      strokeWidth={1.5}
                    />
                  );
                }}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Understaffed Shift Alerts Table */}
      <div className="rounded-md border border-neutral-200 bg-white p-6">
        <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-[#02808F]" />
            <div>
              <h3 className="font-serif-display text-lg font-bold text-[#1B1B2F]">
                Understaffed-Shift Alerts
              </h3>
              <p className="text-xs italic text-[#6B7280]">
                Top highest-strain shifts ranked by severity, patient-to-staff ratio, and clinician wait time
              </p>
            </div>
          </div>
          <span className="font-mono-data text-xs text-[#6B7280]">
            Showing top {Math.min(25, understaffedAlerts.length)} of {understaffedAlerts.length.toLocaleString()} alerts
          </span>
        </div>

        {understaffedAlerts.length === 0 ? (
          <div className="rounded-md border border-neutral-200 bg-neutral-50 p-6 text-center text-xs text-[#6B7280]">
            No understaffed shifts detected for the active department and date range.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-neutral-200 text-[#6B7280]">
                  <th className="py-2.5 pr-3 font-semibold">Date</th>
                  <th className="px-3 py-2.5 font-semibold">Department</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Staff / Target</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Deficit</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Handled</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Pt:Staff</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Avg Wait</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Bed Occ</th>
                  <th className="pl-3 py-2.5 text-right font-semibold">Severity</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200">
                {understaffedAlerts.slice(0, 25).map((alert, idx) => (
                  <tr key={`${alert.date}-${alert.department}-${idx}`} className="hover:bg-neutral-50">
                    <td className="font-mono-data py-2.5 pr-3 text-[#1B1B2F]">
                      {alert.date} <span className="text-[#6B7280]">({alert.dayOfWeek.slice(0, 3)})</span>
                    </td>
                    <td className="px-3 py-2.5 font-semibold text-[#1B1B2F]">{alert.department}</td>
                    <td className="font-mono-data px-3 py-2.5 text-right text-[#1B1B2F]">
                      {alert.staffOnDuty} / {alert.targetStaff}
                    </td>
                    <td className="font-mono-data px-3 py-2.5 text-right text-amber-700">
                      -{alert.staffDeficitPct}%
                    </td>
                    <td className="font-mono-data px-3 py-2.5 text-right text-[#1B1B2F]">
                      {alert.patientsHandled}
                    </td>
                    <td className="font-mono-data px-3 py-2.5 text-right font-semibold text-red-700">
                      {alert.ratio}
                    </td>
                    <td className="font-mono-data px-3 py-2.5 text-right text-[#1B1B2F]">
                      {alert.avgWait}m
                    </td>
                    <td className="font-mono-data px-3 py-2.5 text-right text-[#1B1B2F]">
                      {alert.bedOccupancy}%
                    </td>
                    <td
                      className={`font-mono-data pl-3 py-2.5 text-right font-semibold ${
                        alert.severity === 'Critical' ? 'text-red-700' : 'text-amber-700'
                      }`}
                    >
                      {alert.severity}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
