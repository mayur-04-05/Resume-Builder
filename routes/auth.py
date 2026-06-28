from flask import Blueprint, render_template, redirect, url_for, flash, request
from flask_login import login_user, logout_user, login_required, current_user
from extensions import db
from models import User
from forms import RegisterForm, LoginForm, ForgotPasswordForm

auth_bp = Blueprint('auth', __name__)

@auth_bp.route('/register', methods=['GET', 'POST'])
def register():
    if current_user.is_authenticated:
        return redirect(url_for('dashboard.index'))
    
    if request.method == 'POST':
        form = RegisterForm(request.form)
        if not form.validate():
            for error in form.errors:
                flash(error, 'danger')
            return redirect(url_for('auth.register'))
            
        # Check if username or email already exists
        existing_user = User.query.filter((User.username == form.username) | (User.email == form.email)).first()
        if existing_user:
            flash('Username or Email already registered.', 'danger')
            return redirect(url_for('auth.register'))
            
        # Create new user
        new_user = User(username=form.username, email=form.email)
        new_user.set_password(form.password)
        
        db.session.add(new_user)
        db.session.commit()
        
        flash('Registration successful! Please log in.', 'success')
        return redirect(url_for('auth.login'))
        
    return render_template('auth/register.html')

@auth_bp.route('/login', methods=['GET', 'POST'])
def login():
    if current_user.is_authenticated:
        return redirect(url_for('dashboard.index'))
        
    if request.method == 'POST':
        form = LoginForm(request.form)
        if not form.validate():
            for error in form.errors:
                flash(error, 'danger')
            return redirect(url_for('auth.login'))
        
        user = User.query.filter_by(email=form.email).first()
        if user and user.check_password(form.password):
            login_user(user, remember=True)
            flash('Logged in successfully!', 'success')
            return redirect(url_for('dashboard.index'))
        else:
            flash('Invalid email or password.', 'danger')
            return redirect(url_for('auth.login'))
            
    return render_template('auth/login.html')

@auth_bp.route('/forgot-password', methods=['GET', 'POST'])
def forgot_password():
    if request.method == 'POST':
        form = ForgotPasswordForm(request.form)
        if not form.validate():
            for error in form.errors:
                flash(error, 'danger')
            return redirect(url_for('auth.forgot_password'))
            
        user = User.query.filter_by(email=form.email).first()
        if user:
            user.set_password(form.new_password)
            db.session.commit()
            flash('Password reset successful! You can now log in.', 'success')
            return redirect(url_for('auth.login'))
        else:
            flash('No user found with that email address.', 'danger')
            return redirect(url_for('auth.forgot_password'))
            
    return render_template('auth/forgot_password.html')

@auth_bp.route('/logout')
@login_required
def logout():
    logout_user()
    flash('Logged out successfully.', 'info')
    return redirect(url_for('auth.login'))

