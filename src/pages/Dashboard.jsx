import { SERVICES } from '../data/services';
import ServiceCard from '../components/ServiceCard';
import { Layers } from 'lucide-react';

export default function Dashboard() {
  return (
    <div className="min-h-screen" style={{ background: 'var(--page-bg)' }}>
      <header className="relative overflow-hidden bg-white border-b border-gray-200">
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background: 'linear-gradient(135deg, rgba(22,163,74,0.07) 0%, rgba(34,197,94,0.04) 40%, transparent 70%)',
          }}
        />
        <div className="relative max-w-5xl mx-auto px-4 py-10">
          <div className="flex items-center gap-3 mb-4">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center"
              style={{
                background: 'linear-gradient(135deg, #16a34a, #22c55e)',
                boxShadow: '0 4px 14px rgba(22,163,74,0.3)',
              }}
            >
              <Layers size={20} color="#fff" />
            </div>
            <span className="text-xs font-semibold uppercase tracking-widest" style={{ color: 'var(--accent)' }}>
              FPS Ration Tools
            </span>
          </div>
          <h1
            className="text-3xl font-bold leading-tight"
            style={{
              background: 'linear-gradient(90deg, #111827 0%, #374151 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text',
            }}
          >
            Ration Distribution Tools
          </h1>
          <p className="mt-2 text-sm" style={{ color: 'var(--fg-low)' }}>
            Manage monthly FPS ration distribution with ease
          </p>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-8">
        <p className="text-xs font-semibold uppercase tracking-widest mb-4" style={{ color: 'var(--fg-dim)' }}>
          Services
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {SERVICES.map((service) => (
            <ServiceCard key={service.slug} service={service} />
          ))}
        </div>
      </main>
    </div>
  );
}
