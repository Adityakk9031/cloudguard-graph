"""
Test Backend Endpoints & Logic
"""

import sys
from pathlib import Path

# Add backend directory to sys.path
sys.path.insert(0, str(Path(__file__).parent / "backend"))

from db import check_connection, _simulator, run_cypher_query
from routes.graph import get_graph_stats, get_graph_topology
from routes.attack_paths import find_shortest_attack_path, ShortestPathRequest, get_toxic_combinations, get_choke_points
from routes.blast_radius import compute_blast_radius, BlastRadiusRequest
from routes.cypher import execute_custom_cypher, CypherRunRequest, EXAMPLE_QUERIES

def test_all():
    print("Testing DB Connection Check...")
    conn = check_connection()
    print("  Connection Status:", conn["status"])

    print("Testing Graph Stats...")
    stats = get_graph_stats()
    print(f"  Total Nodes: {stats['total_nodes']}, Total Relationships: {stats['total_relationships']}")
    assert stats["total_nodes"] > 0
    assert stats["total_relationships"] > 0

    print("Testing Graph Topology...")
    topo = get_graph_topology(None)
    print(f"  Loaded {topo['count_nodes']} nodes and {topo['count_relationships']} edges")
    assert topo["count_nodes"] == stats["total_nodes"]

    print("Testing Shortest Attack Path (Bob -> PII Database)...")
    req = ShortestPathRequest(source_id="usr-bob-contractor", target_id="asset-customer-pii-db")
    sp = find_shortest_attack_path(req)
    print(f"  Path Found: {sp['found']}, Hops: {sp.get('hops')}")
    assert sp["found"] is True
    print("  Steps:", " -> ".join([n["properties"]["name"] for n in sp["nodes"]]))

    print("Testing Blast Radius for Bastion Host...")
    br_req = BlastRadiusRequest(node_id="inst-bastion-dmz")
    br = compute_blast_radius(br_req)
    print(f"  Blast Score: {br['blast_score']}, Reachable Assets: {br['total_reachable']}, Crown Jewels: {len(br['crown_jewels_at_risk'])}")
    assert br["total_reachable"] > 0

    print("Testing Toxic Combinations...")
    tc = get_toxic_combinations()
    print(f"  Found {len(tc['toxic_combinations'])} toxic combinations")
    assert len(tc["toxic_combinations"]) > 0

    print("Testing Choke Points...")
    cp = get_choke_points()
    print(f"  Top Choke Point: {cp['choke_points'][0]['node']['properties']['name']}")

    print("Testing Custom Cypher Runner...")
    cypher_req = CypherRunRequest(query=EXAMPLE_QUERIES[0]["cypher"])
    cypher_res = execute_custom_cypher(cypher_req)
    print(f"  Cypher Execution Success: {cypher_res['success']}")

    print("\nAll Backend Tests Passed Successfully!")

if __name__ == "__main__":
    test_all()
