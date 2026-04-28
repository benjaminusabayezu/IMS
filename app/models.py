from flask_sqlalchemy import SQLAlchemy
from werkzeug.security import generate_password_hash, check_password_hash
from datetime import datetime, timezone
import json
from .utils import get_avatar_initials, get_time_ago 

db = SQLAlchemy()

# ==================== HELPER FUNCTIONS ====================
def utc_now():
    """Return current UTC datetime"""
    return datetime.now(timezone.utc)

# ==================== USER MODEL ====================
class User(db.Model):
    __tablename__ = 'users'
    
    id = db.Column(db.Integer, primary_key=True)
    full_name = db.Column(db.String(100), nullable=False)
    phone = db.Column(db.String(20), unique=True, nullable=False)
    email = db.Column(db.String(100), unique=True)
    password_hash = db.Column(db.String(256), nullable=False)
    role = db.Column(db.String(20), default='inventor')  # inventor, admin, manager
    status = db.Column(db.String(20), default='active')  # active, inactive, suspended
    created_at = db.Column(db.DateTime, default=utc_now)
    last_login = db.Column(db.DateTime)
    profile_image = db.Column(db.String(255))
    
    def set_password(self, password):
        self.password_hash = generate_password_hash(password)
    
    def check_password(self, password):
        return check_password_hash(self.password_hash, password)
    
    def is_active(self):
        return self.status == 'active'
    
    def __repr__(self):
        return f'<User {self.full_name}>'


# ==================== STOCK MODELS ====================
class Stock(db.Model):
    __tablename__ = 'stocks'
    
    id = db.Column(db.Integer, primary_key=True)
    stock_name = db.Column(db.String(200), nullable=False)
    stock_term = db.Column(db.String(50), default='monthly')
    start_date = db.Column(db.DateTime, nullable=False, default=utc_now)
    end_date = db.Column(db.DateTime)
    description = db.Column(db.Text)
    status = db.Column(db.String(20), default='active')
    total_value = db.Column(db.Float, default=0.0)
    created_by = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    created_at = db.Column(db.DateTime, default=utc_now)
    updated_at = db.Column(db.DateTime, default=utc_now, onupdate=utc_now)
    
    user = db.relationship('User', backref='stocks_list')
    items = db.relationship('StockItem', backref='stock', lazy='dynamic', cascade='all, delete-orphan')
    
    def to_dict(self):
        return {
            'id': self.id,
            'stock_name': self.stock_name,
            'stock_term': self.stock_term,
            'start_date': self.start_date,
            'end_date': self.end_date,
            'description': self.description,
            'status': self.status,
            'total_value': self.total_value,
            'created_by': self.created_by,
            'created_at': self.created_at,
            'updated_at': self.updated_at
        }


class StockItem(db.Model):
    __tablename__ = 'stock_items'

    id = db.Column(db.Integer, primary_key=True)
    stock_id = db.Column(db.Integer, db.ForeignKey('stocks.id'), nullable=False)
    item_name = db.Column(db.String(200), nullable=False)
    category = db.Column(db.String(100))
    initial_quantity = db.Column(db.Integer, default=0)
    current_quantity = db.Column(db.Integer, default=0)
    unit = db.Column(db.String(20), default='pcs')
    unit_price = db.Column(db.Float, default=0.0)
    total_value = db.Column(db.Float, default=0.0)
    reorder_level = db.Column(db.Integer, default=10)
    location = db.Column(db.String(100))
    description = db.Column(db.Text)
    status = db.Column(db.String(20), default='active')
    created_by = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    created_at = db.Column(db.DateTime, default=utc_now)
    updated_at = db.Column(db.DateTime, default=utc_now, onupdate=utc_now)
    
    user = db.relationship('User', backref='stock_items_list')
    
    def to_dict(self):
        return {
            'id': self.id,
            'stock_id': self.stock_id,
            'stock_name': self.stock.stock_name if self.stock else None,
            'item_name': self.item_name,
            'category': self.category,
            'initial_quantity': self.initial_quantity,
            'current_quantity': self.current_quantity,
            'unit': self.unit,
            'unit_price': self.unit_price,
            'total_value': self.total_value,
            'reorder_level': self.reorder_level,
            'location': self.location,
            'description': self.description,
            'status': self.status,
            'created_by': self.created_by,
            'created_at': self.created_at,
            'updated_at': self.updated_at
        }


