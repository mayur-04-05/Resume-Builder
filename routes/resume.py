import os
import io
from flask import Blueprint, render_template, request, jsonify, send_file, current_app, redirect, url_for, flash
from flask_login import login_required, current_user
from werkzeug.utils import secure_filename
from extensions import db
from models import Resume, Education, Experience, Project, Skill, Certificate, Achievement, Language, CustomSection

# Imports for document generation
from docx import Document
from docx.shared import Inches, Pt, RGBColor
from reportlab.lib.pagesizes import letter
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib import colors

resume_bp = Blueprint('resume', __name__)

ALLOWED_EXTENSIONS = {'png', 'jpg', 'jpeg', 'gif'}

def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

@resume_bp.route('/resume/<int:resume_id>/edit')
@login_required
def builder(resume_id):
    resume = Resume.query.filter_by(id=resume_id, user_id=current_user.id).first_or_404()
    return render_template('builder.html', resume=resume)

@resume_bp.route('/resume/<int:resume_id>/data', methods=['GET'])
@login_required
def get_resume_data(resume_id):
    resume = Resume.query.filter_by(id=resume_id, user_id=current_user.id).first_or_404()
    
    # Serialize resume data to JSON
    data = {
        "title": resume.title,
        "template": resume.template,
        "primary_color": resume.primary_color,
        "accent_color": resume.accent_color,
        "font_family": resume.font_family,
        "line_spacing": resume.line_spacing,
        "margin": resume.margin,
        "full_name": resume.full_name or "",
        "professional_title": resume.professional_title or "",
        "profile_pic": resume.profile_pic or "",
        "email": resume.email or "",
        "phone": resume.phone or "",
        "location": resume.location or "",
        "website": resume.website or "",
        "linkedin": resume.linkedin or "",
        "github": resume.github or "",
        "portfolio": resume.portfolio or "",
        "summary": resume.summary or "",
        "educations": [
            {
                "degree": ed.degree or "",
                "college": ed.college or "",
                "location": ed.location or "",
                "cgpa": ed.cgpa or "",
                "start_date": ed.start_date or "",
                "end_date": ed.end_date or "",
                "currently_pursuing": ed.currently_pursuing
            } for ed in resume.educations
        ],
        "experiences": [
            {
                "company": exp.company or "",
                "role": exp.role or "",
                "location": exp.location or "",
                "start_date": exp.start_date or "",
                "end_date": exp.end_date or "",
                "currently_working": exp.currently_working,
                "description": exp.description or "",
                "achievements": exp.achievements or "",
                "certificate_link": exp.certificate_link or ""
            } for exp in resume.experiences
        ],
        "projects": [
            {
                "title": proj.title or "",
                "github_link": proj.github_link or "",
                "live_link": proj.live_link or "",
                "description": proj.description or "",
                "technologies": proj.technologies or ""
            } for proj in resume.projects
        ],
        "skills": [
            {
                "category": sk.category or "",
                "skills_list": sk.skills_list or ""
            } for sk in resume.skills
        ],
        "certificates": [
            {
                "name": cert.name or "",
                "organization": cert.organization or "",
                "date": cert.date or "",
                "credential_link": cert.credential_link or ""
            } for cert in resume.certificates
        ],
        "achievements": [
            {
                "description": ach.description or ""
            } for ach in resume.achievements
        ],
        "languages": [
            {
                "name": lang.name or "",
                "proficiency": lang.proficiency or ""
            } for lang in resume.languages
        ],
        "custom_sections": [
            {
                "section_title": sec.section_title or "",
                "content": sec.content or ""
            } for sec in resume.custom_sections
        ]
    }
    
    return jsonify(data)

