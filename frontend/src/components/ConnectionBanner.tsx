import React, { useState } from 'react';
import { DBHealth } from '../types';
import { triggerSeed, fetchHealth } from '../api';
import { Database, CheckCircle2, AlertTriangle, ExternalLink, X, RefreshCw, Sparkles, Terminal } from 'lucide-react';

interface ConnectionBannerProps {
  health: DBHealth | null;
  isOpen: boolean;
  onClose: () => void;
  onRefreshData: () => void;
}

export const ConnectionBanner: React.FC<ConnectionBannerProps> = ({
  health,
  isOpen,
  onClose,
  onRefreshData
}) => {
  const [seeding, setSeeding] = useState<boolean>(false);
  const [seedResult, setSeedResult] = useState<any>(null);

  if (!isOpen) return null;

  const handleSeed = async () => {
    setSeeding(true);
    try {
      const res = await triggerSeed();
      setSeedResult(res);
      onRefreshData();
    } catch (err) {
      console.error('Seed error', err);
    } finally {
      setSeeding(false);
    }
  };

  const isConnected = health?.connected && health?.status === 'connected';

  return (
    <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-50 flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4 animate-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center space-x-2.5">
            <div className="p-2 bg-indigo-500/10 border border-indigo-500/30 rounded-lg text-indigo-400">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-100 text-sm">CognoDB Database Configuration</h3>
              <p className="text-xs text-slate-400">openCypher over Bolt Protocol (Neo4j driver)</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-100 hover:bg-slate-800 rounded transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Current status info */}
        <div
          className={`p-3.5 rounded-xl border flex items-start space-x-3 ${
            isConnected
              ? 'bg-emerald-950/20 border-emerald-800/40 text-emerald-300'
              : 'bg-amber-950/20 border-amber-800/40 text-amber-300'
          }`}
        >
          {isConnected ? (
            <CheckCircle2 className="w-5 h-5 flex-shrink-0 text-emerald-400 mt-0.5" />
          ) : (
            <AlertTriangle className="w-5 h-5 flex-shrink-0 text-amber-400 mt-0.5" />
          )}
          <div className="text-xs space-y-1">
            <div className="font-bold">{health?.message || 'Database status'}</div>
            <div className="font-mono text-[11px] opacity-80 break-all">
              URI: {health?.uri || 'bolt+s://<instance>.databases.cognodb.cloud'}
            </div>
            <div className="font-mono text-[11px] opacity-80">User: {health?.user || 'cognodb'}</div>
          </div>
        </div>

        {/* Setup guide */}
        <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-3.5 text-xs space-y-2">
          <div className="font-bold text-slate-200 flex items-center justify-between">
            <span>Connecting to your free CognoDB instance:</span>
            <a
              href="https://console.cognodb.com/signup"
              target="_blank"
              rel="noreferrer"
              className="text-[11px] text-indigo-400 hover:underline flex items-center space-x-1"
            >
              <span>console.cognodb.com</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
          <ol className="list-decimal list-inside space-y-1 text-slate-400 text-[11px] font-mono leading-relaxed">
            <li>Create free instance at console.cognodb.com (No CC required).</li>
            <li>Copy your connection URI (<code className="text-indigo-300">bolt+s://...</code>) and generated password.</li>
            <li>
              Add to <code className="text-indigo-300">.env</code> in repo:
              <pre className="mt-1 p-2 bg-slate-900 rounded border border-slate-800 text-slate-300">
                COGNODB_URI=bolt+s://&lt;id&gt;.databases.cognodb.cloud{'\n'}
                COGNODB_USER=cognodb{'\n'}
                COGNODB_PASSWORD=&lt;password&gt;
              </pre>
            </li>
            <li>Click the "Seed CognoDB Database" button below to load the dataset.</li>
          </ol>
        </div>

        {/* Seed feedback */}
        {seedResult && (
          <div
            className={`p-3 rounded-lg border text-xs font-mono ${
              seedResult.success
                ? 'bg-emerald-950/30 border-emerald-800 text-emerald-300'
                : 'bg-rose-950/30 border-rose-800 text-rose-300'
            }`}
          >
            {seedResult.message}
          </div>
        )}

        {/* Actions */}
        <div className="flex items-center justify-end space-x-2 pt-2">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-semibold transition-colors"
          >
            Close
          </button>
          <button
            onClick={handleSeed}
            disabled={seeding}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-semibold flex items-center space-x-2 transition-all shadow-lg shadow-indigo-600/30 disabled:opacity-50"
          >
            {seeding ? (
              <>
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                <span>Seeding Database...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-3.5 h-3.5" />
                <span>Seed / Reset Database</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
