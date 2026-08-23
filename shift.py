from flask import Blueprint, jsonify, request
from models.shift import CashShift
from extensions import db
import datetime

shift_bp = Blueprint('shift_bp', __name__)

@shift_bp.route('/current/<int:user_id>', methods=['GET'])
def get_current_shift(user_id):
    # Find an open shift for the user
    shift = CashShift.query.filter_by(user_id=user_id, status='open').first()
    
    if shift:
        return jsonify({
            "status": "success",
            "data": {
                "id": shift.id,
                "start_time": shift.start_time.isoformat(),
                "starting_cash": shift.starting_cash
            }
        })
    return jsonify({"status": "not_found", "message": "No open shift found."}), 404

@shift_bp.route('/open', methods=['POST'])
def open_shift():
    data = request.json
    user_id = data.get('user_id')
    starting_cash = data.get('starting_cash', 0)
    
    if not user_id:
        return jsonify({"status": "error", "message": "User ID is required"}), 400
        
    # Check if there is already an open shift
    existing = CashShift.query.filter_by(user_id=user_id, status='open').first()
    if existing:
        return jsonify({"status": "error", "message": "User already has an open shift"}), 400
        
    try:
        new_shift = CashShift(user_id=user_id, starting_cash=starting_cash)
        db.session.add(new_shift)
        db.session.commit()
        
        return jsonify({
            "status": "success",
            "message": "Shift opened successfully",
            "data": {
                "id": new_shift.id,
                "starting_cash": new_shift.starting_cash
            }
        }), 201
    except Exception as e:
        db.session.rollback()
        return jsonify({"status": "error", "message": str(e)}), 500

@shift_bp.route('/close', methods=['POST'])
def close_shift():
    data = request.json
    shift_id = data.get('shift_id')
    ending_cash = data.get('ending_cash')
    
    if not shift_id or ending_cash is None:
        return jsonify({"status": "error", "message": "Shift ID and ending cash are required"}), 400
        
    shift = CashShift.query.get(shift_id)
    if not shift or shift.status == 'closed':
        return jsonify({"status": "error", "message": "Valid open shift not found"}), 404
        
    try:
        shift.end_time = datetime.datetime.utcnow()
        shift.ending_cash = ending_cash
        shift.status = 'closed'
        db.session.commit()
        
        return jsonify({
            "status": "success",
            "message": "Shift closed successfully"
        })
    except Exception as e:
        db.session.rollback()
        return jsonify({"status": "error", "message": str(e)}), 500
