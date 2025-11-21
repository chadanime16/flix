from flask import Flask, request, jsonify
from flask_cors import CORS
import sqlite3
import jwt
import hashlib
import secrets
import random
import json
from datetime import datetime, timedelta
import os
from functools import wraps
import threading
import glob

app = Flask(__name__)
CORS(app, resources={r"/*": {"origins": "*"}})

# Configuration
DATABASE_PATH = os.path.join(os.path.dirname(__file__), 'db.sqlite3')
JWT_SECRET = os.getenv('JWT_SECRET', 'kabhinakabhi892828u8u8uhhjsnjnuwhsuhsu2hiuwhkjb')

# Thread-local storage for database connections
local = threading.local()

# Word list for passphrase generation

def get_db():
    """Get database connection for current thread"""
    if not hasattr(local, 'db'):
        local.db = sqlite3.connect(DATABASE_PATH)
        local.db.row_factory = sqlite3.Row
    return local.db

def init_database():
    """Initialize the database with required tables"""
    conn = sqlite3.connect(DATABASE_PATH)
    cursor = conn.cursor()
    
    # Users table
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            email TEXT UNIQUE NOT NULL,
            username TEXT UNIQUE NOT NULL,
            pin TEXT NOT NULL,
            profile_image TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            watchlist TEXT DEFAULT '[]',
            history TEXT DEFAULT '[]',
            preferences TEXT DEFAULT '{}'
        )
    ''')
    
    # Content table
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS content (
            id TEXT PRIMARY KEY,
            title TEXT NOT NULL,
            year TEXT,
            image TEXT,
            description TEXT,
            genres TEXT,
            cast TEXT,
            director TEXT,
            rating TEXT,
            duration TEXT,
            type TEXT DEFAULT 'movie',
            view_count INTEGER DEFAULT 0,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            urls TEXT,
            download_links TEXT
        )
    ''')
    
    # Create indexes
    cursor.execute('CREATE INDEX IF NOT EXISTS idx_users_email ON users(email)')
    cursor.execute('CREATE INDEX IF NOT EXISTS idx_users_username ON users(username)')
    cursor.execute('CREATE INDEX IF NOT EXISTS idx_content_title ON content(title)')
    cursor.execute('CREATE INDEX IF NOT EXISTS idx_content_view_count ON content(view_count)')
    
    conn.commit()
    conn.close()


def hash_pin(pin):
    """Hash a pin for storing."""
    salt = secrets.token_hex(8)
    hashed_pin = hashlib.sha256((pin + salt).encode()).hexdigest()
    return f"{salt}${hashed_pin}"

def verify_pin(stored_pin, provided_pin):
    """Verify a stored pin against one provided by user"""
    try:
        salt, hashed_pin = stored_pin.split('$')
        return hashed_pin == hashlib.sha256((provided_pin + salt).encode()).hexdigest()
    except ValueError:
        return False

def generate_jwt(payload):
    """Generate JWT token"""
    payload['exp'] = datetime.utcnow() + timedelta(days=30)
    return jwt.encode(payload, JWT_SECRET, algorithm='HS256')

def verify_jwt(token):
    """Verify JWT token"""
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=['HS256'])
        return payload
    except jwt.ExpiredSignatureError:
        raise Exception("Token expired")
    except jwt.InvalidTokenError:
        raise Exception("Invalid token")

def auth_required(f):
    """Decorator for routes that require authentication"""
    @wraps(f)
    def decorated_function(*args, **kwargs):
        auth_header = request.headers.get('Authorization')
        if not auth_header or not auth_header.startswith('Bearer '):
            return jsonify({'error': 'No token provided'}), 401
        
        try:
            token = auth_header.split(' ')[1]
            payload = verify_jwt(token)
            request.user_id = payload['userId']
            request.username = payload['username']
            return f(*args, **kwargs)
        except Exception as e:
            return jsonify({'error': str(e)}), 401
    
    return decorated_function

def dict_from_row(row):
    """Convert sqlite3.Row to dictionary"""
    return dict(row) if row else None

def parse_json_field(value, default=None):
    """Parse JSON field from database"""
    if not value:
        return default or []
    try:
        return json.loads(value)
    except:
        return default or []

