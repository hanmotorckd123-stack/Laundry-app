from flask import Blueprint, jsonify, request
from extensions import db
from models.order import Order
from models.order_item import OrderItem
from models.customer import Customer
from models.service import Service

order_bp = Blueprint('order_bp', __name__)

@order_bp.route('/', methods=['GET'])
def get_orders():
    # Simple list of orders
    orders = Order.query.order_by(Order.created_at.desc()).all()
    result = []
    for o in orders:
        result.append({
            "id": o.id,
            "receipt_number": o.receipt_number,
            "customer_name": o.customer.name if o.customer else "Unknown",
            "status": o.status,
            "payment_status": o.payment_status,
            "payment_method": o.payment_method,
            "amount_tendered": o.amount_tendered,
            "change_amount": o.change_amount,
            "total_price": o.total_price,
            "notes": o.notes,
            "created_at": o.created_at.isoformat()
        })
    return jsonify({
        "status": "success",
        "data": result
    })

@order_bp.route('/', methods=['POST'])
def create_order():
    data = request.json
    
    # Needs robust validation in a real app, simplified for MVP
    customer_id = data.get('customer_id')
    user_id = data.get('user_id')
    items_data = data.get('items', [])
    notes = data.get('notes', '')
    
    if not customer_id or not user_id or not items_data:
        return jsonify({"status": "error", "message": "Missing required fields"}), 400
        
    try:
        # 1. Create main Order
        new_order = Order(
            customer_id=customer_id,
            user_id=user_id,
            status='Menunggu',
            payment_status='Belum Lunas',
            total_price=0, # calculate later
            notes=notes
        )
        db.session.add(new_order)
        db.session.flush() # get new_order.id without committing
        
        # 2. Add Order Items
        total_price = 0
        for item in items_data:
            service = Service.query.get(item['service_id'])
            if service:
                subtotal = service.price * item['quantity']
                total_price += subtotal
                
                order_item = OrderItem(
                    order_id=new_order.id,
                    service_id=service.id,
                    quantity=item['quantity'],
                    subtotal=subtotal
                )
                db.session.add(order_item)
        
        # 3. Update total
        new_order.total_price = total_price
        db.session.commit()
        
        return jsonify({
            "status": "success", 
            "message": "Order created successfully",
            "data": {"receipt_number": new_order.receipt_number}
        }), 201

    except Exception as e:
        db.session.rollback()
        return jsonify({"status": "error", "message": str(e)}), 500

@order_bp.route('/<int:order_id>', methods=['PATCH'])
def update_order_status(order_id):
    order = Order.query.get(order_id)
    if not order:
        return jsonify({'status': 'error', 'message': 'Pesanan tidak ditemukan'}), 404
        
    data = request.json
    try:
        if 'status' in data:
            order.status = data['status']
        if 'payment_status' in data:
            order.payment_status = data['payment_status']
        if 'payment_method' in data:
            order.payment_method = data['payment_method']
        if 'amount_tendered' in data:
            order.amount_tendered = data['amount_tendered']
        if 'change_amount' in data:
            order.change_amount = data['change_amount']
            
        db.session.commit()
        return jsonify({
            'status': 'success',
            'message': 'Status pesanan berhasil diperbarui'
        })
    except Exception as e:
        db.session.rollback()
        return jsonify({'status': 'error', 'message': str(e)}), 500
