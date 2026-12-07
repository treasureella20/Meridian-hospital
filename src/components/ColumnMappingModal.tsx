import { useState } from 'react';
import { CheckCircle2, FileSpreadsheet, RotateCcw, Upload, X } from 'lucide-react';
import type { DatasetKind, PendingMappingPayload } from '../types/hospital';
import {
  autoDetectMapping,
  CANONICAL_FIELDS,
  checkMissingRequiredFields,
} from '../utils/columnMapper';

interface ColumnMappingModalProps {
  pending: PendingMappingPayload | null;
  onClose: () => void;
  onApplyMapping: (
    kind: DatasetKind,
    mapping: Record<string, string>,
    rawRows: Record<string, string>[],
    fileName: string
  ) => void;
  onUploadFile: (file: File) => void;
  onResetDefaults: () => void;
}

const KIND_LABELS: Record<DatasetKind, string> = {
  admissions: 'Patient Admissions Log',
  daily_operations: 'Daily Department Operations',
  staff_roster: 'Staff Roster',
  department_capacity: 'Department Bed & Staff Targets',
};

export function ColumnMappingModal({
  pending,
  onClose,
  onApplyMapping,
  onUploadFile,
  onResetDefaults,
}: ColumnMappingModalProps) {
  const [kind, setKind] = useState<DatasetKind>(pending?.kind || 'daily_operations');
  const [mapping, setMapping] = useState<Record<string, string>>(
    pending?.initialMapping || {}
  );

  const handleKindChange = (newKind: DatasetKind) => {
    setKind(newKind);
    if (pending) {
      setMapping(autoDetectMapping(pending.headers, newKind));
    }
  };

  const missingRequired = pending ? checkMissingRequiredFields(kind, mapping) : [];
  const fieldSpecs = CANONICAL_FIELDS[kind];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A2E36]/60 p-4 backdrop-blur-xs">
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-md border border-neutral-200 bg-white shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between bg-[#0A2E36] px-6 py-4 text-white">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#00A795] text-[#0A2E36]">
              <FileSpreadsheet className="h-4 w-4" />
            </div>
            <div>
              <h3 className="font-serif-display text-lg font-bold">
                Dataset Upload & Column Mapping
              </h3>
              <p className="text-xs text-white/80">
                {pending
                  ? `Mapping columns from "${pending.fileName}" (${pending.rawRows.length.toLocaleString()} rows)`
                  : 'Upload a custom hospital CSV or restore bundled datasets'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1.5 text-white/80 transition-colors hover:bg-white/10 hover:text-white"
            aria-label="Close mapping modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-5 overflow-y-auto p-6">
          {/* File Drop/Upload Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-dashed border-[#02808F] bg-teal-50/40 p-4">
            <div className="text-xs text-[#1B1B2F]">
              <span className="font-semibold">Load a new CSV dataset:</span> Columns auto-map on upload; adjust any mismatches below.
            </div>
            <div className="flex items-center gap-2">
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-md bg-[#02808F] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#00A795]">
                <Upload className="h-3.5 w-3.5" />
                Choose CSV File
                <input
                  type="file"
                  accept=".csv,text/csv"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) onUploadFile(f);
                    e.target.value = '';
                  }}
                />
              </label>
              <button
                type="button"
                onClick={() => {
                  onResetDefaults();
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 rounded-md border border-neutral-300 bg-white px-3 py-2 text-xs font-semibold text-[#1B1B2F] hover:bg-neutral-50"
              >
                <RotateCcw className="h-3.5 w-3.5 text-[#02808F]" />
                Restore Bundled Data
              </button>
            </div>
          </div>

          {pending ? (
            <>
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <label className="block text-xs font-semibold text-[#1B1B2F]">
                    Target Hospital Table
                  </label>
                  <p className="text-[11px] text-[#6B7280]">
                    Auto-detected schema — switch if this CSV belongs to another table
                  </p>
                </div>
                <select
                  value={kind}
                  onChange={(e) => handleKindChange(e.target.value as DatasetKind)}
                  className="rounded-md border border-neutral-300 bg-white px-3 py-2 text-xs font-semibold text-[#1B1B2F]"
                >
                  {(Object.keys(KIND_LABELS) as DatasetKind[]).map((k) => (
                    <option key={k} value={k}>
                      {KIND_LABELS[k]}
                    </option>
                  ))}
                </select>
              </div>

              {missingRequired.length > 0 ? (
                <div className="rounded-md border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900">
                  Required fields missing mapping:{' '}
                  <span className="font-semibold">{missingRequired.join(', ')}</span>
                </div>
              ) : (
                <div className="flex items-center gap-2 rounded-md border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
                  <CheckCircle2 className="h-4 w-4 text-emerald-700" />
                  All required fields for {KIND_LABELS[kind]} are mapped.
                </div>
              )}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {fieldSpecs.map((spec) => (
                  <div
                    key={spec.key}
                    className="flex items-center justify-between gap-3 rounded-md border border-neutral-200 px-3 py-2"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-xs font-semibold text-[#1B1B2F]">
                        {spec.label}
                        {spec.required ? <span className="ml-1 text-red-600">*</span> : null}
                      </div>
                      <div className="font-mono-data text-[10px] text-[#6B7280]">
                        {spec.key}
                      </div>
                    </div>
                    <select
                      value={mapping[spec.key] || ''}
                      onChange={(e) =>
                        setMapping((prev) => ({ ...prev, [spec.key]: e.target.value }))
                      }
                      className="w-44 shrink-0 rounded-md border border-neutral-300 bg-white px-2 py-1.5 text-xs text-[#1B1B2F]"
                    >
                      <option value="">— Unmapped —</option>
                      {pending.headers.map((h) => (
                        <option key={h} value={h}>
                          {h}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
            </>
          ) : null}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 border-t border-neutral-200 bg-neutral-50 px-6 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-neutral-300 bg-white px-4 py-2 text-xs font-semibold text-[#1B1B2F] hover:bg-neutral-50"
          >
            Cancel
          </button>
          {pending ? (
            <button
              type="button"
              disabled={missingRequired.length > 0}
              onClick={() =>
                onApplyMapping(kind, mapping, pending.rawRows, pending.fileName)
              }
              className="rounded-md bg-[#02808F] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#00A795] disabled:cursor-not-allowed disabled:opacity-50"
            >
              Apply Dataset to Dashboard
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
