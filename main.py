import os
import json
from fastapi import FastAPI, Request
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from pydantic import BaseModel
import google.generativeai as genai
from dotenv import load_dotenv

load_dotenv()

app = FastAPI(title="CrisisIQ - AI Disaster Intelligence Hub")

# Mount static files
import pathlib
static_dir = pathlib.Path(__file__).parent / "static"
static_dir.mkdir(exist_ok=True)
(static_dir / "css").mkdir(exist_ok=True)
(static_dir / "js").mkdir(exist_ok=True)

app.mount("/static", StaticFiles(directory="static"), name="static")

# Configure Gemini
api_key = os.getenv("GEMINI_API_KEY")
if api_key:
    genai.configure(api_key=api_key)
    
class AssessRequest(BaseModel):
    location: str
    crisis_type: str

@app.get("/")
async def serve_index():
    index_path = static_dir / "index.html"
    if not index_path.exists():
        return {"error": "index.html not found"}
    return FileResponse(index_path)

@app.post("/api/assess")
async def assess_threat(req: AssessRequest):
    if not api_key:
        return {"error": "GEMINI_API_KEY not configured"}
        
    try:
        model = genai.GenerativeModel('gemini-flash-latest', generation_config={"response_mime_type": "application/json"})
        prompt = f"""
        Act as an advanced, military-grade AI crisis command system. 
        Perform a threat assessment for:
        Location: {req.location}
        Crisis Type: {req.crisis_type}
        
        Provide the response strictly as a JSON object with the following schema:
        {{
            "risk_level": "CRITICAL" | "HIGH" | "MODERATE" | "LOW",
            "risk_score": integer (0-100),
            "immediate_actions": ["action 1", "action 2", "action 3"],
            "evacuation_tips": ["tip 1", "tip 2"],
            "survival_checklist": ["item 1", "item 2", "item 3"],
            "safe_zones": ["zone 1", "zone 2"],
            "avoid_zones": ["zone 1", "zone 2"],
            "emergency_contacts": [
                {{"name": "Local Police", "number": "string"}},
                {{"name": "Emergency Services", "number": "string"}}
            ],
            "timeline": "A brief sentence describing expected progression in the next 24-48 hours",
            "ai_insight": "A tactical, insightful observation about the specific compound risks of this event at this location."
        }}
        Make the tone highly tactical, technical, and precise.
        """
        response = model.generate_content(prompt)
        # Parse the response text to ensure it's valid JSON
        result = json.loads(response.text)
        return result
    except Exception as e:
        return {"error": str(e)}

@app.get("/api/threat-board")
async def get_threat_board():
    # Mock data for the global threat board
    return {
        "global_threat_level": 78,
        "active_crises": [
            {
                "id": "EVT-892",
                "title": "CATEGORY 5 HURRICANE",
                "region": "GULF OF MEXICO",
                "severity": "CRITICAL",
                "severity_color": "#ff2244",
                "trend": "ESCALATING"
            },
            {
                "id": "EVT-893",
                "title": "SEISMIC ANOMALY (M7.2)",
                "region": "PACIFIC RIM",
                "severity": "HIGH",
                "severity_color": "#ffaa00",
                "trend": "STABLE"
            },
            {
                "id": "EVT-894",
                "title": "WILDFIRE OUTBREAK",
                "region": "WESTERN EUROPE",
                "severity": "HIGH",
                "severity_color": "#ffaa00",
                "trend": "ESCALATING"
            },
            {
                "id": "EVT-895",
                "title": "GRID FAILURE",
                "region": "N. AMERICA (EAST)",
                "severity": "MODERATE",
                "severity_color": "#ffaa00",
                "trend": "CONTAINED"
            }
        ]
    }
