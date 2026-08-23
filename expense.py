from flask import Blueprint, jsonify, request
from models.expense import Expense
from extensions import db
import datetime

expense_bp = Blueprint('expense_bp', __name__)

@expense_bp.route('/', methods=['GET'])
def get_expenses():
    expenses = Expense.query.order_by(Expense.date.desc()).all()
    result = []
    for e in expenses:
        result.append({
            "id": e.id,
            "description": e.description,
            "amount": e.amount,
            "date": e.date.isoformat(),
            "user_id": e.user_id,
            "username": e.user.username if e.user else "Unknown"
        })
    return jsonify({
        "status": "success",
        "data": result
    })

@expense_bp.route('/', methods=['POST'])
def create_expense():
    data = request.json
    try:
        new_expense = Expense(
            description=data['description'],
            amount=data['amount'],
            user_id=data['user_id']
        )
        db.session.add(new_expense)
        db.session.commit()
        return jsonify({
            "status": "success",
            "message": "Pengeluaran berhasil dicatat",
            "data": {
                "id": new_expense.id,
                "description": new_expense.description,
                "amount": new_expense.amount,
                "date": new_expense.date.isoformat(),
                "user_id": new_expense.user_id
            }
        }), 201
    except Exception as e:
        db.session.rollback()
        return jsonify({"status": "error", "message": str(e)}), 500

@expense_bp.route('/<int:expense_id>', methods=['DELETE'])
def delete_expense(expense_id):
    expense = Expense.query.get(expense_id)
    if not expense:
        return jsonify({"status": "error", "message": "Data tidak ditemukan"}), 404
        
    try:
        db.session.delete(expense)
        db.session.commit()
        return jsonify({"status": "success", "message": "Pengeluaran berhasil dihapus"})
    except Exception as e:
        db.session.rollback()
        return jsonify({"status": "error", "message": str(e)}), 500
