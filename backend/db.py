"""
CognoDB / Neo4j Bolt Driver Connection Manager.
Handles parameterized queries, connection pooling, graceful fallback,
and seamless serialization of Graph entities (Nodes, Relationships, Paths).
"""

import os
import time
import logging
from typing import Dict, Any, List, Optional, Tuple
from dotenv import load_dotenv
from neo4j import GraphDatabase, Driver, Session, Record
from neo4j.exceptions import ServiceUnavailable, AuthError, Neo4jError
from seed_data import NODES as MOCK_NODES, RELATIONSHIPS as MOCK_RELATIONSHIPS

load_dotenv()

logger = logging.getLogger("cloudguard.db")
logging.basicConfig(level=logging.INFO)

# CognoDB / Neo4j Configuration
COGNODB_URI = os.getenv("COGNODB_URI") or os.getenv("NEO4J_URI") or ""
COGNODB_USER = os.getenv("COGNODB_USER") or os.getenv("NEO4J_USER") or "cognodb"
COGNODB_PASSWORD = os.getenv("COGNODB_PASSWORD") or os.getenv("NEO4J_PASSWORD") or ""

_driver: Optional[Driver] = None


def get_driver() -> Optional[Driver]:
    """Returns or creates the Neo4j Driver instance for CognoDB."""
    global _driver
    if _driver is not None:
        return _driver

    if not COGNODB_URI or not COGNODB_PASSWORD:
        logger.warning("COGNODB_URI or COGNODB_PASSWORD not configured. Running in local graph simulation mode.")
        return None

    try:
        # Standard Bolt connection
        _driver = GraphDatabase.driver(
            COGNODB_URI,
            auth=(COGNODB_USER, COGNODB_PASSWORD),
            max_connection_lifetime=30 * 60,
            max_connection_pool_size=50,
            connection_acquisition_timeout=10.0
        )
        # Verify connectivity
        _driver.verify_connectivity()
        logger.info(f"Successfully connected to CognoDB instance: {COGNODB_URI}")
        return _driver
    except Exception as e:
        logger.error(f"Failed to connect to CognoDB at {COGNODB_URI}: {e}")
        _driver = None
        return None


def close_driver():
    global _driver
    if _driver:
        _driver.close()
        _driver = None


def check_connection() -> Dict[str, Any]:
    """Tests connectivity to CognoDB and returns status summary."""
    driver = get_driver()
    if not driver:
        return {
            "status": "simulation",
            "connected": False,
            "uri": COGNODB_URI or "None",
            "user": COGNODB_USER,
            "message": "CognoDB credentials not configured or instance unreachable. Using in-memory graph simulation."
        }
    try:
        with driver.session() as session:
            result = session.run("RETURN 1 AS ping, datetime() AS server_time")
            record = result.single()
            return {
                "status": "connected",
                "connected": True,
                "uri": COGNODB_URI,
                "user": COGNODB_USER,
                "server_time": str(record["server_time"]) if record else None,
                "message": "Connected to CognoDB live cloud instance"
            }
    except Exception as e:
        return {
            "status": "error",
            "connected": False,
            "uri": COGNODB_URI,
            "user": COGNODB_USER,
            "error": str(e),
            "message": "Failed to query CognoDB instance."
        }


