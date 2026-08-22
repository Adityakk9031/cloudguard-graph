"""
Attack Path Finding, Privilege Escalation, and Toxic Combination Endpoints.
"""

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional, List, Dict, Any
from db import run_cypher_query, get_driver, _simulator

router = APIRouter(prefix="/api/attack-paths", tags=["Attack Paths"])


class ShortestPathRequest(BaseModel):
    source_id: str
    target_id: str
    max_hops: Optional[int] = 10


@router.get("/sources")
def get_attack_sources():
    """Returns potential initial access entry points (Users, Contractors, Public EC2s)."""
    driver = get_driver()
    if not driver:
        sources = [
            n for n in _simulator.nodes.values()
            if "Identity" in n.get("labels", []) or ("ComputeInstance" in n.get("labels", []) and n["properties"].get("public_facing"))
        ]
        return {"sources": sources}

    try:
        query = """
        MATCH (n)
        WHERE 'Identity' IN labels(n) OR ('ComputeInstance' IN labels(n) AND n.public_facing = true)
        RETURN n
        ORDER BY n.name ASC
        """
        records, _ = run_cypher_query(query)
        sources = [row["n"] for row in records]
        return {"sources": sources}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/targets")
def get_crown_jewel_targets():
    """Returns sensitive target assets (Critical Databases, KMS Keys, Secret Vaults)."""
    driver = get_driver()
    if not driver:
        targets = [
            n for n in _simulator.nodes.values()
            if "DataAsset" in n.get("labels", []) or ("Role" in n.get("labels", []) and n["properties"].get("is_privileged"))
        ]
        return {"targets": targets}

    try:
        query = """
        MATCH (n)
        WHERE 'DataAsset' IN labels(n) OR ('Role' IN labels(n) AND n.is_privileged = true)
        RETURN n
        ORDER BY n.sensitivity DESC, n.name ASC
        """
        records, _ = run_cypher_query(query)
        targets = [row["n"] for row in records]
        return {"targets": targets}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/shortest")
def find_shortest_attack_path(req: ShortestPathRequest):
    """
    Computes shortest privilege escalation / lateral movement path between source and target.
    Uses openCypher shortestPath traversal.
    """
    driver = get_driver()
    if not driver:
        sp = _simulator.shortest_path(req.source_id, req.target_id)
        if not sp:
            return {
                "found": False,
                "message": f"No attack path found between {req.source_id} and {req.target_id}.",
                "path": None
            }
        return {
            "found": True,
            "hops": sp["hops"],
            "nodes": sp["nodes"],
            "relationships": sp["relationships"],
            "summary": {
                "source": sp["nodes"][0]["properties"].get("name"),
                "target": sp["nodes"][-1]["properties"].get("name"),
                "steps": [f"Step {i+1}: {sp['nodes'][i]['properties'].get('name')} -> ({sp['relationships'][i]['type']}) -> {sp['nodes'][i+1]['properties'].get('name')}" for i in range(len(sp['relationships']))]
            }
        }

    try:
        # Multi-hop shortest path Cypher query with parameterization
        query = """
        MATCH (src {id: $source_id}), (dst {id: $target_id})
        MATCH p = shortestPath((src)-[*..10]->(dst))
        RETURN p, length(p) AS hops
        """
        records, summary = run_cypher_query(query, {
            "source_id": req.source_id,
            "target_id": req.target_id
        })

        if not records or not records[0].get("p"):
            return {
                "found": False,
                "message": f"No reachable attack path found between '{req.source_id}' and '{req.target_id}'.",
                "path": None
            }

        path_data = records[0]["p"]
        hops = records[0]["hops"]

        nodes = path_data.get("nodes", [])
        relationships = path_data.get("relationships", [])

        steps = []
        for i in range(len(relationships)):
            src_name = nodes[i].get("properties", {}).get("name", nodes[i].get("id"))
            dst_name = nodes[i+1].get("properties", {}).get("name", nodes[i+1].get("id"))
            rel_type = relationships[i].get("type")
            steps.append(f"Step {i+1}: {src_name} —[{rel_type}]→ {dst_name}")

        return {
            "found": True,
            "hops": hops,
            "nodes": nodes,
            "relationships": relationships,
            "summary": {
                "source": nodes[0].get("properties", {}).get("name", req.source_id),
                "target": nodes[-1].get("properties", {}).get("name", req.target_id),
                "steps": steps,
                "execution_time_ms": summary.get("execution_time_ms")
            }
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/toxic-combinations")
def get_toxic_combinations():
    """
    Identifies high-risk toxic combinations:
    Publicly exposed instances with unpatched critical CVEs and reachable access to Crown Jewels.
    """
    driver = get_driver()
    if not driver:
        return {"toxic_combinations": _simulator.toxic_combinations()}

    try:
        query = """
        MATCH (inst:ComputeInstance {public_facing: true})-[:EXPOSES_VULNERABILITY]->(v:Vulnerability)
        MATCH p = shortestPath((inst)-[*1..6]->(target:DataAsset {sensitivity: 'CRITICAL'}))
        RETURN inst, v, target, p, length(p) AS hops
        ORDER BY v.cvss_score DESC
        LIMIT 10
        """
        records, _ = run_cypher_query(query)
        results = []
        for r in records:
            inst = r["inst"]
            v = r["v"]
            target = r["target"]
            path = r["p"]
            results.append({
                "instance": inst,
                "vulnerability": v,
                "critical_asset": target,
                "path": path,
                "hops": r["hops"],
                "finding": f"Public instance '{inst.get('properties', {}).get('name')}' is vulnerable to {v.get('properties', {}).get('cve_id')} (CVSS {v.get('properties', {}).get('cvss_score')}) and has a {r['hops']}-hop attack vector to critical asset '{target.get('properties', {}).get('name')}'."
            })
        return {"toxic_combinations": results}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/choke-points")
def get_choke_points():
    """
    Finds critical hub nodes (intermediary roles, bastions, or policies)
    that connect the most identities to the most high-value assets.
    """
    driver = get_driver()
    if not driver:
        return {
            "choke_points": [
                {
                    "node": _simulator.nodes["role-dev-standard"],
                    "reachable_from_identities": 3,
                    "target_assets_unlocked": 4,
                    "criticality_score": 92
                },
                {
                    "node": _simulator.nodes["pol-iam-passrole"],
                    "reachable_from_identities": 3,
                    "target_assets_unlocked": 3,
                    "criticality_score": 88
                },
                {
                    "node": _simulator.nodes["inst-bastion-dmz"],
                    "reachable_from_identities": 2,
                    "target_assets_unlocked": 3,
                    "criticality_score": 75
                }
            ]
        }

    try:
        query = """
        MATCH (id:Identity)-[*1..4]->(hub)-[*1..4]->(asset:DataAsset)
        WHERE NOT 'Identity' IN labels(hub) AND NOT 'DataAsset' IN labels(hub)
        RETURN hub,
               count(DISTINCT id) AS reachable_from_identities,
               count(DISTINCT asset) AS target_assets_unlocked
        ORDER BY (reachable_from_identities * target_assets_unlocked) DESC
        LIMIT 5
        """
        records, _ = run_cypher_query(query)
        choke_points = []
        for r in records:
            hub = r["hub"]
            identities = r["reachable_from_identities"]
            assets = r["target_assets_unlocked"]
            score = min(100, int((identities * 20) + (assets * 15)))
            choke_points.append({
                "node": hub,
                "reachable_from_identities": identities,
                "target_assets_unlocked": assets,
                "criticality_score": score
            })
        return {"choke_points": choke_points}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
