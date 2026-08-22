import React from 'react';
import { GraphStats, DBHealth } from '../types';
import { Database, Shield, Zap, Flame, RefreshCw, Layers } from 'lucide-react';

interface StatsHeaderProps {
  stats: GraphStats | null;
  health: DBHealth | null;
  selectedLabelFilter: string | null;
  onSelectLabelFilter: (label: string | null) => void;
  onRefresh: () => void;
  onOpenConnectionModal: () => void;
}

export const StatsHeader: React.FC<StatsHeaderProps> = ({
  stats,
  health,
  selectedLabelFilter,
  onSelectLabelFilter,
  onRefresh,
  onOpenConnectionModal
}) => {
  const isConnectedLive = health?.connected && health?.status === 'connected';

  return (
    <header className="bg-slate-900/80 border-b border-slate-800 px-4 py-2.5 backdrop-blur-md flex flex-wrap items-center justify-between gap-3 select-none">
      {/* Brand & App Info */}
      <div className="flex items-center space-x-3">
        <div className="flex items-center space-x-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-rose-500 flex items-center justify-center shadow-lg shadow-indigo-500/20">
            <Shield className="w-5 h-5 text-white" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <span className="font-extrabold text-sm tracking-tight text-white">
                CloudGuard <span className="text-indigo-400">Graph</span>
              </span>
              <span className="text-[10px] font-mono bg-indigo-950 text-indigo-300 border border-indigo-800/80 px-1.5 py-0.2 rounded font-semibold">
                CognoDB
              </span>
            </div>
            <p className="text-[10px] text-slate-400">IAM & Infrastructure Blast Radius Engine</p>
          </div>
        </div>
      </div>

      {/* Label Filter Chips */}
      {stats?.labels && (
        <div className="hidden lg:flex items-center space-x-1.5 overflow-x-auto py-1">
          <button
            onClick={() => onSelectLabelFilter(null)}
            className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
              selectedLabelFilter === null
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'bg-slate-950/60 text-slate-400 hover:text-slate-200 border border-slate-800'
            }`}
          >
            All ({stats.total_nodes})
          </button>
          {Object.entries(stats.labels).map(([lbl, count]) => (
            <button
              key={lbl}
              onClick={() => onSelectLabelFilter(lbl === selectedLabelFilter ? null : lbl)}
              className={`px-2 py-1 rounded-md text-[11px] font-medium transition-colors ${
                selectedLabelFilter === lbl
                  ? 'bg-indigo-600 text-white font-semibold'
                  : 'bg-slate-950/60 text-slate-400 hover:text-slate-200 border border-slate-800'
              }`}
            >
              {lbl} <span className="font-mono text-[10px] opacity-70">({count})</span>
            </button>
          ))}
        </div>
      )}

      {/* Right side connection & stats */}
      <div className="flex items-center space-x-2">
        {/* Connection status badge */}
        <button
          onClick={onOpenConnectionModal}
          className={`flex items-center space-x-1.5 px-2.5 py-1 rounded-lg text-xs font-mono border transition-all ${
            isConnectedLive
              ? 'bg-emerald-950/40 text-emerald-300 border-emerald-800/60 hover:bg-emerald-900/40'
              : 'bg-amber-950/40 text-amber-300 border-amber-800/60 hover:bg-amber-900/40'
          }`}
        >
          <span
            className={`w-2 h-2 rounded-full ${
              isConnectedLive ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'
            }`}
          />
          <span>{isConnectedLive ? 'CognoDB Live' : 'Graph Simulation'}</span>
        </button>

        <button
          onClick={onRefresh}
          title="Refresh Data"
          className="p-1.5 text-slate-400 hover:text-slate-100 bg-slate-950 border border-slate-800 hover:bg-slate-800 rounded-lg transition-colors"
        >
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
};