def serialize_entity(value: Any) -> Any:
    """Recursively converts Neo4j Graph entities (Node, Relationship, Path) into JSON serializable dicts."""
    if value is None:
        return None
    # Check if Neo4j Node
    if hasattr(value, "labels") and hasattr(value, "items"):
        return {
            "id": value.get("id") or (str(value.element_id) if hasattr(value, "element_id") else str(value.id)),
            "labels": list(value.labels),
            "properties": dict(value.items())
        }
    # Check if Neo4j Relationship
    if hasattr(value, "type") and hasattr(value, "start_node"):
        start_id = value.start_node.get("id") if hasattr(value.start_node, "get") else str(value.start_node)
        end_id = value.end_node.get("id") if hasattr(value.end_node, "get") else str(value.end_node)
        return {
            "id": str(value.element_id) if hasattr(value, "element_id") else str(value.id),
            "type": value.type,
            "from": start_id,
            "to": end_id,
            "properties": dict(value.items()) if hasattr(value, "items") else {}
        }
    # Check if Neo4j Path
    if hasattr(value, "nodes") and hasattr(value, "relationships"):
        return {
            "nodes": [serialize_entity(n) for n in value.nodes],
            "relationships": [serialize_entity(r) for r in value.relationships],
            "length": len(value.relationships)
        }
    if isinstance(value, (list, tuple, set)):
        return [serialize_entity(v) for v in value]
    if isinstance(value, dict):
        return {k: serialize_entity(v) for k, v in value.items()}
    # Convert dates/times/numbers
    if hasattr(value, "isoformat"):
        return value.isoformat()
    return value


def run_cypher_query(query: str, params: Optional[Dict[str, Any]] = None) -> Tuple[List[Dict[str, Any]], Dict[str, Any]]:
    """
    Executes a Cypher query using the official Neo4j driver with parameterized inputs.
    Returns (records_list, summary_stats).
    """
    params = params or {}
    driver = get_driver()

    if not driver:
        # If DB not configured, route to mock query simulator
        return mock_query_executor(query, params)

    start_time = time.time()
    try:
        with driver.session() as session:
            result = session.run(query, params)
            records = []
            for record in result:
                row = {}
                for key in record.keys():
                    row[key] = serialize_entity(record[key])
                records.append(row)
            
            elapsed_ms = round((time.time() - start_time) * 1000, 2)
            summary = {
                "execution_time_ms": elapsed_ms,
                "record_count": len(records),
                "source": "cognodb_live"
            }
            return records, summary
    except Exception as e:
        logger.error(f"Cypher execution failed: {e}\nQuery: {query}\nParams: {params}")
        raise e


# ==========================================
# In-Memory Graph Engine for Local Simulation
# ==========================================