class StockTransaction(db.Model):
    __tablename__ = 'stock_transactions'
    
    id = db.Column(db.Integer, primary_key=True)
    transaction_type = db.Column(db.String(20), nullable=False)
    quantity = db.Column(db.Integer, nullable=False)
    unit_price = db.Column(db.Float)
    total_amount = db.Column(db.Float)
    from_stock_id = db.Column(db.Integer, db.ForeignKey('stocks.id'))
    to_stock_id = db.Column(db.Integer, db.ForeignKey('stocks.id'))
    item_id = db.Column(db.Integer, db.ForeignKey('stock_items.id'), nullable=False)
    notes = db.Column(db.Text)
    created_by = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    created_at = db.Column(db.DateTime, default=utc_now)
    
    user = db.relationship('User', backref='stock_transactions_list')
    from_stock = db.relationship('Stock', foreign_keys=[from_stock_id], backref='outgoing_transactions_list')
    to_stock = db.relationship('Stock', foreign_keys=[to_stock_id], backref='incoming_transactions_list')
    item = db.relationship('StockItem', foreign_keys=[item_id], backref='transactions_list')
    
    def to_dict(self):
        return {
            'id': self.id,
            'transaction_type': self.transaction_type,
            'quantity': self.quantity,
            'unit_price': self.unit_price,
            'total_amount': self.total_amount,
            'from_stock_id': self.from_stock_id,
            'to_stock_id': self.to_stock_id,
            'item_id': self.item_id,
            'item_name': self.item.item_name if self.item else None,
            'notes': self.notes,
            'created_by': self.created_by,
            'created_at': self.created_at
        }


# ==================== INVENTION MODELS ====================
class Invention(db.Model):
    __tablename__ = 'inventions'
    
    id = db.Column(db.Integer, primary_key=True)
    invention_id = db.Column(db.String(30), unique=True, nullable=False)
    title = db.Column(db.String(200), nullable=False)
    description = db.Column(db.Text, nullable=False)
    category = db.Column(db.String(100), default='Uncategorized')
    sub_category = db.Column(db.String(100))
    status = db.Column(db.String(30), default='draft')
    priority = db.Column(db.String(20), default='medium')
    complexity = db.Column(db.String(20), default='medium')
    estimated_value = db.Column(db.Float, default=0.0)
    development_cost = db.Column(db.Float, default=0.0)
    funding_required = db.Column(db.Float, default=0.0)
    patent_status = db.Column(db.String(50), default='not_filed')
    patent_number = db.Column(db.String(50))
    patent_filing_date = db.Column(db.DateTime)
    prototype_url = db.Column(db.String(500))
    documentation_url = db.Column(db.String(500))
    tags = db.Column(db.Text)
    collaborators = db.Column(db.Text)
    progress = db.Column(db.Integer, default=0)
    start_date = db.Column(db.DateTime)
    expected_completion = db.Column(db.DateTime)
    completed_date = db.Column(db.DateTime)
    views_count = db.Column(db.Integer, default=0)
    likes_count = db.Column(db.Integer, default=0)
    comments_count = db.Column(db.Integer, default=0)
    feedback = db.Column(db.Text)
    reviewer_notes = db.Column(db.Text)
    reviewed_by = db.Column(db.Integer, db.ForeignKey('users.id'))
    reviewed_at = db.Column(db.DateTime)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    created_at = db.Column(db.DateTime, default=utc_now)
    updated_at = db.Column(db.DateTime, default=utc_now, onupdate=utc_now)
    
    user = db.relationship('User', foreign_keys=[user_id], backref='inventions_list')
    reviewer = db.relationship('User', foreign_keys=[reviewed_by], backref='reviewed_inventions_list')
    
    def to_dict(self):
        return {
            'id': self.id,
            'invention_id': self.invention_id,
            'title': self.title,
            'description': self.description,
            'category': self.category,
            'sub_category': self.sub_category,
            'status': self.status,
            'priority': self.priority,
            'complexity': self.complexity,
            'estimated_value': self.estimated_value,
            'development_cost': self.development_cost,
            'funding_required': self.funding_required,
            'patent_status': self.patent_status,
            'patent_number': self.patent_number,
            'patent_filing_date': self.patent_filing_date,
            'prototype_url': self.prototype_url,
            'documentation_url': self.documentation_url,
            'tags': self.tags.split(',') if self.tags else [],
            'collaborators': json.loads(self.collaborators) if self.collaborators else [],
            'progress': self.progress,
            'start_date': self.start_date,
            'expected_completion': self.expected_completion,
            'completed_date': self.completed_date,
            'views_count': self.views_count,
            'likes_count': self.likes_count,
            'comments_count': self.comments_count,
            'feedback': self.feedback,
            'reviewer_notes': self.reviewer_notes,
            'reviewed_by': self.reviewed_by,
            'reviewer_name': self.reviewer.full_name if self.reviewer else None,
            'reviewed_at': self.reviewed_at,
            'user_id': self.user_id,
            'user_name': self.user.full_name if self.user else None,
            'created_at': self.created_at,
            'updated_at': self.updated_at
        }


