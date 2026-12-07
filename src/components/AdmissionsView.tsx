import { useState } from 'react';
import { Activity, Clock, Flame, HeartHandshake } from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { ComputedAnalytics, HeatmapCell } from '../utils/analytics';
import { SectionHeader } from './SectionHeader';
import { TealKpiCard } from './TealKpiCard';

interface AdmissionsViewProps {
  analytics: ComputedAnalytics;
}

const ORDERED_DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export function AdmissionsView({ analytics }: AdmissionsViewProps) {
  const { kpis, dailySeries, departmentStats, heatmapMatrix, diagnosisBreakdown, insuranceBreakdown } =
    analytics;
  const [hoveredCell, setHoveredCell] = useState<HeatmapCell | null>(null);
  const [heatMode, setHeatMode] = useState<'admissions' | 'avgWait'>('admissions');

  // Peak arrival window
  const peakCell = heatmapMatrix.reduce(
    (best, cur) => (cur.admissions > best.admissions ? cur : best),
    heatmapMatrix[0] || { day: 'Monday', hour: 9, admissions: 0, avgWait: 0 }
  );

  // Max values for heatmap intensity scaling
  const maxHeatAdm = Math.max(1, ...heatmapMatrix.map((c) => c.admissions));
  const maxHeatWait = Math.max(1, ...heatmapMatrix.map((c) => c.avgWait));

  const getCellStyle = (cell: HeatmapCell) => {
    const val = heatMode === 'admissions' ? cell.admissions : cell.avgWait;
    const maxVal = heatMode === 'admissions' ? maxHeatAdm : maxHeatWait;
    const ratio = val / maxVal;
    if (val === 0) return { backgroundColor: '#F3F4F6', color: '#6B7280' };
    if (ratio < 0.28) return { backgroundColor: '#CCFBF1', color: '#0A2E36' };
    if (ratio < 0.55) return { backgroundColor: '#00A795', color: '#FFFFFF' };
    if (ratio < 0.8) return { backgroundColor: '#02808F', color: '#FFFFFF' };
    return { backgroundColor: '#0A2E36', color: '#FFFFFF' };
  };

  // Downsample dailySeries if > 90 points for ultra-clean line/area readability, or keep monthly/weekly
  const trendData =
    dailySeries.length > 90
      ? analytics.monthlySeries.map((m) => ({
          label: m.label,
          admissions: m.admissions,
          avgWait: m.avgWait,
        }))
      : dailySeries.map((d) => ({
          label: d.label,
          admissions: d.admissions,
          avgWait: d.avgWait,
        }));

  const chartGranularity = dailySeries.length > 90 ? 'Monthly Totals' : 'Daily Trend';

  return (
    <div className="space-y-10">
      <div>
        <SectionHeader
          eyebrow="01"
          title="Admissions, Wait Times & Service Demand"
          subtitle="Track arrival velocity, day-of-week × hour queue surges, and departmental clinician wait bottlenecks."
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <TealKpiCard
            variant="dark"
            icon={<Activity className="h-5 w-5" />}
            title="Logged Admissions"
            value={kpis.totalDailyAdmissions.toLocaleString()}
            subtitle={`${kpis.patientRecordCount.toLocaleString()} granular patient arrival records in active range`}
          />
          <TealKpiCard
            variant="light"
            icon={<Clock className="h-5 w-5" />}
            title="Mean & P90 Wait Time"
            value={`${kpis.avgWaitMinutes} min`}
            subtitle={`10% of arrivals wait >= ${kpis.p90WaitMinutes} minutes before clinician assessment`}
          />
          <TealKpiCard
            variant="dark"
            icon={<Flame className="h-5 w-5" />}
            title="Peak Arrival Slot"
            value={`${peakCell.day.slice(0, 3)} ${String(peakCell.hour).padStart(2, '0')}:00`}
            subtitle={`${peakCell.admissions} recorded arrivals · ${peakCell.avgWait} min average wait in slot`}
          />
          <TealKpiCard
            variant="light"
            icon={<HeartHandshake className="h-5 w-5" />}
            title="Satisfaction & Readmission"
            value={kpis.avgSatisfactionScore !== null ? `${kpis.avgSatisfactionScore} / 5.0` : 'N/A'}
            subtitle={`30-day readmission rate: ${kpis.readmissionRatePct}% across discharged encounters`}
          />
        </div>
      </div>

      {/* Line/Area Trend: Admissions & Average Wait Time */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-md border border-neutral-200 bg-white p-6">
          <div className="mb-4 flex items-baseline justify-between">
            <div>
              <h3 className="font-serif-display text-lg font-bold text-[#1B1B2F]">
                Admissions Volume Over Time
              </h3>
              <p className="text-xs italic text-[#6B7280]">{chartGranularity} across selected filter</p>
            </div>
            <span className="font-mono-data text-xs text-[#02808F]">{trendData.length} periods</span>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trendData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="admGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#02808F" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#02808F" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#6B7280' }} />
                <YAxis tick={{ fontSize: 11, fill: '#6B7280' }} />
                <Tooltip
                  contentStyle={{
                    borderRadius: '6px',
                    border: '1px solid #E5E7EB',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="admissions"
                  name="Admissions"
                  stroke="#02808F"
                  strokeWidth={2.2}
                  fill="url(#admGradient)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-md border border-neutral-200 bg-white p-6">
          <div className="mb-4 flex items-baseline justify-between">
            <div>
              <h3 className="font-serif-display text-lg font-bold text-[#1B1B2F]">
                Average Wait Time Trend
              </h3>
              <p className="text-xs italic text-[#6B7280]">Minutes from arrival to clinician triage</p>
            </div>
            <span className="font-mono-data text-xs text-[#00A795]">AVG {kpis.avgWaitMinutes} MIN</span>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={trendData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#6B7280' }} />
                <YAxis tick={{ fontSize: 11, fill: '#6B7280' }} unit="m" />
                <Tooltip
                  contentStyle={{
                    borderRadius: '6px',
                    border: '1px solid #E5E7EB',
                    fontSize: '12px',
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="avgWait"
                  name="Avg Wait (min)"
                  stroke="#00A795"
                  strokeWidth={2.5}
                  dot={{ r: 3, fill: '#0A2E36' }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Heatmap: Day-of-Week x Hour of Arrival */}
      <div className="rounded-md border border-neutral-200 bg-white p-6">
        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="font-serif-display text-lg font-bold text-[#1B1B2F]">
              Arrival Demand Heatmap (Day of Week × Hour)
            </h3>
            <p className="text-xs italic text-[#6B7280]">
              {hoveredCell
                ? `${hoveredCell.day} at ${String(hoveredCell.hour).padStart(2, '0')}:00 — ${hoveredCell.admissions} arrivals, ${hoveredCell.avgWait} min avg wait`
                : 'Hover over any hour cell to inspect arrival volume and wait time intensity'}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setHeatMode('admissions')}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                heatMode === 'admissions'
                  ? 'bg-[#0A2E36] text-white'
                  : 'border border-neutral-300 bg-white text-[#1B1B2F] hover:bg-neutral-50'
              }`}
            >
              Arrival Count
            </button>
            <button
              type="button"
              onClick={() => setHeatMode('avgWait')}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                heatMode === 'avgWait'
                  ? 'bg-[#02808F] text-white'
                  : 'border border-neutral-300 bg-white text-[#1B1B2F] hover:bg-neutral-50'
              }`}
            >
              Wait Time (min)
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <div className="min-w-[740px]">
            <div className="mb-1.5 grid grid-cols-[96px_repeat(24,minmax(0,1fr))] gap-1 text-center">
              <div />
              {Array.from({ length: 24 }, (_, h) => (
                <div key={h} className="font-mono-data text-[10px] text-[#6B7280]">
                  {String(h).padStart(2, '0')}
                </div>
              ))}
            </div>

            <div className="space-y-1">
              {ORDERED_DAYS.map((day) => {
                const rowCells = heatmapMatrix.filter((c) => c.day === day);
                return (
                  <div
                    key={day}
                    className="grid grid-cols-[96px_repeat(24,minmax(0,1fr))] items-center gap-1"
                  >
                    <div className="pr-2 text-xs font-semibold text-[#1B1B2F]">{day.slice(0, 3)}</div>
                    {rowCells.map((cell) => {
                      const style = getCellStyle(cell);
                      const displayVal =
                        heatMode === 'admissions' ? cell.admissions : cell.avgWait;
                      return (
                        <div
                          key={`${day}-${cell.hour}`}
                          onMouseEnter={() => setHoveredCell(cell)}
                          onMouseLeave={() => setHoveredCell(null)}
                          style={style}
                          className="font-mono-data flex h-7 cursor-default items-center justify-center rounded-sm text-[10px] font-medium transition-opacity hover:opacity-85"
                          title={`${cell.day} ${String(cell.hour).padStart(2, '0')}:00 — ${cell.admissions} arrivals (${cell.avgWait}m avg wait)`}
                        >
                          {displayVal > 0 ? displayVal : '·'}
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>

            <div className="mt-4 flex items-center justify-end gap-2 text-[11px] text-[#6B7280]">
              <span>Lower</span>
              <span className="h-3 w-5 rounded-sm bg-[#F3F4F6] border border-neutral-200" />
              <span className="h-3 w-5 rounded-sm bg-[#CCFBF1]" />
              <span className="h-3 w-5 rounded-sm bg-[#00A795]" />
              <span className="h-3 w-5 rounded-sm bg-[#02808F]" />
              <span className="h-3 w-5 rounded-sm bg-[#0A2E36]" />
              <span>Peak Intensity</span>
            </div>
          </div>
        </div>
      </div>

      {/* Department Bar Chart + Top Diagnoses & Payer Mix */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-md border border-neutral-200 bg-white p-6 lg:col-span-2">
          <div className="mb-4 flex items-baseline justify-between">
            <div>
              <h3 className="font-serif-display text-lg font-bold text-[#1B1B2F]">
                Admissions & Wait Time by Department
              </h3>
              <p className="text-xs italic text-[#6B7280]">
                Comparing total patient admissions against mean clinician wait time
              </p>
            </div>
          </div>
          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={departmentStats}
                margin={{ top: 8, right: 16, left: -8, bottom: 32 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                <XAxis
                  dataKey="department"
                  tick={{ fontSize: 10, fill: '#1B1B2F' }}
                  interval={0}
                  angle={-25}
                  textAnchor="end"
                  height={60}
                />
                <YAxis yAxisId="left" tick={{ fontSize: 11, fill: '#6B7280' }} />
                <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11, fill: '#6B7280' }} unit="m" />
                <Tooltip
                  contentStyle={{
                    borderRadius: '6px',
                    border: '1px solid #E5E7EB',
                    fontSize: '12px',
                  }}
                />
                <Bar
                  yAxisId="left"
                  dataKey="admissionsLogged"
                  name="Admissions"
                  fill="#02808F"
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  yAxisId="right"
                  dataKey="avgWaitMinutes"
                  name="Avg Wait (min)"
                  fill="#00A795"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-md border border-neutral-200 bg-white p-6">
          <h3 className="font-serif-display text-lg font-bold text-[#1B1B2F]">
            Top Diagnoses & Payer Mix
          </h3>
          <p className="mb-4 text-xs italic text-[#6B7280]">
            From detailed arrival encounters
          </p>

          <div className="space-y-2.5">
            {diagnosisBreakdown.slice(0, 6).map((d) => (
              <div key={d.diagnosis} className="flex items-center justify-between text-xs">
                <span className="truncate pr-2 font-medium text-[#1B1B2F]">{d.diagnosis}</span>
                <span className="font-mono-data shrink-0 text-[#6B7280]">
                  {d.count} cases · {d.avgWait}m
                </span>
              </div>
            ))}
          </div>

          <div className="mt-6 border-t border-neutral-200 pt-4">
            <div className="mb-2.5 text-xs font-semibold text-[#1B1B2F]">Insurance Coverage</div>
            <div className="space-y-2">
              {insuranceBreakdown.map((ins) => (
                <div key={ins.insurance} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-[#1B1B2F]">{ins.insurance}</span>
                    <span className="font-mono-data text-[#6B7280]">
                      {ins.count} ({ins.pct}%)
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-sm bg-neutral-100">
                    <div
                      className="h-full bg-[#02808F]"
                      style={{ width: `${Math.min(100, ins.pct)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
