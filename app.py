import os
from flask import Flask, jsonify, send_from_directory
from flask_cors import CORS
from config import Config
from extensions import db, migrate

def create_app():
    # Arahkan folder statis Flask ke folder 'frontend'
    frontend_folder = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', 'frontend'))
    app = Flask(__name__, static_folder=frontend_folder, static_url_path='')
    app.config.from_object(Config)
    
    # Initialize extensions
    db.init_app(app)
    migrate.init_app(app, db)
    
    # Import models to ensure they are registered with SQLAlchemy
    import models
    
    # Enable CORS for frontend integration
    CORS(app)

    @app.route('/')
    def index():
        # Mengembalikan file index.html dari folder frontend
        return app.send_static_file('index.html')

    @app.route('/api/health')
    def health_check():
        return jsonify({
            "status": "success",
            "message": "Laundry System API is running!"
        })

    # Register blueprints (routes)
    from routes.customer import customer_bp
    from routes.service import service_bp
    from routes.order import order_bp
    from routes.auth import auth_bp
    from routes.shift import shift_bp
    from routes.expense import expense_bp
    
    app.register_blueprint(customer_bp, url_prefix='/api/customers')
    app.register_blueprint(service_bp, url_prefix='/api/services')
    app.register_blueprint(order_bp, url_prefix='/api/orders')
    app.register_blueprint(auth_bp, url_prefix='/api/auth')
    app.register_blueprint(shift_bp, url_prefix='/api/shifts')
    app.register_blueprint(expense_bp, url_prefix='/api/expenses')

    return app

if __name__ == '__main__':
    app = create_app()
    app.run(debug=True, port=5000)