@resume_bp.route('/resume/<int:resume_id>/save', methods=['POST'])
@login_required
def save_resume(resume_id):
    resume = Resume.query.filter_by(id=resume_id, user_id=current_user.id).first_or_404()
    data = request.get_json()
    if not data:
        return jsonify({"success": False, "message": "No data provided"}), 400
        
    try:
        # Update flat attributes
        resume.title = data.get('title', resume.title)
        resume.template = data.get('template', resume.template)
        resume.primary_color = data.get('primary_color', resume.primary_color)
        resume.accent_color = data.get('accent_color', resume.accent_color)
        resume.font_family = data.get('font_family', resume.font_family)
        resume.line_spacing = float(data.get('line_spacing', resume.line_spacing))
        resume.margin = data.get('margin', resume.margin)
        
        resume.full_name = data.get('full_name')
        resume.professional_title = data.get('professional_title')
        resume.profile_pic = data.get('profile_pic')
        resume.email = data.get('email')
        resume.phone = data.get('phone')
        resume.location = data.get('location')
        resume.website = data.get('website')
        resume.linkedin = data.get('linkedin')
        resume.github = data.get('github')
        resume.portfolio = data.get('portfolio')
        resume.summary = data.get('summary')
        
        # Helper transaction style: wipe relations and insert clean records with proper sort orders
        # 1. Education
        Education.query.filter_by(resume_id=resume.id).delete()
        for idx, ed in enumerate(data.get('educations', [])):
            db.session.add(Education(
                resume_id=resume.id,
                degree=ed.get('degree'),
                college=ed.get('college'),
                location=ed.get('location'),
                cgpa=ed.get('cgpa'),
                start_date=ed.get('start_date'),
                end_date=ed.get('end_date'),
                currently_pursuing=ed.get('currently_pursuing', False),
                sort_order=idx
            ))
            
        # 2. Experience
        Experience.query.filter_by(resume_id=resume.id).delete()
        for idx, exp in enumerate(data.get('experiences', [])):
            db.session.add(Experience(
                resume_id=resume.id,
                company=exp.get('company'),
                role=exp.get('role'),
                location=exp.get('location'),
                start_date=exp.get('start_date'),
                end_date=exp.get('end_date'),
                currently_working=exp.get('currently_working', False),
                description=exp.get('description'),
                achievements=exp.get('achievements'),
                certificate_link=exp.get('certificate_link'),
                sort_order=idx
            ))
            
        # 3. Projects
        Project.query.filter_by(resume_id=resume.id).delete()
        for idx, proj in enumerate(data.get('projects', [])):
            db.session.add(Project(
                resume_id=resume.id,
                title=proj.get('title'),
                github_link=proj.get('github_link'),
                live_link=proj.get('live_link'),
                description=proj.get('description'),
                technologies=proj.get('technologies'),
                sort_order=idx
            ))
            
        # 4. Skills
        Skill.query.filter_by(resume_id=resume.id).delete()
        for idx, sk in enumerate(data.get('skills', [])):
            db.session.add(Skill(
                resume_id=resume.id,
                category=sk.get('category'),
                skills_list=sk.get('skills_list'),
                sort_order=idx
            ))
            
        # 5. Certificates
        Certificate.query.filter_by(resume_id=resume.id).delete()
        for idx, cert in enumerate(data.get('certificates', [])):
            db.session.add(Certificate(
                resume_id=resume.id,
                name=cert.get('name'),
                organization=cert.get('organization'),
                date=cert.get('date'),
                credential_link=cert.get('credential_link'),
                sort_order=idx
            ))
            
        # 6. Achievements
        Achievement.query.filter_by(resume_id=resume.id).delete()
        for idx, ach in enumerate(data.get('achievements', [])):
            db.session.add(Achievement(
                resume_id=resume.id,
                description=ach.get('description'),
                sort_order=idx
            ))
            
        # 7. Languages
        Language.query.filter_by(resume_id=resume.id).delete()
        for idx, lang in enumerate(data.get('languages', [])):
            db.session.add(Language(
                resume_id=resume.id,
                name=lang.get('name'),
                proficiency=lang.get('proficiency'),
                sort_order=idx
            ))
            
        # 8. Custom Sections
        CustomSection.query.filter_by(resume_id=resume.id).delete()
        for idx, sec in enumerate(data.get('custom_sections', [])):
            db.session.add(CustomSection(
                resume_id=resume.id,
                section_title=sec.get('section_title'),
                content=sec.get('content'),
                sort_order=idx
            ))
            
        db.session.commit()
        return jsonify({"success": True, "message": "Resume auto-saved successfully!"})
    except Exception as e:
        db.session.rollback()
        return jsonify({"success": False, "message": str(e)}), 500

