from pydantic import BaseModel
from typing import Optional
from datetime import datetime

# Pydantic Models

class WeatherReadingBase(BaseModel):
    timestamp: datetime
    temperature: float
    precipitation: float # in millimeters
    wind_speed: float # in km/h

class WeatherReading(WeatherReadingBase):
    id: int

    class Config:
        orm_mode = True

class BiometricAttendanceBase(BaseModel):
    timestamp: datetime
    personnel_id: str
    subcontractor: str
    event_type: str # 'clock_in' or 'clock_out'

class BiometricAttendance(BiometricAttendanceBase):
    id: int

    class Config:
        orm_mode = True

class PaymentEvidenceBase(BaseModel):
    evidence_id: str
    boq_item_id: str
    evidence_type: str # 'photo', 'test_result', 'sign_off'
    storage_path: str
    geo_tag: Optional[str] = None # e.g., "lat,lon"
    uploaded_at: datetime
    is_verified: bool = False

class PaymentEvidence(PaymentEvidenceBase):
    id: int

    class Config:
        orm_mode = True

# SQLAlchemy Models
from sqlalchemy import Column, Integer, String, Float, DateTime, Boolean, ForeignKey
from ..core.database import Base

class DBWeatherReading(Base):
    __tablename__ = "weather_readings"
    id = Column(Integer, primary_key=True, index=True)
    timestamp = Column(DateTime, index=True)
    temperature = Column(Float)
    precipitation = Column(Float)
    wind_speed = Column(Float)

class DBBiometricAttendance(Base):
    __tablename__ = "biometric_attendance"
    id = Column(Integer, primary_key=True, index=True)
    timestamp = Column(DateTime, index=True)
    personnel_id = Column(String, index=True)
    subcontractor = Column(String, index=True)
    event_type = Column(String)

class DBPaymentEvidence(Base):
    __tablename__ = "payment_evidence"
    id = Column(Integer, primary_key=True, index=True)
    evidence_id = Column(String, unique=True, index=True)
    boq_item_id = Column(String, ForeignKey("boq_items.item_id"))
    evidence_type = Column(String)
    storage_path = Column(String, unique=True)
    geo_tag = Column(String, nullable=True)
    uploaded_at = Column(DateTime)
    is_verified = Column(Boolean, default=False)
