import React, { useState, useEffect } from 'react';
import { GraphNode } from '../types';
import { fetchNodeDetails } from '../api';
import { X, ArrowRight, ArrowLeft, ShieldAlert, Crosshair, Radio, ExternalLink } from 'lucide-react';

interface NodeDetailsDrawerProps {
  node: GraphNode | null;
  onClose: () => void;
  onSelectNode: (node: GraphNode) => void;
  onSetAsSource: (nodeId: string) => void;
  onSetAsTarget: (nodeId: string) => void;
  onTriggerBlastRadius: (nodeId: string) => void;
}

export const NodeDetailsDrawer: React.FC<NodeDetailsDrawerProps> = ({
  node,
  onClose,
  onSelectNode,
  onSetAsSource,
  onSetAsTarget,
  onTriggerBlastRadius,
}) => {
  const [details, setDetails] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(false);

  useEffect(() => {
    if (!node) {
      setDetails(null);
      return;
    }
    async function loadDetails() {
      setLoading(true);
      try {
        const res = await fetchNodeDetails(node.id);
        setDetails(res);
      } catch (err) {
        console.error('Failed to load node details', err);
      } finally {
        setLoading(false);
      }
    }
    loadDetails();
  }, [node]);

  if (!node) return null;

  return (
    <div className="absolute right-0 top-0 bottom-0 w-80 md:w-96 bg-slate-900/95 border-l border-slate-800 shadow-2xl backdrop-blur-lg z-30 flex flex-col p-4 overflow-y-auto animate-in slide-in-from-right duration-200">
      {/* Drawer Header */}
      <div className="flex items-start justify-between pb-3 border-b border-slate-800">
        <div>
          <div className="flex items-center space-x-2">
            <span className="text-xs font-bold font-mono px-2 py-0.5 rounded bg-indigo-950 text-indigo-300 border border-indigo-800">
              {node.labels.join(' : ')}
            </span>
          </div>
          <h2 className="text-base font-bold text-slate-100 mt-1.5 leading-snug">
            {node.properties.name || node.properties.cve_id || node.id}
          </h2>
          <div className="text-[10px] font-mono text-slate-500 mt-0.5">ID: {node.id}</div>
        </div>
        <button
          onClick={onClose}
          className="p-1 text-slate-400 hover:text-slate-100 hover:bg-slate-800 rounded transition-colors"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Quick Action Shortcuts */}
      <div className="grid grid-cols-3 gap-1.5 my-3">
        <button
          onClick={() => onSetAsSource(node.id)}
          className="bg-slate-950 hover:bg-slate-800 border border-slate-800 p-2 rounded-lg text-center transition-colors text-[10px] font-semibold text-slate-300 flex flex-col items-center space-y-1"
        >
          <Crosshair className="w-3.5 h-3.5 text-sky-400" />
          <span>Set Source</span>
        </button>
        <button
          onClick={() => onSetAsTarget(node.id)}
          className="bg-slate-950 hover:bg-slate-800 border border-slate-800 p-2 rounded-lg text-center transition-colors text-[10px] font-semibold text-slate-300 flex flex-col items-center space-y-1"
        >
          <ShieldAlert className="w-3.5 h-3.5 text-rose-400" />
          <span>Set Target</span>
        </button>
        <button
          onClick={() => onTriggerBlastRadius(node.id)}
          className="bg-slate-950 hover:bg-slate-800 border border-slate-800 p-2 rounded-lg text-center transition-colors text-[10px] font-semibold text-slate-300 flex flex-col items-center space-y-1"
        >
          <Radio className="w-3.5 h-3.5 text-amber-400" />
          <span>Blast Radius</span>
        </button>
      </div>

      {/* Properties Table */}
      <div className="my-2">
        <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
          Node Properties
        </div>
        <div className="bg-slate-950 border border-slate-800 rounded-lg p-2.5 space-y-1.5 font-mono text-xs">
          {Object.entries(node.properties).map(([k, v]) => (
            <div key={k} className="flex justify-between items-baseline border-b border-slate-800/60 pb-1 last:border-none">
              <span className="text-slate-400 text-[11px]">{k}:</span>
              <span className="text-slate-200 text-right max-w-[60%] truncate font-semibold">
                {typeof v === 'boolean'
                  ? v
                    ? 'true'
                    : 'false'
                  : Array.isArray(v)
                  ? v.join(', ')
                  : String(v)}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Relationships */}
      {details && (
        <div className="space-y-3 mt-3 flex-1">
          {/* Outbound */}
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5 flex items-center space-x-1">
              <ArrowRight className="w-3.5 h-3.5 text-indigo-400" />
              <span>Outbound Connections ({details.outbound_connections?.length || 0})</span>
            </div>
            <div className="space-y-1 max-h-36 overflow-y-auto">
              {details.outbound_connections?.map((conn: any, i: number) => {
                const target = conn.target;
                if (!target) return null;
                return (
                  <div
                    key={i}
                    onClick={() => onSelectNode(target)}
                    className="bg-slate-950/80 hover:bg-slate-900 border border-slate-800 p-2 rounded cursor-pointer transition-colors text-xs flex items-center justify-between"
                  >
                    <div className="truncate">
                      <div className="text-[10px] text-indigo-400 font-mono">
                        —[{conn.rel?.type}]→
                      </div>
                      <div className="font-semibold text-slate-200 truncate">
                        {target.properties?.name || target.id}
                      </div>
                    </div>
                    <ExternalLink className="w-3.5 h-3.5 text-slate-500" />
                  </div>
                );
              })}
            </div>
          </div>

          {/* Inbound */}
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5 flex items-center space-x-1">
              <ArrowLeft className="w-3.5 h-3.5 text-sky-400" />
              <span>Inbound Connections ({details.inbound_connections?.length || 0})</span>
            </div>
            <div className="space-y-1 max-h-36 overflow-y-auto">
              {details.inbound_connections?.map((conn: any, i: number) => {
                const src = conn.source;
                if (!src) return null;
                return (
                  <div
                    key={i}
                    onClick={() => onSelectNode(src)}
                    className="bg-slate-950/80 hover:bg-slate-900 border border-slate-800 p-2 rounded cursor-pointer transition-colors text-xs flex items-center justify-between"
                  >
                    <div className="truncate">
                      <div className="text-[10px] text-sky-400 font-mono">
                        ←[{conn.rel?.type}]—
                      </div>
                      <div className="font-semibold text-slate-200 truncate">
                        {src.properties?.name || src.id}
                      </div>
                    </div>
                    <ExternalLink className="w-3.5 h-3.5 text-slate-500" />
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
