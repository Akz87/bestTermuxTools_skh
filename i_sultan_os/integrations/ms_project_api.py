from typing import List
from ..models.project import ScheduleTask
from datetime import date

class MSProjectAPI:
    """
    Mock interface for interacting with an MS Project API or file.
    In a real implementation, this would connect to the Project Server API
    or read from a .mpp file.
    """
    def __init__(self, api_key: str):
        self.api_key = api_key

    def get_master_schedule(self) -> List[ScheduleTask]:
        """
        Retrieves the master schedule.
        Returns a list of schedule tasks.
        """
        # This is mock data representing what the API might return.
        print("INTEGRATION: Fetching master schedule from MS Project...")
        return [
            ScheduleTask(
                id=1,
                task_id="FP-12-MANIFOLD",
                description="Install commercial fire system pump room manifold on floor 12",
                start_date=date(2026, 7, 20),
                end_date=date(2026, 7, 25),
                dependencies=[]
            ),
            ScheduleTask(
                id=2,
                task_id="CONCRETE-POUR-F10",
                description="Concrete pour for floor 10 slab",
                start_date=date(2026, 5, 15),
                end_date=date(2026, 5, 16),
                dependencies=[]
            )
        ]

    def update_task_status(self, task_id: str, status: str, notes: str):
        """
        Updates the status of a specific task in the master schedule.
        Used by the Sentinel agent to flag delays.
        """
        print(f"INTEGRATION: Updating task {task_id} in MS Project with status '{status}' and notes: '{notes}'")
        # In a real implementation, this would make an API call.
        return {"status": "success", "task_id": task_id}
