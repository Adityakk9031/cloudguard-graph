import React, { useEffect, useRef, useState } from 'react';
import cytoscape, { Core, EventObject } from 'cytoscape';
// @ts-ignore
import dagre from 'cytoscape-dagre';
import { GraphNode, GraphRelationship } from '../types';
import { ZoomIn, ZoomOut, Maximize2, RefreshCw, Layers } from 'lucide-react';

cytoscape.use(dagre);

interface GraphCanvasProps {
  nodes: GraphNode[];
  relationships: GraphRelationship[];
  selectedNodeId?: string | null;
  highlightPathNodeIds?: string[];
  highlightPathRelIds?: string[];
  onSelectNode: (node: GraphNode | null) => void;
  isLoading?: boolean;
}

const LABEL_COLORS: Record<string, { bg: string; border: string; text: string }> = {
  User: { bg: '#0284c7', border: '#38bdf8', text: '#ffffff' },
  Identity: { bg: '#0284c7', border: '#38bdf8', text: '#ffffff' },
  ServiceAccount: { bg: '#0369a1', border: '#7dd3fc', text: '#ffffff' },
  Group: { bg: '#475569', border: '#94a3b8', text: '#ffffff' },
  Role: { bg: '#6366f1', border: '#818cf8', text: '#ffffff' },
  Policy: { bg: '#9333ea', border: '#c084fc', text: '#ffffff' },
  ComputeInstance: { bg: '#d97706', border: '#fbbf24', text: '#ffffff' },
  EC2: { bg: '#d97706', border: '#fbbf24', text: '#ffffff' },
  Container: { bg: '#b45309', border: '#fde047', text: '#ffffff' },
  KubernetesPod: { bg: '#b45309', border: '#fde047', text: '#ffffff' },
  SecurityGroup: { bg: '#475569', border: '#cbd5e1', text: '#ffffff' },
  Vulnerability: { bg: '#e11d48', border: '#fb7185', text: '#ffffff' },
  DataAsset: { bg: '#059669', border: '#34d399', text: '#ffffff' },
  Database: { bg: '#059669', border: '#34d399', text: '#ffffff' },
  StorageBucket: { bg: '#0d9488', border: '#2dd4bf', text: '#ffffff' },
  KMSKey: { bg: '#10b981', border: '#6ee7b7', text: '#ffffff' }
};

function getNodeColor(labels: string[]) {
  for (const lbl of labels) {
    if (LABEL_COLORS[lbl]) return LABEL_COLORS[lbl];
  }
  return { bg: '#64748b', border: '#94a3b8', text: '#ffffff' };
}

