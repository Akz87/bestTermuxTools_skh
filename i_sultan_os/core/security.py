from functools import wraps
from enum import Enum

class ApprovalStatus(str, Enum):
    PENDING = "pending"
    APPROVED = "approved"
    REJECTED = "rejected"

class ActionRequiredError(Exception):
    def __init__(self, message, action_details):
        self.message = message
        self.action_details = action_details
        super().__init__(self.message)

def requires_approval(action_type: str):
    """
    Decorator for agent actions that require human approval.

    Instead of executing, the action will be logged and an
    ActionRequiredError will be raised, signaling to the central
    system that a user needs to approve the action.

    Args:
        action_type: A string describing the type of action (e.g., "PURCHASE_ORDER").
    """
    def decorator(func):
        @wraps(func)
        def wrapper(*args, **kwargs):
            # In a real system, we would create a record in the database
            # for this pending action.
            action_details = {
                "action_type": action_type,
                "function": func.__name__,
                "args": args[1:], # a bit of a hack to skip 'self'
                "kwargs": kwargs,
                "status": ApprovalStatus.PENDING
            }
            print(f"SHADOW MODE: Action '{func.__name__}' requires approval. Details: {action_details}")

            # Here we raise an exception to stop the execution and signal
            # to the calling code that approval is needed. The central
            # dashboard's API would catch this and expose it to the user.
            raise ActionRequiredError(
                message=f"Human approval required for {action_type}.",
                action_details=action_details
            )
            # The actual execution would happen in a separate function
            # once the action is approved in the dashboard.
            # For now, we just block it.
            # return func(*args, **kwargs)
        return wrapper
    return decorator

def execute_approved_action(action_details: dict):
    """
    (Conceptual) Executes an action that has been approved by a user.
    The dashboard would call an API endpoint that uses this function.
    """
    print(f"EXECUTING APPROVED ACTION: {action_details}")
    # Here you would look up the function from the action_details
    # and execute it with the stored args and kwargs.
    # This is complex to implement generically here, but demonstrates the pattern.
    pass
