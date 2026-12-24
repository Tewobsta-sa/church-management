import { useState } from "react";
import { X, Upload, ImagePlus, CheckCircle2, AlertCircle, Info } from "lucide-react";
import { studentService } from "../../services/studentService";
import { formatApiError } from "../../services/api";

export default function BulkPhotoImportModal({ isOpen, onClose, onSuccess }) {
  const [file, setFile] = useState(null);
  const [result, setResult] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg(null);
    setResult(null);
    if (!file) {
      setErrorMsg("Please select a ZIP file to upload.");
      return;
    }
    setIsSubmitting(true);
    try {
      const data = await studentService.bulkImportPictures(file);
      setResult(data);
      if (data?.matched_count > 0) {
        onSuccess?.();
      }
    } catch (err) {
      setErrorMsg(formatApiError(err, "Failed to import photos."));
    } finally {
      setIsSubmitting(false);
    }
  };

  const close = () => {
    setFile(null);
    setResult(null);
    setErrorMsg(null);
    onClose();
  };

  const hasReport =
    result &&
    (result.matched_count > 0 ||
      result.unmatched_files?.length > 0 ||
      result.skipped?.length > 0);

  return (
    <div className="ui-modal-backdrop">
      <div className="ui-modal-panel max-w-xl">
        {/* Header */}
        <div className="ui-modal-header">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-brand-50 flex items-center justify-center text-brand-600 border border-brand-100 font-bold shrink-0">
              <ImagePlus className="w-5 h-5" />
            </div>
            <div>
              <h2 className="ui-modal-title">Bulk Photo Upload</h2>
              <p className="text-xs uppercase tracking-wider text-brand-600 font-bold mt-0.5">
                ZIP of photos named by Student ID
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={close}
            className="ui-modal-close"
            aria-label="Close dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-7 py-6 space-y-5 custom-scrollbar">
          {/* Guidelines box */}
          <div className="text-xs text-slate-600 space-y-1.5 bg-slate-50 p-4 rounded-2xl border border-slate-200/80 font-medium">
            <p className="font-bold text-slate-800 flex items-center gap-1.5 mb-1 text-[11px] uppercase tracking-wider">
              <Info className="w-3.5 h-3.5 text-brand-600" /> How matching works:
            </p>
            <ul className="list-disc list-inside space-y-0.5 text-slate-500 pl-1">
              <li>Name each photo after the student's ID — e.g. <strong>REG001.jpg</strong> for <strong>REG/001</strong>.</li>
              <li>Dashes, underscores, spaces and slashes are ignored and matching is case-insensitive, so <strong>reg001.jpg</strong> or <strong>REG-001.jpg</strong> work too.</li>
              <li>Supported: jpg, jpeg, png, webp, gif — max 10MB per photo.</li>
              <li>Existing photos are replaced. Anything unmatched is reported, nothing is silently dropped.</li>
            </ul>
          </div>

          {/* File Input */}
          <div>
            <label className="ui-label mb-2">
              Select ZIP archive (.zip)
            </label>
            <input
              type="file"
              accept=".zip,application/zip,application/x-zip-compressed"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="block w-full text-xs text-slate-600 file:mr-4 file:py-2.5 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-black file:bg-brand-600 file:text-white hover:file:bg-brand-700 cursor-pointer border border-slate-200 rounded-2xl p-2 bg-slate-50"
            />
          </div>

          {errorMsg && (
            <div className="bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl p-3 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {hasReport && (
            <div className="rounded-2xl border border-slate-200 overflow-hidden text-xs">
              <div className="px-4 py-2.5 font-bold bg-emerald-50 text-emerald-800 border-b border-emerald-100 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                {result.matched_count} photo(s) attached to students
              </div>

              <div className="p-4 bg-slate-50 max-h-56 overflow-y-auto space-y-3 custom-scrollbar">
                {result.matched_count > 0 && (
                  <ul className="space-y-1 text-slate-600 text-[11px]">
                    {result.matched.slice(0, 30).map((m, i) => (
                      <li key={i} className="flex justify-between gap-3">
                        <span className="font-mono text-slate-500 truncate">{m.file}</span>
                        <span className="font-bold text-slate-700 truncate shrink-0">{m.student_id} — {m.name}</span>
                      </li>
                    ))}
                    {result.matched.length > 30 && (
                      <li className="text-slate-400 font-medium">…and {result.matched.length - 30} more</li>
                    )}
                  </ul>
                )}

                {result.unmatched_files?.length > 0 && (
                  <div>
                    <p className="font-bold text-amber-700 mb-1">No student matched ({result.unmatched_files.length}):</p>
                    <ul className="list-disc list-inside space-y-0.5 text-amber-700 text-[11px]">
                      {result.unmatched_files.slice(0, 30).map((f, i) => (
                        <li key={i} className="font-mono">{f}</li>
                      ))}
                      {result.unmatched_files.length > 30 && (
                        <li>…and {result.unmatched_files.length - 30} more</li>
                      )}
                    </ul>
                  </div>
                )}

                {result.skipped?.length > 0 && (
                  <div>
                    <p className="font-bold text-red-700 mb-1">Skipped ({result.skipped.length}):</p>
                    <ul className="list-disc list-inside space-y-0.5 text-red-600 text-[11px]">
                      {result.skipped.slice(0, 30).map((s, i) => (
                        <li key={i}><span className="font-mono">{s.file}</span> — {s.reason}</li>
                      ))}
                      {result.skipped.length > 30 && (
                        <li>…and {result.skipped.length - 30} more</li>
                      )}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Footer */}
          <div className="ui-modal-footer -mx-7 -mb-6 mt-4">
            <button
              type="button"
              onClick={close}
              className="ui-btn-secondary text-xs"
            >
              Close
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !file}
              className="ui-btn-primary text-xs uppercase tracking-wider"
            >
              <Upload className="w-4 h-4" />
              {isSubmitting ? "Uploading & Matching..." : "Upload Photos"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
