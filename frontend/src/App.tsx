import { useQuery } from '@tanstack/react-query'
import { getHealth } from './api/health'

function App() {
  const healthQuery = useQuery({
    queryKey: ['health'],
    queryFn: getHealth,
    retry: false,
  })

  return (
    <div className="flex min-h-dvh flex-col bg-slate-950 text-slate-100">
      <header className="flex min-h-16 items-center justify-between border-b border-white/10 px-5 py-3 sm:px-7">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.22em] text-cyan-300">
            Aotearoa surf forecast
          </p>
          <h1 className="text-xl font-semibold tracking-tight">Breakline NZ</h1>
        </div>
        <div
          aria-live="polite"
          className="flex items-center gap-2 text-xs text-slate-300"
          role="status"
        >
          <span
            aria-hidden="true"
            className={`size-2 rounded-full ${
              healthQuery.isPending
                ? 'animate-pulse bg-amber-300'
                : healthQuery.isError
                  ? 'bg-rose-400'
                  : 'bg-emerald-400'
            }`}
          />
          {healthQuery.isPending
            ? 'Checking backend…'
            : healthQuery.isError
              ? 'Backend unavailable'
              : 'Backend connected'}
        </div>
      </header>

      <main className="grid min-h-0 flex-1 grid-rows-[auto_1fr] md:grid-cols-[18rem_1fr] md:grid-rows-1">
        <aside className="border-b border-white/10 bg-slate-900/80 p-5 md:border-r md:border-b-0 md:p-6">
          <h2 className="text-sm font-semibold text-slate-200">Surf spots</h2>
          <p className="mt-2 max-w-sm text-sm leading-6 text-slate-400">
            Spot search and forecast details will appear here in a future milestone.
          </p>
        </aside>

        <section
          aria-label="New Zealand surf map"
          className="relative grid min-h-80 place-items-center overflow-hidden bg-cyan-950"
        >
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-[radial-gradient(circle_at_65%_35%,rgba(34,211,238,0.16),transparent_32%),linear-gradient(145deg,rgba(15,23,42,0.15),rgba(2,44,54,0.9))]"
          />
          <div className="relative rounded-full border border-cyan-200/20 bg-slate-950/35 px-5 py-3 text-center shadow-2xl backdrop-blur-sm">
            <p className="text-sm font-medium tracking-wide text-cyan-50">
              New Zealand surf map
            </p>
            <p className="mt-1 text-xs text-cyan-100/60">Map foundation coming next</p>
          </div>
        </section>
      </main>
    </div>
  )
}

export default App
