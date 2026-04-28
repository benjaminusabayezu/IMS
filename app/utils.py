from functools import wraps
from flask import session, redirect, url_for
from datetime import datetime

# ===================== SESSION & AUTH HELPERS =====================

def login_required(f):
    """Decorator to require login for a route"""
    @wraps(f)
    def decorated_function(*args, **kwargs):
        if 'logged_in' not in session:
            return redirect(url_for('index'))
        return f(*args, **kwargs)
    return decorated_function

def admin_required(f):
    """Decorator to require admin role for a route"""
    @wraps(f)
    def decorated_function(*args, **kwargs):
        if 'logged_in' not in session:
            return redirect(url_for('index'))
        if session.get('role') != 'admin':
            return redirect(url_for('dashboard.dashboard'))
        return f(*args, **kwargs)
    return decorated_function

def get_current_user():
    """Get current user from session"""
    from app.models import User
    if 'user_id' in session:
        return User.query.get(session['user_id'])
    return None

# ===================== UTILITY FUNCTIONS =====================

def get_avatar_initials(full_name):
    """Return initials from a full name (e.g., John Doe -> JD)"""
    if not full_name:
        return "??"
    parts = full_name.strip().split()
    initials = ''.join([p[0].upper() for p in parts[:2]])  # first two words
    return initials if initials else "??"

def get_time_ago(dt):
    """Return a human-readable time difference (e.g., 2 hours ago)"""
    if not dt:
        return "Unknown"
    
    now = datetime.utcnow()
    diff = now - dt
    seconds = diff.total_seconds()
    
    if seconds < 60:
        return "just now"
    elif seconds < 3600:
        minutes = int(seconds // 60)
        return f"{minutes} minute{'s' if minutes > 1 else ''} ago"
    elif seconds < 86400:
        hours = int(seconds // 3600)
        return f"{hours} hour{'s' if hours > 1 else ''} ago"
    elif seconds < 604800:
        days = int(seconds // 86400)
        return f"{days} day{'s' if days > 1 else ''} ago"
    else:
        return dt.strftime("%Y-%m-%d")  # fallback for older dates
