from flask import Blueprint, jsonify, request
from models.user import User
from passlib.hash import pbkdf2_sha256
import jwt
import datetime
from config import Config

auth_bp = Blueprint('auth_bp', __name__)

@auth_bp.route('/login', methods=['POST'])
def login():
    data = request.json
    username = data.get('username')
    password = data.get('password')

    if not username or not password:
        return jsonify({"status": "error", "message": "Username and password are required"}), 400

    user = User.query.filter_by(username=username).first()

    if not user or not pbkdf2_sha256.verify(password, user.password_hash):
        return jsonify({"status": "error", "message": "Invalid username or password"}), 401

    # Create JWT Token
    token_payload = {
        'sub': user.id,
        'username': user.username,
        'role': user.role,
        'exp': datetime.datetime.utcnow() + datetime.timedelta(hours=24)
    }
    token = jwt.encode(token_payload, Config.SECRET_KEY, algorithm='HS256')

    return jsonify({
        "status": "success",
        "message": "Login successful",
        "data": {
            "token": token,
            "user": {
                "id": user.id,
                "username": user.username,
                "role": user.role
            }
        }
    })
