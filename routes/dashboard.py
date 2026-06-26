from flask import Blueprint, render_template, redirect, url_for, flash, request
from flask_login import login_required, current_user
from extensions import db
from models import Resume, Education, Experience, Project, Skill, Certificate, Achievement, Language, CustomSection

dashboard_bp = Blueprint('dashboard', __name__)

@dashboard_bp.route('/')
@dashboard_bp.route('/dashboard')
@login_required
def index():
    resumes = Resume.query.filter_by(user_id=current_user.id).order_by(Resume.updated_at.desc()).all()
    return render_template('dashboard.html', resumes=resumes)

@dashboard_bp.route('/resume/new', methods=['POST'])
@login_required
def create_resume():
    title = request.form.get('title', 'My Resume').strip()
    if not title:
        title = "My Resume"
        
    new_resume = Resume(
        user_id=current_user.id,
        title=title,
        template="classic",
        primary_color="#7a1b30",
        accent_color="#333333",
        font_family="Inter",
        line_spacing=1.2,
        margin="15mm"
    )
    
    db.session.add(new_resume)
    db.session.commit()
    
    flash('New resume created successfully!', 'success')
    return redirect(url_for('resume.builder', resume_id=new_resume.id))

@dashboard_bp.route('/resume/<int:resume_id>/delete', methods=['POST'])
@login_required
def delete_resume(resume_id):
    resume = Resume.query.filter_by(id=resume_id, user_id=current_user.id).first_or_404()
    db.session.delete(resume)
    db.session.commit()
    flash('Resume deleted successfully.', 'success')
    return redirect(url_for('dashboard.index'))

@dashboard_bp.route('/resume/<int:resume_id>/duplicate', methods=['POST'])
@login_required
def duplicate_resume(resume_id):
    source = Resume.query.filter_by(id=resume_id, user_id=current_user.id).first_or_404()
    
    # Create copy of Resume
    duplicated = Resume(
        user_id=current_user.id,
        title=f"Copy of {source.title}",
        template=source.template,
        primary_color=source.primary_color,
        accent_color=source.accent_color,
        font_family=source.font_family,
        line_spacing=source.line_spacing,
        margin=source.margin,
        full_name=source.full_name,
        professional_title=source.professional_title,
        profile_pic=source.profile_pic,
        email=source.email,
        phone=source.phone,
        location=source.location,
        website=source.website,
        linkedin=source.linkedin,
        github=source.github,
        portfolio=source.portfolio,
        summary=source.summary
    )
    db.session.add(duplicated)
    db.session.flush() # Populate duplicated.id
    
    # Copy relations
    for item in source.educations:
        db.session.add(Education(
            resume_id=duplicated.id, degree=item.degree, college=item.college, location=item.location,
            cgpa=item.cgpa, start_date=item.start_date, end_date=item.end_date, currently_pursuing=item.currently_pursuing,
            sort_order=item.sort_order
        ))
    for item in source.experiences:
        db.session.add(Experience(
            resume_id=duplicated.id, company=item.company, role=item.role, location=item.location,
            start_date=item.start_date, end_date=item.end_date, currently_working=item.currently_working,
            description=item.description, achievements=item.achievements, sort_order=item.sort_order
        ))
    for item in source.projects:
        db.session.add(Project(
            resume_id=duplicated.id, title=item.title, github_link=item.github_link, live_link=item.live_link,
            description=item.description, technologies=item.technologies, sort_order=item.sort_order
        ))
    for item in source.skills:
        db.session.add(Skill(
            resume_id=duplicated.id, category=item.category, skills_list=item.skills_list, sort_order=item.sort_order
        ))
    for item in source.certificates:
        db.session.add(Certificate(
            resume_id=duplicated.id, name=item.name, organization=item.organization, date=item.date,
            credential_link=item.credential_link, sort_order=item.sort_order
        ))
    for item in source.achievements:
        db.session.add(Achievement(
            resume_id=duplicated.id, description=item.description, sort_order=item.sort_order
        ))
    for item in source.languages:
        db.session.add(Language(
            resume_id=duplicated.id, name=item.name, proficiency=item.proficiency, sort_order=item.sort_order
        ))
    for item in source.custom_sections:
        db.session.add(CustomSection(
            resume_id=duplicated.id, section_title=item.section_title, content=item.content, sort_order=item.sort_order
        ))
        
    db.session.commit()
    flash('Resume duplicated successfully.', 'success')
    return redirect(url_for('dashboard.index'))
