import { Trash2 } from 'lucide-react';
import type { LogEntry } from '../types/pathfinding';

interface AgentLogPanelProps {
  logs: LogEntry[];
  onClearLogs: () => void;
}

const KIND_STYLES: Record<LogEntry['kind'], string> = {
  info: 'text-slate-700',
  action: 'text-teal-700 font-medium',
  warning: 'text-amber-700 font-medium',
  success: 'text-emerald-700 font-semibold',
  error: 'text-red-700 font-semibold',
};

export function AgentLogPanel({ logs, onClearLogs }: AgentLogPanelProps) {
  return (
    <section
      aria-label="Agent Activity"
      className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs flex flex-col"
    >
      <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">Agent Activity</h3>
          <p className="text-xs text-slate-500">
            Live updates on what the AI agent is doing
          </p>
        </div>
        <button
          type="button"
          onClick={onClearLogs}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors whitespace-nowrap shrink-0"
        >
          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Clear</span>
        </button>
      </div>

      <div
        data-testid="agent-decision-log"
        className="mt-3 space-y-2 max-h-[240px] overflow-y-auto pr-1"
      >
        {logs.length === 0 ? (
          <p className="text-xs text-slate-500 py-6 text-center">
            No activity yet. Click Find Accessible Route to see what the agent does.
          </p>
        ) : (
          logs.map((entry) => (
            <div
              key={entry.id}
              className="text-xs py-1.5 border-b border-slate-100 last:border-b-0 flex items-start gap-2.5"
            >
              <span className="font-mono tabular-nums text-[11px] text-slate-400 shrink-0 pt-0.5">
                {entry.timestamp}
              </span>
              <div className="min-w-0">
                <p className={KIND_STYLES[entry.kind]}>{entry.event}</p>
                {entry.detail && (
                  <p className="text-slate-500 mt-0.5 leading-snug">{entry.detail}</p>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </section>
  );
}