export const GraphCanvas: React.FC<GraphCanvasProps> = ({
  nodes,
  relationships,
  selectedNodeId,
  highlightPathNodeIds = [],
  highlightPathRelIds = [],
  onSelectNode,
  isLoading
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const cyRef = useRef<Core | null>(null);
  const [currentLayout, setCurrentLayout] = useState<'cose' | 'dagre' | 'concentric' | 'circle'>('cose');

  useEffect(() => {
    if (!containerRef.current) return;

    // Convert nodes and edges to cytoscape elements
    const elements: cytoscape.ElementDefinition[] = [];

    nodes.forEach(n => {
      const col = getNodeColor(n.labels);
      const mainLabel = n.labels.find(l => l !== 'Identity') || n.labels[0] || 'Node';

      elements.push({
        data: {
          id: n.id,
          label: n.properties.name || n.properties.cve_id || n.id,
          subLabel: mainLabel,
          bgColor: col.bg,
          borderColor: col.border,
          borderWidth: 2,
          nodeData: n
        }
      });
    });

    relationships.forEach((r, idx) => {
      const edgeId = r.id || `e_${r.from}_${r.to}_${idx}`;

      elements.push({
        data: {
          id: edgeId,
          source: r.from,
          target: r.to,
          label: r.type,
          lineColor: '#475569',
          targetArrowColor: '#64748b',
          width: 1.5,
          opacity: 0.85
        }
      });
    });

    if (cyRef.current) {
      cyRef.current.destroy();
    }

    const cy = cytoscape({
      container: containerRef.current,
      elements: elements,
      style: [
        {
          selector: 'node',
          style: {
            'background-color': 'data(bgColor)',
            'border-color': 'data(borderColor)',
            'border-width': 'data(borderWidth)',
            'label': 'data(label)',
            'color': '#f8fafc',
            'font-size': '11px',
            'font-family': 'Inter, sans-serif',
            'font-weight': 600,
            'text-valign': 'bottom',
            'text-margin-y': 6,
            'text-background-color': '#090d16',
            'text-background-opacity': 0.85,
            'text-background-padding': '3px',
            'text-background-shape': 'roundrectangle',
            'width': 34,
            'height': 34,
            'overlay-opacity': 0,
            'transition-property': 'background-color, border-color, width, height',
            'transition-duration': 0.2
          }
        },
        {
          selector: 'edge',
          style: {
            'width': 'data(width)',
            'line-color': 'data(lineColor)',
            'target-arrow-color': 'data(targetArrowColor)',
            'target-arrow-shape': 'triangle',
            'curve-style': 'bezier',
            'opacity': 'data(opacity)' as any,
            'label': 'data(label)',
            'font-size': '9px',
            'font-family': 'JetBrains Mono, monospace',
            'color': '#94a3b8',
            'text-rotation': 'autorotate',
            'text-background-color': '#090d16',
            'text-background-opacity': 0.8,
            'text-background-padding': '2px',
            'text-background-shape': 'roundrectangle',
            'arrow-scale': 1.1
          }
        },
        {
          selector: 'node.highlighted-node',
          style: {
            'background-color': '#f59e0b',
            'border-color': '#fbbf24',
            'border-width': 4,
            'width': 38,
            'height': 38
          }
        },
        {
          selector: 'node.selected-node',
          style: {
            'border-color': '#38bdf8',
            'border-width': 4,
            'width': 38,
            'height': 38
          }
        },
        {
          selector: 'edge.highlighted-edge',
          style: {
            'line-color': '#f59e0b',
            'target-arrow-color': '#f59e0b',
            'width': 3.5,
            'opacity': 1.0
          }
        },
        {
          selector: '.dimmed',
          style: {
            'opacity': 0.25
          }
        }
      ] as any,
      layout: getLayoutConfig(currentLayout)
    });

    cy.on('tap', 'node', (evt: EventObject) => {
      const nodeData = evt.target.data('nodeData') as GraphNode;
      onSelectNode(nodeData);
    });

    cy.on('tap', (evt: EventObject) => {
      if (evt.target === cy) {
        onSelectNode(null);
      }
    });

    cyRef.current = cy;

    return () => {
      if (cyRef.current) {
        cyRef.current.destroy();
        cyRef.current = null;
      }
    };
  }, [nodes, relationships]);

  // Hook for layout updates
  useEffect(() => {
    if (!cyRef.current) return;
    const layout = cyRef.current.layout(getLayoutConfig(currentLayout));
    layout.run();
  }, [currentLayout]);

  // Hook for selection and highlight updates
  useEffect(() => {
    const cy = cyRef.current;
    if (!cy) return;

    cy.batch(() => {
      // Clear classes
      cy.elements().removeClass('highlighted-node highlighted-edge selected-node dimmed');

      const hasHighlights = highlightPathNodeIds.length > 0;

      // Select / highlight nodes
      cy.nodes().forEach(node => {
        const id = node.id();
        if (id === selectedNodeId) {
          node.addClass('selected-node');
        }
        if (highlightPathNodeIds.includes(id)) {
          node.addClass('highlighted-node');
        } else if (hasHighlights) {
          node.addClass('dimmed');
        }
      });

      // Highlight edges
      cy.edges().forEach(edge => {
        const edgeId = edge.id();
        const source = edge.data('source');
        const target = edge.data('target');
        const isHighlighted = highlightPathRelIds.includes(edgeId) || 
                              (highlightPathNodeIds.includes(source) && highlightPathNodeIds.includes(target));
        
        if (isHighlighted) {
          edge.addClass('highlighted-edge');
        } else if (hasHighlights) {
          edge.addClass('dimmed');
        }
      });
    });
  }, [selectedNodeId, highlightPathNodeIds, highlightPathRelIds]);

  function getLayoutConfig(layoutName: string) {
    if (layoutName === 'dagre') {
      return {
        name: 'dagre',
        rankDir: 'LR',
        nodeSep: 60,
        rankSep: 100,
        padding: 40,
        animate: true
      };
    }
    if (layoutName === 'concentric') {
      return {
        name: 'concentric',
        minNodeSpacing: 60,
        padding: 40,
        animate: true
      };
    }
    if (layoutName === 'circle') {
      return {
        name: 'circle',
        padding: 40,
        animate: true
      };
    }
    return {
      name: 'cose',
      idealEdgeLength: 100,
      nodeOverlap: 20,
      refresh: 20,
      fit: true,
      padding: 30,
      randomize: false,
      componentSpacing: 100,
      nodeRepulsion: 400000,
      edgeElasticity: 100,
      nestingFactor: 5,
      gravity: 80,
      numIter: 1000,
      initialTemp: 200,
      coolingFactor: 0.95,
      minTemp: 1.0,
      animate: false
    };
  }

  const handleZoomIn = () => cyRef.current?.zoom(cyRef.current.zoom() * 1.25);
  const handleZoomOut = () => cyRef.current?.zoom(cyRef.current.zoom() * 0.8);
  const handleFit = () => cyRef.current?.fit(undefined, 40);
  const handleResetLayout = () => {
    if (!cyRef.current) return;
    const layout = cyRef.current.layout(getLayoutConfig(currentLayout));
    layout.run();
  };

  return (
    <div className="relative w-full h-full bg-slate-950/80 rounded-xl border border-slate-800/80 overflow-hidden shadow-2xl backdrop-blur-md">
      {isLoading && (
        <div className="absolute inset-0 bg-slate-950/60 z-20 flex items-center justify-center backdrop-blur-sm">
          <div className="flex items-center space-x-3 bg-slate-900 px-5 py-3 rounded-lg border border-slate-700 shadow-xl">
            <RefreshCw className="w-5 h-5 text-indigo-400 animate-spin" />
            <span className="text-sm font-medium text-slate-200">Traversing CognoDB Graph...</span>
          </div>
        </div>
      )}

      {/* Canvas Cytoscape Container */}
      <div ref={containerRef} className="cytoscape-container" />

      {/* Floating Canvas Controls */}
      <div className="absolute top-4 right-4 z-10 flex items-center space-x-1.5 bg-slate-900/90 border border-slate-800 p-1.5 rounded-lg shadow-lg backdrop-blur-md">
        <button
          onClick={handleZoomIn}
          title="Zoom In"
          className="p-2 text-slate-400 hover:text-slate-100 hover:bg-slate-800 rounded transition-colors"
        >
          <ZoomIn className="w-4 h-4" />
        </button>
        <button
          onClick={handleZoomOut}
          title="Zoom Out"
          className="p-2 text-slate-400 hover:text-slate-100 hover:bg-slate-800 rounded transition-colors"
        >
          <ZoomOut className="w-4 h-4" />
        </button>
        <button
          onClick={handleFit}
          title="Fit to Screen"
          className="p-2 text-slate-400 hover:text-slate-100 hover:bg-slate-800 rounded transition-colors"
        >
          <Maximize2 className="w-4 h-4" />
        </button>
        <div className="h-4 w-px bg-slate-800 mx-1" />
        <button
          onClick={handleResetLayout}
          title="Re-run Physics Simulation"
          className="p-2 text-slate-400 hover:text-slate-100 hover:bg-slate-800 rounded transition-colors"
        >
          <RefreshCw className="w-4 h-4" />
        </button>

        {/* Layout Switcher */}
        <div className="relative group ml-1">
          <button
            title="Switch Layout"
            className="flex items-center space-x-1 p-2 text-slate-400 hover:text-indigo-400 hover:bg-slate-800 rounded transition-colors"
          >
            <Layers className="w-4 h-4" />
            <span className="text-xs font-mono uppercase font-bold">{currentLayout}</span>
          </button>
          <div className="absolute right-0 mt-1 w-32 bg-slate-900 border border-slate-800 rounded-lg shadow-xl py-1 hidden group-hover:block z-30">
            {(['cose', 'dagre', 'concentric', 'circle'] as const).map(l => (
              <button
                key={l}
                onClick={() => setCurrentLayout(l)}
                className={`w-full text-left px-3 py-1.5 text-xs font-mono capitalize transition-colors ${
                  currentLayout === l ? 'bg-indigo-600/20 text-indigo-400 font-semibold' : 'text-slate-300 hover:bg-slate-800'
                }`}
              >
                {l === 'cose' ? 'Cose (Physics)' : l === 'dagre' ? 'Dagre (Hierarchical)' : l}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Graph Legend */}
      <div className="absolute bottom-4 left-4 z-10 bg-slate-900/90 border border-slate-800/90 rounded-lg p-3 shadow-xl backdrop-blur-md max-w-xs text-xs">
        <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-2">Graph Legend</div>
        <div className="grid grid-cols-2 gap-x-3 gap-y-1.5">
          <div className="flex items-center space-x-2">
            <span className="w-2.5 h-2.5 rounded-full bg-sky-500 ring-2 ring-sky-400/30" />
            <span className="text-slate-300">Identity / User</span>
          </div>
          <div className="flex items-center space-x-2">
            <span className="w-2.5 h-2.5 rounded-full bg-indigo-500 ring-2 ring-indigo-400/30" />
            <span className="text-slate-300">IAM Role</span>
          </div>
          <div className="flex items-center space-x-2">
            <span className="w-2.5 h-2.5 rounded-full bg-purple-500 ring-2 ring-purple-400/30" />
            <span className="text-slate-300">IAM Policy</span>
          </div>
          <div className="flex items-center space-x-2">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500 ring-2 ring-amber-400/30" />
            <span className="text-slate-300">Compute / EC2</span>
          </div>
          <div className="flex items-center space-x-2">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500 ring-2 ring-rose-400/30" />
            <span className="text-slate-300">CVE Vulnerability</span>
          </div>
          <div className="flex items-center space-x-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-emerald-400/30" />
            <span className="text-slate-300">Data Crown Jewel</span>
          </div>
        </div>
      </div>
    </div>
  );
};
