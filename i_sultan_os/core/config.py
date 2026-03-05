from decouple import config

# Core settings
PROJECT_NAME: str = config("PROJECT_NAME", default="i-Sultan OS")
DEBUG: bool = config("DEBUG", default=False, cast=bool)
API_V1_STR: str = "/api/v1"

# Database settings
DATABASE_URL: str = config("DATABASE_URL", default="sqlite:///./isultan.db")

# External API Keys
MS_PROJECT_API_KEY: str = config("MS_PROJECT_API_KEY", default="your-ms-project-api-key")
ACCOUNTING_API_KEY: str = config("ACCOUNTING_API_KEY", default="your-accounting-api-key")
WEATHER_API_KEY: str = config("WEATHER_API_KEY", default="your-weather-api-key")

# Cloud Storage
CLOUD_STORAGE_PROVIDER: str = config("CLOUD_STORAGE_PROVIDER", default="local") # 's3', 'google_drive', etc.
CLOUD_STORAGE_BUCKET: str = config("CLOUD_STORAGE_BUCKET", default="isultan-drawings")
S3_ACCESS_KEY: str = config("S3_ACCESS_KEY", default=None)
S3_SECRET_KEY: str = config("S3_SECRET_KEY", default=None)

# Site settings
SITE_LOCATION_LAT: float = config("SITE_LOCATION_LAT", default=-33.9249, cast=float) # Cape Town
SITE_LOCATION_LON: float = config("SITE_LOCATION_LON", default=18.4241, cast=float) # Cape Town
