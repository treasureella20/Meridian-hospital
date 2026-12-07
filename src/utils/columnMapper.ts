import Papa from 'papaparse';
import type {
  CanonicalFieldSpec,
  DailyOpRecord,
  DataQualityAnomaly,
  DataQualityReport,
  DatasetKind,
  DepartmentCapacityRecord,
  HospitalDatasets,
  PatientRecord,
  PendingMappingPayload,
  StaffRecord,
} from '../types/hospital';

export const CANONICAL_FIELDS: Record<DatasetKind, CanonicalFieldSpec[]> = {
  admissions: [
    { key: 'patientId', label: 'Patient ID', required: false, aliases: ['patientid', 'patient_id', 'id', 'mrn'] },
    { key: 'patientName', label: 'Patient Name', required: false, aliases: ['patientname', 'patient_name', 'name'] },
    { key: 'age', label: 'Age', required: false, aliases: ['age', 'patient_age'] },
    { key: 'gender', label: 'Gender / Sex', required: false, aliases: ['gender', 'sex'] },
    { key: 'department', label: 'Department', required: true, aliases: ['department', 'dept', 'ward', 'unit', 'service'] },
    { key: 'attendingPhysician', label: 'Attending Physician', required: false, aliases: ['attendingphysician', 'physician', 'doctor', 'clinician'] },
    { key: 'arrivalDate', label: 'Arrival / Admission Date', required: true, aliases: ['arrivaldate', 'arrival_date', 'admissiondate', 'admission_date', 'date', 'admit_date'] },
    { key: 'arrivalTime', label: 'Arrival Time', required: false, aliases: ['arrivaltime', 'arrival_time', 'admit_time', 'time'] },
    { key: 'dayOfWeek', label: 'Day of Week', required: false, aliases: ['dayofweek', 'day_of_week', 'day', 'weekday'] },
    { key: 'timeSeenByClinician', label: 'Time Seen by Clinician', required: false, aliases: ['timeseenbyclinician', 'time_seen', 'seen_time'] },
    { key: 'waitTimeMinutes', label: 'Wait Time (Minutes)', required: true, aliases: ['waittime_minutes', 'waittime', 'wait_time', 'waiting_time_minutes', 'wait_min'] },
    { key: 'serviceDurationMinutes', label: 'Service Duration (Min)', required: false, aliases: ['serviceduration_minutes', 'service_duration', 'duration_minutes'] },
    { key: 'dischargeDate', label: 'Discharge Date', required: false, aliases: ['dischargedate', 'discharge_date'] },
    { key: 'lengthOfStayDays', label: 'Length of Stay (Days)', required: false, aliases: ['lengthofstay_days', 'los', 'length_of_stay'] },
    { key: 'diagnosisCategory', label: 'Diagnosis Category', required: false, aliases: ['diagnosiscategory', 'diagnosis', 'primary_diagnosis'] },
    { key: 'insuranceType', label: 'Insurance Type', required: false, aliases: ['insurancetype', 'insurance', 'payer'] },
    { key: 'treatmentCostNGN', label: 'Treatment Cost', required: false, aliases: ['treatmentcost_ngn', 'treatmentcost', 'cost', 'billing_amount'] },
    { key: 'readmittedWithin30Days', label: '30-Day Readmission', required: false, aliases: ['readmittedwithin30days', 'readmitted', 'readmission'] },
    { key: 'patientSatisfactionScore', label: 'Patient Satisfaction', required: false, aliases: ['patientsatisfactionscore', 'satisfaction', 'sat_score'] },
    { key: 'dischargeStatus', label: 'Discharge Status', required: false, aliases: ['dischargestatus', 'outcome', 'disposition'] },
  ],
  daily_operations: [
    { key: 'date', label: 'Date', required: true, aliases: ['date', 'ops_date', 'log_date', 'day_date'] },
    { key: 'dayOfWeek', label: 'Day of Week', required: false, aliases: ['dayofweek', 'day_of_week', 'weekday'] },
    { key: 'isWeekend', label: 'Is Weekend', required: false, aliases: ['isweekend', 'is_weekend', 'weekend'] },
    { key: 'department', label: 'Department', required: true, aliases: ['department', 'dept', 'ward', 'unit'] },
    { key: 'patientsAdmitted', label: 'Patients Admitted', required: true, aliases: ['patientsadmitted', 'admissions', 'admitted', 'daily_admissions'] },
    { key: 'patientsDischarged', label: 'Patients Discharged', required: false, aliases: ['patientsdischarged', 'discharged', 'discharges'] },
    { key: 'patientsHandledTotal', label: 'Total Patients Handled', required: false, aliases: ['patientshandled_total', 'patients_handled', 'total_patients', 'census'] },
    { key: 'doctorsOnDuty', label: 'Doctors on Duty', required: false, aliases: ['doctorsonduty', 'doctors', 'physicians_on_duty'] },
    { key: 'nursesOnDuty', label: 'Nurses on Duty', required: false, aliases: ['nursesonduty', 'nurses', 'nurses_on_duty'] },
    { key: 'supportStaffOnDuty', label: 'Support Staff on Duty', required: false, aliases: ['supportstaffonduty', 'support_staff', 'support'] },
    { key: 'bedsAvailable', label: 'Beds Available', required: false, aliases: ['bedsavailable', 'beds_total', 'bed_capacity'] },
    { key: 'bedsOccupied', label: 'Beds Occupied', required: false, aliases: ['bedsoccupied', 'occupied_beds'] },
    { key: 'bedOccupancyRate', label: 'Bed Occupancy Rate (%)', required: true, aliases: ['bedoccupancyrate_%', 'bedoccupancyrate', 'bed_occupancy', 'occupancy_pct', 'occupancy_rate'] },
    { key: 'patientToStaffRatio', label: 'Patient-to-Staff Ratio', required: false, aliases: ['patienttostaffratio', 'patient_staff_ratio', 'staff_ratio'] },
    { key: 'avgWaitTimeMinutes', label: 'Avg Wait Time (Min)', required: false, aliases: ['avgwaittime_minutes', 'avg_wait_time', 'wait_minutes'] },
    { key: 'overtimeHoursLogged', label: 'Overtime Hours Logged', required: false, aliases: ['overtimehours_logged', 'overtime_hours', 'overtime'] },
    { key: 'operationalEfficiencyScore', label: 'Efficiency Score', required: false, aliases: ['operationalefficiencyscore', 'efficiency_score', 'efficiency'] },
  ],
  staff_roster: [
    { key: 'staffId', label: 'Staff ID', required: false, aliases: ['staffid', 'staff_id', 'employee_id', 'id'] },
    { key: 'staffName', label: 'Staff Name', required: true, aliases: ['staffname', 'staff_name', 'name', 'full_name'] },
    { key: 'gender', label: 'Gender', required: false, aliases: ['gender', 'sex'] },
    { key: 'role', label: 'Role', required: true, aliases: ['role', 'title', 'staff_role', 'position'] },
    { key: 'department', label: 'Department', required: true, aliases: ['department', 'dept', 'unit'] },
    { key: 'employmentType', label: 'Employment Type', required: false, aliases: ['employmenttype', 'employment_type', 'contract_type'] },
    { key: 'yearsExperience', label: 'Years Experience', required: false, aliases: ['yearsexperience', 'years_experience', 'experience'] },
  ],
  department_capacity: [
    { key: 'department', label: 'Department', required: true, aliases: ['department', 'dept', 'unit'] },
    { key: 'bedsAvailable', label: 'Beds Available', required: true, aliases: ['bedsavailable', 'beds', 'bed_capacity'] },
    { key: 'targetDoctors', label: 'Target Doctors', required: false, aliases: ['targetdoctors', 'target_doctors', 'doctors_target'] },
    { key: 'targetNurses', label: 'Target Nurses', required: false, aliases: ['targetnurses', 'target_nurses', 'nurses_target'] },
    { key: 'targetSupportStaff', label: 'Target Support Staff', required: false, aliases: ['targetsupportstaff', 'target_support', 'support_target'] },
    { key: 'totalRosteredStaff', label: 'Total Rostered Staff', required: false, aliases: ['totalrosteredstaff', 'rostered_staff', 'total_staff'] },
  ],
};

