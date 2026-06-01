# Gym Tracker - Startguide

## 📋 Förutsättningar

- **Python 3.8+** (för backend)
- **Node.js 18+** (för frontend)
- **MongoDB Atlas-konto** (eller lokal MongoDB)

---

## Starta Backend (FastAPI)

### 1. Navigera till backend-mappen
```bash
cd backend
```

### 2. Skapa virtual environment (första gången)
```bash
python -m venv .venv
```

### 3. Aktivera virtual environment

**Windows PowerShell:**
```bash
.\.venv\Scripts\Activate.ps1
```

**Windows CMD:**
```bash
.venv\Scripts\activate.bat
```

**Mac/Linux:**
```bash
source .venv/bin/activate
```

### 4. Installera dependencies
```bash
pip install -r requirements.txt
```

### 5. Skapa `.env`-fil (första gången)

Skapa en fil `backend/.env` med följande innehåll:

```env
MONGODB_URI=mongodb+srv://ditt-användarnamn:ditt-lösenord@din-cluster.mongodb.net/?retryWrites=true&w=majority
MONGODB_DB_NAME=gymtracker
MONGODB_COLLECTION_NAME=workouts
```

**OBS:** Ersätt `MONGODB_URI` med din riktiga MongoDB Atlas connection string från [MongoDB Atlas](https://www.mongodb.com/cloud/atlas).

### 6. Starta backend-servern
```bash
uvicorn main:app --reload --port 8000
```

Backend körs nu på: **http://localhost:8000**

Du kan testa API:t på: **http://localhost:8000/docs** (Swagger UI)

---

## Starta Frontend (React + Vite)

### 1. Öppna ett nytt terminalfönster och navigera till frontend-mappen
```bash
cd frontend
```

### 2. Installera dependencies (första gången)
```bash
npm install
```

### 3. Starta utvecklingsservern
```bash
npm run dev
```

Frontend körs nu på: **http://localhost:5173**

Öppna denna URL i din webbläsare!

---

## Verifiera att allt fungerar

1. **Backend:** Öppna http://localhost:8000/docs - du ska se Swagger UI
2. **Frontend:** Öppna http://localhost:5173 - du ska se Workout-sidan
3. **Testa flödet:**
   - Klicka på "START AN EMPTY WORKOUT"
   - Du ska se "Morning Workout"-skärmen med timer
   - Klicka på "ADD EXERCISE"
   - Du ska se Exercises-listan

---

## Felsökning

### Backend startar inte
- Kontrollera att Python är installerat: `python --version`
- Kontrollera att virtual environment är aktiverat
- Kontrollera att MongoDB URI är korrekt i `.env`

### Frontend startar inte
- Kontrollera att Node.js är installerat: `node --version`
- Ta bort `node_modules` och kör `npm install` igen

### CORS-fel
- Kontrollera att backend körs på port 8000
- Kontrollera att frontend körs på port 5173
- Backend är redan konfigurerad att tillåta requests från localhost:5173

---

## Ytterligare kommandon

### Bygga frontend för produktion
```bash
cd frontend
npm run build
```

### Preview av produktionsbyggen
```bash
cd frontend
npm run preview
```

