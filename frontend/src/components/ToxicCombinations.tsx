import React, { useState, useEffect } from 'react';
import { fetchToxicCombinations, fetchChokePoints } from '../api';
import { ToxicCombination, ChokePoint, GraphNode } from '../types';
import { AlertTriangle, ShieldCheck, Flame, GitFork, ChevronRight, Activity } from 'lucide-react';

interface ToxicCombinationsProps {
  onSelectNode: (node: GraphNode) => void;
}

export const ToxicCombinations: React.FC<ToxicCombinationsProps> = ({ onSelectNode }) => {
  const [toxicList, setToxicList] = useState<ToxicCombination[]>([]);
  const [chokePoints, setChokePoints] = useState<ChokePoint[]>([]);
  const [activeSubTab, setActiveSubTab] = useState<'toxic' | 'chokepoints'>('toxic');
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        const [toxicRes, chokeRes] = await Promise.all([
          fetchToxicCombinations(),
          fetchChokePoints()
        ]);
        setToxicList(toxicRes.toxic_combinations || []);
        setChokePoints(chokeRes.choke_points || []);
      } catch (err) {
        console.error('Failed to load toxic combinations', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  return (
    <div className="flex flex-col h-full bg-slate-900/60 border border-slate-800 rounded-xl p-4 shadow-xl backdrop-blur-md overflow-y-auto">
      {/* Header with Sub-tabs */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-800">
        <div className="flex items-center space-x-2.5">
          <div className="p-2 bg-rose-500/10 border border-rose-500/30 rounded-lg text-rose-400">
            <Flame className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-semibold text-slate-100 text-sm">Security Posture & Choke Points</h3>
            <p className="text-xs text-slate-400">Cross-domain graph correlation (Network + Vulnerability + IAM)</p>
          </div>
        </div>

        <div className="flex bg-slate-950 p-0.5 rounded-lg border border-slate-800 text-xs">
          <button
            onClick={() => setActiveSubTab('toxic')}
            className={`px-3 py-1 rounded-md transition-colors ${
              activeSubTab === 'toxic'
                ? 'bg-rose-600 text-white font-semibold'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Toxic Combos ({toxicList.length})
          </button>
          <button
            onClick={() => setActiveSubTab('chokepoints')}
            className={`px-3 py-1 rounded-md transition-colors ${
              activeSubTab === 'chokepoints'
                ? 'bg-indigo-600 text-white font-semibold'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Choke Points ({chokePoints.length})
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex-1 flex items-center justify-center">
          <div className="text-slate-400 text-xs flex items-center space-x-2">
            <Activity className="w-4 h-4 animate-spin text-indigo-400" />
            <span>Scanning graph patterns in CognoDB...</span>
          </div>
        </div>
      ) : activeSubTab === 'toxic' ? (
        /* Toxic Combinations List */
        <div className="mt-4 space-y-3 flex-1">
          {toxicList.map((item, idx) => (
            <div
              key={idx}
              className="bg-slate-950/80 border border-rose-900/40 hover:border-rose-700/60 rounded-xl p-3.5 space-y-2.5 transition-colors"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center space-x-2">
                  <span className="px-2 py-0.5 rounded bg-rose-950 text-rose-300 border border-rose-800 text-[10px] font-bold font-mono">
                    CRITICAL RISK
                  </span>
                  <span className="text-xs font-bold text-slate-200">
                    {item.instance?.properties?.name || 'Vulnerable Compute'}
                  </span>
                </div>
                <span className="text-[10px] text-slate-400 font-mono">
                  {item.hops ? `${item.hops} Hops to Crown Jewel` : 'Publicly Exposed'}
                </span>
              </div>

              <p className="text-xs text-slate-300 leading-relaxed bg-slate-900/60 p-2 rounded-lg border border-slate-800/80">
                {item.finding}
              </p>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  onClick={() => onSelectNode(item.instance)}
                  className="text-[11px] font-mono bg-amber-950/40 text-amber-300 hover:bg-amber-900/50 border border-amber-800/40 px-2 py-1 rounded flex items-center space-x-1"
                >
                  <span>Host: {item.instance?.properties?.name}</span>
                </button>
                {item.vulnerability && (
                  <button
                    onClick={() => onSelectNode(item.vulnerability!)}
                    className="text-[11px] font-mono bg-rose-950/40 text-rose-300 hover:bg-rose-900/50 border border-rose-800/40 px-2 py-1 rounded"
                  >
                    CVE: {item.vulnerability.properties?.cve_id} (CVSS {item.vulnerability.properties?.cvss_score})
                  </button>
                )}
                {item.critical_asset && (
                  <button
                    onClick={() => onSelectNode(item.critical_asset!)}
                    className="text-[11px] font-mono bg-emerald-950/40 text-emerald-300 hover:bg-emerald-900/50 border border-emerald-800/40 px-2 py-1 rounded"
                  >
                    Target: {item.critical_asset.properties?.name}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        /* Choke Points List */
        <div className="mt-4 space-y-3 flex-1">
          <div className="text-xs text-slate-400 mb-2">
            Choke points are structural hubs where multiple privilege escalation paths converge. Neutralizing these nodes has the highest security leverage:
          </div>
          {chokePoints.map((cp, idx) => (
            <div
              key={idx}
              onClick={() => onSelectNode(cp.node)}
              className="bg-slate-950/80 hover:bg-slate-900 border border-indigo-900/30 hover:border-indigo-700/50 rounded-xl p-3.5 cursor-pointer transition-colors space-y-2"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <div className="p-1.5 bg-indigo-500/10 rounded-lg text-indigo-400 border border-indigo-500/20">
                    <GitFork className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-200">
                      {cp.node?.properties?.name || cp.node?.id}
                    </div>
                    <div className="text-[10px] text-slate-400 font-mono">
                      {cp.node?.labels?.join(', ')}
                    </div>
                  </div>
                </div>

                <div className="text-right">
                  <div className="text-xs font-bold font-mono text-indigo-400">
                    Leverage Score: {cp.criticality_score}/100
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 text-center pt-1">
                <div className="bg-slate-900 p-1.5 rounded border border-slate-800">
                  <div className="text-[10px] text-slate-400">Reachable from Users</div>
                  <div className="text-sm font-bold text-sky-400 font-mono">
                    {cp.reachable_from_identities} identities
                  </div>
                </div>
                <div className="bg-slate-900 p-1.5 rounded border border-slate-800">
                  <div className="text-[10px] text-slate-400">Crown Jewels Unlocked</div>
                  <div className="text-sm font-bold text-emerald-400 font-mono">
                    {cp.target_assets_unlocked} assets
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
