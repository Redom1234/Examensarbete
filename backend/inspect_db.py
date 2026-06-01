import sqlite3
import json

# Connect to the database
conn = sqlite3.connect('gymtracker.db')
cursor = conn.cursor()

# Get schema
print("=== DATABASE SCHEMA ===")
cursor.execute("SELECT sql FROM sqlite_master WHERE type='table'")
for row in cursor.fetchall():
    print(row[0])
    print()

# Check workouts
print("\n=== WORKOUTS ===")
cursor.execute("PRAGMA table_info(workouts)")
columns = cursor.fetchall()
print("Columns:", [col[1] for col in columns])

cursor.execute("SELECT * FROM workouts LIMIT 1")
row = cursor.fetchone()
if row:
    print("\nSample workout row:")
    for i, col in enumerate(columns):
        print(f"  {col[1]}: {row[i]}")

# Check templates
print("\n\n=== TEMPLATES ===")
cursor.execute("PRAGMA table_info(templates)")
columns = cursor.fetchall()
print("Columns:", [col[1] for col in columns])

cursor.execute("SELECT * FROM templates LIMIT 1")
row = cursor.fetchone()
if row:
    print("\nSample template row:")
    for i, col in enumerate(columns):
        value = row[i]
        if col[1] == 'data' and value:
            try:
                parsed = json.loads(value)
                print(f"  {col[1]}: {json.dumps(parsed, indent=4)}")
            except:
                print(f"  {col[1]}: {value}")
        else:
            print(f"  {col[1]}: {value}")

conn.close()
