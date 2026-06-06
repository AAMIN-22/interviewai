"""
Auth middleware helpers — FastAPI dependency injection utilities.
These complement the functions in auth.py with additional guard patterns.
"""
from fastapi import Depends, HTTPException, status
from sqlalchemy.orm import Session
from database import get_db, User, UserRole
from auth import get_current_user, get_admin_user
from typing import Optional
import uuid


async def get_active_user(current_user: User = Depends(get_current_user)) -> User:
    """Get current user; raise 403 if account is blocked."""
    if current_user.is_blocked:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Your account has been suspended. Please contact support.",
        )
    return current_user


async def get_verified_user(current_user: User = Depends(get_active_user)) -> User:
    """Get current user; raise 403 if email is not verified."""
    if not current_user.is_verified:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Please verify your email address before continuing.",
        )
    return current_user


def get_user_by_id(user_id: str, db: Session = Depends(get_db)) -> User:
    """Fetch any user by UUID; raise 404 if not found."""
    try:
        uid = uuid.UUID(user_id)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid user ID format")

    user = db.query(User).filter(User.id == uid).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


def require_student(current_user: User = Depends(get_active_user)) -> User:
    """Raise 403 if current user is not a student."""
    if current_user.role != UserRole.student:
        raise HTTPException(status_code=403, detail="Student access required")
    return current_user


def require_admin(current_user: User = Depends(get_current_user)) -> User:
    """Raise 403 if current user is not an admin."""
    if current_user.role != UserRole.admin:
        raise HTTPException(status_code=403, detail="Admin access required")
    return current_user


class RoleChecker:
    """
    Dependency factory for role-based access control.

    Usage:
        @router.get("/route", dependencies=[Depends(RoleChecker(['admin']))])
    """
    def __init__(self, allowed_roles: list):
        self.allowed_roles = allowed_roles

    def __call__(self, user: User = Depends(get_current_user)):
        if user.role.value not in self.allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Role '{user.role.value}' is not permitted for this resource.",
            )
        if user.is_blocked:
            raise HTTPException(status_code=403, detail="Account is suspended")
        return user
