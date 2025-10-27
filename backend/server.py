from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone
import httpx
from apscheduler.schedulers.asyncio import AsyncIOScheduler
import asyncio

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Data.gov.in API configuration
API_KEY = os.environ['DATA_GOV_API_KEY']
RESOURCE_ID = os.environ['DATA_GOV_RESOURCE_ID']
DATA_GOV_BASE_URL = "https://api.data.gov.in/resource"

# Create the main app
app = FastAPI()
api_router = APIRouter(prefix="/api")

# Logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# Models
class District(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    state: str
    district_code: Optional[str] = None

class PerformanceMetrics(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    district_name: str
    year: str
    total_households: Optional[int] = 0
    person_days_generated: Optional[int] = 0
    total_expenditure: Optional[float] = 0.0
    average_wage_rate: Optional[float] = 0.0
    works_completed: Optional[int] = 0
    works_ongoing: Optional[int] = 0
    employment_provided: Optional[int] = 0
    last_updated: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ComparisonRequest(BaseModel):
    district1: str
    district2: str
    year: str

class SyncLog(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    sync_time: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    status: str
    records_synced: int = 0
    message: Optional[str] = None

# Uttar Pradesh Districts
UP_DISTRICTS = [
    "Agra", "Aligarh", "Ambedkar Nagar", "Amethi", "Amroha", "Auraiya", "Ayodhya",
    "Azamgarh", "Baghpat", "Bahraich", "Ballia", "Balrampur", "Banda", "Barabanki",
    "Bareilly", "Basti", "Bhadohi", "Bijnor", "Budaun", "Bulandshahr", "Chandauli",
    "Chitrakoot", "Deoria", "Etah", "Etawah", "Farrukhabad", "Fatehpur", "Firozabad",
    "Gautam Buddha Nagar", "Ghaziabad", "Ghazipur", "Gonda", "Gorakhpur", "Hamirpur",
    "Hapur", "Hardoi", "Hathras", "Jalaun", "Jaunpur", "Jhansi", "Kannauj",
    "Kanpur Dehat", "Kanpur Nagar", "Kasganj", "Kaushambi", "Kheri", "Kushinagar",
    "Lalitpur", "Lucknow", "Maharajganj", "Mahoba", "Mainpuri", "Mathura", "Mau",
    "Meerut", "Mirzapur", "Moradabad", "Muzaffarnagar", "Pilibhit", "Pratapgarh",
    "Prayagraj", "Raebareli", "Rampur", "Saharanpur", "Sambhal", "Sant Kabir Nagar",
    "Shahjahanpur", "Shamli", "Shravasti", "Siddharthnagar", "Sitapur", "Sonbhadra",
    "Sultanpur", "Unnao", "Varanasi"
]

async def fetch_data_from_gov_api(limit: int = 1000, offset: int = 0) -> Dict[str, Any]:
    """Fetch data from data.gov.in API"""
    try:
        url = f"{DATA_GOV_BASE_URL}/{RESOURCE_ID}"
        params = {
            "api-key": API_KEY,
            "format": "json",
            "limit": limit,
            "offset": offset
        }
        
        async with httpx.AsyncClient(timeout=30.0) as client:
            response = await client.get(url, params=params)
            response.raise_for_status()
            return response.json()
    except Exception as e:
        logger.error(f"Error fetching data from gov API: {e}")
        raise

async def sync_mgnrega_data():
    """Sync MGNREGA data from data.gov.in API"""
    try:
        logger.info("Starting MGNREGA data sync...")
        
        # Fetch data from API
        data = await fetch_data_from_gov_api()
        
        if not data or 'records' not in data:
            logger.warning("No records found in API response")
            return
        
        records = data.get('records', [])
        synced_count = 0
        
        # Process and store records
        for record in records:
            district_name = record.get('district_name') or record.get('district') or record.get('District')
            
            if not district_name:
                continue
            
            # Create or update performance metrics
            metrics = {
                'district_name': district_name,
                'year': record.get('financial_year') or record.get('year') or '2024-25',
                'total_households': int(record.get('total_households') or record.get('households') or 0),
                'person_days_generated': int(record.get('persondays_generated') or record.get('person_days') or 0),
                'total_expenditure': float(record.get('total_expenditure') or record.get('expenditure') or 0),
                'average_wage_rate': float(record.get('average_wage_rate') or record.get('wage_rate') or 0),
                'works_completed': int(record.get('works_completed') or 0),
                'works_ongoing': int(record.get('works_ongoing') or 0),
                'employment_provided': int(record.get('employment_provided') or 0),
                'last_updated': datetime.now(timezone.utc).isoformat()
            }
            
            # Upsert into database
            await db.performance_metrics.update_one(
                {'district_name': district_name, 'year': metrics['year']},
                {'$set': metrics},
                upsert=True
            )
            synced_count += 1
        
        # Log sync status
        sync_log = {
            'sync_time': datetime.now(timezone.utc).isoformat(),
            'status': 'success',
            'records_synced': synced_count,
            'message': f'Successfully synced {synced_count} records'
        }
        await db.sync_logs.insert_one(sync_log)
        
        logger.info(f"Data sync completed. {synced_count} records synced.")
        
    except Exception as e:
        logger.error(f"Error during data sync: {e}")
        sync_log = {
            'sync_time': datetime.now(timezone.utc).isoformat(),
            'status': 'failed',
            'records_synced': 0,
            'message': str(e)
        }
        await db.sync_logs.insert_one(sync_log)

async def initialize_districts():
    """Initialize districts in database"""
    try:
        existing_count = await db.districts.count_documents({})
        if existing_count == 0:
            districts = [{'name': d, 'state': 'Uttar Pradesh'} for d in UP_DISTRICTS]
            await db.districts.insert_many(districts)
            logger.info(f"Initialized {len(districts)} districts")
    except Exception as e:
        logger.error(f"Error initializing districts: {e}")

async def seed_sample_data():
    """Seed sample performance data for demonstration"""
    try:
        existing_count = await db.performance_metrics.count_documents({})
        if existing_count == 0:
            import random
            sample_data = []
            
            for district in UP_DISTRICTS[:20]:  # Sample data for first 20 districts
                for year in ['2024-25', '2023-24', '2022-23']:
                    metrics = {
                        'district_name': district,
                        'year': year,
                        'total_households': random.randint(50000, 200000),
                        'person_days_generated': random.randint(1000000, 5000000),
                        'total_expenditure': round(random.uniform(50, 500), 2),
                        'average_wage_rate': round(random.uniform(200, 350), 2),
                        'works_completed': random.randint(500, 2000),
                        'works_ongoing': random.randint(100, 500),
                        'employment_provided': random.randint(40000, 150000),
                        'last_updated': datetime.now(timezone.utc).isoformat()
                    }
                    sample_data.append(metrics)
            
            if sample_data:
                await db.performance_metrics.insert_many(sample_data)
                logger.info(f"Seeded {len(sample_data)} sample performance records")
    except Exception as e:
        logger.error(f"Error seeding sample data: {e}")

# API Routes
@api_router.get("/")
async def root():
    return {"message": "MGNREGA District Performance API", "version": "1.0"}

@api_router.get("/districts", response_model=List[Dict])
async def get_districts():
    """Get all districts"""
    try:
        districts = await db.districts.find({}, {"_id": 0}).to_list(1000)
        if not districts:
            districts = [{'name': d, 'state': 'Uttar Pradesh'} for d in UP_DISTRICTS]
        return districts
    except Exception as e:
        logger.error(f"Error fetching districts: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/performance/{district_name}/{year}")
async def get_performance(district_name: str, year: str):
    """Get performance data for a specific district and year"""
    try:
        metrics = await db.performance_metrics.find_one(
            {'district_name': district_name, 'year': year},
            {'_id': 0}
        )
        
        if not metrics:
            raise HTTPException(status_code=404, detail="Performance data not found")
        
        return metrics
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching performance data: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/performance/{district_name}")
async def get_district_performance(district_name: str):
    """Get all performance data for a district (all years)"""
    try:
        metrics = await db.performance_metrics.find(
            {'district_name': district_name},
            {'_id': 0}
        ).sort('year', -1).to_list(100)
        
        if not metrics:
            raise HTTPException(status_code=404, detail="Performance data not found")
        
        return metrics
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching district performance: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.post("/compare")
async def compare_districts(request: ComparisonRequest):
    """Compare performance between two districts"""
    try:
        district1_data = await db.performance_metrics.find_one(
            {'district_name': request.district1, 'year': request.year},
            {'_id': 0}
        )
        
        district2_data = await db.performance_metrics.find_one(
            {'district_name': request.district2, 'year': request.year},
            {'_id': 0}
        )
        
        if not district1_data or not district2_data:
            raise HTTPException(status_code=404, detail="Performance data not found for one or both districts")
        
        return {
            'district1': district1_data,
            'district2': district2_data
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error comparing districts: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/state-average/{year}")
async def get_state_average(year: str):
    """Get state average metrics for a year"""
    try:
        pipeline = [
            {'$match': {'year': year}},
            {'$group': {
                '_id': None,
                'avg_households': {'$avg': '$total_households'},
                'avg_person_days': {'$avg': '$person_days_generated'},
                'avg_expenditure': {'$avg': '$total_expenditure'},
                'avg_wage_rate': {'$avg': '$average_wage_rate'},
                'avg_works_completed': {'$avg': '$works_completed'},
                'total_districts': {'$sum': 1}
            }}
        ]
        
        result = await db.performance_metrics.aggregate(pipeline).to_list(1)
        
        if not result:
            raise HTTPException(status_code=404, detail="No data available for state average")
        
        avg_data = result[0]
        avg_data.pop('_id', None)
        
        return {
            'year': year,
            'state': 'Uttar Pradesh',
            **avg_data
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error calculating state average: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.post("/sync-data")
async def trigger_sync():
    """Manually trigger data sync"""
    try:
        await sync_mgnrega_data()
        return {"status": "success", "message": "Data sync initiated"}
    except Exception as e:
        logger.error(f"Error triggering sync: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/sync-logs")
async def get_sync_logs():
    """Get recent sync logs"""
    try:
        logs = await db.sync_logs.find({}, {'_id': 0}).sort('sync_time', -1).limit(10).to_list(10)
        return logs
    except Exception as e:
        logger.error(f"Error fetching sync logs: {e}")
        raise HTTPException(status_code=500, detail=str(e))

# Include router
app.include_router(api_router)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Startup event
@app.on_event("startup")
async def startup_event():
    logger.info("Starting MGNREGA API...")
    await initialize_districts()
    await seed_sample_data()
    
    # Try to sync data from API (don't fail if it doesn't work)
    try:
        await sync_mgnrega_data()
    except Exception as e:
        logger.warning(f"Initial data sync failed (using sample data): {e}")
    
    # Schedule periodic data sync (weekly)
    scheduler = AsyncIOScheduler()
    scheduler.add_job(sync_mgnrega_data, 'interval', weeks=1)
    scheduler.start()
    logger.info("Scheduled weekly data sync")

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
