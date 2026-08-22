"""
Graph Topology and Schema Endpoints.
"""

from fastapi import APIRouter, HTTPException, Query
from typing import Optional, List, Dict, Any
from db import run_cypher_query, get_driver, check_connection, _simulator
from seed import seed_database

router = APIRouter(prefix="/api/graph", tags=["Graph"])


@router.get("/health")
def get_health():
    """Returns database connection status."""
    return check_connection()


@router.post("/seed")
def trigger_seed():
    """Triggers database seed."""
    driver = get_driver()
    if not driver:
        return {
            "success": True,
            "mode": "simulation",
            "nodes_seeded": len(_simulator.nodes),
            "relationships_seeded": len(_simulator.relationships),
            "message": "Loaded in-memory simulated dataset (CognoDB credentials not configured)."
        }
    try:
        res = seed_database(driver)
        return res
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/stats")
def get_graph_stats():
    """Aggregates total nodes by label and relationships by type."""
    driver = get_driver()
    if not driver:
        graph = _simulator.get_full_graph()
        label_counts = {}
        for n in graph["nodes"]:
            for lbl in n.get("labels", []):
                label_counts[lbl] = label_counts.get(lbl, 0) + 1
        
        type_counts = {}
        for r in graph["relationships"]:
            t = r.get("type", "UNKNOWN")
            type_counts[t] = type_counts.get(t, 0) + 1

        return {
            "total_nodes": graph["total_nodes"],
            "total_relationships": graph["total_relationships"],
            "labels": label_counts,
            "relationship_types": type_counts,
        }

    try:
        node_query = """
        MATCH (n)
        UNWIND labels(n) AS label
        RETURN label, count(*) AS count
        ORDER BY count DESC
        """
        node_res, _ = run_cypher_query(node_query)
        labels_dict = {row["label"]: row["count"] for row in node_res}

        rel_query = """
        MATCH ()-[r]->()
        RETURN type(r) AS rel_type, count(*) AS count
        ORDER BY count DESC
        """
        rel_res, _ = run_cypher_query(rel_query)
        rels_dict = {row["rel_type"]: row["count"] for row in rel_res}

        # Unique node count is more accurate since nodes can have multiple labels (e.g. Identity:User)
        total_nodes_res, _ = run_cypher_query("MATCH (n) RETURN count(n) AS count")
        total_nodes = total_nodes_res[0]["count"] if total_nodes_res else 0
        total_rels = sum(rels_dict.values())

        return {
            "total_nodes": total_nodes,
            "total_relationships": total_rels,
            "labels": labels_dict,
            "relationship_types": rels_dict
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/topology")
def get_graph_topology(label: Optional[str] = Query(None, description="Filter by node label")):
    """Returns nodes and relationships for visual canvas rendering."""
    driver = get_driver()
    if not driver:
        graph = _simulator.get_full_graph()
        nodes = graph["nodes"]
        rels = graph["relationships"]
        if label:
            filtered_node_ids = {n["id"] for n in nodes if label in n.get("labels", [])}
            nodes = [n for n in nodes if n["id"] in filtered_node_ids]
            rels = [r for r in rels if r["from"] in filtered_node_ids and r["to"] in filtered_node_ids]
        return {
            "nodes": nodes,
            "relationships": rels,
            "count_nodes": len(nodes),
            "count_relationships": len(rels)
        }

    try:
        if label:
            query = """
            MATCH (n)
            WHERE $label IN labels(n)
            OPTIONAL MATCH (n)-[r]->(m)
            WHERE $label IN labels(m)
            RETURN collect(DISTINCT n) AS nodes, collect(DISTINCT r) AS relationships
            """
            params = {"label": label}
        else:
            query = """
            MATCH (n)
            OPTIONAL MATCH (n)-[r]->(m)
            RETURN collect(DISTINCT n) AS nodes, collect(DISTINCT r) AS relationships
            """
            params = {}

        records, summary = run_cypher_query(query, params)
        if records:
            nodes = records[0].get("nodes") or []
            rels = records[0].get("relationships") or []
            # Filter out null relationships
            rels = [r for r in rels if r is not None]
        else:
            nodes, rels = [], []

        return {
            "nodes": nodes,
            "relationships": rels,
            "count_nodes": len(nodes),
            "count_relationships": len(rels),
            "summary": summary
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/node/{node_id}")
def get_node_details(node_id: str):
    """Fetches full node profile, properties, and immediate 1-hop connections."""
    driver = get_driver()
    if not driver:
        if node_id not in _simulator.nodes:
            raise HTTPException(status_code=404, detail="Node not found")
        node = _simulator.nodes[node_id]
        inbound = [
            {"rel": r, "source": _simulator.nodes.get(r["from"])}
            for r in _simulator.relationships if r["to"] == node_id
        ]
        outbound = [
            {"rel": r, "target": _simulator.nodes.get(r["to"])}
            for r in _simulator.relationships if r["from"] == node_id
        ]
        return {
            "node": node,
            "inbound_connections": inbound,
            "outbound_connections": outbound
        }

    try:
        query = """
        MATCH (n {id: $node_id})
        OPTIONAL MATCH (in_node)-[r_in]->(n)
        OPTIONAL MATCH (n)-[r_out]->(out_node)
        RETURN n,
               collect(DISTINCT {rel: r_in, source: in_node}) AS inbound,
               collect(DISTINCT {rel: r_out, target: out_node}) AS outbound
        """
        records, _ = run_cypher_query(query, {"node_id": node_id})
        if not records or not records[0].get("n"):
            raise HTTPException(status_code=404, detail="Node not found")

        row = records[0]
        inbound = [item for item in row["inbound"] if item.get("rel") is not None]
        outbound = [item for item in row["outbound"] if item.get("rel") is not None]

        return {
            "node": row["n"],
            "inbound_connections": inbound,
            "outbound_connections": outbound
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
