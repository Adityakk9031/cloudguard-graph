"""
Realistic Seed Data for CloudGuard Graph.
Models an enterprise multi-cloud infrastructure (AWS/Kubernetes/IAM)
with realistic attack vectors, privilege escalation routes, and sensitive crown jewels.
"""

from typing import List, Dict, Any

NODES: List[Dict[str, Any]] = [
    # --- Users / Identities ---
    {
        "id": "usr-alice",
        "labels": ["Identity", "User"],
        "properties": {
            "name": "Alice Chen",
            "email": "alice.chen@apexfin.io",
            "department": "Engineering",
            "role_title": "Junior Backend Engineer",
            "mfa_enabled": True,
            "risk_score": 35
        }
    },
    {
        "id": "usr-bob-contractor",
        "labels": ["Identity", "User"],
        "properties": {
            "name": "Bob Vance (Contractor)",
            "email": "bob.contractor@external-devops.com",
            "department": "DevOps Contractor",
            "role_title": "Infrastructure Consultant",
            "mfa_enabled": False,
            "risk_score": 78
        }
    },
    {
        "id": "usr-charlie-admin",
        "labels": ["Identity", "User"],
        "properties": {
            "name": "Charlie Miller",
            "email": "charlie.m@apexfin.io",
            "department": "SecOps",
            "role_title": "Principal SRE / Cloud Architect",
            "mfa_enabled": True,
            "risk_score": 15
        }
    },
    {
        "id": "usr-diana-intern",
        "labels": ["Identity", "User"],
        "properties": {
            "name": "Diana Ross",
            "email": "diana.intern@apexfin.io",
            "department": "Engineering",
            "role_title": "Software Intern",
            "mfa_enabled": False,
            "risk_score": 45
        }
    },
    {
        "id": "svc-github-actions",
        "labels": ["Identity", "ServiceAccount"],
        "properties": {
            "name": "CI/CD Pipeline Service Account",
            "service": "GitHub Actions",
            "arn": "arn:aws:iam::123456789012:user/ci-deployer",
            "risk_score": 65
        }
    },
    {
        "id": "svc-analytics-bot",
        "labels": ["Identity", "ServiceAccount"],
        "properties": {
            "name": "Data Analytics Ingestion Bot",
            "service": "Airflow Scheduler",
            "arn": "arn:aws:iam::123456789012:user/analytics-bot",
            "risk_score": 40
        }
    },

    # --- IAM Groups ---
    {
        "id": "grp-engineers",
        "labels": ["Group"],
        "properties": {
            "name": "Engineering Team",
            "description": "Standard developers group",
            "members_count": 42
        }
    },
    {
        "id": "grp-external-vendors",
        "labels": ["Group"],
        "properties": {
            "name": "Third-Party Contractors",
            "description": "External consultant group with scoped access",
            "members_count": 5
        }
    },
    {
        "id": "grp-secops",
        "labels": ["Group"],
        "properties": {
            "name": "SecOps & Cloud Admin",
            "description": "Full platform administration group",
            "members_count": 3
        }
    },

    # --- IAM Roles ---
    {
        "id": "role-dev-standard",
        "labels": ["Role"],
        "properties": {
            "name": "DevStandardExecutionRole",
            "trust_policy": "ec2.amazonaws.com",
            "arn": "arn:aws:iam::123456789012:role/DevStandardExecutionRole",
            "is_privileged": False
        }
    },
    {
        "id": "role-eks-workload",
        "labels": ["Role"],
        "properties": {
            "name": "EKSProductionWorkloadRole",
            "trust_policy": "eks.amazonaws.com",
            "arn": "arn:aws:iam::123456789012:role/EKSProductionWorkloadRole",
            "is_privileged": True
        }
    },
    {
        "id": "role-db-migrator",
        "labels": ["Role"],
        "properties": {
            "name": "DatabaseMigrationRole",
            "trust_policy": "lambda.amazonaws.com",
            "arn": "arn:aws:iam::123456789012:role/DatabaseMigrationRole",
            "is_privileged": True
        }
    },
    {
        "id": "role-cloud-admin",
        "labels": ["Role"],
        "properties": {
            "name": "ApexCloudSuperAdminRole",
            "trust_policy": "iam.amazonaws.com",
            "arn": "arn:aws:iam::123456789012:role/ApexCloudSuperAdminRole",
            "is_privileged": True
        }
    },

    # --- IAM Policies & Permissions ---
    {
        "id": "pol-s3-read",
        "labels": ["Policy"],
        "properties": {
            "name": "ApexS3ReadAccess",
            "type": "Managed",
            "actions": ["s3:GetObject", "s3:ListBucket"],
            "is_wildcard": False
        }
    },
    {
        "id": "pol-iam-passrole",
        "labels": ["Policy"],
        "properties": {
            "name": "AllowIamPassRolePrivilege",
            "type": "Inline",
            "actions": ["iam:PassRole", "ec2:RunInstances"],
            "is_wildcard": True,
            "escalation_vector": "IAM:PassRole to elevate compute instance role"
        }
    },
    {
        "id": "pol-rds-superuser",
        "labels": ["Policy"],
        "properties": {
            "name": "RDSSuperuserFullAccess",
            "type": "Managed",
            "actions": ["rds:*", "secretsmanager:GetSecretValue"],
            "is_wildcard": True
        }
    },
    {
        "id": "pol-super-admin",
        "labels": ["Policy"],
        "properties": {
            "name": "AdministratorAccess",
            "type": "AWS-Managed",
            "actions": ["*"],
            "is_wildcard": True
        }
    },

    # --- Compute Instances / Hosts / Pods ---
    {
        "id": "inst-bastion-dmz",
        "labels": ["ComputeInstance", "EC2"],
        "properties": {
            "name": "bastion-host-01.dmz",
            "ip_address": "52.14.88.201",
            "private_ip": "10.0.1.15",
            "os": "Ubuntu 20.04 LTS",
            "public_facing": True,
            "environment": "Production",
            "status": "RUNNING"
        }
    },
    {
        "id": "inst-legacy-vpn",
        "labels": ["ComputeInstance", "EC2"],
        "properties": {
            "name": "legacy-vpn-gateway-prod",
            "ip_address": "54.210.12.99",
            "private_ip": "10.0.1.25",
            "os": "Debian 10",
            "public_facing": True,
            "environment": "Production",
            "status": "RUNNING"
        }
    },
    {
        "id": "inst-api-gateway",
        "labels": ["ComputeInstance", "Container"],
        "properties": {
            "name": "api-gateway-prod-cluster",
            "ip_address": "52.33.140.12",
            "private_ip": "10.0.2.50",
            "os": "Alpine Linux 3.18",
            "public_facing": True,
            "environment": "Production",
            "status": "RUNNING"
        }
    },
    {
        "id": "inst-payment-pod",
        "labels": ["ComputeInstance", "KubernetesPod"],
        "properties": {
            "name": "payment-processor-pod-v2",
            "private_ip": "10.0.3.110",
            "namespace": "payments-prod",
            "public_facing": False,
            "environment": "Production",
            "status": "RUNNING"
        }
    },
    {
        "id": "inst-analytics-worker",
        "labels": ["ComputeInstance", "EC2"],
        "properties": {
            "name": "analytics-batch-worker",
            "private_ip": "10.0.4.77",
            "os": "Amazon Linux 2023",
            "public_facing": False,
            "environment": "Analytics",
            "status": "RUNNING"
        }
    },

    # --- Network & Security Groups ---
    {
        "id": "sg-public-dmz",
        "labels": ["SecurityGroup"],
        "properties": {
            "name": "sg-public-dmz-ingress",
            "description": "Allows inbound SSH & HTTPS from world (0.0.0.0/0)",
            "is_internet_facing": True,
            "inbound_ports": [22, 443, 1194]
        }
    },
    {
        "id": "sg-app-cluster",
        "labels": ["SecurityGroup"],
        "properties": {
            "name": "sg-app-tier-internal",
            "description": "Allows ingress from DMZ and API gateway",
            "is_internet_facing": False,
            "inbound_ports": [8080, 8443]
        }
    },
    {
        "id": "sg-db-isolated",
        "labels": ["SecurityGroup"],
        "properties": {
            "name": "sg-db-isolated-zone",
            "description": "Strict ingress: Postgres 5432 only from app-tier",
            "is_internet_facing": False,
            "inbound_ports": [5432]
        }
    },

    # --- Vulnerabilities (CVEs) ---
    {
        "id": "vuln-cve-2023-4863",
        "labels": ["Vulnerability"],
        "properties": {
            "cve_id": "CVE-2023-4863",
            "title": "Heap Buffer Overflow in WebP (Remote Code Execution)",
            "cvss_score": 9.8,
            "severity": "CRITICAL",
            "exploit_available": True,
            "cisa_known_exploited": True
        }
    },
    {
        "id": "vuln-cve-2024-21626",
        "labels": ["Vulnerability"],
        "properties": {
            "cve_id": "CVE-2024-21626",
            "title": "runc Container Breakout / Privilege Escalation (Leaked fds)",
            "cvss_score": 8.6,
            "severity": "HIGH",
            "exploit_available": True,
            "cisa_known_exploited": False
        }
    },
    {
        "id": "vuln-cve-2023-38606",
        "labels": ["Vulnerability"],
        "properties": {
            "cve_id": "CVE-2023-38606",
            "title": "Kernel Memory Corruption / Local Privilege Escalation",
            "cvss_score": 7.8,
            "severity": "HIGH",
            "exploit_available": True,
            "cisa_known_exploited": False
        }
    },

    # --- Crown Jewels / Sensitive Data Assets ---
    {
        "id": "asset-customer-pii-db",
        "labels": ["DataAsset", "Database"],
        "properties": {
            "name": "Customer PII & Credit Card Master DB",
            "engine": "PostgreSQL 15 (RDS Multi-AZ)",
            "sensitivity": "CRITICAL",
            "records_count": 4850000,
            "compliance_tags": ["PCI-DSS", "GDPR", "SOC2"],
            "encrypted_at_rest": True,
            "monetary_value_usd": 25000000
        }
    },
    {
        "id": "asset-financial-ledger-db",
        "labels": ["DataAsset", "Database"],
        "properties": {
            "name": "Apex Core Banking & Wire Ledger",
            "engine": "Aurora PostgreSQL Serverless",
            "sensitivity": "CRITICAL",
            "records_count": 12200000,
            "compliance_tags": ["SOX", "PCI-DSS", "FINRA"],
            "encrypted_at_rest": True,
            "monetary_value_usd": 75000000
        }
    },
    {
        "id": "asset-prod-secrets-vault",
        "labels": ["DataAsset", "StorageBucket"],
        "properties": {
            "name": "s3://apex-production-credentials-vault",
            "type": "S3 Bucket",
            "sensitivity": "HIGH",
            "compliance_tags": ["SOC2"],
            "contains_secrets": True,
            "monetary_value_usd": 5000000
        }
    },
    {
        "id": "asset-public-static-assets",
        "labels": ["DataAsset", "StorageBucket"],
        "properties": {
            "name": "s3://apex-public-marketing-cdn",
            "type": "S3 Bucket",
            "sensitivity": "LOW",
            "compliance_tags": [],
            "contains_secrets": False,
            "monetary_value_usd": 1000
        }
    },
    {
        "id": "asset-kms-master-key",
        "labels": ["DataAsset", "KMSKey"],
        "properties": {
            "name": "arn:aws:kms:us-east-1:123456789012:key/master-db-crypto",
            "description": "Primary AES-256 Customer Master Key for Database Envelope Encryption",
            "sensitivity": "CRITICAL",
            "compliance_tags": ["FIPS-140-2"],
            "monetary_value_usd": 50000000
        }
    }
]

