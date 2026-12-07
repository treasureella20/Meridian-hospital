import { useEffect, useMemo, useState } from 'react';
import { Bot, Building2, Calendar, FileSpreadsheet, RotateCcw } from 'lucide-react';
import { AiChatDrawer, type ForecastActionPayload } from './components/AiChatDrawer';
import { AdmissionsView } from './components/AdmissionsView';
import { ColumnMappingModal } from './components/ColumnMappingModal';
import { ExecutiveSummaryView } from './components/ExecutiveSummaryView';
import { ForecastView } from './components/ForecastView';
import { WorkloadView } from './components/WorkloadView';
import type {
  DashboardTab,
  DatasetKind,
  FilterState,
  ForecastMetric,
  HospitalDatasets,
  PendingMappingPayload,
} from './types/hospital';
import { computeHospitalAnalytics } from './utils/analytics';
import {
  buildQualityReport,
  checkMissingRequiredFields,
  loadBuiltInDatasets,
  prepareUploadForMapping,
  transformAdmissions,
  transformDailyOps,
  transformDepartmentCapacity,
  transformStaffRoster,
} from './utils/columnMapper';

const NAV_TABS: { id: DashboardTab; code: string; label: string }[] = [
  { id: 'insights', code: '04', label: 'Insights & Dashboards' },
  { id: 'admissions', code: '01', label: 'Admissions & Demand' },
  { id: 'workload', code: '02', label: 'Staff & Efficiency' },
  { id: 'forecast', code: '03', label: 'Bottlenecks & Forecast' },
];

