import os
import json
import sqlite3
import mysql.connector
from dotenv import load_dotenv

load_dotenv()

# Configuration
DB_PATH = os.path.join(os.path.dirname(__file__), "gymtracker.db")
MYSQL_HOST = os.getenv("MYSQL_HOST", "localhost")
MYSQL_USER = os.getenv("MYSQL_USER", "root")
MYSQL_PASSWORD = os.getenv("MYSQL_PASSWORD", "")
MYSQL_DATABASE = os.getenv("MYSQL_DATABASE", "gym_tracker")

def migrate():
    print("Starting migration from SQLite to MySQL...")
    
    # 1. Connect to SQLite
    if not os.path.exists(DB_PATH):
        print(f"SQLite database not found at {DB_PATH}. Skipping data migration.")
        return

    sqlite_conn = sqlite3.connect(DB_PATH)
    sqlite_conn.row_factory = sqlite3.Row
    sqlite_cursor = sqlite_conn.cursor()

    # 2. Connect to MySQL
    try:
        mysql_conn = mysql.connector.connect(
            host=MYSQL_HOST,
            user=MYSQL_USER,
            password=MYSQL_PASSWORD
        )
        mysql_cursor = mysql_conn.cursor()
        
        # Create database if not exists
        mysql_cursor.execute(f"CREATE DATABASE IF NOT EXISTS {MYSQL_DATABASE}")
        mysql_cursor.execute(f"USE {MYSQL_DATABASE}")
        
        # 3. Create Tables in MySQL
        print("Creating tables in MySQL...")
        mysql_cursor.execute("""
            CREATE TABLE IF NOT EXISTS workouts (
                id VARCHAR(255) PRIMARY KEY,
                name TEXT,
                completed_at VARCHAR(255),
                data JSON
            )
        """)
        mysql_cursor.execute("""
            CREATE TABLE IF NOT EXISTS templates (
                id VARCHAR(255) PRIMARY KEY,
                name TEXT,
                data JSON
            )
        """)

        # 4. Migrate Workouts
        print("Migrating workouts...")
        sqlite_cursor.execute("SELECT * FROM workouts")
        workouts = sqlite_cursor.fetchall()
        for w in workouts:
            mysql_cursor.execute(
                "INSERT INTO workouts (id, name, completed_at, data) VALUES (%s, %s, %s, %s) ON DUPLICATE KEY UPDATE name=VALUES(name), data=VALUES(data)",
                (w['id'], w['name'], w['completed_at'], w['data'])
            )

        # 5. Migrate Templates
        print("Migrating templates...")
        sqlite_cursor.execute("SELECT * FROM templates")
        templates = sqlite_cursor.fetchall()
        for t in templates:
            mysql_cursor.execute(
                "INSERT INTO templates (id, name, data) VALUES (%s, %s, %s) ON DUPLICATE KEY UPDATE name=VALUES(name), data=VALUES(data)",
                (t['id'], t['name'], t['data'])
            )

        mysql_conn.commit()
        print(f"Successfully migrated {len(workouts)} workouts and {len(templates)} templates.")

    except mysql.connector.Error as err:
        print(f"Error during MySQL connection/migration: {err}")
    finally:
        if 'mysql_conn' in locals() and mysql_conn.is_connected():
            mysql_cursor.close()
            mysql_conn.close()
        sqlite_conn.close()

if __name__ == "__main__":
    migrate()
