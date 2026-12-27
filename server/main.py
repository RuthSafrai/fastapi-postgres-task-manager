import os

from fastapi import FastAPI, Depends, HTTPException, Query, status
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session

import auth
import models
import schemas
from auth import get_current_user, require_roles
from database import get_db
from enums import Role, TaskStatus, TaskPriority
from permissions import (
    can_read_all,
    ensure_can_read_task,
    ensure_can_write_task,
    forbidden,
    is_admin,
)
from security import hash_password
app = FastAPI(title="מערכת ניהול משימות")

# בפיתוח הלקוח עובד דרך ה-proxy של Vite, כך ש-CORS נדרש רק כשהלקוח מוגש מכתובת אחרת
app.add_middleware(
    CORSMiddleware,
    allow_origins=os.getenv("CORS_ORIGINS", "http://localhost:5173").split(","),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ---------- Users ----------
@app.post("/users",response_model=schemas.UserOut,status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_roles(Role.admin))],
)
def create_user(user: schemas.UserCreate, db: Session = Depends(get_db)):
    existing = db.query(models.User).filter(models.User.email == user.email).first()
    if existing:
        raise HTTPException(status_code=400, detail="האימייל כבר קיים")
    existing_username = (
        db.query(models.User).filter(models.User.username == user.username).first()
    )
    if existing_username:
        raise HTTPException(status_code=400, detail="שם המשתמש כבר קיים")
    new_user = models.User(
        name=user.name,
        email=user.email,
        role=user.role,
        is_active=user.is_active,
        username=user.username,
        password=hash_password(user.password),
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    return new_user


@app.get("/users", response_model=list[schemas.UserOut])
def get_users(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
):
    query = db.query(models.User)
    if not can_read_all(current_user):
        query = query.filter(models.User.id == current_user.id)
    return query.order_by(models.User.id).offset(skip).limit(limit).all()


@app.get("/users/{user_id}", response_model=schemas.UserOut)
def get_user(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    if not can_read_all(current_user) and user_id != current_user.id:
        raise forbidden()
    user = db.query(models.User).filter(models.User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="המשתמש לא נמצא")
    return user

@app.delete("/users/{user_id}", dependencies=[Depends(require_roles(Role.admin))])
def delete_user(user_id: int, db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="המשתמש לא נמצא")
    has_tasks = db.query(models.Task).filter(models.Task.user_id == user_id).first()
    has_comments = (
        db.query(models.Comment).filter(models.Comment.user_id == user_id).first()
    )
    if has_tasks or has_comments:
        raise HTTPException(
            status_code=409,
            detail="לא ניתן למחוק משתמש שיש לו משימות או תגובות",
        )
    db.delete(user)
    db.commit()
    return {"message": "המשתמש נמחק"}


# ---------- Projects ----------
@app.post("/projects", response_model=schemas.ProjectOut, status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_roles(Role.admin))],
)
def create_project(project: schemas.ProjectCreate, db: Session = Depends(get_db)):
    new_project = models.Project(**project.model_dump())
    db.add(new_project)
    db.commit()
    db.refresh(new_project)
    return new_project


@app.get("/projects", response_model=list[schemas.ProjectOut])
def get_projects(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
):
    query = db.query(models.Project)
    if not can_read_all(current_user):
        # משתמש רגיל רואה רק פרויקטים שיש בהם משימה שלו
        query = query.filter(
            models.Project.tasks.any(models.Task.user_id == current_user.id)
        )
    return query.order_by(models.Project.id).offset(skip).limit(limit).all()

