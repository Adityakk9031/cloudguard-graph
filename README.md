# 🛡️ CloudGuard Graph
### Enterprise Cloud IAM & Infrastructure Blast Radius Engine powered by CognoDB

[![CognoDB](https://img.shields.io/badge/Database-CognoDB%20(Bolt%205.x)-6366f1?style=flat-square)](https://console.cognodb.com)
[![openCypher](https://img.shields.io/badge/Query-openCypher%209-emerald?style=flat-square)](https://opencypher.org)
[![FastAPI](https://img.shields.io/badge/Backend-FastAPI%20%2B%20Python%203.11-blue?style=flat-square)](https://fastapi.tiangolo.com)
[![React](https://img.shields.io/badge/Frontend-React%2018%20%2B%20Vite%20%2B%20Cytoscape-cyan?style=flat-square)](https://react.dev)
[![License](https://img.shields.io/badge/License-MIT-slate?style=flat-square)](LICENSE)

> **CloudGuard Graph** is a cloud security graph intelligence platform built on **CognoDB** (openCypher over the Bolt protocol). It unifies cloud identities (IAM users, contractors, service accounts), roles, permissions, compute workloads (EC2, Kubernetes pods, containers), security groups, and CVE vulnerabilities to compute **multi-hop privilege escalation attack paths**, **transitive compromise blast radiuses**, and **critical infrastructure choke points** in real time.

---

## 🎯 1. Why a Graph Database?

Cloud security and identity access management (IAM) are fundamentally **relationship problems**, not table problems. An attacker rarely compromises a sensitive database directly; instead, they exploit a chain of lateral relationships:

$$\text{Phished Contractor} \xrightarrow{\text{SSH}} \text{Legacy Gateway} \xrightarrow{\text{CVE Exploit}} \text{Analytics Host} \xrightarrow{\text{AssumeRole}} \text{DB Migration Role} \xrightarrow{\text{PassRole}} \text{PII Database}$$

### Graph Database (CognoDB / openCypher) vs. Relational SQL:

| Dimension | Relational Database (RDBMS / SQL) | Graph Database (CognoDB / openCypher) |
| :--- | :--- | :--- |
| **Path Traversals** | Requires recursive CTEs (`WITH RECURSIVE`) and $N$-way `JOIN` operations across 6–10 tables. Performance degrades exponentially ($O(b^d)$) with path depth. | **Native index-free adjacency**: Traversal follows direct memory pointers in $O(k)$ time, independent of overall database size. |
| **Arbitrary-Hop Queries** | Extremely complex and brittle SQL query construction. Difficult to handle arbitrary or unknown hop lengths without infinite loops. | Expressive declarative syntax: `MATCH p = shortestPath((src)-[*1..10]->(dst)) RETURN p`. |
| **Transitive Blast Radius** | Requires multi-stage Cartesian joins, intermediate temp tables, and heavy grouping. | Single clean traversal: `MATCH (src)-[*1..4]->(reachable) RETURN reachable`. |
| **Schema Evolution** | Rigid relational schemas; adding a new entity type (e.g., Kubernetes Pod or CVE) requires schema migrations, foreign key alters, and join table updates. | **Fluid Property Graph Model**: Add new labels and relationship types without breaking existing query patterns. |
| **Cycle & Loop Detection** | Complex cycle prevention logic required in SQL recursive CTEs. | Native graph path matching automatically handles cyclic and bidirectional relationships safely. |

---

## 🏗️ 2. Graph Data Model

The graph models an enterprise cloud environment (**Apex FinTech Cloud**) with labeled nodes and typed relationships:

```mermaid
graph LR
    User[":User / :Identity"] -->|MEMBER_OF| Group[":Group"]
    User -->|CAN_ASSUME| Role[":Role"]
    User -->|HAS_SSH_KEY_ON| Compute[":ComputeInstance"]
    Group -->|CAN_ASSUME| Role
    Role -->|HAS_POLICY| Policy[":Policy"]
    Policy -->|CAN_PASS_ROLE_TO| Role2[":Role"]
    Compute -->|HAS_INSTANCE_PROFILE| Role
    Compute -->|ATTACHED_TO| SecGroup[":SecurityGroup"]
    Compute -->|EXPOSES_VULNERABILITY| Vuln[":Vulnerability (CVE)"]
    Compute -->|HAS_INTERNAL_ROUTE_TO| Compute2[":ComputeInstance"]
    SecGroup -->|ALLOWS_NETWORK_TRAFFIC_TO| SecGroup2[":SecurityGroup"]
    Policy -->|GRANTS_FULL_ACCESS_TO| DB[":DataAsset (Database)"]
    Role -->|CAN_READ| S3[":DataAsset (StorageBucket)"]
    DB -->|ENCRYPTED_WITH| KMS[":DataAsset (KMSKey)"]
```

### Node Labels & Attributes

| Node Label | Key Properties | Purpose |
| :--- | :--- | :--- |
| `:Identity :User` | `name`, `email`, `department`, `role_title`, `mfa_enabled`, `risk_score` | Human employees, contractors, interns |
| `:Identity :ServiceAccount` | `name`, `service`, `arn`, `risk_score` | Machine identities (GitHub Actions CI/CD, Airflow bots) |
| `:Group` | `name`, `description`, `members_count` | IAM user groups |
| `:Role` | `name`, `arn`, `trust_policy`, `is_privileged` | AWS/Cloud IAM Roles |
| `:Policy` | `name`, `type`, `actions`, `is_wildcard` | IAM Permission policies |
| `:ComputeInstance` | `name`, `ip_address`, `public_facing`, `environment`, `status` | EC2 instances, Kubernetes pods, containers |
| `:SecurityGroup` | `name`, `inbound_ports`, `is_internet_facing` | Network firewall & security groups |
| `:Vulnerability` | `cve_id`, `title`, `cvss_score`, `severity`, `exploit_available` | CVE security vulnerabilities |
| `:DataAsset :Database` | `name`, `engine`, `sensitivity`, `records_count`, `monetary_value_usd` | PostgreSQL, Aurora, RDS databases |
| `:DataAsset :StorageBucket` | `name`, `type`, `sensitivity`, `contains_secrets` | S3 credential vaults & data buckets |
| `:DataAsset :KMSKey` | `name`, `sensitivity`, `monetary_value_usd` | Master cryptographic encryption keys |

---

## ⚡ 3. Key Cypher Queries Explained

All queries use **parameterized execution** via the official `neo4j` Python driver over CognoDB Bolt protocol.

### 1. Multi-Hop Shortest Attack Path Traversal
*Finds the shortest privilege escalation route from an external contractor or intern to critical customer PII:*
```cypher
MATCH (src:Identity {id: $source_id}), (dst:DataAsset {id: $target_id})
MATCH p = shortestPath((src)-[*1..10]->(dst))
RETURN p, length(p) AS hops
```
> **Relational awkwardness**: A relational SQL database would require 6+ recursive joins across users, group_memberships, role_assumptions, instance_profiles, policies, and permissions tables, failing if cyclical assumptions exist.

### 2. Transitive Compromise Blast Radius
*Calculates every downstream compute host, IAM role, and crown jewel database exposed if a node is compromised:*
```cypher
MATCH (src {id: $node_id})
MATCH p = (src)-[*1..4]->(reachable)
WHERE src <> reachable
RETURN reachable,
       min(length(p)) AS min_depth,
       count(p) AS paths_count
ORDER BY min_depth ASC
```

### 3. Toxic Combinations (Public Ingress + Critical CVE + Database Access)
*Identifies internet-facing servers with critical unpatched CVEs that have a path to critical crown jewels:*
```cypher
MATCH (inst:ComputeInstance {public_facing: true})-[:EXPOSES_VULNERABILITY]->(v:Vulnerability)
WHERE v.severity = 'CRITICAL'
MATCH p = shortestPath((inst)-[*1..6]->(target:DataAsset {sensitivity: 'CRITICAL'}))
RETURN inst, v, target, p, length(p) AS hops
ORDER BY v.cvss_score DESC
```

### 4. Infrastructure & IAM Choke Points
*Finds intermediate roles and policies with high betweenness centrality (connecting the most users to the most sensitive data):*
```cypher
MATCH (id:Identity)-[*1..4]->(hub)-[*1..4]->(asset:DataAsset)
WHERE NOT 'Identity' IN labels(hub) AND NOT 'DataAsset' IN labels(hub)
RETURN hub.name AS node_name, labels(hub)[0] AS node_type,
       count(DISTINCT id) AS reachable_from_identities,
       count(DISTINCT asset) AS target_assets_unlocked
ORDER BY (reachable_from_identities * target_assets_unlocked) DESC
LIMIT 5
```

---

## 🚀 4. Quick Start & Setup Guide

### Prerequisites
- Python 3.10+
- Node.js 18+ and npm
- A free CognoDB Cloud account from [console.cognodb.com](https://console.cognodb.com/signup)

---

### Step 1: Provision a Free CognoDB Instance
1. Go to [https://console.cognodb.com/signup](https://console.cognodb.com/signup) and create your account (free tier, no credit card required).
2. Create a free **c0** instance. It provisions in under 60 seconds.
3. Copy your connection URI (`bolt+s://<instance-id>.databases.cognodb.cloud`) and generated password for user `cognodb`.

---

### Step 2: Configure Environment Variables
Copy `.env.example` to `.env` in the repository root:
```bash
cp .env.example .env
```

Edit `.env` with your CognoDB connection details:
```env
COGNODB_URI=bolt+s://<your-instance-id>.databases.cognodb.cloud
COGNODB_USER=cognodb
COGNODB_PASSWORD=<your-generated-password>
PORT=8000
```

*(Note: If no credentials are provided, CloudGuard automatically runs in local graph simulation mode so you can test the UI immediately!)*

---

### Step 3: Install Dependencies & Seed Database

#### 1. Backend:
```bash
pip install -r backend/requirements.txt
```

#### 2. Seed the CognoDB Database:
```bash
python backend/seed.py
```
*You will see output confirming 33 nodes and 45 relationships loaded into CognoDB.*

#### 3. Frontend:
```bash
cd frontend
npm install
npm run build
cd ..
```

---

### Step 4: Launch the Application

Run the server (FastAPI serves both API and compiled React frontend):
```bash
python backend/main.py
```

Open your browser at:
👉 **`http://localhost:8000`**

For active frontend development with hot module reloading:
```bash
# Terminal 1 (Backend):
python backend/main.py

# Terminal 2 (Frontend Dev Server):
cd frontend && npm run dev
# Accessible at http://localhost:5173
```

---

## 🐳 5. Docker Deployment

Run the complete containerized stack in one command:
```bash
docker compose up --build
```
Access at `http://localhost:8000`.

---

## 🧪 6. Running Automated Tests

Run the backend verification test suite:
```bash
python test_backend.py
```

Tests verify:
- Official Neo4j / CognoDB Bolt driver initialization & ping
- Graph topology & statistics aggregations
- Multi-hop shortest path computation (`Bob -> Customer PII Master DB`)
- Transitive blast radius risk quantification
- Toxic combination & choke point graph algorithms
- Custom openCypher parameterised query execution

---

## 📂 7. Project Structure

```
congodb/
├── backend/
│   ├── main.py             # FastAPI application entrypoint & static mounting
│   ├── db.py               # Neo4j Bolt driver connection manager & query runner
│   ├── seed.py             # Database migration and index initialization script
│   ├── seed_data.py        # Enterprise cloud topology seed definitions
│   ├── requirements.txt    # Python dependencies (neo4j, fastapi, uvicorn, pydantic)
│   ├── .env.example        # Environment variables template
│   └── routes/
│       ├── graph.py        # Graph schema, topology, node inspection, healthcheck
│       ├── attack_paths.py # Multi-hop shortest path & toxic combination APIs
│       ├── blast_radius.py # Transitive reachability & risk quantification
│       └── cypher.py       # Custom openCypher query executor & benchmark catalog
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── GraphCanvas.tsx       # Cytoscape.js visual graph canvas & physics engine
│   │   │   ├── AttackPathFinder.tsx  # Interactive multi-hop attack path simulator
│   │   │   ├── BlastRadiusViewer.tsx # Transitive downstream exposure tree viewer
│   │   │   ├── ToxicCombinations.tsx # Cross-domain toxic combination & choke points
│   │   │   ├── CypherPlayground.tsx  # Live openCypher query console with explanations
│   │   │   ├── NodeDetailsDrawer.tsx # Slide-out node property & connection inspector
│   │   │   ├── StatsHeader.tsx       # Summary chips & real-time DB status indicator
│   │   │   └── ConnectionBanner.tsx  # CognoDB configuration & 1-click seeder modal
│   │   ├── types/          # TypeScript interface definitions
│   │   ├── api.ts          # REST client for backend graph endpoints
│   │   ├── App.tsx         # Main layout & state coordinator
│   │   └── main.tsx        # React DOM entrypoint
│   ├── package.json
│   ├── tailwind.config.js
│   └── vite.config.ts
├── test_backend.py         # Automated test suite
├── Dockerfile              # Multi-stage production container
├── docker-compose.yml      # Container orchestration
├── package.json            # Root convenience scripts
└── README.md               # Comprehensive documentation
```

---

## 🎥 8. Hosted Demo & Submission

- **Repository**: [GitHub Repository URL](https://github.com/Adityakk9031/cloudguard-graph)
- **Hosted Demo**: [Live Application Demo](https://cloudguard-graph-api.onrender.com)
- **Screen Recording**: [Loom / Video Walkthrough](https://loom.com/share/...)
- **Author**: Wexa AI Take-Home Candidate
- **Contact**: `hr@wexa.ai`
