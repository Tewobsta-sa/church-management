import { useState, useRef, useEffect } from "react";
import { X, Download, Printer, QrCode, Moon } from "lucide-react";
import { QRCodeCanvas } from "qrcode.react";
import jsPDF from "jspdf";
import { captureElement } from "../../utils/pdfCapture";
import { useFeedback } from "../../context/FeedbackContext";
import { toEthiopianDate } from "../../utils/ethiopianDate";

const PREVIEW_BATCH = 45;
// Large exports: lower raster scale + JPEG quality keep hundreds of pages fast
// and the resulting PDF at a reasonable size, with no visible quality loss.
const LARGE_PAGE_COUNT = 20;

export default function IdCardExportModal({ isOpen, onClose, students = [] }) {
  const { notify } = useFeedback();
  const [downloading, setDownloading] = useState(false);
  const [printing, setPrinting] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState({ current: 0, total: 0 });
  // Hidden A4 sheets mount lazily (on export/print) so opening the modal with
  // hundreds of students doesn't render N extra QR codes + photos up front.
  const [sheetsMounted, setSheetsMounted] = useState(false);
  // Visible preview renders in batches for the same reason.
  const [previewLimit, setPreviewLimit] = useState(PREVIEW_BATCH);
  const containerRef = useRef(null);
  const exportPagesRef = useRef(null);

  useEffect(() => {
    setPreviewLimit(PREVIEW_BATCH);
    setSheetsMounted(false);
  }, [students, isOpen]);

  // Group students in chunks of 9 for exact 9 IDs per A4 page
  const chunkedPages = students.reduce((acc, st, i) => {
    const pageIndex = Math.floor(i / 9);
    if (!acc[pageIndex]) acc[pageIndex] = [];
    acc[pageIndex].push(st);
    return acc;
  }, []);

  if (!isOpen || students.length === 0) return null;

  // Color & category mapping according to requirement:
  // Htsanat -> Emerald Green
  // Maekelawyan -> Royal Blue
  // Wetatoch -> Cathedral Crimson
  // PreKG -> Golden Amber
  // Distance -> Teal / Slate
  const getCardTheme = (st) => {
    const track = (st.track || "").toLowerCase();
    const classification = (st.classification || "").toLowerCase();
    const progName = (st.section?.programType?.name || "").toLowerCase();
    const secName = (st.section?.name || st.section_name || "").toLowerCase();

    if (track === "prekg" || progName.includes("pre") || classification.includes("pre")) {
      return {
        headerGradient: "from-amber-600 via-amber-700 to-amber-900",
        borderClass: "border-amber-400/80 shadow-amber-900/10",
        badgeBg: "bg-amber-100 text-amber-900 border-amber-300",
        categoryTitleAm: "ቅድመ ሕፃናት",
        categoryTitleEn: "Pre-KG Program",
        accentColor: "#d97706",
      };
    }

    if (classification === "htsanat" || secName.includes("ሕፃናት") || progName.includes("htsanat")) {
      return {
        headerGradient: "from-emerald-700 via-emerald-800 to-emerald-950",
        borderClass: "border-emerald-500/80 shadow-emerald-900/10",
        badgeBg: "bg-emerald-100 text-emerald-900 border-emerald-300",
        categoryTitleAm: "ሕፃናት (1-4)",
        categoryTitleEn: "Htsanat (Grades 1-4)",
        accentColor: "#059669",
      };
    }

    if (classification === "maekelawyan" || secName.includes("ማዕከላውያን") || progName.includes("maekelawyan")) {
      return {
        headerGradient: "from-blue-700 via-blue-800 to-indigo-950",
        borderClass: "border-blue-500/80 shadow-blue-900/10",
        badgeBg: "bg-blue-100 text-blue-900 border-blue-300",
        categoryTitleAm: "ማዕከላውያን (5-8)",
        categoryTitleEn: "Maekelawyan (Grades 5-8)",
        accentColor: "#2563eb",
      };
    }

    if (classification === "wetatoch" || secName.includes("ወጣቶች") || progName.includes("wetatoch")) {
      return {
        headerGradient: "from-rose-800 via-rose-900 to-slate-950",
        borderClass: "border-rose-500/80 shadow-rose-900/10",
        badgeBg: "bg-rose-100 text-rose-900 border-rose-300",
        categoryTitleAm: "ወጣቶች (9-12)",
        categoryTitleEn: "Wetatoch (Grades 9-12)",
        accentColor: "#e11d48",
      };
    }

    if (track === "distance" || progName.includes("distance") || progName.includes("የርቀት")) {
      return {
        headerGradient: "from-teal-700 via-teal-800 to-slate-950",
        borderClass: "border-teal-500/80 shadow-teal-900/10",
        badgeBg: "bg-teal-100 text-teal-900 border-teal-300",
        categoryTitleAm: "የርቀት ትምህርት",
        categoryTitleEn: "Distance Learning",
        accentColor: "#0d9488",
      };
    }

    // Default regular
    return {
      headerGradient: "from-brand-900 via-brand-950 to-slate-950",
      borderClass: "border-brand-500/80 shadow-brand-900/10",
      badgeBg: "bg-amber-100 text-brand-950 border-amber-300",
      categoryTitleAm: "መደበኛ",
      categoryTitleEn: "Regular Student",
      accentColor: "#854d0e",
    };
  };

  // Mount the hidden A4 sheets (if not yet) and wait for React to commit them.
  const ensureSheetsMounted = async () => {
    setSheetsMounted(true);
    for (
      let i = 0;
      i < 120 && !exportPagesRef.current?.querySelector(".id-card-a4-sheet");
      i++
    ) {
      await new Promise((resolve) => requestAnimationFrame(resolve));
    }
    await document.fonts?.ready;
    await new Promise((resolve) => setTimeout(resolve, 150));
  };

  const handleDownloadPDF = async () => {
    if (downloading || chunkedPages.length === 0) return;
    setDownloading(true);

    try {
      await ensureSheetsMounted();

      const pageElements = Array.from(
        exportPagesRef.current?.querySelectorAll(".id-card-a4-sheet") || []
      );

      if (pageElements.length === 0) {
        throw new Error("No ID card pages found to export");
      }

      setDownloadProgress({ current: 0, total: pageElements.length });

      // A4 Landscape (297mm x 210mm) — cards are wider than tall
      const pdf = new jsPDF({
        orientation: "landscape",
        unit: "mm",
        format: "a4",
        compress: true,
      });

      const large = pageElements.length > LARGE_PAGE_COUNT;
      const scale = large ? 2 : 2.5;
      const jpegQuality = large ? 0.9 : 0.95;

      for (let p = 0; p < pageElements.length; p++) {
        setDownloadProgress({ current: p + 1, total: pageElements.length });
        const sheetEl = pageElements[p];

        const canvas = await captureElement(sheetEl, {
          scale,
          scrollX: 0,
          scrollY: 0,
          // Skip the preview grid and all sibling sheets so each capture clones
          // only ~9 cards instead of the whole document (critical for 100+ pages).
          ignoreElements: (node) =>
            node.nodeType === 1 &&
            (node.id === "id-cards-print-section" ||
              (node.classList?.contains("id-card-a4-sheet") &&
                node !== sheetEl)),
        });

        if (!canvas.width || !canvas.height) {
          throw new Error(`ID card page ${p + 1} captured as empty canvas`);
        }

        const imgData = canvas.toDataURL("image/jpeg", jpegQuality);

        if (p > 0) {
          pdf.addPage();
        }

        pdf.addImage(imgData, "JPEG", 0, 0, 297, 210);
      }

      pdf.save(`Sunday_School_ID_Cards_${new Date().toISOString().slice(0, 10)}.pdf`);
    } catch (err) {
      console.error("Failed to generate PDF", err);
      notify("Failed to export ID cards PDF. Please try printing directly.", "error");
    } finally {
      setDownloading(false);
      setDownloadProgress({ current: 0, total: 0 });
    }
  };

  const handlePrint = async () => {
    setPrinting(true);
    try {
      await ensureSheetsMounted();
      window.print();
    } finally {
      setPrinting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 animate-[fade-in_0.2s_ease-out]">
      <div className="ui-modal-panel max-w-6xl max-h-[94vh]">
        {/* Header Bar */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between px-6 py-4 sm:py-5 border-b border-slate-100 bg-slate-50/70 gap-3 shrink-0">
          <div>
            <div className="flex items-center gap-2">
              <span className="p-1.5 rounded-lg bg-brand-50 text-brand-700">
                <QrCode className="w-5 h-5 text-brand-600" />
              </span>
              <h2 className="ui-modal-title">
                የተማሪዎች መታወቂያ ካርድ ማተሚያ (ID Card Center)
              </h2>
            </div>
            <p className="text-xs font-semibold text-slate-500 mt-1">
              በአንድ A4 ገፅ በትክክል 9 መታወቂያዎች (3x3 grid) • በደረጃ የተከፋፈሉ ቀለማትና የማታ ፈረቃ ምልክቶች
            </p>
          </div>

          <div className="flex items-center gap-2.5 self-end sm:self-auto">
            <button
              type="button"
              onClick={handleDownloadPDF}
              disabled={downloading}
              className="ui-btn-primary text-xs uppercase tracking-wider"
            >
              {downloading ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <Download className="w-4 h-4" />
              )}
              {downloading
                ? downloadProgress.total === 0
                  ? "ፒዲኤፍ እየተዘጋጀ ነው (preparing pages)..."
                  : `ፒዲኤፍ እየተዘጋጀ ነው (${downloadProgress.current}/${downloadProgress.total})...`
                : "Download PDF (9 per A4)"}
            </button>

            <button
              type="button"
              onClick={handlePrint}
              disabled={printing}
              className="ui-btn-secondary text-xs uppercase tracking-wider"
            >
              <Printer className="w-4 h-4" />
              {printing ? "Preparing..." : "Print"}
            </button>

            <button
              type="button"
              onClick={onClose}
              className="ui-modal-close ml-1"
              aria-label="Close dialog"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Print Stylesheet: prints the exact A4 landscape export sheets (same size for 1 or 9 IDs) */}
        <style>{`
          @media print {
            @page {
              size: A4 landscape;
              margin: 0;
            }
            body * {
              visibility: hidden !important;
            }
            #id-cards-a4-section,
            #id-cards-a4-section * {
              visibility: visible !important;
            }
            #id-cards-a4-section {
              position: absolute !important;
              left: 0 !important;
              top: 0 !important;
              width: 297mm !important;
              margin: 0 !important;
              padding: 0 !important;
              background: #ffffff !important;
              z-index: 9999 !important;
            }
            .id-card-a4-sheet {
              page-break-after: always !important;
              break-after: page !important;
            }
            .id-card-a4-sheet:last-child {
              page-break-after: auto !important;
              break-after: auto !important;
            }
          }
        `}</style>

        {/* ID Cards Preview Container */}
        <div
          id="id-cards-print-section"
          className="flex-1 overflow-y-auto px-4 sm:px-5 py-5 custom-scrollbar bg-slate-100/70"
        >
          <div
            ref={containerRef}
            className="id-card-grid grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 max-w-[1112px] mx-auto justify-items-center"
          >
            {students.slice(0, previewLimit).map((st) => (
              <IdCardItem
                key={st.id}
                st={st}
                theme={getCardTheme(st)}
                isExportMode={false}
              />
            ))}
          </div>
          {previewLimit < students.length && (
            <div className="flex justify-center mt-4">
              <button
                type="button"
                onClick={() =>
                  setPreviewLimit((c) =>
                    Math.min(c + PREVIEW_BATCH, students.length)
                  )
                }
                className="ui-btn-secondary text-xs uppercase tracking-wider"
              >
                Show more ({students.length - previewLimit} remaining — all{" "}
                {students.length} are included in the export)
              </button>
            </div>
          )}
        </div>

        {/* Off-screen A4 landscape pages: 9 wide IDs per page for PDF export and browser print.
            Parked at left:-10000px — negative z-index still paints over the translucent
            modal backdrop, so position it off-screen instead. The @media print rule
            below re-pins it to left:0 for printing. */}
        <div
          id="id-cards-a4-section"
          aria-hidden="true"
          style={{
            position: "fixed",
            left: "-10000px",
            top: 0,
            width: "297mm",
            pointerEvents: "none",
            backgroundColor: "#ffffff",
          }}
        >
          <div ref={exportPagesRef}>
            {sheetsMounted && chunkedPages.map((pageStudents, pIdx) => (
              <div
                key={pIdx}
                className="id-card-a4-sheet bg-white"
                style={{
                  width: "297mm",
                  height: "210mm",
                  boxSizing: "border-box",
                  padding: "6mm",
                  backgroundColor: "#ffffff",
                  display: "grid",
                  gridTemplateColumns: "repeat(3, 93mm)",
                  gridTemplateRows: "repeat(3, 64mm)",
                  columnGap: "3mm",
                  rowGap: "3mm",
                  justifyContent: "center",
                  alignContent: "center",
                }}
              >
                {pageStudents.map((st) => (
                  <IdCardItem
                    key={st.id}
                    st={st}
                    theme={getCardTheme(st)}
                    isExportMode={true}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 bg-white border-t border-slate-100 flex justify-between items-center text-xs text-slate-500 font-medium">
          <span>
            Showing <strong className="text-slate-800">{students.length}</strong> selected student ID card(s) across <strong className="text-slate-800">{chunkedPages.length}</strong> page(s) (9 IDs per page).
          </span>
          <button
            type="button"
            onClick={onClose}
            className="ui-btn-ghost"
          >
            Close (ዝጋ)
          </button>
        </div>
      </div>
    </div>
  );
}

function formatCardAddress(st) {
  const addr = st?.address;
  if (!addr) return "Addis Ababa";
  const subcity = addr.subcity?.trim();
  const woreda = (addr.woreda || addr.district || "").toString().trim();
  if (subcity && woreda) return `${subcity}, W.${woreda}`;
  if (subcity) return subcity;
  if (woreda) return `${addr.city?.trim() || "Addis Ababa"}, W.${woreda}`;
  return addr.city?.trim() || "Addis Ababa";
}

function IdCardItem({ st, theme, isExportMode = false }) {
  const isNight = Boolean(st.is_night);
  const [imgFailed, setImgFailed] = useState(false);

  // Sparse payload keeps the QR modules large and easy to scan; the backend
  // resolves the raw student_id (e.g. "REG/001") directly.
  const qrValue = st.student_id || "";
  const addressText = formatCardAddress(st);
  const sectionText = st.section?.name || st.section_name || "Unassigned";
  const phoneText = st.family_guardian_phone || st.phone_number || "N/A";

  return (
    <div
      className={`id-card-item bg-white rounded-xl shadow-sm ${theme.borderClass} overflow-hidden flex flex-row relative select-none`}
      style={{
        width: "93mm",
        height: "64mm",
        borderStyle: "solid",
        borderWidth: "1.5px",
        boxSizing: "border-box",
        margin: "0 auto",
      }}
    >
      {/* Left White Panel: Centered 3×4 cm Photo (top) | ID + Logo beside Student Name & Grouped Details (bottom) */}
      <div
        className="flex-1 min-w-0 h-full flex flex-col justify-between bg-white overflow-hidden"
        style={{ padding: "1.6mm 2.2mm", boxSizing: "border-box" }}
      >
        {/* Top Row: Centered Standard 3×4 cm (30mm × 40mm) Photo Slot */}
        <div className="flex items-center justify-center shrink-0">
          <div
            className="shrink-0 overflow-hidden rounded-md"
            style={{ width: "30mm", height: "40mm", boxSizing: "border-box" }}
          >
            {st.picture_url && !imgFailed ? (
              <img
                src={st.picture_url}
                alt={st.name}
                loading={isExportMode ? "eager" : "lazy"}
                className="w-full h-full object-cover rounded-md border border-slate-300 shadow-sm block"
                crossOrigin="anonymous"
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
              />
            ) : (
              <div className="w-full h-full rounded-md bg-slate-50 border border-dashed border-slate-400 flex flex-col items-center justify-center text-slate-400 gap-1">
                <span className="text-2xl font-black leading-none">
                  {st.name?.charAt(0) || "S"}
                </span>
                <span className="text-[7.5px] font-bold uppercase tracking-wider text-slate-400 leading-none">
                  3×4 cm
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Bottom Block: ID above Logo (left) beside Name, Christian Name, Section, Address & Phone (right) */}
        <div
          className="border-t border-slate-200/90 flex items-center flex-1 min-h-0 overflow-hidden"
          style={{ marginTop: "1.4mm", paddingTop: "1.2mm", gap: "2mm" }}
        >
          {/* Left: Student ID above School Logo */}
          <div
            className="shrink-0 flex flex-col items-center justify-center"
            style={{ width: "14mm", gap: "0.9mm" }}
          >
            <span
              className="w-full text-center rounded bg-slate-100 border border-slate-300/90 text-[6.8px] font-black text-slate-900 tracking-tight uppercase leading-tight break-all"
              style={{ padding: "0.55mm 0.8mm", boxSizing: "border-box" }}
            >
              {st.student_id || "—"}
            </span>
            <div
              className="rounded-full bg-white p-0.5 border border-slate-200 shadow-sm flex items-center justify-center shrink-0"
              style={{ width: "9.5mm", height: "9.5mm" }}
            >
              <img
                src="/logo.png"
                alt="Logo"
                className="w-full h-full object-contain"
                onError={(e) => {
                  e.target.style.display = "none";
                }}
              />
            </div>
          </div>

          {/* Right: Name, Christian Name & Grouped Section/Address/Phone */}
          <div className="flex-1 min-w-0 flex flex-col justify-center overflow-hidden">
            <h3 className="text-[9.5px] font-black text-slate-900 leading-[1.2] truncate min-w-0">
              {st.name}
            </h3>
            {st.christian_name && (
              <p className="text-[7.5px] font-bold text-brand-700 leading-[1.18] truncate">
                {st.christian_name}
              </p>
            )}
            <div className="text-[7.5px] leading-[1.25] text-slate-800 space-y-[0.35mm] mt-[0.55mm] min-w-0">
              <div className="flex items-baseline min-w-0">
                <span
                  className="font-bold text-slate-400 text-[6.5px] shrink-0"
                  style={{ width: "8mm" }}
                >
                  ክፍል:
                </span>
                <span className="font-bold text-slate-900 truncate flex-1 min-w-0">
                  {sectionText}
                </span>
              </div>
              <div className="flex items-baseline min-w-0">
                <span
                  className="font-bold text-slate-400 text-[6.5px] shrink-0"
                  style={{ width: "8mm" }}
                >
                  አድራሻ:
                </span>
                <span className="font-semibold text-slate-800 truncate flex-1 min-w-0">
                  {addressText}
                </span>
              </div>
              <div className="flex items-baseline min-w-0">
                <span
                  className="font-bold text-slate-400 text-[6.5px] shrink-0"
                  style={{ width: "8mm" }}
                >
                  ስልክ:
                </span>
                <span className="font-semibold text-slate-800 tabular-nums whitespace-nowrap flex-1 min-w-0">
                  {phoneText}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Right Colored Panel: Category/Night Badges + Giant 30mm Black-on-White QR + Year */}
      <div
        className={`bg-gradient-to-b ${theme.headerGradient} text-white shrink-0 h-full flex flex-col items-center justify-between overflow-hidden`}
        style={{ width: "36mm", padding: "2.2mm 1.8mm", boxSizing: "border-box" }}
      >
        {/* Top Badges */}
        <div className="w-full flex flex-col items-center gap-1 shrink-0">
          <span
            className={`text-[7px] px-1.5 py-0.5 font-extrabold rounded border leading-none whitespace-nowrap ${theme.badgeBg}`}
          >
            {theme.categoryTitleAm}
          </span>
          {isNight && (
            <span className="text-[6.8px] px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 font-black flex items-center gap-0.5 shadow-sm leading-none whitespace-nowrap">
              <Moon className="w-2.5 h-2.5 fill-slate-950 shrink-0" />
              ማታ
            </span>
          )}
        </div>

        {/* Giant High-Contrast QR Code (30mm × 30mm, level M, 2-module quiet zone ≈ 1.2mm dots) */}
        <div className="flex-1 flex items-center justify-center w-full">
          <div
            className="bg-white rounded-lg shadow-sm"
            style={{ padding: "1mm" }}
          >
            <QRCodeCanvas
              value={qrValue}
              size={256}
              level="M"
              marginSize={2}
              bgColor="#ffffff"
              fgColor="#000000"
              style={{
                width: "30mm",
                height: "30mm",
                display: "block",
                imageRendering: "pixelated",
              }}
            />
          </div>
        </div>

        {/* Bottom Footer — aligned uniformly across every card */}
        <div className="w-full text-center shrink-0 space-y-0.5">
          <p className="text-[6.2px] font-bold text-white/90 leading-[1.25] text-center">
            ጃቴ መ/ሕ/ቅ ኪዳነ ምሕረት ቤ/ክ
            <br />
            ፍኖተ ሰማዕታት ሰንበት ትምህርት ቤት
          </p>
          <p className="text-[7.5px] font-black text-amber-200 uppercase leading-none tabular-nums whitespace-nowrap">
            {toEthiopianDate().year} E.C.
          </p>
        </div>
      </div>
    </div>
  );
}
