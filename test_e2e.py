"""
End-to-End Server & API Verification Test
"""

import sys
import time
import urllib.request
import json
from pathlib import Path

def test_live_server():
    print("Testing server endpoints on http://localhost:8000...")
    
    # 1. Test ping
    try:
        with urllib.request.urlopen("http://localhost:8000/api/ping") as response:
            data = json.loads(response.read().decode())
            print("  /api/ping:", data)
            assert data["status"] == "ok"
    except Exception as e:
        print("  Failed to reach /api/ping:", e)
        return False

    # 2. Test graph topology
    with urllib.request.urlopen("http://localhost:8000/api/graph/topology") as response:
        data = json.loads(response.read().decode())
        print(f"  /api/graph/topology: Loaded {data['count_nodes']} nodes, {data['count_relationships']} edges")
        assert data["count_nodes"] > 0

    # 3. Test Attack Paths Sources
    with urllib.request.urlopen("http://localhost:8000/api/attack-paths/sources") as response:
        data = json.loads(response.read().decode())
        print(f"  /api/attack-paths/sources: Found {len(data['sources'])} attack entry points")
        assert len(data["sources"]) > 0

    # 4. Test Attack Paths Shortest Path
    req_data = json.dumps({"source_id": "usr-bob-contractor", "target_id": "asset-customer-pii-db"}).encode()
    req = urllib.request.Request("http://localhost:8000/api/attack-paths/shortest", data=req_data, headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(req) as response:
        data = json.loads(response.read().decode())
        print(f"  /api/attack-paths/shortest: Found={data['found']}, Hops={data.get('hops')}")
        assert data["found"] is True

    # 5. Test Frontend HTML index
    with urllib.request.urlopen("http://localhost:8000/") as response:
        html = response.read().decode()
        print(f"  Frontend static mount: Served index.html ({len(html)} bytes)")
        assert "<div id=\"root\"></div>" in html

    print("\n[SUCCESS] All End-to-End Server & Frontend Integration Tests Succeeded!")
    return True

if __name__ == "__main__":
    test_live_server()
