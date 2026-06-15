export default function SummaryCard({ label, value, sub, highlight }) {
  return (
    <div
      className={`rounded-xl p-4 bg-white border shadow-sm ${
        highlight ? 'border-green-200 bg-green-50' : 'border-gray-200'
      }`}
    >
      <p className="text-xs font-semibold uppercase tracking-wide truncate text-gray-400">{label}</p>
      <p className={`text-2xl font-semibold mt-1 ${highlight ? 'text-green-700' : 'text-gray-900'}`}>{value}</p>
      {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
    </div>
  );
}
