"""
Interactive Cypher Query Runner & Curated Benchmark Queries.
Allows custom parameterised openCypher queries over CognoDB.
"""

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional, List, Dict, Any
from db import run_cypher_query, get_driver

router = APIRouter(prefix="/api/cypher", tags=["Cypher"])


class CypherRunRequest(BaseModel):
    query: str
    params: Optional[Dict[str, Any]] = None


EXAMPLE_QUERIES = [
    {
        "id": "q1-multihop-privilege-escalation",
        "title": "1. Multi-Hop IAM Privilege Escalation Path",
        "category": "Multi-Hop Traversal",
        "description": "Finds the shortest attack route from external DevOps contractor Bob to the Production PII Database via PassRole and EKS workloads.",
        "difficulty": "Advanced",
        "cypher": """MATCH (src:Identity {id: 'usr-bob-contractor'}), (dst:DataAsset {id: 'asset-customer-pii-db'})
MATCH p = shortestPath((src)-[*1..8]->(dst))
RETURN p, length(p) AS total_hops""",
        "why_graph": "In relational SQL, finding arbitrary-depth recursive path traversals requires complex recursive CTEs that explode in query execution time and cannot easily output graph edge metadata."
    },
    {
        "id": "q2-compromised-blast-radius",
        "title": "2. Blast Radius of Compromised Bastion Host",
        "category": "Blast Radius",
        "description": "Calculates every reachable downstream compute node, role, and crown jewel database accessible if the DMZ bastion host is compromised.",
        "difficulty": "Intermediate",
        "cypher": """MATCH (src:ComputeInstance {id: 'inst-bastion-dmz'})
MATCH (src)-[*1..4]->(reachable)
RETURN DISTINCT labels(reachable)[0] AS type, reachable.name AS asset_name, count(*) AS path_routes
ORDER BY type, asset_name""",
        "why_graph": "Graph databases traverse relationships via native pointer references in O(k) time, whereas SQL requires multiple multi-table LEFT JOINs with Cartesian explosion."
    },
    {
        "id": "q3-toxic-combinations",
        "title": "3. Toxic Combinations: Public Ingress + Critical CVE + Database Access",
        "category": "Security Posture",
        "description": "Detects internet-facing servers with critical CVE vulnerabilities that hold credentials or network routes to sensitive assets.",
        "difficulty": "Advanced",
        "cypher": """MATCH (inst:ComputeInstance {public_facing: true})-[:EXPOSES_VULNERABILITY]->(v:Vulnerability)
WHERE v.severity = 'CRITICAL'
MATCH p = (inst)-[*1..5]->(db:Database {sensitivity: 'CRITICAL'})
RETURN inst.name AS vulnerable_server, v.cve_id AS cve, v.cvss_score AS cvss, db.name AS targeted_database, length(p) AS attack_hops""",
        "why_graph": "Combines network topology, vulnerability scanning, and IAM permissions into a single unified pattern match."
    },
    {
        "id": "q4-critical-chokepoints",
        "title": "4. Identity & Infrastructure Choke Points",
        "category": "Graph Centrality",
        "description": "Finds intermediate roles or policies that bridge the highest number of users to the highest number of sensitive databases.",
        "difficulty": "Advanced",
        "cypher": """MATCH (usr:Identity)-[*1..4]->(chokePoint)-[*1..4]->(asset:DataAsset)
WHERE NOT 'Identity' IN labels(chokePoint) AND NOT 'DataAsset' IN labels(chokePoint)
RETURN chokePoint.name AS node_name, labels(chokePoint)[0] AS node_type,
       count(DISTINCT usr) AS source_identities_count,
       count(DISTINCT asset) AS sensitive_assets_unlocked
ORDER BY (source_identities_count * sensitive_assets_unlocked) DESC
LIMIT 5""",
        "why_graph": "Identifies the highest-leverage remediation targets to neutralize attack paths with minimal operational disruption."
    },
    {
        "id": "q5-orphaned-security-groups",
        "title": "5. Public Security Groups with Broad Ingress",
        "category": "Network Hygiene",
        "description": "Finds all security groups open to 0.0.0.0/0 and lists attached compute instances.",
        "difficulty": "Beginner",
        "cypher": """MATCH (sg:SecurityGroup {is_internet_facing: true})
OPTIONAL MATCH (inst:ComputeInstance)-[:ATTACHED_TO]->(sg)
RETURN sg.name AS security_group, sg.inbound_ports AS open_ports, collect(inst.name) AS attached_instances""",
        "why_graph": "Demonstrates simple openCypher pattern matching and aggregation."
    }
]


@router.get("/examples")
def get_cypher_examples():
    """Returns list of curated benchmark Cypher queries."""
    return {"examples": EXAMPLE_QUERIES}


@router.post("/run")
def execute_custom_cypher(req: CypherRunRequest):
    """
    Executes a custom openCypher query on CognoDB with parameterization.
    """
    if not req.query or not req.query.strip():
        raise HTTPException(status_code=400, detail="Query cannot be empty.")

    # Guard against accidental destructive operations if desired, or allow all read/write
    try:
        records, summary = run_cypher_query(req.query, req.params or {})
        return {
            "success": True,
            "query": req.query,
            "records": records,
            "summary": summary
        }
    except Exception as e:
        return {
            "success": False,
            "query": req.query,
            "error": str(e),
            "summary": {"record_count": 0, "execution_time_ms": 0}
        }