function normalizeHeader(h: string): string {
  return h.toLowerCase().replace(/[^a-z0-9]/g, '');
}

export function autoDetectMapping(headers: string[], kind: DatasetKind): Record<string, string> {
  const specs = CANONICAL_FIELDS[kind];
  const normalizedMap = new Map<string, string>();
  headers.forEach((h) => normalizedMap.set(normalizeHeader(h), h));

  const result: Record<string, string> = {};
  for (const spec of specs) {
    let matched = '';
    for (const alias of spec.aliases) {
      const cleanAlias = normalizeHeader(alias);
      if (normalizedMap.has(cleanAlias)) {
        matched = normalizedMap.get(cleanAlias)!;
        break;
      }
    }
    if (!matched) {
      for (const h of headers) {
        const nh = normalizeHeader(h);
        if (spec.aliases.some((a) => nh.includes(normalizeHeader(a)))) {
          matched = h;
          break;
        }
      }
    }
    result[spec.key] = matched;
  }
  return result;
}

export function detectDatasetKind(headers: string[]): DatasetKind {
  const joined = headers.map(normalizeHeader).join(' ');
  if (joined.includes('bedoccupancy') || joined.includes('patientshandled') || joined.includes('overtime')) {
    return 'daily_operations';
  }
  if (joined.includes('patientid') || joined.includes('arrivaldate') || joined.includes('diagnosiscategory')) {
    return 'admissions';
  }
  if (joined.includes('staffid') || joined.includes('employmenttype') || joined.includes('yearsexperience')) {
    return 'staff_roster';
  }
  if (joined.includes('targetdoctors') || joined.includes('targetnurses')) {
    return 'department_capacity';
  }
  return 'daily_operations';
}

