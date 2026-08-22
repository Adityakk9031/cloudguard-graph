"""
Blast Radius Analysis Endpoint.
Calculates transitive downstream reachability and quantified risk exposure
when an identity, credential, or server instance is compromised.
"""

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional, List, Dict, Any
from db import run_cypher_query, get_driver, _simulator

router = APIRouter(prefix="/api/blast-radius", tags=["Blast Radius"])


class BlastRadiusRequest(BaseModel):
    node_id: str
    max_depth: Optional[int] = 4


@router.post("/compute")
def compute_blast_radius(req: BlastRadiusRequest):
    """
    Computes downstream reachable assets, risk score, and financial exposure tree.
    """
    driver = get_driver()
    if not driver:
        res = _simulator.blast_radius(req.node_id, req.max_depth)
        return res

    try:
        # 1. Fetch root node
        root_query = "MATCH (n {id: $node_id}) RETURN n"
        root_res, _ = run_cypher_query(root_query, {"node_id": req.node_id})
        if not root_res or not root_res[0].get("n"):
            raise HTTPException(status_code=404, detail=f"Node '{req.node_id}' not found.")
        root_node = root_res[0]["n"]

        # 2. Transitive reachable nodes query
        reach_query = """
        MATCH (src {id: $node_id})
        MATCH p = (src)-[*1..4]->(reachable)
        WHERE src <> reachable
        RETURN reachable,
               min(length(p)) AS min_depth,
               count(p) AS paths_count,
               collect(DISTINCT [n in nodes(p) | n.id]) AS sample_paths
        ORDER BY min_depth ASC
        """
        records, summary = run_cypher_query(reach_query, {"node_id": req.node_id})

        exposure_tree = []
        crown_jewels = []
        score = 0
        total_monetary_value = 0

        for r in records:
            item = r["reachable"]
            depth = r["min_depth"]
            labels = item.get("labels", [])
            props = item.get("properties", {})
            val = props.get("monetary_value_usd", 0)
            total_monetary_value += val

            if "DataAsset" in labels or "Database" in labels:
                crown_jewels.append(item)
                score += 35 + (val / 1_000_000)
            elif "Role" in labels and props.get("is_privileged"):
                score += 20
            elif "ComputeInstance" in labels:
                score += 15
            else:
                score += 5

            exposure_tree.append({
                "node": item,
                "depth": depth,
                "paths_count": r["paths_count"],
                "sample_paths": r["sample_paths"]
            })

        blast_score = min(100, round(score, 1))

        return {
            "root_node": root_node,
            "total_reachable": len(exposure_tree),
            "blast_score": blast_score,
            "crown_jewels_at_risk": crown_jewels,
            "total_monetary_risk_usd": total_monetary_value,
            "exposure_tree": exposure_tree,
            "execution_time_ms": summary.get("execution_time_ms")
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
