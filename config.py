import os

class Config:
    SECRET_KEY = os.environ.get('SECRET_KEY') or 'super-secret-laundry-key'
    
    # Use SQLite for development, can be changed to PostgreSQL/MySQL later
    basedir = os.path.abspath(os.path.dirname(__file__))
    SQLALCHEMY_DATABASE_URI = os.environ.get('DATABASE_URL') or \
        'sqlite:///' + os.path.join(basedir, 'laundry.db')
    SQLALCHEMY_TRACK_MODIFICATIONS = False
