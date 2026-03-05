from datetime import date, timedelta
from sqlalchemy.orm import Session
from .base_agent import BaseAgent
from ..core.security import requires_approval
from ..integrations.ms_project_api import MSProjectAPI
from ..integrations.accounting_api import AccountingAPI
from ..models.project import DBBillOfQuantitiesItem, DBPurchaseOrder, BillOfQuantitiesItem

class QuartermasterAgent(BaseAgent):
    """
    Controls the master schedule and long lead procurement.
    Runs a digital simulation 40 days ahead of the physical site.
    """
    def __init__(self, db: Session, ms_project_api: MSProjectAPI, accounting_api: AccountingAPI):
        super().__init__(db)
        self.ms_project_api = ms_project_api
        self.accounting_api = accounting_api
        self.simulation_days_ahead = 40

    def run(self):
        """
        Main execution loop for the Quartermaster.
        1. Get the master schedule.
        2. Simulate the schedule 40 days from now.
        3. Identify procurement needs.
        4. Draft Purchase Orders.
        """
        print(f"{self.agent_name}: Running simulation...")
        master_schedule = self.ms_project_api.get_master_schedule()
        simulation_date = date.today() + timedelta(days=self.simulation_days_ahead)

        for task in master_schedule:
            if task.start_date <= simulation_date:
                # This task needs to be considered for procurement.
                # In a real system, we'd have a mapping from tasks to BoQ items.
                # Here, we'll just check for a specific item.
                if "manifold" in task.description:
                    boq_item = self.db.query(DBBillOfQuantitiesItem).filter(
                        DBBillOfQuantitiesItem.item_id == "MANIFOLD-01"
                    ).first()

                    if boq_item and boq_item.lead_time_days:
                        required_order_date = task.start_date - timedelta(days=boq_item.lead_time_days)
                        if required_order_date <= date.today():
                            # It's time to order this item.
                            # Check if a PO has already been drafted.
                            existing_po = self.db.query(DBPurchaseOrder).filter(
                                DBPurchaseOrder.item_id == boq_item.item_id
                            ).first()
                            if not existing_po:
                                print(f"{self.agent_name}: Procurement needed for {boq_item.description} by {required_order_date}")
                                self.draft_purchase_order(boq_item)

    @requires_approval(action_type="DRAFT_PURCHASE_ORDER")
    def draft_purchase_order(self, boq_item: DBBillOfQuantitiesItem):
        """
        Drafts a purchase order and sends it to the accounting system.
        This action requires human approval via the "Shadow Mode" decorator.
        """
        # The decorator will raise ActionRequiredError, and this code won't run directly.
        # The logic for actually creating the PO after approval would live elsewhere.
        print(f"{self.agent_name}: Executing draft_purchase_order for {boq_item.description}")
        # delivery_date = task.start_date - timedelta(days=2) # Example
        # self.accounting_api.draft_purchase_order(...)
        # new_po = DBPurchaseOrder(...)
        # self.db.add(new_po)
        # self.db.commit()
        pass
