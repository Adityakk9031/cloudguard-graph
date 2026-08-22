import React, { useState, useEffect } from 'react';
import { fetchAttackSources, fetchAttackTargets, computeShortestPath } from '../api';
import { ShortestPathResult, GraphNode } from '../types';
import { ShieldAlert, Crosshair, ArrowRight, Sparkles, AlertTriangle, CheckCircle2, ChevronRight } from 'lucide-react';

interface AttackPathFinderProps {
  onPathCalculated: (result: ShortestPathResult | null) => void;
  onSelectNode: (node: GraphNode) => void;
}

export const AttackPathFinder: React.FC<AttackPathFinderProps> = ({ onPathCalculated, onSelectNode }) => {
  const [sources, setSources] = useState<any[]>([]);
  const [targets, setTargets] = useState<any[]>([]);
  const [selectedSource, setSelectedSource] = useState<string>('usr-bob-contractor');
  const [selectedTarget, setSelectedTarget] = useState<string>('asset-customer-pii-db');
  const [result, setResult] = useState<ShortestPathResult | null>(null);
  const [loading, setLoading] = useState<boolean>(false);

  useEffect(() => {
    async function loadOptions() {
      try {
        const [srcRes, tgtRes] = await Promise.all([fetchAttackSources(), fetchAttackTargets()]);
        setSources(srcRes.sources || []);
        setTargets(tgtRes.targets || []);
      } catch (err) {
        console.error('Failed to load attack path options', err);
      }
    }
    loadOptions();
  }, []);

  const handleCalculate = async () => {
    if (!selectedSource || !selectedTarget) return;
    setLoading(true);
    try {
      const res = await computeShortestPath(selectedSource, selectedTarget);
      setResult(res);
      onPathCalculated(res);
    } catch (err) {
      console.error('Path computation error', err);
    } finally {
      setLoading(false);
    }
  };

  // Run automatically on initial load when options are loaded
  useEffect(() => {
    if (sources.length > 0 && targets.length > 0 && !result) {
      handleCalculate();
    }
  }, [sources, targets]);

  return (
    <div className="flex flex-col h-full bg-slate-900/60 border border-slate-800 rounded-xl p-4 shadow-xl backdrop-blur-md overflow-y-auto">
      <div className="flex items-center justify-between pb-3 border-b border-slate-800">
        <div className="flex items-center space-x-2.5">
          <div className="p-2 bg-rose-500/10 border border-rose-500/30 rounded-lg text-rose-400">
            <Crosshair className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-semibold text-slate-100 text-sm">Privilege Escalation & Attack Path Finder</h3>
            <p className="text-xs text-slate-400">openCypher shortestPath multi-hop graph traversal</p>
          </div>
        </div>
      </div>

      {/* Selectors */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 my-4">
        <div>
          <label className="block text-xs font-semibold text-slate-300 mb-1.5 uppercase tracking-wider">
            Initial Access Entry Point (Source)
          </label>
          <select
            value={selectedSource}
            onChange={(e) => setSelectedSource(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500 transition-colors"
          >
            {sources.map((s) => (
              <option key={s.id} value={s.id}>
                {s.properties?.name || s.id} ({s.labels?.join(', ')})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-300 mb-1.5 uppercase tracking-wider">
            Sensitive Crown Jewel (Target)
          </label>
          <select
            value={selectedTarget}
            onChange={(e) => setSelectedTarget(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-emerald-500 transition-colors"
          >
            {targets.map((t) => (
              <option key={t.id} value={t.id}>
                {t.properties?.name || t.id} ({t.properties?.sensitivity || 'Asset'})
              </option>
            ))}
          </select>
        </div>
      </div>

      <button
        onClick={handleCalculate}
        disabled={loading}
        className="w-full bg-gradient-to-r from-rose-600 to-indigo-600 hover:from-rose-500 hover:to-indigo-500 text-white font-medium py-2 px-4 rounded-lg text-xs flex items-center justify-center space-x-2 transition-all shadow-lg shadow-indigo-600/20 disabled:opacity-50"
      >
        {loading ? (
          <>
            <Sparkles className="w-4 h-4 animate-spin" />
            <span>Computing shortestPath in CognoDB...</span>
          </>
        ) : (
          <>
            <ShieldAlert className="w-4 h-4" />
            <span>Simulate Multi-Hop Attack Vector</span>
          </>
        )}
      </button>

      {/* Result Display */}
      {result && (
        <div className="mt-4 flex-1 flex flex-col">
          {result.found ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between bg-rose-500/10 border border-rose-500/20 rounded-lg p-3">
                <div className="flex items-center space-x-2 text-rose-400 font-semibold text-xs">
                  <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                  <span>Critical Attack Path Detected ({result.hops} Hops)</span>
                </div>
                {result.summary?.execution_time_ms && (
                  <span className="text-[10px] font-mono text-slate-400 bg-slate-900 px-2 py-0.5 rounded border border-slate-800">
                    {result.summary.execution_time_ms} ms
                  </span>
                )}
              </div>

              {/* Step-by-Step Chain */}
              <div className="space-y-2">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Exploitation Chain:
                </div>
                {result.nodes?.map((n, idx) => {
                  const rel = result.relationships?.[idx];
                  return (
                    <div key={n.id} className="group">
                      <div
                        onClick={() => onSelectNode(n)}
                        className="flex items-center justify-between bg-slate-950/80 hover:bg-slate-900 border border-slate-800 p-2.5 rounded-lg cursor-pointer transition-colors"
                      >
                        <div className="flex items-center space-x-2.5 min-w-0">
                          <span className="w-5 h-5 flex items-center justify-center rounded-full bg-slate-800 text-[10px] font-bold text-slate-300">
                            {idx + 1}
                          </span>
                          <div className="truncate">
                            <div className="text-xs font-semibold text-slate-200 truncate group-hover:text-indigo-400 transition-colors">
                              {n.properties.name || n.properties.cve_id || n.id}
                            </div>
                            <div className="text-[10px] text-slate-400 font-mono">
                              {n.labels.join(' : ')}
                            </div>
                          </div>
                        </div>
                        <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-indigo-400 group-hover:translate-x-0.5 transition-all" />
                      </div>

                      {rel && (
                        <div className="flex items-center justify-center my-1.5">
                          <div className="flex items-center space-x-1 px-2.5 py-0.5 bg-rose-950/40 border border-rose-800/40 rounded-full text-[10px] font-mono text-rose-300">
                            <ArrowRight className="w-3 h-3" />
                            <span>{rel.type}</span>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-lg p-4 text-center my-auto">
              <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto mb-2" />
              <h4 className="text-xs font-bold text-emerald-300">No Direct Attack Path Found</h4>
              <p className="text-[11px] text-slate-400 mt-1">
                The target asset is isolated from this entry point within the 10-hop constraint.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
