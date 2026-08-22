import React, { useState, useEffect } from 'react';
import { fetchTopology, fetchStats, fetchHealth } from './api';
import { GraphNode, GraphRelationship, GraphStats, DBHealth, ShortestPathResult, BlastRadiusResult } from './types';
import { StatsHeader } from './components/StatsHeader';
import { GraphCanvas } from './components/GraphCanvas';
import { AttackPathFinder } from './components/AttackPathFinder';
import { BlastRadiusViewer } from './components/BlastRadiusViewer';
import { ToxicCombinations } from './components/ToxicCombinations';
import { CypherPlayground } from './components/CypherPlayground';
import { NodeDetailsDrawer } from './components/NodeDetailsDrawer';
import { ConnectionBanner } from './components/ConnectionBanner';
import { Crosshair, Radio, Flame, Terminal, Eye, Sparkles } from 'lucide-react';

export const App: React.FC = () => {
  const [nodes, setNodes] = useState<GraphNode[]>([]);
  const [relationships, setRelationships] = useState<GraphRelationship[]>([]);
  const [stats, setStats] = useState<GraphStats | null>(null);
  const [health, setHealth] = useState<DBHealth | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  // Active Tool Tab
  const [activeTab, setActiveTab] = useState<'attack_paths' | 'blast_radius' | 'toxic' | 'cypher'>('attack_paths');

  // Selected Node for Drawer
  const [selectedNode, setSelectedNode] = useState<GraphNode | null>(null);

  // Filter by label chip
  const [labelFilter, setLabelFilter] = useState<string | null>(null);

  // Highlight paths on canvas
  const [highlightPathNodeIds, setHighlightPathNodeIds] = useState<string[]>([]);
  const [highlightPathRelIds, setHighlightPathRelIds] = useState<string[]>([]);

  // Modal
  const [connectionModalOpen, setConnectionModalOpen] = useState<boolean>(false);

  // Load all initial graph data
  const loadData = async (filter?: string | null) => {
    setLoading(true);
    try {
      const [topoRes, statsRes, healthRes] = await Promise.all([
        fetchTopology(filter || undefined),
        fetchStats(),
        fetchHealth()
      ]);
      setNodes(topoRes.nodes || []);
      setRelationships(topoRes.relationships || []);
      setStats(statsRes);
      setHealth(healthRes);
    } catch (err) {
      console.error('Failed to load graph data', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(labelFilter);
  }, [labelFilter]);

  // Handle shortest path calculation result to highlight on canvas
  const handlePathCalculated = (res: ShortestPathResult | null) => {
    if (res && res.found && res.nodes) {
      setHighlightPathNodeIds(res.nodes.map((n) => n.id));
      setHighlightPathRelIds(
        res.relationships?.map((r, i) => r.id || `e_${r.from}_${r.to}_${i}`) || []
      );
    } else {
      setHighlightPathNodeIds([]);
      setHighlightPathRelIds([]);
    }
  };

  // Handle blast radius calculation to highlight on canvas
  const handleBlastRadiusComputed = (res: BlastRadiusResult | null) => {
    if (res && res.exposure_tree) {
      const ids = [res.root_node.id, ...res.exposure_tree.map((item) => item.node.id)];
      setHighlightPathNodeIds(ids);
      setHighlightPathRelIds([]);
    } else {
      setHighlightPathNodeIds([]);
      setHighlightPathRelIds([]);
    }
  };

  return (
    <div className="flex flex-col h-screen w-screen bg-slate-950 text-slate-100 overflow-hidden font-sans">
      {/* Top Header */}
      <StatsHeader
        stats={stats}
        health={health}
        selectedLabelFilter={labelFilter}
        onSelectLabelFilter={(lbl) => setLabelFilter(lbl)}
        onRefresh={() => loadData(labelFilter)}
        onOpenConnectionModal={() => setConnectionModalOpen(true)}
      />

      {/* Main Workspace Layout */}
      <div className="flex-1 flex overflow-hidden p-3 gap-3 relative">
        {/* Left / Center: Interactive Canvas Visualizer */}
        <div className="flex-1 h-full relative rounded-xl overflow-hidden shadow-2xl border border-slate-800">
          <GraphCanvas
            nodes={nodes}
            relationships={relationships}
            selectedNodeId={selectedNode?.id}
            highlightPathNodeIds={highlightPathNodeIds}
            highlightPathRelIds={highlightPathRelIds}
            onSelectNode={(n) => setSelectedNode(n)}
            isLoading={loading}
          />
        </div>

        {/* Right Side: Analytical Tools & Cypher Playground */}
        <div className="w-full lg:w-[480px] xl:w-[540px] h-full flex flex-col space-y-2">
          {/* Tool Selector Tab Bar */}
          <div className="flex items-center space-x-1 bg-slate-900/80 p-1.5 rounded-xl border border-slate-800 backdrop-blur-md shadow-lg">
            <button
              onClick={() => {
                setActiveTab('attack_paths');
                setHighlightPathNodeIds([]);
              }}
              className={`flex-1 flex items-center justify-center space-x-1.5 py-2 px-2.5 rounded-lg text-xs font-semibold transition-all ${
                activeTab === 'attack_paths'
                  ? 'bg-gradient-to-r from-rose-600 to-indigo-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
              }`}
            >
              <Crosshair className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Attack Paths</span>
            </button>

            <button
              onClick={() => {
                setActiveTab('blast_radius');
                setHighlightPathNodeIds([]);
              }}
              className={`flex-1 flex items-center justify-center space-x-1.5 py-2 px-2.5 rounded-lg text-xs font-semibold transition-all ${
                activeTab === 'blast_radius'
                  ? 'bg-amber-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
              }`}
            >
              <Radio className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Blast Radius</span>
            </button>

            <button
              onClick={() => {
                setActiveTab('toxic');
                setHighlightPathNodeIds([]);
              }}
              className={`flex-1 flex items-center justify-center space-x-1.5 py-2 px-2.5 rounded-lg text-xs font-semibold transition-all ${
                activeTab === 'toxic'
                  ? 'bg-rose-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
              }`}
            >
              <Flame className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Toxic Combos</span>
            </button>

            <button
              onClick={() => {
                setActiveTab('cypher');
                setHighlightPathNodeIds([]);
              }}
              className={`flex-1 flex items-center justify-center space-x-1.5 py-2 px-2.5 rounded-lg text-xs font-semibold transition-all ${
                activeTab === 'cypher'
                  ? 'bg-indigo-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
              }`}
            >
              <Terminal className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Cypher Query</span>
            </button>
          </div>

          {/* Active Tool Panel Content */}
          <div className="flex-1 overflow-hidden">
            {activeTab === 'attack_paths' && (
              <AttackPathFinder
                onPathCalculated={handlePathCalculated}
                onSelectNode={(n) => setSelectedNode(n)}
              />
            )}
            {activeTab === 'blast_radius' && (
              <BlastRadiusViewer
                nodes={nodes}
                selectedNodeId={selectedNode?.id}
                onSelectNode={(n) => setSelectedNode(n)}
                onBlastRadiusComputed={handleBlastRadiusComputed}
              />
            )}
            {activeTab === 'toxic' && (
              <ToxicCombinations onSelectNode={(n) => setSelectedNode(n)} />
            )}
            {activeTab === 'cypher' && <CypherPlayground />}
          </div>
        </div>

        {/* Slide-out Node Inspector Drawer */}
        <NodeDetailsDrawer
          node={selectedNode}
          onClose={() => setSelectedNode(null)}
          onSelectNode={(n) => setSelectedNode(n)}
          onSetAsSource={(nodeId) => {
            setActiveTab('attack_paths');
          }}
          onSetAsTarget={(nodeId) => {
            setActiveTab('attack_paths');
          }}
          onTriggerBlastRadius={(nodeId) => {
            setActiveTab('blast_radius');
          }}
        />
      </div>

      {/* Connection & Setup Modal */}
      <ConnectionBanner
        health={health}
        isOpen={connectionModalOpen}
        onClose={() => setConnectionModalOpen(false)}
        onRefreshData={() => loadData(labelFilter)}
      />
    </div>
  );
};

export default App;