@resume_bp.route('/resume/<int:resume_id>/upload-photo', methods=['POST'])
@login_required
def upload_photo(resume_id):
    resume = Resume.query.filter_by(id=resume_id, user_id=current_user.id).first_or_404()
    if 'profile_pic' not in request.files:
        return jsonify({"success": False, "message": "No file uploaded"}), 400
        
    file = request.files['profile_pic']
    if file.filename == '':
        return jsonify({"success": False, "message": "No selected file"}), 400
        
    if file and allowed_file(file.filename):
        filename = f"resume_{resume.id}_{secure_filename(file.filename)}"
        
        # Ensure uploads folder exists
        try:
            os.makedirs(current_app.config['UPLOAD_FOLDER'], exist_ok=True)
        except Exception:
            pass
        
        filepath = os.path.join(current_app.config['UPLOAD_FOLDER'], filename)
        file.save(filepath)
        
        # Save relative URL to database
        db_path = f"/uploads/{filename}"
        resume.profile_pic = db_path
        db.session.commit()
        
        return jsonify({"success": True, "url": db_path})
        
    return jsonify({"success": False, "message": "Invalid file type"}), 400

@resume_bp.route('/resume/ai-summary', methods=['POST'])
@login_required
def generate_ai_summary():
    data = request.get_json() or {}
    title = data.get('title', 'Professional')
    skills = data.get('skills', '')
    
    # Smart rule-based dynamic professional resume summary templates
    skills_list = [s.strip() for s in skills.split(',') if s.strip()]
    skills_str = ", ".join(skills_list[:4]) if skills_list else "core technologies"
    
    summaries = [
        f"Dynamic and results-driven {title} with expertise in {skills_str}. Proven track record of building high-performance solutions, optimizing workflow efficiency, and collaborating with cross-functional teams to deliver enterprise-grade applications.",
        f"Passionate {title} specializing in {skills_str}. Adept at designing modular systems, writing clean code, and solving complex architecture challenges. Seeking to leverage technical leadership and engineering skills to drive business growth.",
        f"Detail-oriented {title} with strong foundations in {skills_str}. Experienced in full software development lifecycle (SDLC) pipelines, problem-solving, and quality assurance. Dedicated to delivering clean, scalable, and maintainable software architectures."
    ]
    
    import random
    summary = random.choice(summaries)
    
    return jsonify({"summary": summary})

@resume_bp.route('/resume/ai-skills', methods=['POST'])
@login_required
def suggest_ai_skills():
    data = request.get_json() or {}
    title = data.get('title', '').lower()
    
    suggestions = {
        'frontend': ["HTML5", "CSS3", "JavaScript", "React", "Vue", "TypeScript", "Webpack", "Tailwind CSS", "Bootstrap", "Redux"],
        'backend': ["Python", "Flask", "Django", "SQL", "PostgreSQL", "MongoDB", "Node.js", "Express", "Docker", "RESTful APIs", "Redis"],
        'full stack': ["React", "Python", "Flask", "Node.js", "TypeScript", "SQL", "Docker", "AWS", "Git", "REST APIs", "CSS Grid"],
        'data science': ["Python", "Pandas", "NumPy", "Scikit-Learn", "TensorFlow", "SQL", "Machine Learning", "Jupyter", "Data Visualization", "R"],
        'cyber security': ["Network Security", "Cryptography", "Penetration Testing", "Wireshark", "Firewalls", "SIEM", "Linux", "Ethical Hacking", "OWASP"]
    }
    
    # Find matching skills based on substring
    result = suggestions.get('full stack') # default
    for key, skills in suggestions.items():
        if key in title:
            result = skills
            break
            
    return jsonify({"skills": result})

