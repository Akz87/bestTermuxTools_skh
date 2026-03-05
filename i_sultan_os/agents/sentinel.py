from sqlalchemy.orm import Session
from .base_agent import BaseAgent
from ..core.security import requires_approval
from ..integrations.weather_api import WeatherAPI
from ..integrations.biometrics_api import BiometricsAPI
from ..integrations.ms_project_api import MSProjectAPI
from ..models.documents import DBContractClaim
from datetime import datetime

class SentinelAgent(BaseAgent):
    """
    Monitors external variables, flags risks, and drafts legal paperwork.
    """
    def __init__(self, db: Session, weather_api: WeatherAPI, biometrics_api: BiometricsAPI, ms_project_api: MSProjectAPI):
        super().__init__(db)
        self.weather_api = weather_api
        self.biometrics_api = biometrics_api
        self.ms_project_api = ms_project_api
        self.weather_threshold_mm = 20 # Rainfall in mm to trigger a claim
        self.critical_subcontractors = {
            "CONCRETE-POUR-F10": "SuperCem Concrete",
            "DRYWALL-F1-FINISH": "Drywall-Pro"
        }

    def run(self):
        """
        Main execution loop for the Sentinel.
        1. Check weather conditions.
        2. Check biometric attendance for critical subcontractors.
        """
        print(f"{self.agent_name}: Monitoring site risks...")
        self.check_weather()
        self.check_attendance()

    def check_weather(self):
        current_weather = self.weather_api.get_current_weather()
        if current_weather.precipitation > self.weather_threshold_mm:
            print(f"{self.agent_name}: Heavy rain detected ({current_weather.precipitation}mm). Potential delay.")
            # In a real system, we would check if a critical task (e.g., concrete pour) is scheduled.
            self.draft_weather_delay_claim(current_weather)

    def check_attendance(self):
        today_attendance = self.biometrics_api.get_todays_attendance()
        present_personnel_ids = {att.personnel_id for att in today_attendance}

        # Check for a critical subcontractor that failed to clock in
        critical_sub = "Drywall-Pro"
        registered_personnel = self.biometrics_api.get_personnel_for_subcontractor(critical_sub)
        is_present = any(p_id in present_personnel_ids for p_id in registered_personnel)

        if not is_present:
            print(f"{self.agent_name}: Critical subcontractor '{critical_sub}' has not clocked in.")
            self.send_early_warning_notice("DRYWALL-F1-FINISH", critical_sub)

    @requires_approval(action_type="WEATHER_DELAY_CLAIM")
    def draft_weather_delay_claim(self, weather_data):
        """
        Generates a JBCC or FIDIC weather delay claim. Requires approval.
        """
        print(f"{self.agent_name}: Drafting weather delay claim.")
        # The decorator prevents execution. Logic below is for after approval.
        # claim_id = f"WDC-{datetime.now().strftime('%Y%m%d')}"
        # description = f"Weather delay claim due to heavy rainfall ({weather_data.precipitation}mm) on {datetime.now().date()}."
        # new_claim = DBContractClaim(
        #     claim_id=claim_id,
        #     claim_type="WEATHER_DELAY",
        #     description=description,
        #     created_at=datetime.now()
        # )
        # self.db.add(new_claim)
        # self.db.commit()
        pass

    @requires_approval(action_type="EARLY_WARNING_NOTICE")
    def send_early_warning_notice(self, task_id: str, subcontractor: str):
        """
        Flags a delay on the master program and sends an early warning notice. Requires approval.
        """
        print(f"{self.agent_name}: Drafting early warning notice for '{subcontractor}'.")
        # The decorator prevents execution.
        # 1. Update the master schedule
        # notes = f"Early warning: Critical subcontractor '{subcontractor}' failed to clock in."
        # self.ms_project_api.update_task_status(task_id, "DELAY_RISK", notes)

        # 2. Draft the formal notice
        # claim_id = f"EWN-{subcontractor.replace(' ','')}-{datetime.now().strftime('%Y%m%d')}"
        # description = f"Early warning notice: Subcontractor '{subcontractor}' failed to provide sufficient personnel on site for task {task_id}."
        # new_claim = DBContractClaim(...)
        # self.db.add(new_claim)
        # self.db.commit()
        pass
