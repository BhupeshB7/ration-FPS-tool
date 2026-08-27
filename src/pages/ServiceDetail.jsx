import { useState, useRef, useCallback } from 'react';
import { useParams, Link, Navigate } from 'react-router-dom';
import {
  ArrowLeft, FileText, X, Download,
  RotateCcw, CheckCircle2, AlertTriangle, Plus,
} from 'lucide-react';
import { getServiceBySlug } from '../data/services';
import { useServiceStore } from '../store/useServiceStore';
import { parseMhtFile } from '../utils/mhtParser';
import { comparePendingRows } from '../utils/compareReports';
import { generatePendingListPdf } from '../utils/pdfGenerator';
import Loader from '../components/Loader';
import SummaryCard from '../components/SummaryCard';
import DataTable from '../components/DataTable';

function FileSlot({ index, file, onPick, onRemove, disabled }) {
  const inputRef = useRef(null);
  const label = index === 0 ? 'Report 1' : 'Report 2';

  if (file) {
    return (
      <div className="flex items-center justify-between gap-3 rounded-xl px-4 py-3 bg-green-50 border border-green-200">
        <div className="flex items-center gap-3 min-w-0">
          <FileText size={18} className="text-green-600 shrink-0" />
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wide text-green-700">{label}</p>
            <p className="text-sm truncate text-gray-700">{file.name}</p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => inputRef.current?.click()}
            disabled={disabled}
            className="text-xs font-medium px-3 py-1.5 rounded-lg bg-white border border-gray-200 text-gray-600 hover:bg-gray-50 transition-colors"
            title="Replace file"
          >
            Replace
          </button>
          <button
            onClick={() => onRemove(index)}
            disabled={disabled}
            className="text-gray-400 hover:text-red-500 transition-colors"
            title="Remove file"
          >
            <X size={16} />
          </button>
        </div>
        <input
          ref={inputRef}
          type="file"
          accept=".mht,.mhtml"
          className="hidden"
          disabled={disabled}
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) onPick(index, f);
            e.target.value = '';
          }}
        />
      </div>
    );
  }

  return (
    <label className="flex flex-col items-center justify-center gap-2 rounded-xl py-7 cursor-pointer border-2 border-dashed border-gray-200 hover:border-green-400 hover:bg-green-50/40 transition-colors">
      <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-green-50 text-green-600">
        <Plus size={20} />
      </div>
      <p className="text-sm font-medium text-gray-600">{label}</p>
      <p className="text-xs text-gray-400">.mht or .mhtml</p>
      <input
        type="file"
        accept=".mht,.mhtml"
        className="hidden"
        disabled={disabled}
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onPick(index, f);
          e.target.value = '';
        }}
      />
    </label>
  );
}

