from flask import Blueprint, jsonify, request
from models.customer import Customer
from extensions import db
customer_bp = Blueprint('customer_bp', __name__)

@customer_bp.route('/', methods=['GET'])
def get_customers():
    customers = Customer.query.all()
    result = []
    for c in customers:
        result.append({
            "id": c.id,
            "name": c.name,
            "phone": c.phone,
            "address": c.address
        })
    return jsonify({
        "status": "success",
        "data": result
    })

@customer_bp.route('/', methods=['POST'])
def create_customer():
    data = request.json
    name = data.get('name')
    phone = data.get('phone')
    address = data.get('address')
    
    if not name:
        return jsonify({"status": "error", "message": "Nama wajib diisi"}), 400
        
    try:
        new_customer = Customer(name=name, phone=phone, address=address)
        db.session.add(new_customer)
        db.session.commit()
        
        return jsonify({
            "status": "success", 
            "message": "Pelanggan berhasil ditambahkan",
            "data": {
                "id": new_customer.id,
                "name": new_customer.name,
                "phone": new_customer.phone,
                "address": new_customer.address
            }
        }), 201
    except Exception as e:
        db.session.rollback()
        return jsonify({"status": "error", "message": str(e)}), 500
