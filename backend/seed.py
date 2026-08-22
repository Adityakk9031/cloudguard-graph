"""
CognoDB Seed Script.
Populates a live CognoDB cloud instance with enterprise Cloud Infrastructure & IAM graph topology.
Run directly with: python backend/seed.py
"""

import sys
import logging
from dotenv import load_dotenv
from seed_data import NODES, RELATIONSHIPS
from db import get_driver, close_driver, COGNODB_URI

load_dotenv()

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
logger = logging.getLogger("cloudguard.seed")


def seed_database(driver=None) -> dict:
    """Executes the full seed migration into CognoDB."""
    if driver is None:
        driver = get_driver()

    if not driver:
        msg = "Cannot seed: CognoDB connection could not be established. Check COGNODB_URI and COGNODB_PASSWORD in .env"
        logger.error(msg)
        return {"success": False, "message": msg}

    logger.info(f"Connecting to CognoDB instance: {COGNODB_URI}")

    with driver.session() as session:
        # 1. Clean existing graph
        logger.info("Purging old graph nodes and relationships...")
        session.run("MATCH (n) DETACH DELETE n")

        # 2. Create Constraints / Indexes for high performance lookup
        logger.info("Creating graph schema indexes...")
        constraint_labels = ["Identity", "User", "Role", "Policy", "ComputeInstance", "SecurityGroup", "DataAsset", "Vulnerability", "Group"]
        for lbl in constraint_labels:
            try:
                session.run(f"CREATE INDEX index_{lbl.lower()}_id IF NOT EXISTS FOR (n:{lbl}) ON (n.id)")
            except Exception as e:
                logger.debug(f"Index creation note for {lbl}: {e}")

        # 3. Insert Nodes by Label
        logger.info(f"Inserting {len(NODES)} graph nodes...")
        for node in NODES:
            labels_str = ":".join(node["labels"])
            props = dict(node["properties"])
            props["id"] = node["id"]
            
            cypher = f"""
            MERGE (n:{labels_str} {{id: $id}})
            SET n += $properties
            """
            session.run(cypher, {"id": node["id"], "properties": props})

        # 4. Insert Relationships
        logger.info(f"Inserting {len(RELATIONSHIPS)} graph relationships...")
        for rel in RELATIONSHIPS:
            rel_type = rel["type"]
            rel_props = rel.get("properties", {})
            cypher = f"""
            MATCH (a {{id: $from_id}})
            MATCH (b {{id: $to_id}})
            MERGE (a)-[r:{rel_type}]->(b)
            SET r += $properties
            """
            session.run(cypher, {
                "from_id": rel["from"],
                "to_id": rel["to"],
                "properties": rel_props
            })

        # 5. Verify counts
        node_count_res = session.run("MATCH (n) RETURN count(n) AS node_count").single()
        rel_count_res = session.run("MATCH ()-[r]->() RETURN count(r) AS rel_count").single()

        node_count = node_count_res["node_count"] if node_count_res else len(NODES)
        rel_count = rel_count_res["rel_count"] if rel_count_res else len(RELATIONSHIPS)

        logger.info(f"Seed completed successfully! Graph has {node_count} nodes and {rel_count} relationships.")
        return {
            "success": True,
            "nodes_seeded": node_count,
            "relationships_seeded": rel_count,
            "message": f"Successfully seeded {node_count} nodes and {rel_count} relationships into CognoDB."
        }


if __name__ == "__main__":
    try:
        res = seed_database()
        print("\nSeed Result:")
        print(res)
    finally:
        close_driver()
