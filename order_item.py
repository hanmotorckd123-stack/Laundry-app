from extensions import db

class OrderItem(db.Model):
    __tablename__ = 'order_items'

    id = db.Column(db.Integer, primary_key=True)
    order_id = db.Column(db.Integer, db.ForeignKey('orders.id'), nullable=False)
    service_id = db.Column(db.Integer, db.ForeignKey('services.id'), nullable=False)
    
    quantity = db.Column(db.Float, nullable=False, default=1.0)
    subtotal = db.Column(db.Float, nullable=False, default=0.0)

    # Relationships
    order = db.relationship('Order', back_populates='items')
    service = db.relationship('Service', back_populates='order_items')

    def __repr__(self):
        return f'<OrderItem Order:{self.order_id} Service:{self.service_id}>'