# Auth Routes
@app.route('/api/auth/signup', methods=['POST'])
def signup():
    try:
        data = request.get_json()
        email = data.get('email')
        username = data.get('username')
        pin = data.get('pin')
        profile_image = data.get('profile_image')
        
        if not email or not username or not pin:
            return jsonify({'error': 'Email, username and pin required'}), 400
        
        db = get_db()
        cursor = db.cursor()
        
        cursor.execute('SELECT id FROM users WHERE email = ? OR username = ?', (email, username))
        if cursor.fetchone():
            return jsonify({'error': 'User already exists'}), 409
        
        hashed_pin = hash_pin(pin)
        cursor.execute('''
            INSERT INTO users (email, username, pin, profile_image)
            VALUES (?, ?, ?, ?)
        ''', (email, username, hashed_pin, profile_image))
        
        db.commit()
        
        return jsonify({'success': True}), 201
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/auth/login', methods=['POST'])
def login():
    try:
        data = request.get_json()
        email = data.get('email')
        pin = data.get('pin')
        
        if not email or not pin:
            return jsonify({'error': 'Email and PIN required'}), 400
        
        db = get_db()
        cursor = db.cursor()
        cursor.execute('SELECT * FROM users WHERE email = ?', (email,))
        user = cursor.fetchone()
        
        if not user or not verify_pin(user['pin'], pin):
            return jsonify({'error': 'Invalid credentials'}), 401
        
        user_dict = dict_from_row(user)
        token = generate_jwt({
            'userId': str(user_dict['id']),
            'username': user_dict['username']
        })
        
        return jsonify({
            'user': {
                'id': str(user_dict['id']),
                'username': user_dict['username'],
                'email': user_dict['email'],
                'profile_image': user_dict.get('profile_image')
            },
            'token': token
        }), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/auth/verify', methods=['GET'])
@auth_required
def verify_auth():
    try:
        db = get_db()
        cursor = db.cursor()
        cursor.execute('SELECT * FROM users WHERE id = ?', (request.user_id,))
        user = cursor.fetchone()
        
        if not user:
            return jsonify({'error': 'User not found'}), 404
        
        user_dict = dict_from_row(user)
        return jsonify({
            'id': str(user_dict['id']),
            'username': user_dict['username'],
            'email': user_dict['email'],
            'profile_image': user_dict.get('profile_image')
        }), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

# User Routes
@app.route('/api/user/watchlist', methods=['POST'])
@auth_required
def add_to_watchlist():
    try:
        data = request.get_json()
        movie_id = data.get('movieId')
        
        db = get_db()
        cursor = db.cursor()
        
        cursor.execute('SELECT watchlist FROM users WHERE id = ?', (request.user_id,))
        user = cursor.fetchone()
        
        if user:
            watchlist = parse_json_field(user['watchlist'], [])
            if movie_id not in watchlist:
                watchlist.append(movie_id)
                cursor.execute('UPDATE users SET watchlist = ? WHERE id = ?', 
                             (json.dumps(watchlist), request.user_id))
                db.commit()
        
        return jsonify({'success': True}), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/user/watchlist', methods=['DELETE'])
@auth_required
def remove_from_watchlist():
    try:
        data = request.get_json()
        movie_id = data.get('movieId')
        
        db = get_db()
        cursor = db.cursor()
        
        cursor.execute('SELECT watchlist FROM users WHERE id = ?', (request.user_id,))
        user = cursor.fetchone()
        
        if user:
            watchlist = parse_json_field(user['watchlist'], [])
            if movie_id in watchlist:
                watchlist.remove(movie_id)
                cursor.execute('UPDATE users SET watchlist = ? WHERE id = ?', 
                             (json.dumps(watchlist), request.user_id))
                db.commit()
        
        return jsonify({'success': True}), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/user/watchlist', methods=['GET'])
@auth_required
def get_user_watchlist():
    try:
        db = get_db()
        cursor = db.cursor()
        cursor.execute('SELECT watchlist FROM users WHERE id = ?', (request.user_id,))
        user = cursor.fetchone()
        if not user:
            return jsonify([]), 200
        watchlist_ids = parse_json_field(user['watchlist'], [])
        return jsonify(watchlist_ids), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/user/history', methods=['POST'])
@auth_required
def add_to_history():
    try:
        data = request.get_json()
        movie_id = data.get('movieId')
        
        db = get_db()
        cursor = db.cursor()
        cursor.execute('SELECT history FROM users WHERE id = ?', (request.user_id,))
        user = cursor.fetchone()
        
        if user:
            history = parse_json_field(user['history'], [])
            history_item = {
                'movieId': movie_id,
                'timestamp': datetime.utcnow().isoformat(),
                'progress': 0
            }
            history.append(history_item)
            cursor.execute('UPDATE users SET history = ? WHERE id = ?', 
                         (json.dumps(history), request.user_id))
            db.commit()
        
        return jsonify({'success': True}), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/user/history', methods=['GET'])
@auth_required
def get_user_history():
    try:
        db = get_db()
        cursor = db.cursor()
        cursor.execute('SELECT history FROM users WHERE id = ?', (request.user_id,))
        user = cursor.fetchone()
        
        if not user:
            return jsonify([]), 200
        
        history = parse_json_field(user['history'], [])
        return jsonify(history), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

# Health check
@app.route('/api/health', methods=['GET'])
def health_check():
    return jsonify({'status': 'healthy', 'timestamp': datetime.utcnow().isoformat()}), 200

# Initialize database on module load
init_database()
print("Database initialized successfully")

if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=8001)
