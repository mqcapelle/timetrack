## API endpoints

| Method | Endpoint                   | Description        |
|--------|----------------------------|--------------------|
| GET    | /api/areas                 | List all areas     |
| POST   | /api/areas                 | Create an area     |
| GET    | /api/projects              | List all projects  |
| POST   | /api/projects              | Create a project   |
| GET    | /api/entries               | List time entries  |
| POST   | /api/entries/start         | Start a timer      |
| POST   | /api/entries/{id}/stop     | Stop a timer       |
| GET    | /api/summary               | Hours per project  |

## Running locally

### Backend
```bash
conda activate timetrack
uvicorn main:app --reload
# API: http://localhost:8000
# Docs: http://localhost:8000/docs
```

### Frontend
```bash
cd frontend
npm run dev
# App: http://localhost:5173
```

## Features
- Start/stop timer for any project
- Organise work into areas and projects
- Summary table with total hours per project
- Recent entries log
- Auto-generated interactive API docs (Swagger UI)