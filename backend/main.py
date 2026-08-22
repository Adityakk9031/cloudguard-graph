"""
CloudGuard Graph - FastAPI Backend Application.
Provides REST and Graph Intelligence APIs over CognoDB (openCypher / Bolt).
"""

import os
import sys
from pathlib import Path
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse

# Ensure backend root is in sys.path
sys.path.insert(0, str(Path(__file__).parent))

from db import check_connection, close_driver
from routes.graph import router as graph_router
from routes.attack_paths import router as attack_paths_router
from routes.blast_radius import router as blast_radius_router
from routes.cypher import router as cypher_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup logic
    yield
    # Shutdown logic
    close_driver()


app = FastAPI(
    title="CloudGuard Graph API",
    description="Enterprise Cloud IAM & Infrastructure Blast Radius Engine powered by CognoDB",
    version="1.0.0",
    lifespan=lifespan
)

# CORS Configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register API Routers
app.include_router(graph_router)
app.include_router(attack_paths_router)
app.include_router(blast_radius_router)
app.include_router(cypher_router)


@app.get("/api/ping")
def ping():
    return {"status": "ok", "app": "CloudGuard Graph API", "engine": "CognoDB (Bolt)"}


# Serve frontend static assets if built
frontend_dist = Path(__file__).parent.parent / "frontend" / "dist"
if frontend_dist.exists():
    app.mount("/assets", StaticFiles(directory=str(frontend_dist / "assets")), name="assets")

    @app.get("/{full_path:path}")
    def serve_frontend(full_path: str):
        file_path = frontend_dist / full_path
        if file_path.is_file():
            return FileResponse(file_path)
        return FileResponse(frontend_dist / "index.html")


if __name__ == "__main__":
    import uvicorn
    port = int(os.getenv("PORT", 8000))
    uvicorn.run(app, host="0.0.0.0", port=port)
