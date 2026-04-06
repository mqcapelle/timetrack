from fastapi import APIRouter, HTTPException
from datetime import datetime, timezone
from backend.database import get_connection
from backend.models import (
    Area, AreaCreate,
    Project, ProjectCreate,
    TimeEntry, TimeEntryStart, TimeEntryStop,
)

router = APIRouter()


# ---------------------------------------------------------------------------
# Areas
# ---------------------------------------------------------------------------

@router.get("/areas", response_model=list[Area])
def get_areas():
    conn = get_connection()
    rows = conn.execute("SELECT id, name FROM areas ORDER BY name").fetchall()
    conn.close()
    return [dict(r) for r in rows]


@router.post("/areas", response_model=Area)
def create_area(body: AreaCreate):
    conn = get_connection()
    try:
        cursor = conn.execute(
            "INSERT INTO areas (name) VALUES (?)", (body.name,)
        )
        conn.commit()
        row = conn.execute(
            "SELECT id, name FROM areas WHERE id = ?", (cursor.lastrowid,)
        ).fetchone()
        return dict(row)
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))
    finally:
        conn.close()


# ---------------------------------------------------------------------------
# Projects
# ---------------------------------------------------------------------------

@router.get("/projects", response_model=list[Project])
def get_projects():
    conn = get_connection()
    rows = conn.execute(
        "SELECT id, name, area_id FROM projects ORDER BY name"
    ).fetchall()
    conn.close()
    return [dict(r) for r in rows]


@router.post("/projects", response_model=Project)
def create_project(body: ProjectCreate):
    conn = get_connection()
    try:
        cursor = conn.execute(
            "INSERT INTO projects (name, area_id) VALUES (?, ?)",
            (body.name, body.area_id),
        )
        conn.commit()
        row = conn.execute(
            "SELECT id, name, area_id FROM projects WHERE id = ?",
            (cursor.lastrowid,),
        ).fetchone()
        return dict(row)
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))
    finally:
        conn.close()


# ---------------------------------------------------------------------------
# Time entries
# ---------------------------------------------------------------------------

@router.get("/entries", response_model=list[TimeEntry])
def get_entries():
    conn = get_connection()
    rows = conn.execute(
        "SELECT id, project_id, started_at, stopped_at, note "
        "FROM time_entries ORDER BY started_at DESC"
    ).fetchall()
    conn.close()
    return [dict(r) for r in rows]


@router.post("/entries/start", response_model=TimeEntry)
def start_entry(body: TimeEntryStart):
    conn = get_connection()
    try:
        now = datetime.now(timezone.utc).isoformat()
        cursor = conn.execute(
            "INSERT INTO time_entries (project_id, started_at, note) "
            "VALUES (?, ?, ?)",
            (body.project_id, now, body.note),
        )
        conn.commit()
        row = conn.execute(
            "SELECT id, project_id, started_at, stopped_at, note "
            "FROM time_entries WHERE id = ?",
            (cursor.lastrowid,),
        ).fetchone()
        return dict(row)
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))
    finally:
        conn.close()


@router.post("/entries/{entry_id}/stop", response_model=TimeEntry)
def stop_entry(entry_id: int, body: TimeEntryStop):
    conn = get_connection()
    try:
        conn.execute(
            "UPDATE time_entries SET stopped_at = ? WHERE id = ?",
            (body.stopped_at, entry_id),
        )
        conn.commit()
        row = conn.execute(
            "SELECT id, project_id, started_at, stopped_at, note "
            "FROM time_entries WHERE id = ?",
            (entry_id,),
        ).fetchone()
        if row is None:
            raise HTTPException(status_code=404, detail="Entry not found")
        return dict(row)
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))
    finally:
        conn.close()


# ---------------------------------------------------------------------------
# Summary (used by the dashboard chart)
# ---------------------------------------------------------------------------

@router.get("/summary")
def get_summary():
    conn = get_connection()
    rows = conn.execute("""
        SELECT
            a.name  AS area,
            p.name  AS project,
            SUM(
                (julianday(t.stopped_at) - julianday(t.started_at)) * 24
            )       AS hours
        FROM time_entries t
        JOIN projects p ON p.id = t.project_id
        JOIN areas    a ON a.id = p.area_id
        WHERE t.stopped_at IS NOT NULL
        GROUP BY a.name, p.name
        ORDER BY a.name, p.name
    """).fetchall()
    conn.close()
    return [dict(r) for r in rows]