@resume_bp.route('/resume/<int:resume_id>/download/docx', methods=['GET'])
@login_required
def download_docx(resume_id):
    resume = Resume.query.filter_by(id=resume_id, user_id=current_user.id).first_or_404()
    
    doc = Document()
    
    # Configure font size and styles
    style = doc.styles['Normal']
    font = style.font
    font.name = resume.font_family if resume.font_family in ['Calibri', 'Arial', 'Times New Roman'] else 'Arial'
    font.size = Pt(11)
    
    # Header
    name_p = doc.add_paragraph()
    name_run = name_p.add_run(resume.full_name or "Resume")
    name_run.bold = True
    name_run.font.size = Pt(18)
    
    if resume.professional_title:
        title_p = doc.add_paragraph()
        title_run = title_p.add_run(resume.professional_title)
        title_run.italic = True
        title_run.font.size = Pt(13)
        
    # Contact Info
    contact_p = doc.add_paragraph()
    contacts = []
    if resume.email: contacts.append(resume.email)
    if resume.phone: contacts.append(resume.phone)
    if resume.location: contacts.append(resume.location)
    if resume.website: contacts.append(resume.website)
    if resume.linkedin: contacts.append("LinkedIn: " + resume.linkedin)
    if resume.github: contacts.append("GitHub: " + resume.github)
    
    if resume.portfolio:
        portfolio_links = [l.strip() for l in resume.portfolio.replace('\r', '\n').replace('\n', ',').replace(';', ',').split(',') if l.strip()]
        for link in portfolio_links:
            contacts.append(link)
            
    contact_p.add_run("  |  ".join(contacts))
    
    doc.add_paragraph("=" * 60)
    
    # Summary
    if resume.summary:
        doc.add_heading("Professional Summary", level=2)
        doc.add_paragraph(resume.summary)
        
    # Experience
    if resume.experiences:
        doc.add_heading("Work Experience", level=2)
        for exp in resume.experiences:
            p = doc.add_paragraph()
            role_run = p.add_run(f"{exp.role} at {exp.company}")
            role_run.bold = True
            p.add_run(f"  ({exp.start_date} - {'Present' if exp.currently_working else exp.end_date})")
            if exp.location:
                p.add_run(f" | {exp.location}")
            if exp.certificate_link:
                p.add_run(" | Certificate: ")
                link_run = p.add_run("Link")
                link_run.underline = True
                p.add_run(f" ({exp.certificate_link})")
                
            if exp.description:
                doc.add_paragraph(exp.description)
            if exp.achievements:
                for ach in exp.achievements.split('\n'):
                    if ach.strip():
                        doc.add_paragraph(ach.strip(), style='List Bullet')
                        
    # Education
    if resume.educations:
        doc.add_heading("Education", level=2)
        for ed in resume.educations:
            p = doc.add_paragraph()
            deg_run = p.add_run(f"{ed.degree}")
            deg_run.bold = True
            p.add_run(f" - {ed.college}")
            p.add_run(f"  ({ed.start_date} - {'Present' if ed.currently_pursuing else ed.end_date})")
            if ed.cgpa:
                p.add_run(f" | GPA: {ed.cgpa}")
                
    # Projects
    if resume.projects:
        doc.add_heading("Projects", level=2)
        for proj in resume.projects:
            p = doc.add_paragraph()
            t_run = p.add_run(proj.title)
            t_run.bold = True
            if proj.technologies:
                p.add_run(f" ({proj.technologies})")
            if proj.github_link:
                p.add_run(f" | Github: {proj.github_link}")
            doc.add_paragraph(proj.description)
            
    # Skills
    if resume.skills:
        doc.add_heading("Skills", level=2)
        for sk in resume.skills:
            p = doc.add_paragraph()
            p.add_run(f"{sk.category}: ").bold = True
            p.add_run(sk.skills_list)
            
    # Certificates
    if resume.certificates:
        doc.add_heading("Certifications", level=2)
        for cert in resume.certificates:
            p = doc.add_paragraph()
            c_run = p.add_run(cert.name)
            c_run.bold = True
            p.add_run(f" from {cert.organization} ({cert.date})")
            
    # Languages
    if resume.languages:
        doc.add_heading("Languages", level=2)
        lang_str = ", ".join([f"{l.name} ({l.proficiency})" for l in resume.languages])
        doc.add_paragraph(lang_str)
        
    # Custom Sections
    for sec in resume.custom_sections:
        doc.add_heading(sec.section_title, level=2)
        doc.add_paragraph(sec.content)
        
    # Save document in memory buffer and return it
    file_stream = io.BytesIO()
    doc.save(file_stream)
    file_stream.seek(0)
    
    clean_name = secure_filename(resume.full_name or "Resume").replace(" ", "_")
    return send_file(
        file_stream,
        mimetype="application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        as_attachment=True,
        download_name=f"{clean_name}.docx"
    )

