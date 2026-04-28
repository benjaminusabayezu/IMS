# This makes the 'app' directory a Python package
# We can export commonly used items here

from .models import db, User, Invention, ActivityLog

__all__ = ['db', 'User', 'Invention', 'ActivityLog']