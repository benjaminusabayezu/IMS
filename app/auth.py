from flask import Blueprint, request, jsonify, session, make_response
from app.models import db, User, ActivityLog
import re
import datetime
from functools import wraps

auth_bp = Blueprint('auth', __name__)

def login_required(f):
    @wraps(f)
    def decorated_function(*args, **kwargs):
        if 'logged_in' not in session:
            return jsonify({'success': False, 'message': 'Not logged in'}), 401
        return f(*args, **kwargs)
    return decorated_function

def log_activity(user_id, action, description, ip_address):
    activity = ActivityLog(
        user_id=user_id,
        action=action,
        description=description,
        ip_address=ip_address
    )
    db.session.add(activity)
    db.session.commit()

@auth_bp.route('/check_phone', methods=['POST'])
def check_phone():
    try:
        data = request.get_json()
        phone = data.get('phone', '').strip()
        
        if not phone:
            return jsonify({'success': False, 'message': 'Phone number is required'}), 400
        
        # Clean phone number
        clean_phone = re.sub(r'\D', '', phone)
        
        # Check if phone exists
        user = User.query.filter(
            (User.phone == clean_phone) | 
            (User.phone.like(f'%{clean_phone}%'))
        ).first()
        
        if not user:
            return jsonify({'success': False, 'message': 'Phone number not found'}), 404
        
        if not user.is_active():
            return jsonify({
                'success': False, 
                'message': f'Account is {user.status}. Please contact support.'
            }), 403
        
        # Store in session for verification
        session['verify_user_id'] = user.id
        session['verify_phone'] = user.phone
        session['verify_full_name'] = user.full_name
        session['verify_role'] = user.role
        
        return jsonify({
            'success': True,
            'user_id': user.id,
            'full_name': user.full_name,
            'first_name': user.full_name.split(' ')[0] if ' ' in user.full_name else user.full_name,
            'phone': user.phone
        })
    except Exception as e:
        print(f"Error in check_phone: {str(e)}")
        return jsonify({'success': False, 'message': 'Server error occurred'}), 500

@auth_bp.route('/verify_password', methods=['POST'])
def verify_password():
    try:
        data = request.get_json()
        password = data.get('password', '')
        remember = data.get('remember', False)
        
        user_id = session.get('verify_user_id')
        if not user_id:
            return jsonify({'success': False, 'message': 'Session expired'}), 401
        
        user = User.query.get(user_id)
        if not user:
            return jsonify({'success': False, 'message': 'User not found'}), 404
        
        if not user.check_password(password):
            return jsonify({'success': False, 'message': 'Invalid password'}), 401
        
        # Set session variables
        session['user_id'] = user.id
        session['full_name'] = user.full_name
        session['role'] = user.role
        session['logged_in'] = True
        
        # Update last login
        user.last_login = datetime.datetime.utcnow()
        db.session.commit()
        
        # Log activity
        log_activity(user.id, 'login', 'User logged in successfully', request.remote_addr)
        
        # Clear verification session
        session.pop('verify_user_id', None)
        session.pop('verify_phone', None)
        session.pop('verify_full_name', None)
        session.pop('verify_role', None)
        
        response_data = {
            'success': True,
            'redirect': '/dashboard',
            'message': 'Login successful!'
        }
        
        # Set remember me cookie
        if remember:
            response = make_response(jsonify(response_data))
            response.set_cookie(
                'inventor_remember',
                value=f'{user.id}:{user.password_hash[:20]}',
                max_age=30*24*60*60,  # 30 days
                httponly=True,
                samesite='Lax'
            )
            return response
        
        return jsonify(response_data)
    except Exception as e:
        print(f"Error in verify_password: {str(e)}")
        return jsonify({'success': False, 'message': 'Server error occurred'}), 500

@auth_bp.route('/logout')
def logout():
    try:
        if 'user_id' in session:
            log_activity(
                session['user_id'], 
                'logout', 
                'User logged out', 
                request.remote_addr
            )
        
        session.clear()
        
        response = make_response(jsonify({'success': True, 'message': 'Logged out'}))
        response.set_cookie('inventor_remember', '', expires=0)
        return response
    except Exception as e:
        print(f"Error in logout: {str(e)}")
        return jsonify({'success': False, 'message': 'Server error occurred'}), 500

@auth_bp.route('/check_session')
@login_required
def check_session():
    """Check if session is still valid"""
    return jsonify({'success': True, 'user': session.get('full_name')})