class InventionComment(db.Model):
    __tablename__ = 'invention_comments'
    
    id = db.Column(db.Integer, primary_key=True)
    invention_id = db.Column(db.Integer, db.ForeignKey('inventions.id'), nullable=False)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    comment = db.Column(db.Text, nullable=False)
    created_at = db.Column(db.DateTime, default=utc_now)
    updated_at = db.Column(db.DateTime, default=utc_now, onupdate=utc_now)
    
    invention = db.relationship('Invention', backref='comments_list')
    user = db.relationship('User', backref='invention_comments_list')
    
    def to_dict(self):
        return {
            'id': self.id,
            'invention_id': self.invention_id,
            'user_id': self.user_id,
            'user_name': self.user.full_name if self.user else None,
            'user_avatar': get_avatar_initials(self.user.full_name) if self.user else '??',
            'comment': self.comment,
            'created_at': self.created_at,
            'updated_at': self.updated_at,
            'time_ago': get_time_ago(self.created_at)
        }


class InventionLike(db.Model):
    __tablename__ = 'invention_likes'
    
    id = db.Column(db.Integer, primary_key=True)
    invention_id = db.Column(db.Integer, db.ForeignKey('inventions.id'), nullable=False)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    created_at = db.Column(db.DateTime, default=utc_now)
    
    __table_args__ = (db.UniqueConstraint('invention_id', 'user_id', name='unique_invention_like'),)
    
    invention = db.relationship('Invention', backref='likes_list')
    user = db.relationship('User', backref='invention_likes_list')


# ==================== ORDER MODELS ====================
class Order(db.Model):
    __tablename__ = 'orders'
    
    id = db.Column(db.Integer, primary_key=True)
    order_id = db.Column(db.String(50), unique=True, nullable=False)
    order_type = db.Column(db.String(20), nullable=False)
    status = db.Column(db.String(20), default='pending')
    details = db.Column(db.Text)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    created_at = db.Column(db.DateTime, default=utc_now)
    updated_at = db.Column(db.DateTime, default=utc_now, onupdate=utc_now)
    
    user = db.relationship('User', backref='orders_list')
    
    def to_dict(self):
        return {
            'id': self.id,
            'order_id': self.order_id,
            'order_type': self.order_type,
            'status': self.status,
            'details': json.loads(self.details) if self.details else {},
            'user_id': self.user_id,
            'user_name': self.user.full_name if self.user else None,
            'created_at': self.created_at,
            'updated_at': self.updated_at
        }


