from datetime import datetime
from werkzeug.security import generate_password_hash, check_password_hash
from flask_login import UserMixin
from extensions import db, login_manager

@login_manager.user_loader
def load_user(user_id):
    return User.query.get(int(user_id))

class User(db.Model, UserMixin):
    __tablename__ = 'users'
    
    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(50), unique=True, nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=False)
    password_hash = db.Column(db.String(256), nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    resumes = db.relationship('Resume', backref='owner', lazy=True, cascade="all, delete-orphan")

    def set_password(self, password):
        self.password_hash = generate_password_hash(password)

    def check_password(self, password):
        return check_password_hash(self.password_hash, password)

class Resume(db.Model):
    __tablename__ = 'resumes'
    
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    title = db.Column(db.String(100), nullable=False, default="My Resume")
    
    # Theme & Color Customization
    template = db.Column(db.String(50), default="classic")  # classic, modern, minimal, professional, creative
    primary_color = db.Column(db.String(7), default="#7a1b30")  # Maroon
    accent_color = db.Column(db.String(7), default="#333333")
    font_family = db.Column(db.String(50), default="Inter")
    line_spacing = db.Column(db.Float, default=1.2)
    margin = db.Column(db.String(10), default="15mm")
    
    # Personal Info
    full_name = db.Column(db.String(100))
    professional_title = db.Column(db.String(100))
    profile_pic = db.Column(db.String(255))
    email = db.Column(db.String(120))
    phone = db.Column(db.String(30))
    location = db.Column(db.String(100))
    website = db.Column(db.String(200))
    linkedin = db.Column(db.String(200))
    github = db.Column(db.String(200))
    portfolio = db.Column(db.String(200))
    
    # Career Summary
    summary = db.Column(db.Text)
    
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    educations = db.relationship('Education', backref='resume', lazy=True, cascade="all, delete-orphan", order_by="Education.sort_order")
    experiences = db.relationship('Experience', backref='resume', lazy=True, cascade="all, delete-orphan", order_by="Experience.sort_order")
    projects = db.relationship('Project', backref='resume', lazy=True, cascade="all, delete-orphan", order_by="Project.sort_order")
    skills = db.relationship('Skill', backref='resume', lazy=True, cascade="all, delete-orphan", order_by="Skill.sort_order")
    certificates = db.relationship('Certificate', backref='resume', lazy=True, cascade="all, delete-orphan", order_by="Certificate.sort_order")
    achievements = db.relationship('Achievement', backref='resume', lazy=True, cascade="all, delete-orphan", order_by="Achievement.sort_order")
    languages = db.relationship('Language', backref='resume', lazy=True, cascade="all, delete-orphan", order_by="Language.sort_order")
    custom_sections = db.relationship('CustomSection', backref='resume', lazy=True, cascade="all, delete-orphan", order_by="CustomSection.sort_order")

class Education(db.Model):
    __tablename__ = 'education'
    id = db.Column(db.Integer, primary_key=True)
    resume_id = db.Column(db.Integer, db.ForeignKey('resumes.id'), nullable=False)
    degree = db.Column(db.String(100))
    college = db.Column(db.String(150))
    location = db.Column(db.String(100))
    cgpa = db.Column(db.String(10))
    start_date = db.Column(db.String(50))
    end_date = db.Column(db.String(50))
    currently_pursuing = db.Column(db.Boolean, default=False)
    sort_order = db.Column(db.Integer, default=0)

class Experience(db.Model):
    __tablename__ = 'experience'
    id = db.Column(db.Integer, primary_key=True)
    resume_id = db.Column(db.Integer, db.ForeignKey('resumes.id'), nullable=False)
    company = db.Column(db.String(150))
    role = db.Column(db.String(100))
    location = db.Column(db.String(100))
    start_date = db.Column(db.String(50))
    end_date = db.Column(db.String(50))
    currently_working = db.Column(db.Boolean, default=False)
    description = db.Column(db.Text)
    achievements = db.Column(db.Text)  # Store details or key points
    certificate_link = db.Column(db.String(250))
    sort_order = db.Column(db.Integer, default=0)


class Project(db.Model):
    __tablename__ = 'projects'
    id = db.Column(db.Integer, primary_key=True)
    resume_id = db.Column(db.Integer, db.ForeignKey('resumes.id'), nullable=False)
    title = db.Column(db.String(150))
    github_link = db.Column(db.String(200))
    live_link = db.Column(db.String(200))
    description = db.Column(db.Text)
    technologies = db.Column(db.String(250))
    sort_order = db.Column(db.Integer, default=0)

class Skill(db.Model):
    __tablename__ = 'skills'
    id = db.Column(db.Integer, primary_key=True)
    resume_id = db.Column(db.Integer, db.ForeignKey('resumes.id'), nullable=False)
    category = db.Column(db.String(100))  # e.g., Programming, Databases, Cloud
    skills_list = db.Column(db.Text)      # Comma-separated skills
    sort_order = db.Column(db.Integer, default=0)

class Certificate(db.Model):
    __tablename__ = 'certificates'
    id = db.Column(db.Integer, primary_key=True)
    resume_id = db.Column(db.Integer, db.ForeignKey('resumes.id'), nullable=False)
    name = db.Column(db.String(150))
    organization = db.Column(db.String(150))
    date = db.Column(db.String(50))
    credential_link = db.Column(db.String(200))
    sort_order = db.Column(db.Integer, default=0)

class Achievement(db.Model):
    __tablename__ = 'achievements'
    id = db.Column(db.Integer, primary_key=True)
    resume_id = db.Column(db.Integer, db.ForeignKey('resumes.id'), nullable=False)
    description = db.Column(db.Text)
    sort_order = db.Column(db.Integer, default=0)

class Language(db.Model):
    __tablename__ = 'languages'
    id = db.Column(db.Integer, primary_key=True)
    resume_id = db.Column(db.Integer, db.ForeignKey('resumes.id'), nullable=False)
    name = db.Column(db.String(100))
    proficiency = db.Column(db.String(50))  # Native, Professional, etc.
    sort_order = db.Column(db.Integer, default=0)

class CustomSection(db.Model):
    __tablename__ = 'custom_sections'
    id = db.Column(db.Integer, primary_key=True)
    resume_id = db.Column(db.Integer, db.ForeignKey('resumes.id'), nullable=False)
    section_title = db.Column(db.String(100))
    content = db.Column(db.Text)
    sort_order = db.Column(db.Integer, default=0)
