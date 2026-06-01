import os
import json
import mysql.connector
import uuid
from datetime import datetime, timezone
from typing import List, Optional
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

load_dotenv()

# Database configuration
MYSQL_HOST = os.getenv("MYSQL_HOST", "localhost")
MYSQL_USER = os.getenv("MYSQL_USER", "root")
MYSQL_PASSWORD = os.getenv("MYSQL_PASSWORD", "")
MYSQL_DATABASE = os.getenv("MYSQL_DATABASE", "gym_tracker")

def get_db():
    conn = mysql.connector.connect(
        host=MYSQL_HOST,
        user=MYSQL_USER,
        password=MYSQL_PASSWORD,
        database=MYSQL_DATABASE
    )
    return conn

def init_db():
    # Connect without database first to create it
    conn = mysql.connector.connect(
        host=MYSQL_HOST,
        user=MYSQL_USER,
        password=MYSQL_PASSWORD
    )
    cursor = conn.cursor()
    cursor.execute(f"CREATE DATABASE IF NOT EXISTS {MYSQL_DATABASE}")
    cursor.execute(f"USE {MYSQL_DATABASE}")
    
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS workouts (
            id VARCHAR(255) PRIMARY KEY,
            name TEXT,
            completed_at VARCHAR(255),
            data JSON
        )
    """)
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS templates (
            id VARCHAR(255) PRIMARY KEY,
            name TEXT,
            data JSON
        )
    """)
    conn.commit()
    conn.close()

# Initialize DB on startup
init_db()

class WorkoutSet(BaseModel):
    weight: Optional[str] = None
    reps: Optional[str] = None
    time: Optional[str] = None
    completed: bool = False

class WorkoutExercise(BaseModel):
    name: str
    group: Optional[str] = None
    restTime: Optional[int] = Field(default=120)
    sets: List[WorkoutSet] = Field(default_factory=list)

class WorkoutBase(BaseModel):
    name: str = Field(default="Empty workout")
    notes: Optional[str] = None
    durationSeconds: Optional[int] = None
    completedAt: Optional[str] = None
    exercises: List[WorkoutExercise] = Field(default_factory=list)

class WorkoutCreate(WorkoutBase):
    pass

class Workout(WorkoutBase):
    id: str

class TemplateCreate(BaseModel):
    name: str
    exercises: List[WorkoutExercise] = Field(default_factory=list)

class Template(TemplateCreate):
    id: str

app = FastAPI(title="Gym Tracker API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Simplified for local dev
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
async def root():
    return {"message": "Gym Tracker API (SQLite) is running"}

@app.get("/data", response_model=List[Workout])
async def get_workouts():
    conn = get_db()
    cursor = conn.cursor(dictionary=True)
    cursor.execute("SELECT data FROM workouts ORDER BY completed_at DESC")
    rows = cursor.fetchall()
    conn.close()
    
    workouts = []
    for row in rows:
        data = row["data"]
        if isinstance(data, str):
            workouts.append(json.loads(data))
        else:
            workouts.append(data) # MySQL connector with JSON type might return dict
    return workouts

@app.post("/data", response_model=Workout, status_code=201)
async def create_workout(payload: WorkoutCreate):
    workout_dict = payload.model_dump()
    if not workout_dict.get("id"):
        workout_dict["id"] = str(uuid.uuid4())
    if not workout_dict.get("completedAt"):
        workout_dict["completedAt"] = datetime.now(timezone.utc).isoformat()
    
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute(
        "INSERT INTO workouts (id, name, completed_at, data) VALUES (%s, %s, %s, %s)",
        (workout_dict["id"], workout_dict["name"], workout_dict["completedAt"], json.dumps(workout_dict))
    )
    conn.commit()
    conn.close()
    return workout_dict

@app.get("/templates", response_model=List[Template])
async def get_templates():
    conn = get_db()
    cursor = conn.cursor(dictionary=True)
    cursor.execute("SELECT data FROM templates")
    rows = cursor.fetchall()
    conn.close()
    
    templates = []
    for row in rows:
        data = row["data"]
        if isinstance(data, str):
            templates.append(json.loads(data))
        else:
            templates.append(data)
    return templates

@app.post("/templates", response_model=Template, status_code=201)
async def create_template(payload: TemplateCreate):
    template_dict = payload.model_dump()
    if not template_dict.get("id"):
        template_dict["id"] = str(uuid.uuid4())
        
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute(
        "REPLACE INTO templates (id, name, data) VALUES (%s, %s, %s)",
        (template_dict["id"], template_dict["name"], json.dumps(template_dict))
    )
    conn.commit()
    conn.close()
    return template_dict

@app.delete("/templates/{template_id}")
async def delete_template(template_id: str):
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("DELETE FROM templates WHERE id = %s", (template_id,))
    deleted = cursor.rowcount
    conn.commit()
    conn.close()
    
    if deleted == 0:
        raise HTTPException(status_code=404, detail="Template not found")
    return {"message": "Template deleted successfully"}
