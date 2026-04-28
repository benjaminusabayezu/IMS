from flask import Blueprint, render_template, session, redirect, url_for, current_app
from app.models import User, Invention, ActivityLog
from functools import wraps

dashboard_bp = Blueprint('dashboard', __name__, url_prefix='/dashboard')

# Login required decorator
def login_required(f):
    @wraps(f)
    def decorated_function(*args, **kwargs):
        if 'logged_in' not in session:
            return redirect(url_for('index'))
        return f(*args, **kwargs)
    return decorated_function

@dashboard_bp.route('/')
@login_required
def dashboard():
    try:
        user_id = session.get('user_id')
        user = User.query.get(user_id)
        
        if not user:
            session.clear()
            return redirect(url_for('index'))
        
        # Get user inventions
        inventions = Invention.query.filter_by(user_id=user_id).order_by(Invention.created_at.desc()).limit(5).all()
        
        # Get recent activities
        activities = ActivityLog.query.filter_by(user_id=user_id).order_by(ActivityLog.created_at.desc()).limit(10).all()
        
        # Get stats
        total_inventions = Invention.query.filter_by(user_id=user_id).count()
        pending_inventions = Invention.query.filter_by(user_id=user_id, status='pending').count()
        approved_inventions = Invention.query.filter_by(user_id=user_id, status='approved').count()
        
        return render_template('dashboard.html',
                             user=user,
                             inventions=inventions,
                             activities=activities,
                             stats={
                                 'total': total_inventions,
                                 'pending': pending_inventions,
                                 'approved': approved_inventions
                             })
    except Exception as e:
        print(f"Error in dashboard: {str(e)}")
        session.clear()
        return redirect(url_for('index'))