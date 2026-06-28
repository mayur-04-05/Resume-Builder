import re

class RegisterForm:
    def __init__(self, form_data):
        self.username = form_data.get('username', '').strip()
        self.email = form_data.get('email', '').strip()
        self.password = form_data.get('password', '')
        self.confirm_password = form_data.get('confirm_password', '')
        self.errors = []

    def validate(self):
        self.errors = []
        if not self.username:
            self.errors.append("Username is required.")
        elif len(self.username) < 3:
            self.errors.append("Username must be at least 3 characters long.")
            
        if not self.email:
            self.errors.append("Email is required.")
        elif not re.match(r"^[^@]+@[^@]+\.[^@]+$", self.email):
            self.errors.append("Invalid email address.")
            
        if not self.password:
            self.errors.append("Password is required.")
        elif len(self.password) < 6:
            self.errors.append("Password must be at least 6 characters long.")
            
        if self.password != self.confirm_password:
            self.errors.append("Passwords do not match.")
            
        return len(self.errors) == 0

class LoginForm:
    def __init__(self, form_data):
        self.email = form_data.get('email', '').strip()
        self.password = form_data.get('password', '')
        self.errors = []

    def validate(self):
        self.errors = []
        if not self.email:
            self.errors.append("Email is required.")
        elif not re.match(r"^[^@]+@[^@]+\.[^@]+$", self.email):
            self.errors.append("Invalid email format.")
            
        if not self.password:
            self.errors.append("Password is required.")
            
        return len(self.errors) == 0

class ForgotPasswordForm:
    def __init__(self, form_data):
        self.email = form_data.get('email', '').strip()
        self.new_password = form_data.get('new_password', '')
        self.confirm_password = form_data.get('confirm_password', '')
        self.errors = []

    def validate(self):
        self.errors = []
        if not self.email:
            self.errors.append("Email is required.")
        elif not re.match(r"^[^@]+@[^@]+\.[^@]+$", self.email):
            self.errors.append("Invalid email format.")
            
        if not self.new_password:
            self.errors.append("New password is required.")
        elif len(self.new_password) < 6:
            self.errors.append("New password must be at least 6 characters long.")
            
        if self.new_password != self.confirm_password:
            self.errors.append("Passwords do not match.")
            
        return len(self.errors) == 0
