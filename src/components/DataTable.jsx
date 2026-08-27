import { COLUMN_HEADERS } from '../utils/mhtParser';

export default function DataTable({ rows, headers = COLUMN_HEADERS }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-gray-200">
      <table className="min-w-full text-sm">
        <thead className="bg-green-50">
          <tr>
            {headers.map((header) => (
              <th key={header} className="px-3 py-2.5 text-left font-semibold text-gray-600 whitespace-nowrap">
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100 bg-white">
          {rows.map((row, i) => (
            <tr key={i} className="hover:bg-gray-50 transition-colors">
              {row.map((cell, j) => (
                <td key={j} className="px-3 py-2 whitespace-nowrap text-gray-700">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
