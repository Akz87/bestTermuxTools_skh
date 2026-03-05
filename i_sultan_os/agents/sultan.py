from sqlalchemy.orm import Session
from .base_agent import BaseAgent
from ..core.security import requires_approval
from ..integrations.accounting_api import AccountingAPI
from ..integrations.cloud_storage_api import CloudStorageAPI
from ..models.site import DBPaymentEvidence

class SultanAgent(BaseAgent):
    """
    The financial gatekeeper. Links physical evidence to payment certificates.
    """
    def __init__(self, db: Session, accounting_api: AccountingAPI, cloud_storage_api: CloudStorageAPI):
        super().__init__(db)
        self.accounting_api = accounting_api
        self.cloud_storage_api = cloud_storage_api
        # A mapping of BoQ items to their required evidence types
        self.evidence_requirements = {
            "DRYWALL-CEILING-F1": ["photo_sign_off", "pressure_test_sans_101"],
            "MANIFOLD-01": ["photo_install", "pressure_test_sans_82"]
        }

    def run(self):
        """
        Main execution loop for the Sultan.
        1. Scan for incoming payment applications (simulated here).
        2. For each line item, verify the required evidence is present and verified.
        3. Block payment line items if evidence is missing.
        """
        print(f"{self.agent_name}: Verifying payment applications...")
        # Simulating a payment application for a drywall ceiling
        invoice_id = "INV-2026-03-DP"
        boq_item_id = "DRYWALL-CEILING-F1"

        self.verify_payment_claim(invoice_id, boq_item_id)

    def verify_payment_claim(self, invoice_id: str, boq_item_id: str):
        """
        Checks if the required evidence for a BoQ item exists in the system.
        """
        required_evidence_types = self.evidence_requirements.get(boq_item_id, [])
        if not required_evidence_types:
            print(f"{self.agent_name}: No evidence requirements found for {boq_item_id}. Allowing.")
            return

        # Get all verified evidence for this BoQ item from the database
        evidence_records = self.db.query(DBPaymentEvidence).filter(
            DBPaymentEvidence.boq_item_id == boq_item_id,
            DBPaymentEvidence.is_verified == True
        ).all()

        found_evidence_types = {record.evidence_type for record in evidence_records}

        missing_evidence = set(required_evidence_types) - found_evidence_types

        if missing_evidence:
            reason = f"Missing required evidence: {', '.join(missing_evidence)}"
            print(f"{self.agent_name}: Payment verification FAILED for {boq_item_id} on invoice {invoice_id}. {reason}")
            self.block_payment(boq_item_id, invoice_id, reason)
        else:
            print(f"{self.agent_name}: Payment verification PASSED for {boq_item_id} on invoice {invoice_id}.")
            # In a real system, you might explicitly release the payment.
            # self.accounting_api.release_payment_line_item(boq_item_id, invoice_id)


    @requires_approval(action_type="BLOCK_PAYMENT")
    def block_payment(self, boq_item_id: str, invoice_id: str, reason: str):
        """
        Physically blocks the payment line item in the financial software.
        Requires human approval.
        """
        print(f"{self.agent_name}: Requesting to block payment for {boq_item_id}.")
        # The decorator will prevent direct execution.
        # self.accounting_api.block_payment_line_item(boq_item_id, invoice_id, reason)
        pass