# ==================== EMPLOYEE MODEL ====================
class Employee(db.Model):
    __tablename__ = 'employees'
    
    id = db.Column(db.Integer, primary_key=True)
    employee_id = db.Column(db.String(20), unique=True, nullable=False)
    full_name = db.Column(db.String(100), nullable=False)
    email = db.Column(db.String(100), unique=True)
    phone = db.Column(db.String(20))
    department = db.Column(db.String(50))
    position = db.Column(db.String(100))
    hire_date = db.Column(db.DateTime, default=utc_now)
    status = db.Column(db.String(20), default='active')
    salary = db.Column(db.Float, default=0.0)
    address = db.Column(db.Text)
    emergency_contact = db.Column(db.String(100))
    emergency_phone = db.Column(db.String(20))
    skills = db.Column(db.Text)
    notes = db.Column(db.Text)
    created_by = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    created_at = db.Column(db.DateTime, default=utc_now)
    updated_at = db.Column(db.DateTime, default=utc_now, onupdate=utc_now)
    
    user = db.relationship('User', backref='employees_list')
    
    def to_dict(self):
        return {
            'id': self.id,
            'employee_id': self.employee_id,
            'full_name': self.full_name,
            'email': self.email,
            'phone': self.phone,
            'department': self.department,
            'position': self.position,
            'hire_date': self.hire_date,
            'status': self.status,
            'salary': self.salary,
            'address': self.address,
            'emergency_contact': self.emergency_contact,
            'emergency_phone': self.emergency_phone,
            'skills': self.skills,
            'notes': self.notes,
            'created_by': self.created_by,
            'created_at': self.created_at,
            'updated_at': self.updated_at
        }


# ==================== NOTIFICATION & ACTIVITY MODELS ====================
class Notification(db.Model):
    __tablename__ = 'notifications'
    
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    title = db.Column(db.String(200), nullable=False)
    message = db.Column(db.Text, nullable=False)
    notification_type = db.Column(db.String(20), default='info')
    is_read = db.Column(db.Boolean, default=False)
    created_at = db.Column(db.DateTime, default=utc_now)
    
    user = db.relationship('User', backref='notifications_list')
    
    def to_dict(self):
        return {
            'id': self.id,
            'user_id': self.user_id,
            'title': self.title,
            'message': self.message,
            'notification_type': self.notification_type,
            'is_read': self.is_read,
            'created_at': self.created_at
        }


class ActivityLog(db.Model):
    __tablename__ = 'activity_logs'
    
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    action = db.Column(db.String(50), nullable=False)
    description = db.Column(db.Text)
    ip_address = db.Column(db.String(45))
    created_at = db.Column(db.DateTime, default=utc_now)
    
    user = db.relationship('User', backref='activities_list')
    
    def to_dict(self):
        return {
            'id': self.id,
            'user_id': self.user_id,
            'user_name': self.user.full_name if self.user else None,
            'action': self.action,
            'description': self.description,
            'ip_address': self.ip_address,
            'created_at': self.created_at,
            'time_ago': get_time_ago(self.created_at)
        }
    
    def __repr__(self):
        return f'<ActivityLog {self.action} by user {self.user_id}>'


# ==================== MESSAGE MODELS ====================
class Message(db.Model):
    __tablename__ = 'messages'
    
    id = db.Column(db.Integer, primary_key=True)
    sender_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    receiver_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    subject = db.Column(db.String(200))
    content = db.Column(db.Text, nullable=False)
    is_read = db.Column(db.Boolean, default=False)
    is_starred = db.Column(db.Boolean, default=False)
    is_archived = db.Column(db.Boolean, default=False)
    is_deleted = db.Column(db.Boolean, default=False)
    parent_id = db.Column(db.Integer, db.ForeignKey('messages.id'))
    created_at = db.Column(db.DateTime, default=utc_now)
    read_at = db.Column(db.DateTime)
    
    sender = db.relationship('User', foreign_keys=[sender_id], backref='sent_messages_list')
    receiver = db.relationship('User', foreign_keys=[receiver_id], backref='received_messages_list')
    replies = db.relationship('Message', backref=db.backref('parent', remote_side=[id]))
    
    def to_dict(self):
        return {
            'id': self.id,
            'sender_id': self.sender_id,
            'sender_name': self.sender.full_name if self.sender else 'Unknown',
            'sender_avatar': get_avatar_initials(self.sender.full_name) if self.sender else '??',
            'receiver_id': self.receiver_id,
            'receiver_name': self.receiver.full_name if self.receiver else 'Unknown',
            'subject': self.subject,
            'content': self.content,
            'is_read': self.is_read,
            'is_starred': self.is_starred,
            'is_archived': self.is_archived,
            'is_deleted': self.is_deleted,
            'parent_id': self.parent_id,
            'created_at': self.created_at,
            'read_at': self.read_at,
            'time_ago': get_time_ago(self.created_at)
        }


