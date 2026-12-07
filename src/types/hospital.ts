export type DashboardTab = 'insights' | 'admissions' | 'workload' | 'forecast';

export type ForecastMetric = 'admissions' | 'occupancy' | 'staffing';

export type DatasetKind =
  | 'admissions'
  | 'daily_operations'
  | 'staff_roster'
  | 'department_capacity';

export interface PatientRecord {
  patientId: string;
  patientName: string;
  age: number | null;
  gender: string;
  department: string;
  attendingPhysician: string;
  arrivalDate: string; // YYYY-MM-DD
  arrivalTime: string; // HH:MM
  arrivalHour: number | null;
  dayOfWeek: string;
  timeSeenByClinician: string;
  waitTimeMinutes: number | null;
  serviceDurationMinutes: number | null;
  dischargeDate: string;
  lengthOfStayDays: number | null;
  diagnosisCategory: string;
  insuranceType: string;
  treatmentCostNGN: number | null;
  readmittedWithin30Days: boolean;
  patientSatisfactionScore: number | null;
  dischargeStatus: string;
}

export interface DailyOpRecord {
  date: string; // YYYY-MM-DD
  dayOfWeek: string;
  isWeekend: boolean;
  department: string;
  patientsAdmitted: number;
  patientsDischarged: number;
  patientsHandledTotal: number;
  doctorsOnDuty: number;
  nursesOnDuty: number;
  supportStaffOnDuty: number;
  totalStaffOnDuty: number;
  bedsAvailable: number;
  bedsOccupied: number;
  bedOccupancyRate: number;
  patientToStaffRatio: number;
  avgWaitTimeMinutes: number;
  overtimeHoursLogged: number;
  operationalEfficiencyScore: number;
}

export interface StaffRecord {
  staffId: string;
  staffName: string;
  gender: string;
  role: string;
  department: string;
  employmentType: string;
  yearsExperience: number | null;
}

export interface DepartmentCapacityRecord {
  department: string;
  bedsAvailable: number;
  targetDoctors: number;
  targetNurses: number;
  targetSupportStaff: number;
  targetTotalStaff: number;
  totalRosteredStaff: number;
}

export interface DataQualityAnomaly {
  id: string;
  severity: 'warning' | 'info' | 'critical';
  title: string;
  detail: string;
  affectedCount: number;
}

export interface DataQualityReport {
  admissionsRows: number;
  dailyOpsRows: number;
  staffRosterRows: number;
  capacityRows: number;
  skippedRows: number;
  missingFieldCounts: Record<string, number>;
  anomalies: DataQualityAnomaly[];
  dateMin: string;
  dateMax: string;
  departments: string[];
  loadedSources: {
    admissions: string;
    dailyOperations: string;
    staffRoster: string;
    departmentCapacity: string;
  };
}

export interface HospitalDatasets {
  admissions: PatientRecord[];
  dailyOperations: DailyOpRecord[];
  staffRoster: StaffRecord[];
  departmentCapacity: DepartmentCapacityRecord[];
  quality: DataQualityReport;
}

export interface FilterState {
  department: string; // 'All' or specific department
  startDate: string;
  endDate: string;
}

export interface ForecastPoint {
  date: string;
  label: string;
  actual: number | null;
  predicted: number | null;
  lowerBound: number | null;
  upperBound: number | null;
  isForecast: boolean;
}

export interface ForecastResult {
  metric: ForecastMetric;
  horizonDays: number;
  department: string;
  unit: string;
  series: ForecastPoint[];
  avgHistorical: number;
  avgProjected: number;
  peakProjected: number;
  peakDate: string;
  deltaPct: number;
  confidenceMargin: number;
  methodSummary: string;
}

export interface CanonicalFieldSpec {
  key: string;
  label: string;
  required: boolean;
  aliases: string[];
}

export interface PendingMappingPayload {
  fileName: string;
  kind: DatasetKind;
  headers: string[];
  rawRows: Record<string, string>[];
  initialMapping: Record<string, string>;
}
