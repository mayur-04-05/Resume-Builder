import os

class Config:
    SECRET_KEY = os.environ.get('SECRET_KEY', 'dev_secret_key_resume_builder_123')
    BASE_DIR = os.path.abspath(os.path.dirname(__file__))
    
    # Check for persistent databases first (PostgreSQL)
    postgres_url = os.environ.get('POSTGRES_URL') or os.environ.get('DATABASE_URL')
    if postgres_url:
        if postgres_url.startswith("postgres://"):
            postgres_url = postgres_url.replace("postgres://", "postgresql://", 1)
        SQLALCHEMY_DATABASE_URI = postgres_url
        UPLOAD_FOLDER = '/tmp'
    # Fallback to local SQLite configurations
    elif os.environ.get('VERCEL'):
        SQLALCHEMY_DATABASE_URI = 'sqlite:////tmp/resume_builder.db'
        UPLOAD_FOLDER = '/tmp'
    else:
        SQLALCHEMY_DATABASE_URI = 'sqlite:///' + os.path.join(BASE_DIR, 'instance', 'resume_builder.db')
        UPLOAD_FOLDER = os.path.join(BASE_DIR, 'static', 'uploads')
        
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    MAX_CONTENT_LENGTH = 2 * 1024 * 1024  # 2MB max size