class MessageAttachment(db.Model):
    __tablename__ = 'message_attachments'
    
    id = db.Column(db.Integer, primary_key=True)
    message_id = db.Column(db.Integer, db.ForeignKey('messages.id'), nullable=False)
    filename = db.Column(db.String(255), nullable=False)
    file_path = db.Column(db.String(500), nullable=False)
    file_size = db.Column(db.Integer, default=0)
    file_type = db.Column(db.String(100))
    created_at = db.Column(db.DateTime, default=utc_now)
    
    message = db.relationship('Message', backref='attachments_list')
    
    def to_dict(self):
        return {
            'id': self.id,
            'message_id': self.message_id,
            'filename': self.filename,
            'file_path': self.file_path,
            'file_size': self.file_size,
            'file_type': self.file_type,
            'created_at': self.created_at
        }


# ==================== EXPENSE & BUDGET MODELS ====================
class Budget(db.Model):
    __tablename__ = 'budgets'
    
    id = db.Column(db.Integer, primary_key=True)
    budget_name = db.Column(db.String(200), nullable=False)
    fiscal_year = db.Column(db.String(20), nullable=False)
    term = db.Column(db.String(50), default='yearly')
    start_date = db.Column(db.DateTime, nullable=False, default=utc_now)
    end_date = db.Column(db.DateTime, nullable=False)
    total_amount = db.Column(db.Float, default=0.0)
    spent_amount = db.Column(db.Float, default=0.0)
    remaining_amount = db.Column(db.Float, default=0.0)
    status = db.Column(db.String(20), default='active')
    description = db.Column(db.Text)
    created_by = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    approved_by = db.Column(db.Integer, db.ForeignKey('users.id'))
    approved_at = db.Column(db.DateTime)
    created_at = db.Column(db.DateTime, default=utc_now)
    updated_at = db.Column(db.DateTime, default=utc_now, onupdate=utc_now)
    
    # Relationships with unique backref names
    creator = db.relationship('User', foreign_keys=[created_by], backref='created_budgets_list')
    approver = db.relationship('User', foreign_keys=[approved_by], backref='approved_budgets_list')
    allocations = db.relationship('BudgetAllocation', backref='budget', lazy='dynamic', cascade='all, delete-orphan')
    
    def to_dict(self):
        return {
            'id': self.id,
            'budget_name': self.budget_name,
            'fiscal_year': self.fiscal_year,
            'term': self.term,
            'start_date': self.start_date,
            'end_date': self.end_date,
            'total_amount': self.total_amount,
            'spent_amount': self.spent_amount,
            'remaining_amount': self.remaining_amount,
            'status': self.status,
            'description': self.description,
            'created_by': self.created_by,
            'creator_name': self.creator.full_name if self.creator else None,
            'approved_by': self.approved_by,
            'approver_name': self.approver.full_name if self.approver else None,
            'approved_at': self.approved_at,
            'created_at': self.created_at,
            'updated_at': self.updated_at,
            'progress': (self.spent_amount / self.total_amount * 100) if self.total_amount > 0 else 0
        }


class BudgetAllocation(db.Model):
    __tablename__ = 'budget_allocations'
    
    id = db.Column(db.Integer, primary_key=True)
    budget_id = db.Column(db.Integer, db.ForeignKey('budgets.id'), nullable=False)
    category = db.Column(db.String(100), nullable=False)
    allocated_amount = db.Column(db.Float, default=0.0)
    spent_amount = db.Column(db.Float, default=0.0)
    remaining_amount = db.Column(db.Float, default=0.0)
    description = db.Column(db.Text)
    created_at = db.Column(db.DateTime, default=utc_now)
    updated_at = db.Column(db.DateTime, default=utc_now, onupdate=utc_now)
    
    def to_dict(self):
        return {
            'id': self.id,
            'budget_id': self.budget_id,
            'budget_name': self.budget.budget_name if self.budget else None,
            'category': self.category,
            'allocated_amount': self.allocated_amount,
            'spent_amount': self.spent_amount,
            'remaining_amount': self.remaining_amount,
            'description': self.description,
            'created_at': self.created_at,
            'updated_at': self.updated_at,
            'progress': (self.spent_amount / self.allocated_amount * 100) if self.allocated_amount > 0 else 0
        }


