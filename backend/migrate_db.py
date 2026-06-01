import os
import sqlite3
import json
import shutil
from datetime import datetime

DB_PATH = "gymtracker.db"
BACKUP_PATH = f"gymtracker.db.backup_{datetime.now().strftime('%Y%m%d_%H%M%S')}"

def migrate_database():
    """Migrate the database from old schema to new schema with data column."""
    
    print(f"Starting database migration...")
    
    # 1. Backup existing database
    if os.path.exists(DB_PATH):
        print(f"Creating backup: {BACKUP_PATH}")
        shutil.copy2(DB_PATH, BACKUP_PATH)
    else:
        print("No existing database found. Creating new one.")
        create_new_schema()
        return
    
    # 2. Connect to old database and read existing data
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()
    
    # Check if we need to migrate (check if 'data' column exists)
    cursor.execute("PRAGMA table_info(workouts)")
    columns = [col[1] for col in cursor.fetchall()]
    
    if 'data' in columns:
        print("Database already has correct schema. No migration needed.")
        conn.close()
        return
    
    print("Old schema detected. Migrating...")
    
    # Read existing workouts
    old_workouts = []
    try:
        cursor.execute("SELECT * FROM workouts")
        for row in cursor.fetchall():
            workout = {
                'id': row['id'],
                'name': row['name'] if 'name' in row.keys() else 'Workout',
                'completedAt': row['completed_at'] if 'completed_at' in row.keys() else None,
                'durationSeconds': row['duration_seconds'] if 'duration_seconds' in row.keys() else None,
                'notes': row['notes'] if 'notes' in row.keys() else None,
                'exercises': []  # Old schema didn't store exercises
            }
            old_workouts.append(workout)
        print(f"Found {len(old_workouts)} existing workouts")
    except Exception as e:
        print(f"Error reading workouts: {e}")
        old_workouts = []
    
    # Read existing templates
    old_templates = []
    try:
        cursor.execute("SELECT * FROM templates")
        for row in cursor.fetchall():
            template = {
                'id': row['id'],
                'name': row['name'] if 'name' in row.keys() else 'Template',
                'exercises': []  # Old schema didn't store exercises
            }
            old_templates.append(template)
        print(f"Found {len(old_templates)} existing templates")
    except Exception as e:
        print(f"Error reading templates: {e}")
        old_templates = []
    
    conn.close()
    
    # 3. Delete old database
    os.remove(DB_PATH)
    print("Removed old database")
    
    # 4. Create new schema
    create_new_schema()
    
    # 5. Migrate data to new schema
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    
    # Migrate workouts
    for workout in old_workouts:
        cursor.execute(
            "INSERT INTO workouts (id, name, completed_at, data) VALUES (?, ?, ?, ?)",
            (workout['id'], workout['name'], workout['completedAt'], json.dumps(workout))
        )
    print(f"Migrated {len(old_workouts)} workouts")
    
    # Migrate templates
    for template in old_templates:
        cursor.execute(
            "INSERT INTO templates (id, name, data) VALUES (?, ?, ?)",
            (template['id'], template['name'], json.dumps(template))
        )
    print(f"Migrated {len(old_templates)} templates")
    
    conn.commit()
    conn.close()
    
    print("\n✅ Migration complete!")
    print(f"Backup saved as: {BACKUP_PATH}")
    print("Note: Old workouts/templates were migrated but have no exercises (old schema didn't store them)")

def create_new_schema():
    """Create the new database schema."""
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS workouts (
            id TEXT PRIMARY KEY,
            name TEXT,
            completed_at TEXT,
            data TEXT
        )
    """)
    
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS templates (
            id TEXT PRIMARY KEY,
            name TEXT,
            data TEXT
        )
    """)
    
    conn.commit()
    conn.close()
    print("Created new database schema")

if __name__ == "__main__":
    migrate_database()