export default function ServiceDetail() {
  const { slug } = useParams();
  const service = getServiceBySlug(slug);

  const storedResult = useServiceStore((state) => state.resultsBySlug[slug]);
  const result = storedResult?.comparisonVersion === 2 ? storedResult : null;
  const setResult = useServiceStore((state) => state.setResult);
  const clearResult = useServiceStore((state) => state.clearResult);

  const [files, setFiles] = useState([null, null]);
  const [status, setStatus] = useState('idle');
  const [error, setError] = useState(null);

  const handlePick = (index, file) => {
    setError(null);
    setFiles((prev) => {
      const next = [...prev];
      next[index] = file;
      return next;
    });
  };

  const handleRemove = (index) => {
    setFiles((prev) => {
      const next = [...prev];
      next[index] = null;
      return next;
    });
  };

  const bothReady = files[0] !== null && files[1] !== null;

  const handleProcess = useCallback(async () => {
    if (!bothReady) {
      setError('Please select both .mht files before converting');
      return;
    }
    setStatus('processing');
    setError(null);
    try {
      const [fileA, fileB] = await Promise.all(files.map(parseMhtFile));
      const computed = comparePendingRows(fileA, fileB);
      setResult(slug, computed);
      setFiles([null, null]);
    } catch (err) {
      setError(err.message || 'Something went wrong while processing the files');
    } finally {
      setStatus('idle');
    }
  }, [files, slug, setResult, bothReady]);

  const handleReset = () => {
    clearResult(slug);
    setFiles([null, null]);
    setError(null);
  };

  const handleDownload = () => {
    if (result) generatePendingListPdf(result);
  };

  if (!service) return <Navigate to="/" replace />;

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="relative overflow-hidden bg-white border-b border-gray-200">
        <div
          className="absolute inset-0 pointer-events-none"
          style={{ background: 'linear-gradient(135deg, rgba(22,163,74,0.06) 0%, transparent 60%)' }}
        />
        <div className="relative max-w-5xl mx-auto px-4 py-6">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-sm text-gray-400 hover:text-gray-700 transition-colors mb-3"
          >
            <ArrowLeft size={15} />
            Back to Dashboard
          </Link>
          <h1 className="text-xl font-bold text-gray-900">{service.name}</h1>
          <p className="text-sm mt-1 text-gray-500">{service.description}</p>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-8 space-y-6">
        {!result && (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 border-t-4 border-t-green-500 p-6">
            <h2 className="font-semibold text-gray-900 mb-1">Upload Reports</h2>
            <p className="text-sm text-gray-500 mb-5">
              Upload two reports below. They are ordered by month, or by capture time when both belong to the same month.
              You can replace either file before converting.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <FileSlot index={0} file={files[0]} onPick={handlePick} onRemove={handleRemove} disabled={status === 'processing'} />
              <FileSlot index={1} file={files[1]} onPick={handlePick} onRemove={handleRemove} disabled={status === 'processing'} />
            </div>

            {error && (
              <div className="mt-4 flex items-start gap-2 bg-red-50 border border-red-100 text-red-700 text-sm rounded-xl px-4 py-3">
                <AlertTriangle size={16} className="shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <button
              onClick={handleProcess}
              disabled={!bothReady || status === 'processing'}
              className="mt-5 inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl font-semibold text-sm bg-green-600 text-white hover:bg-green-700 disabled:bg-gray-200 disabled:text-gray-400 disabled:cursor-not-allowed transition-colors"
            >
              {status === 'processing' ? <Loader /> : 'Convert & Find Pending List'}
            </button>
          </div>
        )}

        {result && (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <SummaryCard label="FPS No" value={result.fpsNo} />
              <SummaryCard
                label={`${result.olderMonth.name} ${result.olderMonth.year}${result.sameMonth ? ' Earlier' : ''}`}
                value={result.totalOlder}
                sub="Total Cards"
              />
              <SummaryCard
                label={`${result.newerMonth.name} ${result.newerMonth.year}${result.sameMonth ? ' Later' : ''}`}
                value={result.totalNewer}
                sub="Total Cards"
              />
              <SummaryCard
                label={result.sameMonth ? 'New Entries' : 'Pending'}
                value={result.pendingCount}
                sub={result.sameMonth ? 'Not in Earlier Report' : 'Not Collected'}
                highlight
              />
            </div>

            <div className="bg-white rounded-2xl shadow-sm border border-gray-200 border-t-4 border-t-green-500 p-6">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
                <div>
                  <h2 className="font-semibold text-gray-900">
                    {result.sameMonth ? 'New Transactions' : 'Pending Ration List'}
                  </h2>
                  <p className="text-sm text-gray-500 mt-0.5">
                    {result.sameMonth
                      ? `Found in the later ${result.olderMonth.name} ${result.olderMonth.year} snapshot, not in the earlier snapshot`
                      : `Collected in ${result.olderMonth.name} ${result.olderMonth.year}, not yet in ${result.newerMonth.name} ${result.newerMonth.year}`}
                  </p>
                </div>
                <div className="flex gap-2 shrink-0">
                  <button
                    onClick={handleDownload}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold bg-green-600 text-white hover:bg-green-700 transition-colors"
                  >
                    <Download size={15} />
                    Download PDF
                  </button>
                  <button
                    onClick={handleReset}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium bg-white text-gray-600 border border-gray-200 hover:bg-gray-50 transition-colors"
                  >
                    <RotateCcw size={15} />
                    Reset
                  </button>
                </div>
              </div>

              {result.pendingCount === 0 ? (
                <div className="flex flex-col items-center justify-center gap-3 py-14 text-center">
                  <CheckCircle2 size={40} className="text-green-500" />
                  <p className="font-semibold text-gray-900">
                    {result.sameMonth ? 'No new transactions found' : 'All cards have collected!'}
                  </p>
                  <p className="text-sm text-gray-500">
                    {result.sameMonth
                      ? 'The later report contains the same ration card numbers as the earlier report.'
                      : 'No pending ration cards found for this period.'}
                  </p>
                </div>
              ) : (
                <DataTable rows={result.pendingRows} headers={result.headers} />
              )}
            </div>
          </>
        )}
      </main>
    </div>
  );
}
