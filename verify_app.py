# Testing script to verify application integrity
import os
import sys

def verify_all():
    print("=========================================")
    print("    RUNNING INTEGRITY SELF-CHECKS        ")
    print("=========================================")
    
    try:
        # Check packages import
        print("Checking imports...")
        import flask
        import flask_sqlalchemy
        import flask_login
        import docx
        import reportlab
        print("[OK] All required imports resolved successfully.")
    except ImportError as e:
        print(f"[FAIL] Missing dependency: {str(e)}")
        sys.exit(1)
        
    try:
        # Check files existence
        files_to_check = [
            "app.py",
            "config.py",
            "extensions.py",
            "models.py",
            "routes/auth.py",
            "routes/dashboard.py",
            "routes/resume.py",
            "templates/base.html",
            "templates/dashboard.html",
            "templates/builder.html",
            "static/css/styles.css",
            "static/css/builder.css",
            "static/js/builder.js"
        ]
        print("\nChecking file layout structures...")
        for filename in files_to_check:
            if os.path.exists(filename):
                print(f"  [FOUND] {filename}")
            else:
                print(f"  [MISSING] {filename}")
                sys.exit(1)
        print("[OK] All project files are present.")
    except Exception as e:
        print(f"[FAIL] Directory traverse error: {str(e)}")
        sys.exit(1)
        
    try:
        # Test Flask Application context creation & db query test
        print("\nTesting Flask context initialization...")
        from app import create_app
        from extensions import db
        from models import User
        
        app = create_app()
        with app.app_context():
            # Test simple SQL queries
            users_count = db.session.query(User).count()
            print(f"  [DB] Active registered users: {users_count}")
        print("[OK] Flask application factory and Database connection verified.")
    except Exception as e:
        print(f"[FAIL] Flask runtime error: {str(e)}")
        sys.exit(1)
        
    print("\n=========================================")
    print("    INTEGRITY CHECKS COMPLETED (PASSED)  ")
    print("=========================================")

if __name__ == '__main__':
    verify_all()
