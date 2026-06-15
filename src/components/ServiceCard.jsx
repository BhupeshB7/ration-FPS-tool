import { Link } from 'react-router-dom';
import { FileSpreadsheet, ArrowRight } from 'lucide-react';

export default function ServiceCard({ service }) {
  return (
    <Link
      to={`/service/${service.slug}`}
      className="group flex flex-col gap-4 rounded-2xl p-5 bg-zinc-50 hover:bg-green-50 border border-gray-200 border-t-4 border-t-green-500 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all duration-200"
    >
      <div className="w-11 h-11 rounded-xl flex items-center justify-center bg-green-50 text-green-600">
        <FileSpreadsheet size={22} />
      </div>
      <div className="flex-1">
        <h3 className="font-semibold text-xl text-green-800">{service.name}</h3>
        <p className="text-md mt-1 leading-relaxed text-gray-500">{service.description}</p>
      </div>
      <div>
        <span className="inline-flex items-center gap-1.5 text-sm font-medium px-3 py-2 rounded-full transition-all duration-200 text-green-600 group-hover:bg-green-600 group-hover:text-white">
          Open
          <ArrowRight size={15} />
        </span>
      </div>
    </Link>
  );
}
