from app import create_app
from extensions import db
from models.user import User
from models.customer import Customer
from models.service import Service
from passlib.hash import pbkdf2_sha256

app = create_app()

def seed_data():
    with app.app_context():
        # Clear existing data for a clean slate during dev
        db.drop_all()
        db.create_all()

        print("Seeding Users (Password: rahasia123)...")
        hashed_password = pbkdf2_sha256.hash("rahasia123")
        admin = User(username='admin', password_hash=hashed_password, role='admin')
        operator = User(username='kasir1', password_hash=hashed_password, role='operator')
        
        print("Seeding Customers...")
        cust1 = Customer(name='Budi Santoso', phone='081234567890', address='Jl. Mawar No. 1')
        cust2 = Customer(name='Siti Aminah', phone='089876543210', address='Jl. Melati No. 2')

        print("Seeding Services...")
        svc1 = Service(name='Cuci Setrika Kiloan', unit='kg', price=6000)
        svc2 = Service(name='Cuci Kering Kiloan', unit='kg', price=4000)
        svc3 = Service(name='Setrika Kiloan', unit='kg', price=4000)
        svc4 = Service(name='Cuci Jas (Satuan)', unit='pcs', price=25000)
        svc5 = Service(name='Cuci Sepatu (Satuan)', unit='pasang', price=35000)

        db.session.add_all([admin, operator, cust1, cust2, svc1, svc2, svc3, svc4, svc5])
        db.session.commit()

        print("Database seeding completed successfully!")

if __name__ == '__main__':
    seed_data()
