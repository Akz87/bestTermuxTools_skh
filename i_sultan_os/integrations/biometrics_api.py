from typing import List
from datetime import datetime, timedelta
from ..models.site import BiometricAttendance

class BiometricsAPI:
    """
    Mock interface for a biometric turnstile system.
    """
    def __init__(self):
        # This API might connect to a local server on the site network.
        pass

    def get_todays_attendance(self) -> List[BiometricAttendance]:
        """
        Retrieves all clock-in/out events for the current day.
        """
        print("INTEGRATION: Fetching today's attendance data from biometrics system...")
        # Mock data simulating a critical subcontractor not showing up.
        return [
            BiometricAttendance(
                id=1,
                timestamp=datetime.now().replace(hour=7, minute=5),
                personnel_id="ELEC-001",
                subcontractor="Sparky Electrical",
                event_type="clock_in"
            ),
            # Note: The critical 'Drywall-Pro' subcontractor is missing.
        ]

    def get_personnel_for_subcontractor(self, subcontractor: str) -> List[str]:
        """
        Gets a list of all personnel registered to a subcontractor.
        """
        print(f"INTEGRATION: Getting list of personnel for {subcontractor}")
        if subcontractor == "Drywall-Pro":
            return ["DRY-001", "DRY-002", "DRY-003"]
        return []
