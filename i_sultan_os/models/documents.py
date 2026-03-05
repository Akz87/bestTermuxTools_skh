from pydantic import BaseModel
from typing import Optional
from datetime import datetime

# Pydantic Models

class DrawingBase(BaseModel):
    drawing_id: str
    title: str
    discipline: str # e.g., 'Architectural', 'HVAC', 'Structural'
    revision: int
    storage_path: str
    is_active: bool = True
    uploaded_at: datetime

class Drawing(DrawingBase):
    id: int

    class Config:
        orm_mode = True

class ContractClaimBase(BaseModel):
    claim_id: str
    claim_type: str # e.g., 'WEATHER_DELAY', 'EARLY_WARNING'
    description: str
    status: str # e.g., 'DRAFT', 'SUBMITTED', 'APPROVED'
    created_at: datetime
    supporting_document_path: Optional[str] = None

class ContractClaim(ContractClaimBase):
    id: int

    class Config:
        orm_mode = True


# SQLAlchemy Models
from sqlalchemy import Column, Integer, String, Boolean, DateTime, ForeignKey
from ..core.database import Base

class DBDrawing(Base):
    __tablename__ = "drawings"
    id = Column(Integer, primary_key=True, index=True)
    drawing_id = Column(String, index=True)
    title = Column(String)
    discipline = Column(String)
    revision = Column(Integer)
    storage_path = Column(String, unique=True)
    is_active = Column(Boolean, default=True)
    uploaded_at = Column(DateTime)
    superseded_by_id = Column(Integer, ForeignKey("drawings.id"), nullable=True)

class DBContractClaim(Base):
    __tablename__ = "contract_claims"
    id = Column(Integer, primary_key=True, index=True)
    claim_id = Column(String, unique=True, index=True)
    claim_type = Column(String)
    description = Column(String)
    status = Column(String, default="DRAFT")
    created_at = Column(DateTime)
    supporting_document_path = Column(String, nullable=True)