class ExpenseOrder(db.Model):
    __tablename__ = 'expense_orders'
    
    id = db.Column(db.Integer, primary_key=True)
    order_number = db.Column(db.String(50), unique=True, nullable=False)
    title = db.Column(db.String(200), nullable=False)
    description = db.Column(db.Text)
    
    # Item details
    item_name = db.Column(db.String(200), nullable=False)
    category = db.Column(db.String(100))
    quantity = db.Column(db.Integer, default=1)
    unit = db.Column(db.String(20), default='pcs')
    unit_price = db.Column(db.Float, default=0.0)
    total_amount = db.Column(db.Float, default=0.0)
    
    # Request details
    requested_by = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    requested_for = db.Column(db.String(100))
    needed_by_date = db.Column(db.DateTime)
    urgency = db.Column(db.String(20), default='medium')
    purpose = db.Column(db.Text)
    
    # Approval flow
    status = db.Column(db.String(30), default='pending')
    approval_stage = db.Column(db.String(30), default='pending')
    approved_by = db.Column(db.Integer, db.ForeignKey('users.id'))
    approved_at = db.Column(db.DateTime)
    rejection_reason = db.Column(db.Text)
    
    # Budget links
    budget_id = db.Column(db.Integer, db.ForeignKey('budgets.id'))
    allocation_id = db.Column(db.Integer, db.ForeignKey('budget_allocations.id'))
    
    # Stock links
    stock_id = db.Column(db.Integer, db.ForeignKey('stocks.id'))
    stock_item_id = db.Column(db.Integer, db.ForeignKey('stock_items.id'))
    
    # Financial tracking
    tax_amount = db.Column(db.Float, default=0.0)
    discount_amount = db.Column(db.Float, default=0.0)
    shipping_cost = db.Column(db.Float, default=0.0)
    grand_total = db.Column(db.Float, default=0.0)
    
    # Payment tracking
    payment_status = db.Column(db.String(20), default='unpaid')
    payment_date = db.Column(db.DateTime)
    payment_method = db.Column(db.String(50))
    transaction_reference = db.Column(db.String(100))
    
    # Receipt/Invoice
    invoice_number = db.Column(db.String(100))
    receipt_url = db.Column(db.String(500))
    
    # Timestamps
    created_at = db.Column(db.DateTime, default=utc_now)
    updated_at = db.Column(db.DateTime, default=utc_now, onupdate=utc_now)
    completed_at = db.Column(db.DateTime)
    
    # Relationships - ALL WITH UNIQUE BACKREF NAMES
    requester = db.relationship('User', foreign_keys=[requested_by], backref='expense_orders_requested')
    approver = db.relationship('User', foreign_keys=[approved_by], backref='expense_orders_approved')
    budget_rel = db.relationship('Budget', foreign_keys=[budget_id], backref='expense_orders_list')
    allocation_rel = db.relationship('BudgetAllocation', foreign_keys=[allocation_id], backref='expense_orders_list')
    stock_rel = db.relationship('Stock', foreign_keys=[stock_id], backref='expense_orders_list')
    stock_item_rel = db.relationship('StockItem', foreign_keys=[stock_item_id], backref='expense_orders_list')
    
    def to_dict(self):
        return {
            'id': self.id,
            'order_number': self.order_number,
            'title': self.title,
            'description': self.description,
            'item_name': self.item_name,
            'category': self.category,
            'quantity': self.quantity,
            'unit': self.unit,
            'unit_price': self.unit_price,
            'total_amount': self.total_amount,
            'requested_by': self.requested_by,
            'requester_name': self.requester.full_name if self.requester else None,
            'requester_avatar': get_avatar_initials(self.requester.full_name) if self.requester else '??',
            'requested_for': self.requested_for,
            'needed_by_date': self.needed_by_date,
            'urgency': self.urgency,
            'purpose': self.purpose,
            'status': self.status,
            'approval_stage': self.approval_stage,
            'approved_by': self.approved_by,
            'approver_name': self.approver.full_name if self.approver else None,
            'approved_at': self.approved_at,
            'rejection_reason': self.rejection_reason,
            'budget_id': self.budget_id,
            'budget_name': self.budget_rel.budget_name if self.budget_rel else None,
            'allocation_id': self.allocation_id,
            'stock_id': self.stock_id,
            'stock_name': self.stock_rel.stock_name if self.stock_rel else None,
            'stock_item_id': self.stock_item_id,
            'stock_item_name': self.stock_item_rel.item_name if self.stock_item_rel else None,
            'tax_amount': self.tax_amount,
            'discount_amount': self.discount_amount,
            'shipping_cost': self.shipping_cost,
            'grand_total': self.grand_total or self.total_amount,
            'payment_status': self.payment_status,
            'payment_date': self.payment_date,
            'payment_method': self.payment_method,
            'transaction_reference': self.transaction_reference,
            'invoice_number': self.invoice_number,
            'receipt_url': self.receipt_url,
            'created_at': self.created_at,
            'updated_at': self.updated_at,
            'completed_at': self.completed_at,
            'time_ago': get_time_ago(self.created_at)
        }


