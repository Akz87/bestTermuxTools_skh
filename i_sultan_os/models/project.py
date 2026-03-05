from pydantic import BaseModel
from typing import List, Optional
from datetime import date, datetime

# Pydantic Models (for API validation)

class ScheduleTaskBase(BaseModel):
    task_id: str
    description: str
    start_date: date
    end_date: date
    dependencies: List[str] = []

class ScheduleTask(ScheduleTaskBase):
    id: int

    class Config:
        orm_mode = True

class BillOfQuantitiesItemBase(BaseModel):
    item_id: str
    description: str
    quantity: float
    unit: str
    rate: float
    vendor: Optional[str] = None
    lead_time_days: Optional[int] = None # For Quartermaster

class BillOfQuantitiesItem(BillOfQuantitiesItemBase):
    id: int

    class Config:
        orm_mode = True

class PurchaseOrderBase(BaseModel):
    po_id: str
    item_id: str
    quantity: float
    order_date: date
    delivery_date: date
    status: str # e.g., 'DRAFT', 'ORDERED', 'DELIVERED'

class PurchaseOrder(PurchaseOrderBase):
    id: int

    class Config:
        orm_mode = True


# SQLAlchemy Models (for Database)
from sqlalchemy import Column, Integer, String, Float, Date, ForeignKey, Table
from sqlalchemy.orm import relationship
from ..core.database import Base

task_dependencies = Table('task_dependencies', Base.metadata,
    Column('task_id', Integer, ForeignKey('schedule_tasks.id'), primary_key=True),
    Column('dependency_id', Integer, ForeignKey('schedule_tasks.id'), primary_key=True)
)

class DBScheduleTask(Base):
    __tablename__ = "schedule_tasks"
    id = Column(Integer, primary_key=True, index=True)
    task_id = Column(String, unique=True, index=True)
    description = Column(String)
    start_date = Column(Date)
    end_date = Column(Date)
    dependencies = relationship(
        "DBScheduleTask",
        secondary=task_dependencies,
        primaryjoin=id==task_dependencies.c.task_id,
        secondaryjoin=id==task_dependencies.c.dependency_id,
        backref="dependents"
    )

class DBBillOfQuantitiesItem(Base):
    __tablename__ = "boq_items"
    id = Column(Integer, primary_key=True, index=True)
    item_id = Column(String, unique=True, index=True)
    description = Column(String)
    quantity = Column(Float)
    unit = Column(String)
    rate = Column(Float)
    vendor = Column(String, nullable=True)
    lead_time_days = Column(Integer, nullable=True)

class DBPurchaseOrder(Base):
    __tablename__ = "purchase_orders"
    id = Column(Integer, primary_key=True, index=True)
    po_id = Column(String, unique=True, index=True)
    item_id = Column(String, ForeignKey("boq_items.item_id"))
    quantity = Column(Float)
    order_date = Column(Date)
    delivery_date = Column(Date)
    status = Column(String, default="DRAFT")
