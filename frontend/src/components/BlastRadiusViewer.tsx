import React, { useState, useEffect } from 'react';
import { computeBlastRadius } from '../api';
import { BlastRadiusResult, GraphNode } from '../types';
import { Radio, AlertOctagon, DollarSign, Database, ShieldAlert, ChevronRight, Sparkles } from 'lucide-react';

interface BlastRadiusViewerProps {
  nodes: GraphNode[];
  selectedNodeId?: string | null;
  onSelectNode: (node: GraphNode) => void;
  onBlastRadiusComputed: (result: BlastRadiusResult | null) => void;
}

export const BlastRadiusViewer: React.FC<BlastRadiusViewerProps> = ({
  nodes,
  selectedNodeId,
  onSelectNode,
  onBlastRadiusComputed
}) => {
  const [selectedRootId, setSelectedRootId] = useState<string>(selectedNodeId || 'inst-bastion-dmz');
  const [maxDepth, setMaxDepth] = useState<number>(4);
  const [loading, setLoading] = useState<boolean>(false);
  const [result, setResult] = useState<BlastRadiusResult | null>(null);

  useEffect(() => {
    if (selectedNodeId) {
      setSelectedRootId(selectedNodeId);
    }
  }, [selectedNodeId]);

  const handleCompute = async () => {
    if (!selectedRootId) return;
    setLoading(true);
    try {
      const res = await computeBlastRadius(selectedRootId, maxDepth);
      setResult(res);
      onBlastRadiusComputed(res);
    } catch (err) {
      console.error('Failed to compute blast radius', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (nodes.length > 0 && !result) {
      handleCompute();
    }
  }, [nodes]);

  return (
    <div className="flex flex-col h-full bg-slate-900/60 border border-slate-800 rounded-xl p-4 shadow-xl backdrop-blur-md overflow-y-auto">
      <div className="flex items-center space-x-2.5 pb-3 border-b border-slate-800">
        <div className="p-2 bg-amber-500/10 border border-amber-500/30 rounded-lg text-amber-400">
          <Radio className="w-5 h-5" />
        </div>
        <div>
          <h3 className="font-semibold text-slate-100 text-sm">Transitive Blast Radius Engine</h3>
          <p className="text-xs text-slate-400">Calculates downstream exposure if credential/host is compromised</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 my-4">
        <div className="md:col-span-2">
          <label className="block text-xs font-semibold text-slate-300 mb-1.5 uppercase tracking-wider">
            Compromised Root Node
          </label>
          <select
            value={selectedRootId}
            onChange={(e) => setSelectedRootId(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-amber-500 transition-colors"
          >
            {nodes.map((n) => (
              <option key={n.id} value={n.id}>
                {n.properties.name || n.properties.cve_id || n.id} ({n.labels.join(', ')})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-300 mb-1.5 uppercase tracking-wider">
            Max Traversal Hops
          </label>
          <select
            value={maxDepth}
            onChange={(e) => setMaxDepth(Number(e.target.value))}
            className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-amber-500 transition-colors"
          >
            <option value={1}>1 Hop (Direct Neighbors)</option>
            <option value={2}>2 Hops</option>
            <option value={3}>3 Hops</option>
            <option value={4}>4 Hops (Standard)</option>
            <option value={5}>5 Hops (Deep Audit)</option>
          </select>
        </div>
      </div>

      <button
        onClick={handleCompute}
        disabled={loading}
        className="w-full bg-gradient-to-r from-amber-600 to-rose-600 hover:from-amber-500 hover:to-rose-500 text-white font-medium py-2 px-4 rounded-lg text-xs flex items-center justify-center space-x-2 transition-all shadow-lg shadow-amber-600/20 disabled:opacity-50"
      >
        {loading ? (
          <>
            <Sparkles className="w-4 h-4 animate-spin" />
            <span>Traversing transitive relationships in CognoDB...</span>
          </>
        ) : (
          <>
            <AlertOctagon className="w-4 h-4" />
            <span>Compute Transitive Blast Radius</span>
          </>
        )}
      </button>

      {result && (
        <div className="mt-4 space-y-3 flex-1 flex flex-col">
          {/* Metrics summary */}
          <div className="grid grid-cols-3 gap-2">
            <div className="bg-slate-950/80 border border-slate-800 rounded-lg p-2.5 text-center">
              <div className="text-[10px] uppercase font-semibold text-slate-400">Blast Score</div>
              <div className="text-xl font-extrabold text-rose-400 font-mono mt-0.5">
                {result.blast_score}/100
              </div>
            </div>
            <div className="bg-slate-950/80 border border-slate-800 rounded-lg p-2.5 text-center">
              <div className="text-[10px] uppercase font-semibold text-slate-400">Total Reachable</div>
              <div className="text-xl font-extrabold text-amber-400 font-mono mt-0.5">
                {result.total_reachable} <span className="text-xs text-slate-400 font-normal">nodes</span>
              </div>
            </div>
            <div className="bg-slate-950/80 border border-slate-800 rounded-lg p-2.5 text-center">
              <div className="text-[10px] uppercase font-semibold text-slate-400">Crown Jewels</div>
              <div className="text-xl font-extrabold text-emerald-400 font-mono mt-0.5">
                {result.crown_jewels_at_risk?.length || 0}
              </div>
            </div>
          </div>

          {/* Monetary exposure if critical assets exposed */}
          {result.total_monetary_risk_usd ? (
            <div className="flex items-center space-x-2 bg-emerald-950/30 border border-emerald-800/40 rounded-lg p-2.5">
              <DollarSign className="w-4 h-4 text-emerald-400 flex-shrink-0" />
              <div className="text-xs text-slate-300">
                Estimated Value of Exposed Data Assets:{' '}
                <span className="font-bold text-emerald-300 font-mono">
                  ${(result.total_monetary_risk_usd / 1_000_000).toFixed(1)}M USD
                </span>
              </div>
            </div>
          ) : null}

          {/* Exposure List */}
          <div className="space-y-1.5 flex-1">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Downstream Reachable Entities ({result.exposure_tree?.length || 0}):
            </div>
            <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
              {result.exposure_tree?.map((item) => {
                const n = item.node;
                const isCrownJewel = n.labels.includes('DataAsset') || n.labels.includes('Database');
                return (
                  <div
                    key={n.id}
                    onClick={() => onSelectNode(n)}
                    className="flex items-center justify-between bg-slate-950/80 hover:bg-slate-900 border border-slate-800/90 p-2 rounded-lg cursor-pointer transition-colors"
                  >
                    <div className="flex items-center space-x-2 min-w-0">
                      <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-slate-800 text-amber-400 border border-slate-700">
                        {item.depth} hop{item.depth > 1 ? 's' : ''}
                      </span>
                      <div className="truncate">
                        <div className="text-xs font-semibold text-slate-200 truncate flex items-center space-x-1.5">
                          <span>{n.properties.name || n.properties.cve_id || n.id}</span>
                          {isCrownJewel && (
                            <span className="text-[9px] bg-emerald-950 text-emerald-400 border border-emerald-800 px-1 rounded font-mono">
                              CRITICAL ASSET
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-slate-400 font-mono">
                          {n.labels.join(', ')}
                        </div>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-500" />
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