export function parseCsvText(csvText: string): { headers: string[]; rows: Record<string, string>[] } {
  const parsed = Papa.parse<Record<string, string>>(csvText.trim(), {
    header: true,
    skipEmptyLines: true,
    transformHeader: (h) => h.trim(),
  });
  const headers = parsed.meta.fields || [];
  return { headers, rows: parsed.data || [] };
}

function toNum(val: unknown): number | null {
  if (val === undefined || val === null) return null;
  const cleaned = String(val).replace(/[%,₦$,\s]/g, '').trim();
  if (!cleaned) return null;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
}

function toStr(val: unknown, fallback = ''): string {
  if (val === undefined || val === null) return fallback;
  const s = String(val).trim();
  return s || fallback;
}

function normalizeDateStr(raw: string): string {
  const s = raw.trim();
  if (!s) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  const d = new Date(s);
  if (Number.isNaN(d.getTime())) return '';
  return d.toISOString().slice(0, 10);
}

function parseHour(timeStr: string): number | null {
  if (!timeStr) return null;
  const match = timeStr.match(/^(\d{1,2})[:.]/);
  if (!match) return null;
  const h = Number(match[1]);
  return h >= 0 && h <= 23 ? h : null;
}

function deriveDayOfWeek(dateStr: string): string {
  const d = new Date(`${dateStr}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return 'Unknown';
  return ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][d.getUTCDay()];
}

export function transformAdmissions(
  rows: Record<string, string>[],
  mapping: Record<string, string>
): { records: PatientRecord[]; skipped: number; missingCounts: Record<string, number> } {
  const records: PatientRecord[] = [];
  let skipped = 0;
  const missingCounts: Record<string, number> = {};

  const get = (row: Record<string, string>, key: string) => {
    const col = mapping[key];
    return col ? row[col] : undefined;
  };

  const trackMissing = (field: string, val: unknown) => {
    if (val === null || val === undefined || val === '') {
      missingCounts[field] = (missingCounts[field] || 0) + 1;
    }
  };

  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    const department = toStr(get(r, 'department'));
    const arrivalDate = normalizeDateStr(toStr(get(r, 'arrivalDate')));
    if (!department || !arrivalDate) {
      skipped++;
      continue;
    }

    const arrivalTime = toStr(get(r, 'arrivalTime'), '09:00');
    const waitTimeMinutes = toNum(get(r, 'waitTimeMinutes'));
    const timeSeenByClinician = toStr(get(r, 'timeSeenByClinician'));
    const patientSatisfactionScore = toNum(get(r, 'patientSatisfactionScore'));

    trackMissing('TimeSeenByClinician', timeSeenByClinician);
    trackMissing('PatientSatisfactionScore', patientSatisfactionScore);
    trackMissing('WaitTime_Minutes', waitTimeMinutes);

    const dayOfWeek = toStr(get(r, 'dayOfWeek'), deriveDayOfWeek(arrivalDate));
    const readmittedStr = toStr(get(r, 'readmittedWithin30Days')).toLowerCase();

    records.push({
      patientId: toStr(get(r, 'patientId'), `PT-${i + 1}`),
      patientName: toStr(get(r, 'patientName'), `Patient ${i + 1}`),
      age: toNum(get(r, 'age')),
      gender: toStr(get(r, 'gender'), 'Unspecified'),
      department,
      attendingPhysician: toStr(get(r, 'attendingPhysician'), 'On-Call Clinician'),
      arrivalDate,
      arrivalTime,
      arrivalHour: parseHour(arrivalTime),
      dayOfWeek,
      timeSeenByClinician,
      waitTimeMinutes,
      serviceDurationMinutes: toNum(get(r, 'serviceDurationMinutes')),
      dischargeDate: normalizeDateStr(toStr(get(r, 'dischargeDate'))),
      lengthOfStayDays: toNum(get(r, 'lengthOfStayDays')),
      diagnosisCategory: toStr(get(r, 'diagnosisCategory'), 'General Consultation'),
      insuranceType: toStr(get(r, 'insuranceType'), 'Unspecified'),
      treatmentCostNGN: toNum(get(r, 'treatmentCostNGN')),
      readmittedWithin30Days: readmittedStr === 'yes' || readmittedStr === 'true' || readmittedStr === '1',
      patientSatisfactionScore,
      dischargeStatus: toStr(get(r, 'dischargeStatus'), 'Discharged - Recovered'),
    });
  }

  return { records, skipped, missingCounts };
}

export function transformDailyOps(
  rows: Record<string, string>[],
  mapping: Record<string, string>
): { records: DailyOpRecord[]; skipped: number; missingCounts: Record<string, number> } {
  const records: DailyOpRecord[] = [];
  let skipped = 0;
  const missingCounts: Record<string, number> = {};

  const get = (row: Record<string, string>, key: string) => {
    const col = mapping[key];
    return col ? row[col] : undefined;
  };

  for (const r of rows) {
    const date = normalizeDateStr(toStr(get(r, 'date')));
    const department = toStr(get(r, 'department'));
    if (!date || !department) {
      skipped++;
      continue;
    }

    const dayOfWeek = toStr(get(r, 'dayOfWeek'), deriveDayOfWeek(date));
    const isWeekendRaw = toStr(get(r, 'isWeekend')).toLowerCase();
    const isWeekend =
      isWeekendRaw ? isWeekendRaw === 'yes' || isWeekendRaw === 'true' : dayOfWeek === 'Saturday' || dayOfWeek === 'Sunday';

    const patientsAdmitted = toNum(get(r, 'patientsAdmitted')) ?? 0;
    const patientsDischarged = toNum(get(r, 'patientsDischarged')) ?? 0;
    const doctorsOnDuty = toNum(get(r, 'doctorsOnDuty')) ?? 0;
    const nursesOnDuty = toNum(get(r, 'nursesOnDuty')) ?? 0;
    const supportStaffOnDuty = toNum(get(r, 'supportStaffOnDuty')) ?? 0;
    const totalStaffOnDuty = doctorsOnDuty + nursesOnDuty + supportStaffOnDuty;

    const bedsAvailable = toNum(get(r, 'bedsAvailable')) ?? 0;
    const bedsOccupied = toNum(get(r, 'bedsOccupied')) ?? 0;
    const bedOccupancyRate =
      toNum(get(r, 'bedOccupancyRate')) ?? (bedsAvailable > 0 ? Number(((bedsOccupied / bedsAvailable) * 100).toFixed(1)) : 0);

    const patientsHandledTotal = toNum(get(r, 'patientsHandledTotal')) ?? Math.max(patientsAdmitted, bedsOccupied);
    const patientToStaffRatio =
      toNum(get(r, 'patientToStaffRatio')) ??
      (totalStaffOnDuty > 0 ? Number((patientsHandledTotal / totalStaffOnDuty).toFixed(2)) : 0);

    const avgWaitTimeMinutes = toNum(get(r, 'avgWaitTimeMinutes')) ?? 0;
    const overtimeRaw = toNum(get(r, 'overtimeHoursLogged'));
    if (overtimeRaw === null) {
      missingCounts['OvertimeHours_Logged'] = (missingCounts['OvertimeHours_Logged'] || 0) + 1;
    }
    const overtimeHoursLogged = overtimeRaw ?? 0;
    const operationalEfficiencyScore = toNum(get(r, 'operationalEfficiencyScore')) ?? 0;

    records.push({
      date,
      dayOfWeek,
      isWeekend,
      department,
      patientsAdmitted,
      patientsDischarged,
      patientsHandledTotal,
      doctorsOnDuty,
      nursesOnDuty,
      supportStaffOnDuty,
      totalStaffOnDuty,
      bedsAvailable,
      bedsOccupied,
      bedOccupancyRate,
      patientToStaffRatio,
      avgWaitTimeMinutes,
      overtimeHoursLogged,
      operationalEfficiencyScore,
    });
  }

  return { records, skipped, missingCounts };
}

export function transformStaffRoster(
  rows: Record<string, string>[],
  mapping: Record<string, string>
): { records: StaffRecord[]; skipped: number } {
  const records: StaffRecord[] = [];
  let skipped = 0;
  const get = (row: Record<string, string>, key: string) => (mapping[key] ? row[mapping[key]] : undefined);

  rows.forEach((r, idx) => {
    const department = toStr(get(r, 'department'));
    const staffName = toStr(get(r, 'staffName'));
    if (!department || !staffName) {
      skipped++;
      return;
    }
    records.push({
      staffId: toStr(get(r, 'staffId'), `ST-${idx + 1}`),
      staffName,
      gender: toStr(get(r, 'gender'), 'Unspecified'),
      role: toStr(get(r, 'role'), 'Staff'),
      department,
      employmentType: toStr(get(r, 'employmentType'), 'Full-Time'),
      yearsExperience: toNum(get(r, 'yearsExperience')),
    });
  });

  return { records, skipped };
}

export function transformDepartmentCapacity(
  rows: Record<string, string>[],
  mapping: Record<string, string>
): { records: DepartmentCapacityRecord[]; skipped: number } {
  const records: DepartmentCapacityRecord[] = [];
  let skipped = 0;
  const get = (row: Record<string, string>, key: string) => (mapping[key] ? row[mapping[key]] : undefined);

  for (const r of rows) {
    const department = toStr(get(r, 'department'));
    if (!department) {
      skipped++;
      continue;
    }
    const targetDoctors = toNum(get(r, 'targetDoctors')) ?? 0;
    const targetNurses = toNum(get(r, 'targetNurses')) ?? 0;
    const targetSupportStaff = toNum(get(r, 'targetSupportStaff')) ?? 0;
    records.push({
      department,
      bedsAvailable: toNum(get(r, 'bedsAvailable')) ?? 0,
      targetDoctors,
      targetNurses,
      targetSupportStaff,
      targetTotalStaff: targetDoctors + targetNurses + targetSupportStaff,
      totalRosteredStaff: toNum(get(r, 'totalRosteredStaff')) ?? 0,
    });
  }

  return { records, skipped };
}

export function buildQualityReport(
  admissions: PatientRecord[],
  dailyOperations: DailyOpRecord[],
  staffRoster: StaffRecord[],
  departmentCapacity: DepartmentCapacityRecord[],
  skippedRows: number,
  missingFieldCounts: Record<string, number>,
  loadedSources: DataQualityReport['loadedSources']
): DataQualityReport {
  const allDates = [
    ...dailyOperations.map((d) => d.date),
    ...admissions.map((a) => a.arrivalDate),
  ].filter(Boolean);
  allDates.sort();

  const deptSet = new Set<string>([
    ...departmentCapacity.map((c) => c.department),
    ...dailyOperations.map((d) => d.department),
    ...admissions.map((a) => a.department),
  ]);

  const anomalies: DataQualityAnomaly[] = [];

  // Anomaly 1: OvertimeHours_Logged all zero despite high ratios
  const nonZeroOvertime = dailyOperations.filter((d) => d.overtimeHoursLogged > 0).length;
  const highStrainShifts = dailyOperations.filter((d) => d.patientToStaffRatio >= 0.85).length;
  if (dailyOperations.length > 0 && nonZeroOvertime === 0 && highStrainShifts > 0) {
    anomalies.push({
      id: 'zero-overtime-audit',
      severity: 'warning',
      title: 'OvertimeHours_Logged is 0.0 across all daily department logs',
      detail: `All ${dailyOperations.length.toLocaleString()} daily logs record 0.0 hrs despite ${highStrainShifts.toLocaleString()} high-strain shifts (Patient-to-Staff >= 0.85). Dashboard models estimated overtime exposure transparently.`,
      affectedCount: highStrainShifts,
    });
  }

  // Anomaly 2: Bed saturation >= 95% / 100%
  const fullBedSpikes = dailyOperations.filter((d) => d.bedOccupancyRate >= 95).length;
  if (fullBedSpikes > 0) {
    anomalies.push({
      id: 'bed-saturation-spikes',
      severity: 'critical',
      title: 'Frequent near-capacity bed occupancy spikes (>= 95%)',
      detail: `${fullBedSpikes.toLocaleString()} department-day logs hit >= 95% occupancy, creating overflow wait-time escalation.`,
      affectedCount: fullBedSpikes,
    });
  }

  // Anomaly 3: Sparse missing fields in admissions
  const missingTotal = Object.values(missingFieldCounts).reduce((a, b) => a + b, 0);
  if (missingTotal > 0 || skippedRows > 0) {
    const breakdown = Object.entries(missingFieldCounts)
      .map(([k, v]) => `${k}: ${v}`)
      .join(', ');
    anomalies.push({
      id: 'sparse-missing-values',
      severity: 'info',
      title: 'Sparse null values handled gracefully',
      detail: `${missingTotal} missing optional cells excluded from denominator averages (${breakdown || 'none'})${skippedRows > 0 ? `; ${skippedRows} malformed rows skipped` : ''}.`,
      affectedCount: missingTotal + skippedRows,
    });
  }

  return {
    admissionsRows: admissions.length,
    dailyOpsRows: dailyOperations.length,
    staffRosterRows: staffRoster.length,
    capacityRows: departmentCapacity.length,
    skippedRows,
    missingFieldCounts,
    anomalies,
    dateMin: allDates[0] || '2025-01-01',
    dateMax: allDates[allDates.length - 1] || '2025-12-31',
    departments: Array.from(deptSet).sort(),
    loadedSources,
  };
}

export async function loadBuiltInDatasets(): Promise<HospitalDatasets> {
  const [admRes, opsRes, staffRes, capRes] = await Promise.all([
    fetch('/data/patients_admissions.csv'),
    fetch('/data/daily_operations.csv'),
    fetch('/data/staff_roster.csv'),
    fetch('/data/department_capacity.csv'),
  ]);

  if (!admRes.ok || !opsRes.ok || !staffRes.ok || !capRes.ok) {
    throw new Error('Failed to load bundled hospital CSV datasets.');
  }

  const [admText, opsText, staffText, capText] = await Promise.all([
    admRes.text(),
    opsRes.text(),
    staffRes.text(),
    capRes.text(),
  ]);

  const admCsv = parseCsvText(admText);
  const opsCsv = parseCsvText(opsText);
  const staffCsv = parseCsvText(staffText);
  const capCsv = parseCsvText(capText);

  const admResult = transformAdmissions(admCsv.rows, autoDetectMapping(admCsv.headers, 'admissions'));
  const opsResult = transformDailyOps(opsCsv.rows, autoDetectMapping(opsCsv.headers, 'daily_operations'));
  const staffResult = transformStaffRoster(staffCsv.rows, autoDetectMapping(staffCsv.headers, 'staff_roster'));
  const capResult = transformDepartmentCapacity(capCsv.rows, autoDetectMapping(capCsv.headers, 'department_capacity'));

  const missingFieldCounts = { ...admResult.missingCounts, ...opsResult.missingCounts };
  const skippedRows = admResult.skipped + opsResult.skipped + staffResult.skipped + capResult.skipped;

  const quality = buildQualityReport(
    admResult.records,
    opsResult.records,
    staffResult.records,
    capResult.records,
    skippedRows,
    missingFieldCounts,
    {
      admissions: 'patients_admissions.csv',
      dailyOperations: 'daily_operations.csv',
      staffRoster: 'staff_roster.csv',
      departmentCapacity: 'department_capacity.csv',
    }
  );

  return {
    admissions: admResult.records,
    dailyOperations: opsResult.records,
    staffRoster: staffResult.records,
    departmentCapacity: capResult.records,
    quality,
  };
}

export function checkMissingRequiredFields(kind: DatasetKind, mapping: Record<string, string>): string[] {
  return CANONICAL_FIELDS[kind]
    .filter((spec) => spec.required && !mapping[spec.key])
    .map((spec) => spec.label);
}

export function prepareUploadForMapping(fileName: string, csvText: string): PendingMappingPayload {
  const { headers, rows } = parseCsvText(csvText);
  const kind = detectDatasetKind(headers);
  const initialMapping = autoDetectMapping(headers, kind);
  return { fileName, kind, headers, rawRows: rows, initialMapping };
}