class Expense(db.Model):
    __tablename__ = 'expenses'
    
    id = db.Column(db.Integer, primary_key=True)
    expense_number = db.Column(db.String(50), unique=True, nullable=False)
    expense_type = db.Column(db.String(50), nullable=False)
    description = db.Column(db.Text, nullable=False)
    amount = db.Column(db.Float, nullable=False)
    tax = db.Column(db.Float, default=0.0)
    total_amount = db.Column(db.Float, nullable=False)
    
    # Links
    expense_order_id = db.Column(db.Integer, db.ForeignKey('expense_orders.id'))
    budget_id = db.Column(db.Integer, db.ForeignKey('budgets.id'))
    allocation_id = db.Column(db.Integer, db.ForeignKey('budget_allocations.id'))
    
    # Payment details
    payment_date = db.Column(db.DateTime)
    payment_method = db.Column(db.String(50))
    transaction_reference = db.Column(db.String(100))
    paid_to = db.Column(db.String(200))
    receipt_url = db.Column(db.String(500))
    
    # Approval
    status = db.Column(db.String(20), default='pending')
    approved_by = db.Column(db.Integer, db.ForeignKey('users.id'))
    approved_at = db.Column(db.DateTime)
    notes = db.Column(db.Text)
    
    # Timestamps
    created_by = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    created_at = db.Column(db.DateTime, default=utc_now)
    updated_at = db.Column(db.DateTime, default=utc_now, onupdate=utc_now)
    
    # Relationships - ALL WITH UNIQUE BACKREF NAMES
    expense_order = db.relationship('ExpenseOrder', foreign_keys=[expense_order_id], backref='expenses_list')
    budget_ref = db.relationship('Budget', foreign_keys=[budget_id], backref='expenses_list')  # Changed from budget_rel
    allocation_ref = db.relationship('BudgetAllocation', foreign_keys=[allocation_id], backref='expenses_list')  # Changed from allocation_rel
    creator = db.relationship('User', foreign_keys=[created_by], backref='created_expenses_list')
    approver = db.relationship('User', foreign_keys=[approved_by], backref='approved_expenses_list')
    
    def to_dict(self):
        return {
            'id': self.id,
            'expense_number': self.expense_number,
            'expense_type': self.expense_type,
            'description': self.description,
            'amount': self.amount,
            'tax': self.tax,
            'total_amount': self.total_amount,
            'expense_order_id': self.expense_order_id,
            'order_number': self.expense_order.order_number if self.expense_order else None,
            'budget_id': self.budget_id,
            'budget_name': self.budget_ref.budget_name if self.budget_ref else None,
            'allocation_id': self.allocation_id,
            'payment_date': self.payment_date,
            'payment_method': self.payment_method,
            'transaction_reference': self.transaction_reference,
            'paid_to': self.paid_to,
            'receipt_url': self.receipt_url,
            'status': self.status,
            'approved_by': self.approved_by,
            'approver_name': self.approver.full_name if self.approver else None,
            'approved_at': self.approved_at,
            'notes': self.notes,
            'created_by': self.created_by,
            'creator_name': self.creator.full_name if self.creator else None,
            'created_at': self.created_at,
            'updated_at': self.updated_at,
            'time_ago': get_time_ago(self.created_at)
        }