RELATIONSHIPS: List[Dict[str, Any]] = [
    # --- Group Memberships ---
    {"from": "usr-alice", "to": "grp-engineers", "type": "MEMBER_OF", "properties": {"joined_at": "2024-01-15"}},
    {"from": "usr-diana-intern", "to": "grp-engineers", "type": "MEMBER_OF", "properties": {"joined_at": "2024-06-01"}},
    {"from": "usr-bob-contractor", "to": "grp-external-vendors", "type": "MEMBER_OF", "properties": {"joined_at": "2024-03-10"}},
    {"from": "usr-charlie-admin", "to": "grp-secops", "type": "MEMBER_OF", "properties": {"joined_at": "2022-04-01"}},

    # --- Role Assumptions & Direct Bindings ---
    {"from": "grp-engineers", "to": "role-dev-standard", "type": "CAN_ASSUME", "properties": {"max_duration_hours": 12}},
    {"from": "grp-external-vendors", "to": "role-dev-standard", "type": "CAN_ASSUME", "properties": {"max_duration_hours": 4}},
    {"from": "grp-secops", "to": "role-cloud-admin", "type": "CAN_ASSUME", "properties": {"requires_approval": False}},
    {"from": "usr-bob-contractor", "to": "inst-legacy-vpn", "type": "HAS_SSH_KEY_ON", "properties": {"key_comment": "bob-workstation-rsa"}},
    {"from": "usr-alice", "to": "inst-bastion-dmz", "type": "HAS_SSH_KEY_ON", "properties": {"key_comment": "alice-macbook-ed25519"}},
    {"from": "svc-github-actions", "to": "role-eks-workload", "type": "CAN_ASSUME", "properties": {"oidc_federation": True}},
    {"from": "svc-analytics-bot", "to": "role-db-migrator", "type": "CAN_ASSUME", "properties": {"cron_triggered": True}},

    # --- Role to Policy Grants ---
    {"from": "role-dev-standard", "to": "pol-s3-read", "type": "HAS_POLICY", "properties": {"attached_by": "CloudFormation"}},
    {"from": "role-dev-standard", "to": "pol-iam-passrole", "type": "HAS_POLICY", "properties": {"attached_by": "LegacyAdmin", "note": "Overprivileged passrole misconfiguration"}},
    {"from": "role-eks-workload", "to": "pol-rds-superuser", "type": "HAS_POLICY", "properties": {"attached_by": "Terraform"}},
    {"from": "role-db-migrator", "to": "pol-rds-superuser", "type": "HAS_POLICY", "properties": {"attached_by": "Terraform"}},
    {"from": "role-cloud-admin", "to": "pol-super-admin", "type": "HAS_POLICY", "properties": {"attached_by": "Root"}},

    # --- Policy Escalations & Role Passing ---
    {"from": "pol-iam-passrole", "to": "role-eks-workload", "type": "CAN_PASS_ROLE_TO", "properties": {"escalation_risk": "HIGH"}},
    {"from": "pol-iam-passrole", "to": "role-db-migrator", "type": "CAN_PASS_ROLE_TO", "properties": {"escalation_risk": "CRITICAL"}},

    # --- Compute to Role Attachments ---
    {"from": "inst-bastion-dmz", "to": "role-dev-standard", "type": "HAS_INSTANCE_PROFILE", "properties": {}},
    {"from": "inst-api-gateway", "to": "role-dev-standard", "type": "HAS_INSTANCE_PROFILE", "properties": {}},
    {"from": "inst-payment-pod", "to": "role-eks-workload", "type": "HAS_INSTANCE_PROFILE", "properties": {}},
    {"from": "inst-analytics-worker", "to": "role-db-migrator", "type": "HAS_INSTANCE_PROFILE", "properties": {}},

    # --- Network & Security Group Attachments ---
    {"from": "inst-bastion-dmz", "to": "sg-public-dmz", "type": "ATTACHED_TO", "properties": {}},
    {"from": "inst-legacy-vpn", "to": "sg-public-dmz", "type": "ATTACHED_TO", "properties": {}},
    {"from": "inst-api-gateway", "to": "sg-public-dmz", "type": "ATTACHED_TO", "properties": {}},
    {"from": "inst-payment-pod", "to": "sg-app-cluster", "type": "ATTACHED_TO", "properties": {}},
    {"from": "inst-analytics-worker", "to": "sg-app-cluster", "type": "ATTACHED_TO", "properties": {}},
    {"from": "asset-customer-pii-db", "to": "sg-db-isolated", "type": "PROTECTED_BY", "properties": {}},
    {"from": "asset-financial-ledger-db", "to": "sg-db-isolated", "type": "PROTECTED_BY", "properties": {}},

    # --- Network Security Group Ingress / Lateral Movement Routes ---
    {"from": "sg-public-dmz", "to": "sg-app-cluster", "type": "ALLOWS_NETWORK_TRAFFIC_TO", "properties": {"port": 8080, "protocol": "TCP"}},
    {"from": "sg-app-cluster", "to": "sg-db-isolated", "type": "ALLOWS_NETWORK_TRAFFIC_TO", "properties": {"port": 5432, "protocol": "TCP"}},
    {"from": "inst-legacy-vpn", "to": "inst-analytics-worker", "type": "HAS_INTERNAL_ROUTE_TO", "properties": {"protocol": "All"}},
    {"from": "inst-bastion-dmz", "to": "inst-payment-pod", "type": "HAS_INTERNAL_ROUTE_TO", "properties": {"protocol": "kubectl-proxy"}},

    # --- Vulnerabilities Attached to Instances ---
    {"from": "inst-legacy-vpn", "to": "vuln-cve-2023-4863", "type": "EXPOSES_VULNERABILITY", "properties": {"service": "OpenVPN-WebUI", "port": 1194}},
    {"from": "inst-bastion-dmz", "to": "vuln-cve-2023-38606", "type": "EXPOSES_VULNERABILITY", "properties": {"service": "Kernel-5.4", "exploit_path": "local-esc"}},
    {"from": "inst-api-gateway", "to": "vuln-cve-2024-21626", "type": "EXPOSES_VULNERABILITY", "properties": {"service": "Docker-runc", "exploit_path": "container-escape"}},

    # --- Data Asset Access & Encryption ---
    {"from": "pol-rds-superuser", "to": "asset-customer-pii-db", "type": "GRANTS_FULL_ACCESS_TO", "properties": {"permission": "ALL_PRIVILEGES"}},
    {"from": "pol-rds-superuser", "to": "asset-financial-ledger-db", "type": "GRANTS_FULL_ACCESS_TO", "properties": {"permission": "ALL_PRIVILEGES"}},
    {"from": "pol-s3-read", "to": "asset-public-static-assets", "type": "GRANTS_READ_TO", "properties": {}},
    {"from": "role-eks-workload", "to": "asset-prod-secrets-vault", "type": "CAN_READ", "properties": {"policy": "inline"}},
    {"from": "asset-customer-pii-db", "to": "asset-kms-master-key", "type": "ENCRYPTED_WITH", "properties": {"algorithm": "AES-256-GCM"}},
    {"from": "asset-financial-ledger-db", "to": "asset-kms-master-key", "type": "ENCRYPTED_WITH", "properties": {"algorithm": "AES-256-GCM"}},
    {"from": "pol-super-admin", "to": "asset-kms-master-key", "type": "CAN_DECRYPT", "properties": {}},
    {"from": "role-cloud-admin", "to": "asset-customer-pii-db", "type": "CAN_READ", "properties": {}},
    {"from": "role-cloud-admin", "to": "asset-financial-ledger-db", "type": "CAN_READ", "properties": {}}
]