@app.get("/projects/{project_id}", response_model=schemas.ProjectOut)
def get_project(
    project_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    project = db.query(models.Project).filter(models.Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="הפרויקט לא נמצא")
    if not can_read_all(current_user):
        has_task = (
            db.query(models.Task)
            .filter(
                models.Task.project_id == project_id,
                models.Task.user_id == current_user.id,
            )
            .first()
        )
        if not has_task:
            raise forbidden()
    return project

# ---------- Tasks ----------
@app.post("/tasks", response_model=schemas.TaskOut, status_code=status.HTTP_201_CREATED)
def create_task(
    task: schemas.TaskCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    if current_user.role == Role.secretary:
        raise forbidden()

    data = task.model_dump()
    if not is_admin(current_user):
        # משתמש רגיל יוצר משימות רק לעצמו
        if data["user_id"] not in (None, current_user.id):
            raise forbidden()
        data["user_id"] = current_user.id

    # בדיקת קיום הישויות המקושרות לפני יצירה
    if data["user_id"] is not None and not db.get(models.User, data["user_id"]):
        raise HTTPException(status_code=404, detail="המשתמש לא נמצא")
    if data["project_id"] is not None and not db.get(models.Project, data["project_id"]):
        raise HTTPException(status_code=404, detail="הפרויקט לא נמצא")

    new_task = models.Task(**data)
    db.add(new_task)
    db.commit()
    db.refresh(new_task)
    return new_task

@app.get("/tasks", response_model=list[schemas.TaskOut])
def get_tasks(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
    status_filter: TaskStatus | None = None,
    priority: TaskPriority | None = None,
    user_id: int | None = None,
    project_id: int | None = None,
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
):
    query = db.query(models.Task)
    if not can_read_all(current_user):
        query = query.filter(models.Task.user_id == current_user.id)
    if status_filter is not None:
        query = query.filter(models.Task.status == status_filter.value)
    if priority is not None:
        query = query.filter(models.Task.priority == priority.value)
    if user_id is not None:
        query = query.filter(models.Task.user_id == user_id)
    if project_id is not None:
        query = query.filter(models.Task.project_id == project_id)
    return query.order_by(models.Task.id).offset(skip).limit(limit).all()

@app.get("/tasks/{task_id}", response_model=schemas.TaskOut)
def get_task(
    task_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    task = db.query(models.Task).filter(models.Task.id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="המשימה לא נמצאה")
    ensure_can_read_task(task, current_user)
    return task


@app.put("/tasks/{task_id}", response_model=schemas.TaskOut)
def update_task(
    task_id: int,
    task_in: schemas.TaskUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    task = db.query(models.Task).filter(models.Task.id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="המשימה לא נמצאה")
    ensure_can_write_task(task, current_user)

    data = task_in.model_dump(exclude_unset=True)
    # רק מנהל יכול להעביר משימה למשתמש אחר
    if "user_id" in data and not is_admin(current_user) and data["user_id"] != current_user.id:
        raise forbidden()
    if "user_id" in data and data["user_id"] is not None and not db.get(models.User, data["user_id"]):
        raise HTTPException(status_code=404, detail="המשתמש לא נמצא")
    if "project_id" in data and data["project_id"] is not None and not db.get(models.Project, data["project_id"]):
        raise HTTPException(status_code=404, detail="הפרויקט לא נמצא")

    for field, value in data.items():
        setattr(task, field, value)

    db.commit()
    db.refresh(task)
    return task


@app.delete("/tasks/{task_id}")
def delete_task(
    task_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    task = db.query(models.Task).filter(models.Task.id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="המשימה לא נמצאה")
    ensure_can_write_task(task, current_user)
    db.delete(task)
    db.commit()
    return {"message": "המשימה נמחקה"}

# ---------- Comments ----------
@app.post("/tasks/{task_id}/comments", response_model=schemas.CommentOut, status_code=status.HTTP_201_CREATED)
def create_comment(
    task_id: int,
    comment: schemas.CommentCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    task = db.get(models.Task, task_id)
    if not task:
        raise HTTPException(status_code=404, detail="המשימה לא נמצאה")
    ensure_can_write_task(task, current_user)

    # המחבר הוא תמיד המשתמש המחובר, לא ערך שהלקוח שולח
    new_comment = models.Comment(
        content=comment.content, task_id=task_id, user_id=current_user.id
    )
    db.add(new_comment)
    db.commit()
    db.refresh(new_comment)
    return new_comment


@app.get("/tasks/{task_id}/comments", response_model=list[schemas.CommentOut])
def get_task_comments(
    task_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
):
    task = db.get(models.Task, task_id)
    if not task:
        raise HTTPException(status_code=404, detail="המשימה לא נמצאה")
    ensure_can_read_task(task, current_user)
    return (
        db.query(models.Comment)
        .filter(models.Comment.task_id == task_id)
        .order_by(models.Comment.created_at.asc(), models.Comment.id.asc())
        .offset(skip)
        .limit(limit)
        .all()
    )

app.include_router(auth.router)