export default function App() {
  const [datasets, setDatasets] = useState<HospitalDatasets | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Default landing view = Insights & Dashboards (Executive Summary)
  const [activeTab, setActiveTab] = useState<DashboardTab>('insights');
  const [filters, setFilters] = useState<FilterState>({
    department: 'All',
    startDate: '2025-01-01',
    endDate: '2025-12-31',
  });

  // Forecast controls (can also be triggered conversationally by AI chatbot)
  const [forecastHorizon, setForecastHorizon] = useState(14);
  const [forecastMetric, setForecastMetric] = useState<ForecastMetric>('admissions');

  // Column mapping modal & AI chat drawer states
  const [isMappingOpen, setIsMappingOpen] = useState(false);
  const [pendingMapping, setPendingMapping] = useState<PendingMappingPayload | null>(null);
  const [isChatOpen, setIsChatOpen] = useState(false);

  const loadDefaults = async () => {
    try {
      setLoading(true);
      setLoadError(null);
      const data = await loadBuiltInDatasets();
      setDatasets(data);
      setFilters({
        department: 'All',
        startDate: data.quality.dateMin,
        endDate: data.quality.dateMax,
      });
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Failed to load hospital datasets.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDefaults();
  }, []);

  const analytics = useMemo(() => {
    if (!datasets) return null;
    return computeHospitalAnalytics(datasets, filters);
  }, [datasets, filters]);

  const handleUploadFile = async (file: File) => {
    const text = await file.text();
    const payload = prepareUploadForMapping(file.name, text);
    const missing = checkMissingRequiredFields(payload.kind, payload.initialMapping);
    setPendingMapping(payload);
    // Always open mapping modal so user can verify or adjust auto-detected fields
    setIsMappingOpen(true);
    if (missing.length === 0) {
      // Auto-detected cleanly; user can inspect or apply in 1 click
    }
  };

  const handleApplyMapping = (
    kind: DatasetKind,
    mapping: Record<string, string>,
    rawRows: Record<string, string>[],
    fileName: string
  ) => {
    if (!datasets) return;
    let nextAdmissions = datasets.admissions;
    let nextOps = datasets.dailyOperations;
    let nextStaff = datasets.staffRoster;
    let nextCap = datasets.departmentCapacity;
    const nextSources = { ...datasets.quality.loadedSources };
    const nextMissing = { ...datasets.quality.missingFieldCounts };
    let extraSkipped = 0;

    if (kind === 'admissions') {
      const res = transformAdmissions(rawRows, mapping);
      nextAdmissions = res.records;
      extraSkipped = res.skipped;
      Object.assign(nextMissing, res.missingCounts);
      nextSources.admissions = fileName;
    } else if (kind === 'daily_operations') {
      const res = transformDailyOps(rawRows, mapping);
      nextOps = res.records;
      extraSkipped = res.skipped;
      Object.assign(nextMissing, res.missingCounts);
      nextSources.dailyOperations = fileName;
    } else if (kind === 'staff_roster') {
      const res = transformStaffRoster(rawRows, mapping);
      nextStaff = res.records;
      extraSkipped = res.skipped;
      nextSources.staffRoster = fileName;
    } else if (kind === 'department_capacity') {
      const res = transformDepartmentCapacity(rawRows, mapping);
      nextCap = res.records;
      extraSkipped = res.skipped;
      nextSources.departmentCapacity = fileName;
    }

    const nextQuality = buildQualityReport(
      nextAdmissions,
      nextOps,
      nextStaff,
      nextCap,
      extraSkipped,
      nextMissing,
      nextSources
    );

    setDatasets({
      admissions: nextAdmissions,
      dailyOperations: nextOps,
      staffRoster: nextStaff,
      departmentCapacity: nextCap,
      quality: nextQuality,
    });
    setFilters({
      department: 'All',
      startDate: nextQuality.dateMin,
      endDate: nextQuality.dateMax,
    });
    setPendingMapping(null);
    setIsMappingOpen(false);
  };

  const handleApplyForecastAction = (action: ForecastActionPayload) => {
    setForecastHorizon(action.horizonDays);
    setForecastMetric(action.metric);
    if (
      action.department === 'All' ||
      datasets?.quality.departments.includes(action.department)
    ) {
      setFilters((prev) => ({ ...prev, department: action.department }));
    }
    setActiveTab('forecast');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-white px-6 py-10">
        <div className="mx-auto max-w-7xl space-y-6">
          <div className="h-10 w-72 animate-pulse rounded-md bg-neutral-100" />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[0, 1, 2, 3].map((idx) => (
              <div key={idx} className="h-36 animate-pulse rounded-md bg-neutral-100" />
            ))}
          </div>
          <div className="h-80 animate-pulse rounded-md bg-neutral-100" />
        </div>
      </div>
    );
  }

  if (loadError || !datasets || !analytics) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white p-6">
        <div className="max-w-md rounded-md border border-neutral-200 p-6 text-center">
          <h1 className="font-serif-display text-xl font-bold text-[#1B1B2F]">
            Unable to Load Operations Data
          </h1>
          <p className="mt-2 text-xs text-[#6B7280]">{loadError}</p>
          <button
            type="button"
            onClick={loadDefaults}
            className="mt-4 rounded-md bg-[#02808F] px-4 py-2 text-xs font-semibold text-white hover:bg-[#00A795]"
          >
            Retry Loading
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`min-h-screen bg-white text-[#1B1B2F] transition-all duration-200 ${
        isChatOpen ? 'sm:pr-[400px]' : ''
      }`}
    >
      {/* Top Bar */}
      <header className="no-print sticky top-0 z-30 border-b border-neutral-200 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-6 px-4 py-3.5 sm:px-8">
          {/* Zone 1: Brand */}
          <div className="flex shrink-0 items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#0A2E36] text-[#00A795]">
              <Building2 className="h-4 w-4" />
            </div>
            <div>
              <div className="font-serif-display text-base font-bold tracking-tight text-[#1B1B2F]">
                Meridian HealthOps
              </div>
              <div className="font-mono-data text-[10px] tracking-wider text-[#02808F] uppercase">
                Hospital Operations Suite
              </div>
            </div>
          </div>

          {/* Zone 2: Navigation Tabs */}
          <nav className="hidden items-center gap-1 overflow-x-auto lg:flex">
            {NAV_TABS.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`whitespace-nowrap shrink-0 rounded-md px-3.5 py-2 text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-[#0A2E36] text-white'
                      : 'text-[#6B7280] hover:bg-neutral-100 hover:text-[#1B1B2F]'
                  }`}
                >
                  <span className={`font-mono-data mr-1.5 ${active ? 'text-[#00A795]' : 'text-[#02808F]'}`}>
                    {tab.code}
                  </span>
                  {tab.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Actions */}
          <div className="flex shrink-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setIsMappingOpen(true)}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-neutral-300 bg-white px-3 py-2 text-xs font-semibold text-[#1B1B2F] transition-colors hover:bg-neutral-50"
            >
              <FileSpreadsheet className="h-3.5 w-3.5 text-[#02808F]" />
              <span className="hidden sm:inline">Upload / Map CSV</span>
            </button>
            <button
              type="button"
              onClick={() => setIsChatOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md bg-[#02808F] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#00A795]"
            >
              <Bot className="h-3.5 w-3.5" />
              <span>AI Analyst</span>
            </button>
          </div>
        </div>

        {/* Tablet/Mobile Tab Row */}
        <div className="flex gap-1 overflow-x-auto border-t border-neutral-200 px-4 py-2 lg:hidden">
          {NAV_TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`whitespace-nowrap shrink-0 rounded-md px-3 py-1.5 text-xs font-semibold ${
                  active ? 'bg-[#0A2E36] text-white' : 'text-[#6B7280]'
                }`}
              >
                {tab.code} · {tab.label}
              </button>
            );
          })}
        </div>

        {/* Global Filter Bar */}
        <div className="border-t border-neutral-200 bg-neutral-50/70">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-8">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2">
                <label htmlFor="dept-filter" className="text-xs font-semibold text-[#1B1B2F]">
                  Department
                </label>
                <select
                  id="dept-filter"
                  value={filters.department}
                  onChange={(e) =>
                    setFilters((prev) => ({ ...prev, department: e.target.value }))
                  }
                  className="rounded-md border border-neutral-300 bg-white px-2.5 py-1.5 text-xs font-medium text-[#1B1B2F]"
                >
                  <option value="All">All Departments ({datasets.quality.departments.length})</option>
                  {datasets.quality.departments.map((dept) => (
                    <option key={dept} value={dept}>
                      {dept}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-2">
                <Calendar className="h-3.5 w-3.5 text-[#02808F]" />
                <input
                  type="date"
                  value={filters.startDate}
                  min={datasets.quality.dateMin}
                  max={filters.endDate}
                  onChange={(e) =>
                    setFilters((prev) => ({ ...prev, startDate: e.target.value }))
                  }
                  className="font-mono-data rounded-md border border-neutral-300 bg-white px-2 py-1 text-xs text-[#1B1B2F]"
                  aria-label="Start date"
                />
                <span className="text-xs text-[#6B7280]">to</span>
                <input
                  type="date"
                  value={filters.endDate}
                  min={filters.startDate}
                  max={datasets.quality.dateMax}
                  onChange={(e) =>
                    setFilters((prev) => ({ ...prev, endDate: e.target.value }))
                  }
                  className="font-mono-data rounded-md border border-neutral-300 bg-white px-2 py-1 text-xs text-[#1B1B2F]"
                  aria-label="End date"
                />
              </div>

              {(filters.department !== 'All' ||
                filters.startDate !== datasets.quality.dateMin ||
                filters.endDate !== datasets.quality.dateMax) && (
                <button
                  type="button"
                  onClick={() =>
                    setFilters({
                      department: 'All',
                      startDate: datasets.quality.dateMin,
                      endDate: datasets.quality.dateMax,
                    })
                  }
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#02808F] hover:text-[#0A2E36]"
                >
                  <RotateCcw className="h-3 w-3" />
                  Reset
                </button>
              )}
            </div>

            <div className="font-mono-data text-[11px] text-[#6B7280]">
              {analytics.kpis.patientRecordCount.toLocaleString()} Admissions ·{' '}
              {analytics.filteredDailyOps.length.toLocaleString()} Dept-Days ·{' '}
              {analytics.kpis.totalRosteredStaff} Rostered Staff
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-8 sm:py-10">
        {activeTab === 'insights' && (
          <ExecutiveSummaryView
            analytics={analytics}
            quality={datasets.quality}
            onNavigateTab={setActiveTab}
          />
        )}
        {activeTab === 'admissions' && <AdmissionsView analytics={analytics} />}
        {activeTab === 'workload' && <WorkloadView analytics={analytics} />}
        {activeTab === 'forecast' && (
          <ForecastView
            datasets={datasets}
            analytics={analytics}
            department={filters.department}
            forecastHorizon={forecastHorizon}
            forecastMetric={forecastMetric}
            onChangeHorizon={setForecastHorizon}
            onChangeMetric={setForecastMetric}
          />
        )}
      </main>

      {/* Column Mapping / Upload Modal */}
      {isMappingOpen ? (
        <ColumnMappingModal
          key={pendingMapping?.fileName || 'upload-modal'}
          pending={pendingMapping}
          onClose={() => {
            setIsMappingOpen(false);
            setPendingMapping(null);
          }}
          onApplyMapping={handleApplyMapping}
          onUploadFile={handleUploadFile}
          onResetDefaults={loadDefaults}
        />
      ) : null}

      {/* Embedded AI Chatbot Drawer */}
      <AiChatDrawer
        isOpen={isChatOpen}
        onToggleOpen={setIsChatOpen}
        datasets={datasets}
        filters={filters}
        onApplyForecastAction={handleApplyForecastAction}
        onJumpToForecast={() => setActiveTab('forecast')}
      />
    </div>
  );
}
