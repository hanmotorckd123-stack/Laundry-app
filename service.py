from flask import Blueprint, jsonify, request
from models.service import Service
from extensions import db

service_bp = Blueprint('service_bp', __name__)

@service_bp.route('/', methods=['GET'])
def get_services():
    services = Service.query.all()
    result = []
    for s in services:
        result.append({
            "id": s.id,
            "name": s.name,
            "unit": s.unit,
            "price": s.price
        })
    return jsonify({
        "status": "success",
        "data": result
    })

@service_bp.route('/', methods=['POST'])
def create_service():
    data = request.json
    try:
        new_service = Service(
            name=data['name'],
            unit=data['unit'],
            price=data['price']
        )
        db.session.add(new_service)
        db.session.commit()
        return jsonify({
            "status": "success",
            "message": "Layanan berhasil ditambahkan",
            "data": {
                "id": new_service.id,
                "name": new_service.name,
                "unit": new_service.unit,
                "price": new_service.price
            }
        }), 201
    except Exception as e:
        db.session.rollback()
        return jsonify({"status": "error", "message": str(e)}), 500

@service_bp.route('/<int:service_id>', methods=['PATCH'])
def update_service(service_id):
    data = request.json
    service = Service.query.get(service_id)
    if not service:
        return jsonify({"status": "error", "message": "Layanan tidak ditemukan"}), 404
        
    try:
        if 'name' in data: service.name = data['name']
        if 'unit' in data: service.unit = data['unit']
        if 'price' in data: service.price = data['price']
        
        db.session.commit()
        return jsonify({"status": "success", "message": "Layanan berhasil diupdate"})
    except Exception as e:
        db.session.rollback()
        return jsonify({"status": "error", "message": str(e)}), 500

@service_bp.route('/<int:service_id>', methods=['DELETE'])
def delete_service(service_id):
    service = Service.query.get(service_id)
    if not service:
        return jsonify({"status": "error", "message": "Layanan tidak ditemukan"}), 404
        
    try:
        db.session.delete(service)
        db.session.commit()
        return jsonify({"status": "success", "message": "Layanan berhasil dihapus"})
    except Exception as e:
        db.session.rollback()
        return jsonify({"status": "error", "message": str(e)}), 500
