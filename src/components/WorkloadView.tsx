import { AlertCircle, Gauge, ShieldCheck, Timer, Users } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { ComputedAnalytics } from '../utils/analytics';
import { SectionHeader } from './SectionHeader';
import { TealKpiCard } from './TealKpiCard';

interface WorkloadViewProps {
  analytics: ComputedAnalytics;
}

export function WorkloadView({ analytics }: WorkloadViewProps) {
  const {
    kpis,
    dailySeries,
    monthlySeries,
    departmentStats,
    weekdayVsWeekend,
    staffRoleBreakdown,
  } = analytics;

  const ratioTrendData =
    dailySeries.length > 90
      ? monthlySeries.map((m) => ({
          label: m.label,
          ratio: m.ratio,
          efficiency: m.efficiency,
        }))
      : dailySeries.map((d) => ({
          label: d.label,
          ratio: d.patientToStaffRatio,
          efficiency: d.efficiency,
        }));

  const staffingDemandData = dailySeries.slice(-45).map((d) => ({
    label: d.label,
    patientsHandled: d.patientsHandled,
    totalStaff: d.totalStaff,
    targetStaff: d.targetStaff,
  }));

  return (
    <div className="space-y-10">
      <div>
        <SectionHeader
          eyebrow="02"
          title="Staff Workload & Operational Efficiency"
          subtitle="Evaluate clinician coverage against daily patient volume, weekend staffing gaps, and overtime reporting accuracy."
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <TealKpiCard
            variant="dark"
            icon={<Users className="h-5 w-5" />}
            title="Patient-to-Staff Ratio"
            value={kpis.avgRatio.toFixed(2)}
            subtitle={`Safe clinical benchmark <= 0.75 · ${kpis.totalRosteredStaff} rostered clinicians in active scope`}
          />
          <TealKpiCard
            variant="light"
            icon={<Gauge className="h-5 w-5" />}
            title="Efficiency Score"
            value={`${kpis.avgEfficiencyScore} / 100`}
            subtitle={`Weekday avg ${weekdayVsWeekend[0]?.avgEfficiency ?? 0} vs Weekend ${weekdayVsWeekend[1]?.avgEfficiency ?? 0}`}
          />
          <TealKpiCard
            variant="dark"
            icon={<Timer className="h-5 w-5" />}
            title="Logged vs Est. Overtime"
            value={`${kpis.loggedOvertimeHours} hrs`}
            subtitle={`Anomaly: 0.0 hrs logged despite ~${kpis.estimatedOvertimeHours.toLocaleString()} estimated strain hrs`}
          />
          <TealKpiCard
            variant="light"
            icon={<ShieldCheck className="h-5 w-5" />}
            title="Est. Overtime Exposure"
            value={`₦${(kpis.estimatedOvertimeCostNGN / 1_000_000).toFixed(2)}M`}
            subtitle="Modeled from shifts exceeding target staff deficit or 0.82 patient-to-staff ratio"
          />
        </div>
      </div>

      {/* Audit Notice for 0.0 Overtime Anomaly */}
      {kpis.loggedOvertimeHours === 0 && kpis.estimatedOvertimeHours > 0 ? (
        <div className="flex items-start gap-3 rounded-md border border-amber-300 bg-amber-50/70 p-4 text-xs text-[#1B1B2F]">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
          <div>
            <span className="font-semibold">Overtime Data Quality Note:</span> Daily operational logs record{' '}
            <span className="font-mono-data font-semibold">0.0 hrs</span> in{' '}
            <span className="font-mono-data">OvertimeHours_Logged</span> across all rows. The bars below contrast logged hours (0.0) against modeled shift strain hours derived from on-duty headcount deficits and ratios above 0.82.
          </div>
        </div>
      ) : null}

      {/* Patient-to-Staff Ratio Trend + Staffing vs Demand Overlay */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-md border border-neutral-200 bg-white p-6">
          <div className="mb-4 flex items-baseline justify-between">
            <div>
              <h3 className="font-serif-display text-lg font-bold text-[#1B1B2F]">
                Patient-to-Staff Ratio & Efficiency Trend
              </h3>
              <p className="text-xs italic text-[#6B7280]">
                Higher ratios correspond directly to efficiency compression
              </p>
            </div>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={ratioTrendData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#6B7280' }} />
                <YAxis yAxisId="left" tick={{ fontSize: 11, fill: '#6B7280' }} domain={[0, 'auto']} />
                <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11, fill: '#6B7280' }} domain={[0, 100]} />
                <Tooltip
                  contentStyle={{ borderRadius: '6px', border: '1px solid #E5E7EB', fontSize: '12px' }}
                />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <ReferenceLine yAxisId="left" y={0.85} stroke="#DC2626" strokeDasharray="4 4" />
                <Line
                  yAxisId="left"
                  type="monotone"
                  dataKey="ratio"
                  name="Patient:Staff Ratio"
                  stroke="#0A2E36"
                  strokeWidth={2.2}
                  dot={false}
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="efficiency"
                  name="Efficiency Score"
                  stroke="#00A795"
                  strokeWidth={2.2}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-md border border-neutral-200 bg-white p-6">
          <div className="mb-4 flex items-baseline justify-between">
            <div>
              <h3 className="font-serif-display text-lg font-bold text-[#1B1B2F]">
                Staffing vs. Patient Demand Overlay
              </h3>
              <p className="text-xs italic text-[#6B7280]">
                Trailing 45 days: Total patients handled vs. on-duty & target staff
              </p>
            </div>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={staffingDemandData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#6B7280' }} />
                <YAxis tick={{ fontSize: 11, fill: '#6B7280' }} />
                <Tooltip
                  contentStyle={{ borderRadius: '6px', border: '1px solid #E5E7EB', fontSize: '12px' }}
                />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Bar dataKey="patientsHandled" name="Patients Handled" fill="#00A795" opacity={0.75} radius={[3, 3, 0, 0]} />
                <Line
                  type="monotone"
                  dataKey="totalStaff"
                  name="Actual Staff on Duty"
                  stroke="#0A2E36"
                  strokeWidth={2.2}
                  dot={false}
                />
                <Line
                  type="monotone"
                  dataKey="targetStaff"
                  name="Target Staff"
                  stroke="#02808F"
                  strokeDasharray="5 4"
                  strokeWidth={1.8}
                  dot={false}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Overtime Exposure Bar Chart + Weekday vs Weekend & Roster Mix */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-md border border-neutral-200 bg-white p-6 lg:col-span-2">
          <div className="mb-4">
            <h3 className="font-serif-display text-lg font-bold text-[#1B1B2F]">
              Department Workload Strain & Overtime Hours
            </h3>
            <p className="text-xs italic text-[#6B7280]">
              Estimated unlogged overtime pressure (hrs) vs. logged overtime (0.0 hrs) by department
            </p>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={departmentStats}
                margin={{ top: 8, right: 12, left: -10, bottom: 32 }}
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
                <YAxis tick={{ fontSize: 11, fill: '#6B7280' }} unit="h" />
                <Tooltip
                  contentStyle={{ borderRadius: '6px', border: '1px solid #E5E7EB', fontSize: '12px' }}
                />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Bar
                  dataKey="estimatedOvertimeHours"
                  name="Est. Unlogged Overtime (hrs)"
                  fill="#02808F"
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="loggedOvertimeHours"
                  name="Logged Overtime (hrs)"
                  fill="#0A2E36"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="space-y-6">
          <div className="rounded-md border border-neutral-200 bg-white p-6">
            <h3 className="font-serif-display text-base font-bold text-[#1B1B2F]">
              Weekday vs. Weekend Shift Gap
            </h3>
            <div className="mt-4 space-y-3">
              {weekdayVsWeekend.map((seg) => (
                <div key={seg.segment} className="rounded-md border border-neutral-200 p-3.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#1B1B2F]">{seg.segment}</span>
                    <span className="font-mono-data text-xs font-semibold text-[#02808F]">
                      Eff {seg.avgEfficiency}
                    </span>
                  </div>
                  <div className="font-mono-data mt-2 grid grid-cols-3 gap-2 text-[11px] text-[#6B7280]">
                    <div>
                      Staff: <span className="font-semibold text-[#1B1B2F]">{seg.avgStaffOnDuty}</span>
                    </div>
                    <div>
                      Ratio: <span className="font-semibold text-[#1B1B2F]">{seg.avgRatio}</span>
                    </div>
                    <div>
                      Wait: <span className="font-semibold text-[#1B1B2F]">{seg.avgWait}m</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-md border border-neutral-200 bg-white p-6">
            <h3 className="font-serif-display text-base font-bold text-[#1B1B2F]">
              Active Staff Roster Mix
            </h3>
            <div className="mt-3 divide-y divide-neutral-200">
              {staffRoleBreakdown.map((r) => (
                <div key={r.role} className="py-2.5 text-xs">
                  <div className="flex justify-between font-semibold text-[#1B1B2F]">
                    <span>{r.role}</span>
                    <span className="font-mono-data">{r.count}</span>
                  </div>
                  <div className="font-mono-data mt-1 text-[11px] text-[#6B7280]">
                    FT {r.fullTime} · PT {r.partTime} · Locum {r.locum}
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