class InMemoryGraphSimulator:
    def __init__(self):
        self.nodes = {n["id"]: n for n in MOCK_NODES}
        self.relationships = list(MOCK_RELATIONSHIPS)

    def get_full_graph(self):
        return {
            "nodes": list(self.nodes.values()),
            "relationships": self.relationships,
            "total_nodes": len(self.nodes),
            "total_relationships": len(self.relationships)
        }

    def shortest_path(self, source_id: str, target_id: str):
        from collections import deque
        if source_id not in self.nodes or target_id not in self.nodes:
            return None

        # Build adjacency
        adj = {}
        for r in self.relationships:
            u, v = r["from"], r["to"]
            adj.setdefault(u, []).append((v, r))

        queue = deque([[source_id]])
        visited = {source_id}
        found_path_nodes = None

        while queue:
            path = queue.popleft()
            curr = path[-1]
            if curr == target_id:
                found_path_nodes = path
                break
            for nxt, _ in adj.get(curr, []):
                if nxt not in visited:
                    visited.add(nxt)
                    queue.append(path + [nxt])

        if not found_path_nodes:
            return None

        path_nodes = [self.nodes[nid] for nid in found_path_nodes]
        path_rels = []
        for i in range(len(found_path_nodes) - 1):
            u = found_path_nodes[i]
            v = found_path_nodes[i+1]
            for r in self.relationships:
                if r["from"] == u and r["to"] == v:
                    path_rels.append(r)
                    break

        return {
            "nodes": path_nodes,
            "relationships": path_rels,
            "hops": len(path_rels)
        }

    def blast_radius(self, start_id: str, max_depth: int = 4):
        from collections import deque
        if start_id not in self.nodes:
            return {"reachable_assets": [], "impacted_nodes": [], "score": 0}

        adj = {}
        for r in self.relationships:
            adj.setdefault(r["from"], []).append((r["to"], r))

        visited = {start_id: 0}
        queue = deque([(start_id, 0, [start_id])])
        reachable_nodes = []

        while queue:
            curr, depth, path = queue.popleft()
            if depth >= max_depth:
                continue

            for nxt, rel in adj.get(curr, []):
                if nxt not in visited:
                    visited[nxt] = depth + 1
                    node_obj = self.nodes.get(nxt)
                    if node_obj:
                        reachable_nodes.append({
                            "node": node_obj,
                            "depth": depth + 1,
                            "path": path + [nxt]
                        })
                    queue.append((nxt, depth + 1, path + [nxt]))

        # Calculate blast score
        score = 0
        crown_jewels = []
        for item in reachable_nodes:
            n = item["node"]
            props = n.get("properties", {})
            labels = n.get("labels", [])
            val = props.get("monetary_value_usd", 0)
            if "DataAsset" in labels or "Database" in labels:
                crown_jewels.append(n)
                score += 35 + (val / 1_000_000)
            elif "Role" in labels and props.get("is_privileged"):
                score += 20
            elif "ComputeInstance" in labels:
                score += 15
            else:
                score += 5

        return {
            "root_node": self.nodes[start_id],
            "total_reachable": len(reachable_nodes),
            "blast_score": min(100, round(score, 1)),
            "crown_jewels_at_risk": crown_jewels,
            "exposure_tree": reachable_nodes
        }

    def toxic_combinations(self):
        results = []
        for n in self.nodes.values():
            if "ComputeInstance" in n.get("labels", []):
                inst_id = n["id"]
                # Check internet facing
                is_public = n["properties"].get("public_facing", False)
                # Check CVEs
                cves = [
                    self.nodes[r["to"]] for r in self.relationships
                    if r["from"] == inst_id and r["type"] == "EXPOSES_VULNERABILITY"
                ]
                # Check reachable data assets via shortest path / direct
                reachable_data = []
                for target_id, target_node in self.nodes.items():
                    if "DataAsset" in target_node.get("labels", []) and target_node["properties"].get("sensitivity") == "CRITICAL":
                        sp = self.shortest_path(inst_id, target_id)
                        if sp:
                            reachable_data.append({"asset": target_node, "path": sp})

                if is_public and cves and reachable_data:
                    results.append({
                        "instance": n,
                        "vulnerabilities": cves,
                        "critical_assets_reachable": reachable_data,
                        "risk_level": "CRITICAL",
                        "finding": f"Public-facing instance '{n['properties'].get('name')}' has {len(cves)} unpatched CVE(s) with an attack path to {len(reachable_data)} critical data asset(s)."
                    })
        return results


_simulator = InMemoryGraphSimulator()


def mock_query_executor(query: str, params: Dict[str, Any]) -> Tuple[List[Dict[str, Any]], Dict[str, Any]]:
    """Simple evaluator for local simulation when live CognoDB is not yet set up."""
    q = query.strip().upper()
    start_time = time.time()

    if "MATCH (N)" in q and "RETURN N" in q:
        graph = _simulator.get_full_graph()
        records = [{"n": node} for node in graph["nodes"]]
    elif "SHORTESTPATH" in q:
        src = params.get("sourceId") or params.get("source_id")
        dst = params.get("targetId") or params.get("target_id")
        sp = _simulator.shortest_path(src, dst)
        records = [{"path": sp, "hops": sp["hops"]}] if sp else []
    elif "BLAST" in q or "REACHABLE" in q:
        src = params.get("compromisedNodeId") or params.get("nodeId")
        blast = _simulator.blast_radius(src)
        records = [{"result": blast}]
    else:
        # Fallback to returning all nodes and relations
        graph = _simulator.get_full_graph()
        records = [{"nodes": graph["nodes"], "relationships": graph["relationships"]}]

    elapsed_ms = round((time.time() - start_time) * 1000, 2)
    summary = {
        "execution_time_ms": elapsed_ms,
        "record_count": len(records),
        "source": "simulation_engine"
    }
    return records, summary
