interface LegendItem {
  label: string;
  swatchClass: string;
  glyph?: string;
}

const LEGEND_ITEMS: LegendItem[] = [
  { label: 'Starting point', swatchClass: 'bg-blue-600 border-blue-700 text-white', glyph: 'S' },
  { label: 'Destination', swatchClass: 'bg-purple-600 border-purple-700 text-white', glyph: 'D' },
  { label: 'Accessible corridor', swatchClass: 'bg-emerald-100 border-emerald-400' },
  { label: 'Ramp', swatchClass: 'bg-yellow-300 border-yellow-500 text-yellow-950', glyph: 'R' },
  { label: 'Elevator', swatchClass: 'bg-cyan-400 border-cyan-600 text-cyan-950', glyph: 'E' },
  { label: 'Stairs', swatchClass: 'bg-red-600 border-red-700 text-white', glyph: 'T' },
  { label: 'Obstacle', swatchClass: 'bg-slate-700 border-slate-800 text-white', glyph: '#' },
  { label: 'Selected route', swatchClass: 'bg-green-400 border-green-600 text-green-950', glyph: '•' },
  { label: 'Moving AI Agent', swatchClass: 'bg-orange-500 border-orange-600 text-white', glyph: 'A' },
  { label: 'Narrow passage', swatchClass: 'bg-amber-100 border-amber-500 text-amber-900', glyph: 'N' },
];

export function GridLegend() {
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
      <h3 className="text-xs font-semibold text-slate-700 mb-3">Map Legend</h3>
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
        {LEGEND_ITEMS.map((item) => (
          <div key={item.label} className="flex items-center gap-2 min-w-0">
            <span
              aria-hidden="true"
              className={`w-6 h-6 rounded-md border flex items-center justify-center text-[11px] font-mono font-semibold shrink-0 ${item.swatchClass}`}
            >
              {item.glyph ?? ''}
            </span>
            <span className="text-xs text-slate-700 truncate" title={item.label}>
              {item.label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
