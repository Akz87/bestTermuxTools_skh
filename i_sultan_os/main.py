from fastapi import FastAPI, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List

from .core import config
from .core.database import engine, Base, get_db
from .core.security import ActionRequiredError, execute_approved_action

# Import APIs and Agents
from .integrations.accounting_api import AccountingAPI
from .integrations.biometrics_api import BiometricsAPI
from .integrations.cloud_storage_api import CloudStorageAPI
from .integrations.ms_project_api import MSProjectAPI
from .integrations.weather_api import WeatherAPI
from .agents.quartermaster import QuartermasterAgent
from .agents.engineer import EngineerAgent
from .agents.sentinel import SentinelAgent
from .agents.sultan import SultanAgent

# Create database tables
Base.metadata.create_all(bind=engine)

app = FastAPI(title=config.PROJECT_NAME)

# --- Agent and API Initialization ---
# In a real app, you might use a more sophisticated dependency injection system
def get_ms_project_api():
    return MSProjectAPI(api_key=config.MS_PROJECT_API_KEY)

def get_accounting_api():
    return AccountingAPI(api_key=config.ACCOUNTING_API_KEY)

def get_cloud_storage_api():
    return CloudStorageAPI(
        provider=config.CLOUD_STORAGE_PROVIDER,
        bucket=config.CLOUD_STORAGE_BUCKET
    )

def get_weather_api():
    return WeatherAPI(
        api_key=config.WEATHER_API_KEY,
        lat=config.SITE_LOCATION_LAT,
        lon=config.SITE_LOCATION_LON
    )

def get_biometrics_api():
    return BiometricsAPI()

# A list to store pending actions for the dashboard to retrieve
pending_actions = []

# --- API Endpoints ---
@app.get("/")
def read_root():
    return {"message": f"Welcome to {config.PROJECT_NAME}"}

@app.post("/api/v1/run-agents", status_code=202)
def run_agents(db: Session = Depends(get_db)):
    """
    Simulates a scheduler triggering the agents to run their main logic.
    Catches actions that require approval and adds them to a pending list.
    """
    global pending_actions
    agents = [
        QuartermasterAgent(db, get_ms_project_api(), get_accounting_api()),
        EngineerAgent(db, get_cloud_storage_api()),
        SentinelAgent(db, get_weather_api(), get_biometrics_api(), get_ms_project_api()),
        SultanAgent(db, get_accounting_api(), get_cloud_storage_api())
    ]

    for agent in agents:
        try:
            agent.run()
        except ActionRequiredError as e:
            # An agent has performed an action that needs human approval
            print(f"Caught an action requiring approval: {e.action_details}")
            pending_actions.append(e.action_details)

    return {"message": "Agents have been run. Check for pending actions."}

@app.get("/api/v1/pending-actions")
def get_pending_actions():
    """
    An endpoint for the central dashboard to fetch actions awaiting approval.
    """
    return {"pending_actions": pending_actions}

@app.post("/api/v1/approve-action/{action_index}")
def approve_action(action_index: int):
    """
    An endpoint for the dashboard to approve a pending action.
    """
    global pending_actions
    if 0 <= action_index < len(pending_actions):
        action_to_approve = pending_actions.pop(action_index)
        
        # In a real system, this would trigger the actual execution of the action
        execute_approved_action(action_to_approve)
        
        return {"message": "Action approved and executed.", "action": action_to_approve}
    else:
        raise HTTPException(status_code=404, detail="Action not found.")

# You would add more endpoints here for the dashboard to interact with the data,
# e.g., to view drawings, schedules, claims, etc.

# --- Seeding initial data for demonstration ---
@app.on_event("startup")
def seed_initial_data():
    db = next(get_db())
    from .models.project import DBBillOfQuantitiesItem
    from .models.documents import DBDrawing
    if not db.query(DBBillOfQuantitiesItem).first():
        print("Seeding initial BoQ data...")
        db.add(DBBillOfQuantitiesItem(item_id="MANIFOLD-01", description="Fire Pump Room Manifold", quantity=1, unit="each", rate=25000.00, vendor="Fabricorp", lead_time_days=56))
        db.add(DBBillOfQuantitiesItem(item_id="DRYWALL-CEILING-F1", description="Drywall Ceiling Finish Floor 1", quantity=500, unit="m2", rate=150.00, subcontractor="Drywall-Pro"))
        db.commit()
    if not db.query(DBDrawing).first():
        print("Seeding initial Drawing data...")
        db.add(DBDrawing(drawing_id="HVAC-01", title="HVAC Layout Floor 1", discipline="HVAC", revision=1, storage_path="/drawings/HVAC-R1.pdf", is_active=True, uploaded_at=datetime(2026, 2, 10)))
        db.commit()
    db.close()
