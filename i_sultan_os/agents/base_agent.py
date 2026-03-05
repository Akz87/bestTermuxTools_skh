from sqlalchemy.orm import Session

class BaseAgent:
    """
    Base class for all AI agents in the i-Sultan OS.
    """
    def __init__(self, db: Session):
        self.db = db
        self.agent_name = self.__class__.__name__
        print(f"Agent {self.agent_name} initialized.")

    def run(self):
        """
        The main execution method for the agent.
        This will be called periodically by the central system.
        """
        raise NotImplementedError("Each agent must implement the 'run' method.")
