from ..models.project import PurchaseOrder, BillOfQuantitiesItem

class AccountingAPI:
    """
    Mock interface for interacting with accounting software.
    """
    def __init__(self, api_key: str):
        self.api_key = api_key

    def draft_purchase_order(self, boq_item: BillOfQuantitiesItem, quantity: float, order_date: date, delivery_date: date) -> dict:
        """
        Creates a draft purchase order in the accounting system.
        """
        po_id = f"PO-{boq_item.item_id}-{order_date.strftime('%Y%m%d')}"
        print(f"INTEGRATION: Drafting Purchase Order {po_id} for item '{boq_item.description}'.")
        # In a real system, this would return a more complex object.
        return {
            "status": "draft_created",
            "po_id": po_id,
            "details": f"Draft PO for {quantity} of {boq_item.description}"
        }

    def block_payment_line_item(self, boq_item_id: str, invoice_id: str, reason: str):
        """
        Blocks a specific line item on a subcontractor's invoice.
        Used by the Sultan agent.
        """
        print(f"INTEGRATION: Blocking payment for BoQ item {boq_item_id} on invoice {invoice_id}. Reason: {reason}")
        # API call to the accounting software would go here.
        return {"status": "blocked", "invoice_id": invoice_id, "item_id": boq_item_id}

    def release_payment_line_item(self, boq_item_id: str, invoice_id: str):
        """
        Releases a previously blocked payment line item.
        """
        print(f"INTEGRATION: Releasing payment for BoQ item {boq_item_id} on invoice {invoice_id}.")
        return {"status": "released", "invoice_id": invoice_id, "item_id": boq_item_id}
