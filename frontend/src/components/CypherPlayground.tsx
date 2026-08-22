import React, { useState, useEffect } from 'react';
import { fetchCypherExamples, runCustomCypher } from '../api';
import { CypherExample } from '../types';
import { Terminal, Play, BookOpen, Clock, Table, Code2, HelpCircle, AlertCircle } from 'lucide-react';

export const CypherPlayground: React.FC = () => {
  const [examples, setExamples] = useState<CypherExample[]>([]);
  const [selectedExampleId, setSelectedExampleId] = useState<string>('');
  const [queryText, setQueryText] = useState<string>('');
  const [activeTab, setActiveTab] = useState<'table' | 'json'>('table');
  const [results, setResults] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [selectedExample, setSelectedExample] = useState<CypherExample | null>(null);

  useEffect(() => {
    async function loadExamples() {
      try {
        const res = await fetchCypherExamples();
        setExamples(res.examples || []);
        if (res.examples && res.examples.length > 0) {
          const first = res.examples[0];
          setSelectedExampleId(first.id);
          setSelectedExample(first);
          setQueryText(first.cypher);
        }
      } catch (err) {
        console.error('Failed to load examples', err);
      }
    }
    loadExamples();
  }, []);

  const handleSelectExample = (id: string) => {
    setSelectedExampleId(id);
    const ex = examples.find((e) => e.id === id);
    if (ex) {
      setSelectedExample(ex);
      setQueryText(ex.cypher);
    }
  };

  const handleRunQuery = async () => {
    if (!queryText.trim()) return;
    setLoading(true);
    try {
      const res = await runCustomCypher(queryText);
      setResults(res);
    } catch (err) {
      console.error('Cypher run error', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-slate-900/60 border border-slate-800 rounded-xl p-4 shadow-xl backdrop-blur-md overflow-y-auto">
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-800">
        <div className="flex items-center space-x-2.5">
          <div className="p-2 bg-indigo-500/10 border border-indigo-500/30 rounded-lg text-indigo-400">
            <Terminal className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-semibold text-slate-100 text-sm">openCypher Query Console</h3>
            <p className="text-xs text-slate-400">Direct parameterised Cypher execution against CognoDB</p>
          </div>
        </div>

        {/* Query selector dropdown */}
        <div className="flex items-center space-x-2">
          <BookOpen className="w-4 h-4 text-indigo-400" />
          <select
            value={selectedExampleId}
            onChange={(e) => handleSelectExample(e.target.value)}
            className="bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1 text-xs text-slate-200 focus:outline-none focus:border-indigo-500 max-w-xs"
          >
            {examples.map((ex) => (
              <option key={ex.id} value={ex.id}>
                {ex.title}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Query rationale & explanation box */}
      {selectedExample && (
        <div className="my-3 p-3 bg-indigo-950/20 border border-indigo-800/30 rounded-lg space-y-1.5">
          <div className="flex items-center justify-between">
            <div className="text-xs font-bold text-indigo-300">{selectedExample.description}</div>
            <span className="text-[10px] font-mono uppercase bg-indigo-900/50 text-indigo-300 px-2 py-0.5 rounded border border-indigo-700/40">
              {selectedExample.category}
            </span>
          </div>
          <div className="text-[11px] text-slate-300 flex items-start space-x-1.5 pt-1">
            <HelpCircle className="w-3.5 h-3.5 text-indigo-400 flex-shrink-0 mt-0.5" />
            <span>
              <strong className="text-indigo-200">Why Graph Database? </strong>
              {selectedExample.why_graph}
            </span>
          </div>
        </div>
      )}

      {/* Query Editor Box */}
      <div className="relative my-2">
        <textarea
          value={queryText}
          onChange={(e) => setQueryText(e.target.value)}
          rows={5}
          className="w-full bg-slate-950 border border-slate-800 rounded-lg p-3 font-mono text-xs text-emerald-300 focus:outline-none focus:border-indigo-500 resize-none shadow-inner"
          placeholder="Enter Cypher query (e.g. MATCH (n:Identity) RETURN n.name, n.email)..."
        />

        <div className="flex items-center justify-between mt-2">
          <div className="text-[11px] text-slate-500 font-mono">
            Speaks openCypher 9 (Neo4j Bolt 5.x compatible)
          </div>
          <button
            onClick={handleRunQuery}
            disabled={loading}
            className="bg-indigo-600 hover:bg-indigo-500 text-white font-semibold py-1.5 px-4 rounded-lg text-xs flex items-center space-x-1.5 shadow-lg shadow-indigo-600/30 transition-all disabled:opacity-50"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>{loading ? 'Executing Query...' : 'Run Cypher Query'}</span>
          </button>
        </div>
      </div>

      {/* Results Header */}
      {results && (
        <div className="mt-3 flex-1 flex flex-col min-h-0">
          <div className="flex items-center justify-between pb-2 border-b border-slate-800 text-xs">
            <div className="flex items-center space-x-3">
              <span className="font-semibold text-slate-300">Results</span>
              <span className="text-[11px] font-mono text-slate-400 flex items-center space-x-1">
                <Clock className="w-3 h-3 text-slate-500" />
                <span>{results.summary?.execution_time_ms || 0} ms</span>
              </span>
              <span className="text-[11px] font-mono text-indigo-400 bg-indigo-950/40 px-2 py-0.5 rounded border border-indigo-900/50">
                {results.records?.length || 0} records
              </span>
            </div>

            <div className="flex bg-slate-950 p-0.5 rounded border border-slate-800">
              <button
                onClick={() => setActiveTab('table')}
                className={`p-1 rounded ${activeTab === 'table' ? 'bg-slate-800 text-slate-100' : 'text-slate-500'}`}
                title="Table View"
              >
                <Table className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setActiveTab('json')}
                className={`p-1 rounded ${activeTab === 'json' ? 'bg-slate-800 text-slate-100' : 'text-slate-500'}`}
                title="Raw JSON View"
              >
                <Code2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Results Output */}
          <div className="flex-1 overflow-auto mt-2 max-h-72">
            {!results.success ? (
              <div className="bg-rose-950/30 border border-rose-800/40 rounded-lg p-3 text-xs text-rose-300 flex items-start space-x-2">
                <AlertCircle className="w-4 h-4 text-rose-400 flex-shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold">Cypher Execution Error</div>
                  <div className="font-mono mt-1 text-[11px]">{results.error}</div>
                </div>
              </div>
            ) : results.records?.length === 0 ? (
              <div className="text-center py-8 text-xs text-slate-500 font-mono">
                No matching records returned.
              </div>
            ) : activeTab === 'table' ? (
              <div className="border border-slate-800 rounded-lg overflow-hidden">
                <table className="w-full text-left text-xs font-mono">
                  <thead className="bg-slate-950 text-slate-400 border-b border-slate-800">
                    <tr>
                      {Object.keys(results.records[0] || {}).map((col) => (
                        <th key={col} className="p-2 font-semibold">
                          {col}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800 bg-slate-900/40">
                    {results.records.map((row: any, i: number) => (
                      <tr key={i} className="hover:bg-slate-800/50">
                        {Object.keys(row).map((col) => (
                          <td key={col} className="p-2 text-slate-300 max-w-xs truncate">
                            {typeof row[col] === 'object'
                              ? JSON.stringify(row[col])
                              : String(row[col])}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <pre className="bg-slate-950 border border-slate-800 rounded-lg p-3 text-[11px] font-mono text-emerald-400 overflow-auto">
                {JSON.stringify(results.records, null, 2)}
              </pre>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
