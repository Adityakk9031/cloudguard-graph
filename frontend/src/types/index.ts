export interface GraphNode {
  id: string;
  labels: string[];
  properties: Record<string, any>;
}

export interface GraphRelationship {
  id?: string;
  from: string;
  to: string;
  type: string;
  properties?: Record<string, any>;
}

export interface GraphTopology {
  nodes: GraphNode[];
  relationships: GraphRelationship[];
  count_nodes: number;
  count_relationships: number;
  summary?: {
    execution_time_ms: number;
    record_count: number;
    source: string;
  };
}

export interface GraphStats {
  total_nodes: number;
  total_relationships: number;
  labels: Record<string, number>;
  relationship_types: Record<string, number>;
  critical_crown_jewels?: number;
  critical_vulnerabilities?: number;
}

export interface DBHealth {
  status: 'connected' | 'simulation' | 'error';
  connected: boolean;
  uri: string;
  user: string;
  message: string;
  server_time?: string;
  error?: string;
}

export interface ShortestPathResult {
  found: boolean;
  hops?: number;
  nodes?: GraphNode[];
  relationships?: GraphRelationship[];
  message?: string;
  summary?: {
    source: string;
    target: string;
    steps: string[];
    execution_time_ms?: number;
  };
}

export interface BlastRadiusResult {
  root_node: GraphNode;
  total_reachable: number;
  blast_score: number;
  crown_jewels_at_risk: GraphNode[];
  total_monetary_risk_usd?: number;
  exposure_tree: Array<{
    node: GraphNode;
    depth: number;
    paths_count?: number;
    sample_paths?: string[][];
  }>;
  execution_time_ms?: number;
}

export interface ToxicCombination {
  instance: GraphNode;
  vulnerability?: GraphNode;
  vulnerabilities?: GraphNode[];
  critical_asset?: GraphNode;
  critical_assets_reachable?: any[];
  risk_level?: string;
  finding: string;
  hops?: number;
}

export interface ChokePoint {
  node: GraphNode;
  reachable_from_identities: number;
  target_assets_unlocked: number;
  criticality_score: number;
}

export interface CypherExample {
  id: string;
  title: string;
  category: string;
  description: string;
  difficulty: string;
  cypher: string;
  why_graph: string;
}
