import {
  GraphTopology,
  GraphStats,
  DBHealth,
  ShortestPathResult,
  BlastRadiusResult,
  ToxicCombination,
  ChokePoint,
  CypherExample
} from './types';

const API_BASE = '/api';

export async function fetchHealth(): Promise<DBHealth> {
  const res = await fetch(`${API_BASE}/graph/health`);
  return res.json();
}

export async function fetchTopology(label?: string): Promise<GraphTopology> {
  const url = label ? `${API_BASE}/graph/topology?label=${encodeURIComponent(label)}` : `${API_BASE}/graph/topology`;
  const res = await fetch(url);
  return res.json();
}

export async function fetchStats(): Promise<GraphStats> {
  const res = await fetch(`${API_BASE}/graph/stats`);
  return res.json();
}

export async function fetchNodeDetails(nodeId: string) {
  const res = await fetch(`${API_BASE}/graph/node/${encodeURIComponent(nodeId)}`);
  return res.json();
}

export async function triggerSeed(): Promise<{ success: boolean; message: string; nodes_seeded?: number; relationships_seeded?: number }> {
  const res = await fetch(`${API_BASE}/graph/seed`, { method: 'POST' });
  return res.json();
}

export async function fetchAttackSources(): Promise<{ sources: any[] }> {
  const res = await fetch(`${API_BASE}/attack-paths/sources`);
  return res.json();
}

export async function fetchAttackTargets(): Promise<{ targets: any[] }> {
  const res = await fetch(`${API_BASE}/attack-paths/targets`);
  return res.json();
}

export async function computeShortestPath(sourceId: string, targetId: string): Promise<ShortestPathResult> {
  const res = await fetch(`${API_BASE}/attack-paths/shortest`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ source_id: sourceId, target_id: targetId }),
  });
  return res.json();
}

export async function fetchToxicCombinations(): Promise<{ toxic_combinations: ToxicCombination[] }> {
  const res = await fetch(`${API_BASE}/attack-paths/toxic-combinations`);
  return res.json();
}

export async function fetchChokePoints(): Promise<{ choke_points: ChokePoint[] }> {
  const res = await fetch(`${API_BASE}/attack-paths/choke-points`);
  return res.json();
}

export async function computeBlastRadius(nodeId: string, maxDepth: number = 4): Promise<BlastRadiusResult> {
  const res = await fetch(`${API_BASE}/blast-radius/compute`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ node_id: nodeId, max_depth: maxDepth }),
  });
  return res.json();
}

export async function fetchCypherExamples(): Promise<{ examples: CypherExample[] }> {
  const res = await fetch(`${API_BASE}/cypher/examples`);
  return res.json();
}

export async function runCustomCypher(query: string, params?: Record<string, any>) {
  const res = await fetch(`${API_BASE}/cypher/run`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, params }),
  });
  return res.json();
}
