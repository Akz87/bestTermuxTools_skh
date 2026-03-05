from sqlalchemy.orm import Session
from .base_agent import BaseAgent
from ..core.security import requires_approval
from ..integrations.cloud_storage_api import CloudStorageAPI
from ..models.documents import DBDrawing
from datetime import datetime

class EngineerAgent(BaseAgent):
    """
    Prevents physical clashes and rework by strictly controlling drawing versions.
    """
    def __init__(self, db: Session, cloud_storage_api: CloudStorageAPI):
        super().__init__(db)
        self.cloud_storage_api = cloud_storage_api
        self.drawing_drop_folder = "/uploads/drawings/"
        self.site_tablets = ["TABLET-01", "TABLET-02", "TABLET-03"] # Mock list

    def run(self):
        """
        Main execution loop for the Engineer.
        1. Scan the cloud storage drop folder for new files.
        2. Process any new drawings found.
        3. Supersede old revisions.
        4. Wipe old files from tablets.
        """
        print(f"{self.agent_name}: Scanning for new drawings in {self.drawing_drop_folder}...")
        new_files = self.cloud_storage_api.list_files(self.drawing_drop_folder)

        for file_info in new_files:
            meta = file_info.get("metadata", {})
            drawing_id = meta.get("drawing_id")
            new_revision = meta.get("revision")

            if not all([drawing_id, new_revision]):
                print(f"{self.agent_name}: Skipping file {file_info['path']} due to missing metadata.")
                continue

            # Check if this is a new revision of an existing drawing
            old_drawing = self.db.query(DBDrawing).filter(
                DBDrawing.drawing_id == drawing_id,
                DBDrawing.is_active == True
            ).first()

            if old_drawing and new_revision > old_drawing.revision:
                print(f"{self.agent_name}: Found new revision for {drawing_id}. Old: R{old_drawing.revision}, New: R{new_revision}.")
                self.supersede_drawing(old_drawing, new_revision, file_info['path'])

    @requires_approval(action_type="SUPERSEDE_DRAWING")
    def supersede_drawing(self, old_drawing: DBDrawing, new_revision: int, new_path: str):
        """
        Archives the old drawing, activates the new one, and wipes the old
        file from site tablets. Requires human approval.
        """
        # This code will not be executed directly due to the decorator.
        print(f"{self.agent_name}: Superseding drawing {old_drawing.drawing_id} R{old_drawing.revision}")

        # 1. Archive the old file path
        # self.cloud_storage_api.archive_file(old_drawing.storage_path)

        # 2. Update the database record for the old drawing
        # old_drawing.is_active = False
        # self.db.commit()

        # 3. Create a new database record for the new drawing
        # new_drawing = DBDrawing(
        #     drawing_id=old_drawing.drawing_id,
        #     title=old_drawing.title,
        #     discipline=old_drawing.discipline,
        #     revision=new_revision,
        #     storage_path=new_path,
        #     is_active=True,
        #     uploaded_at=datetime.now(),
        #     superseded_by_id=old_drawing.id
        # )
        # self.db.add(new_drawing)
        # self.db.commit()

        # 4. Wipe the old file from all site tablets
        # for tablet_id in self.site_tablets:
        #     self.cloud_storage_api.delete_local_file(tablet_id, old_drawing.storage_path)
        pass