@resume_bp.route('/resume/<int:resume_id>/download/pdf', methods=['GET'])
@login_required
def download_pdf(resume_id):
    resume = Resume.query.filter_by(id=resume_id, user_id=current_user.id).first_or_404()
    
    # We will build a neat PDF layout via ReportLab Flowables.
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=letter,
        rightMargin=54, leftMargin=54, topMargin=54, bottomMargin=54
    )
    
    story = []
    styles = getSampleStyleSheet()
    
    primary = colors.HexColor(resume.primary_color or "#7a1b30")
    dark_gray = colors.HexColor("#333333")
    
    # Custom styles
    title_style = ParagraphStyle(
        'DocTitle',
        parent=styles['Heading1'],
        fontName='Helvetica-Bold',
        fontSize=22,
        leading=26,
        textColor=primary
    )
    
    sub_style = ParagraphStyle(
        'DocSubtitle',
        parent=styles['Normal'],
        fontName='Helvetica-Oblique',
        fontSize=12,
        leading=16,
        textColor=dark_gray
    )
    
    contact_style = ParagraphStyle(
        'ContactStyle',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=9,
        leading=12,
        textColor=dark_gray
    )
    
    heading_style = ParagraphStyle(
        'SectionHeading',
        parent=styles['Heading2'],
        fontName='Helvetica-Bold',
        fontSize=13,
        leading=16,
        textColor=primary,
        spaceBefore=12,
        spaceAfter=4,
        keepWithNext=True
    )
    
    body_style = ParagraphStyle(
        'BodyText',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=10,
        leading=13,
        textColor=dark_gray
    )
    
    bold_body = ParagraphStyle(
        'BoldBody',
        parent=body_style,
        fontName='Helvetica-Bold'
    )
    
    # Name & Contact section
    story.append(Paragraph(resume.full_name or "Resume", title_style))
    if resume.professional_title:
        story.append(Paragraph(resume.professional_title, sub_style))
    story.append(Spacer(1, 4))
    
    contacts = []
    if resume.email: contacts.append(resume.email)
    if resume.phone: contacts.append(resume.phone)
    if resume.location: contacts.append(resume.location)
    if resume.website:
        href = resume.website if resume.website.startswith(('http://', 'https://')) else 'https://' + resume.website
        contacts.append(f'<a href="{href}"><font color="blue">Portfolio</font></a>')
    if resume.linkedin:
        href = resume.linkedin if resume.linkedin.startswith(('http://', 'https://')) else 'https://' + resume.linkedin
        contacts.append(f'<a href="{href}"><font color="blue">LinkedIn</font></a>')
    if resume.github:
        href = resume.github if resume.github.startswith(('http://', 'https://')) else 'https://' + resume.github
        contacts.append(f'<a href="{href}"><font color="blue">GitHub</font></a>')
    
    if resume.portfolio:
        portfolio_links = [l.strip() for l in resume.portfolio.replace('\r', '\n').replace('\n', ',').replace(';', ',').split(',') if l.strip()]
        for link in portfolio_links:
            href = link if link.startswith(('http://', 'https://')) else 'https://' + link
            contacts.append(f'<a href="{href}"><font color="blue">Portfolio</font></a>')
            
    story.append(Paragraph(" | ".join(contacts), contact_style))
    story.append(Spacer(1, 10))
    
    # Summary
    if resume.summary:
        story.append(Paragraph("Professional Summary", heading_style))
        story.append(Paragraph(resume.summary, body_style))
        
    # Experience
    if resume.experiences:
        story.append(Paragraph("Work Experience", heading_style))
        for exp in resume.experiences:
            time_str = f"({exp.start_date} - {'Present' if exp.currently_working else exp.end_date})"
            loc_str = f" | {exp.location}" if exp.location else ""
            link_str = f' | <a href="{exp.certificate_link}" color="{resume.primary_color or "#7a1b30"}">Link</a>' if exp.certificate_link else ""
            story.append(Paragraph(f"<b>{exp.role}</b> at {exp.company} {time_str}{loc_str}{link_str}", body_style))
            if exp.description:
                story.append(Paragraph(exp.description, body_style))
            if exp.achievements:
                for ach in exp.achievements.split('\n'):
                    if ach.strip():
                        story.append(Paragraph(f"• {ach.strip()}", body_style))
            story.append(Spacer(1, 6))
            
    # Education
    if resume.educations:
        story.append(Paragraph("Education", heading_style))
        for ed in resume.educations:
            time_str = f"({ed.start_date} - {'Present' if ed.currently_pursuing else ed.end_date})"
            gpa_str = f" | GPA: {ed.cgpa}" if ed.cgpa else ""
            story.append(Paragraph(f"<b>{ed.degree}</b> - {ed.college} {time_str}{gpa_str}", body_style))
            story.append(Spacer(1, 4))
            
    # Projects
    if resume.projects:
        story.append(Paragraph("Projects", heading_style))
        for proj in resume.projects:
            tech_str = f" (Technologies: {proj.technologies})" if proj.technologies else ""
            story.append(Paragraph(f"<b>{proj.title}</b>{tech_str}", body_style))
            if proj.description:
                story.append(Paragraph(proj.description, body_style))
            story.append(Spacer(1, 4))
            
    # Skills
    if resume.skills:
        story.append(Paragraph("Technical Skills", heading_style))
        for sk in resume.skills:
            story.append(Paragraph(f"<b>{sk.category}:</b> {sk.skills_list}", body_style))
            
    # Certificates
    if resume.certificates:
        story.append(Paragraph("Certifications", heading_style))
        for cert in resume.certificates:
            story.append(Paragraph(f"• <b>{cert.name}</b> - {cert.organization} ({cert.date})", body_style))
            
    # Languages
    if resume.languages:
        story.append(Paragraph("Languages", heading_style))
        lang_str = ", ".join([f"{l.name} ({l.proficiency})" for l in resume.languages])
        story.append(Paragraph(lang_str, body_style))
        
    # Custom Sections
    for sec in resume.custom_sections:
        story.append(Paragraph(sec.section_title, heading_style))
        story.append(Paragraph(sec.content, body_style))
        
    doc.build(story)
    buffer.seek(0)
    
    clean_name = secure_filename(resume.full_name or "Resume").replace(" ", "_")
    return send_file(
        buffer,
        mimetype="application/pdf",
        as_attachment=True,
        download_name=f"{clean_name}.pdf"
    )
