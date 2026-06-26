# Script to initialize database and populate complete sample data
import os
from app import create_app
from extensions import db
from models import User, Resume, Education, Experience, Project, Skill, Certificate, Achievement, Language

def populate_sample_data():
    app = create_app()
    with app.app_context():
        # Clean existing databases (for fresh start)
        db.drop_all()
        db.create_all()
        
        # 1. Create a demo user
        demo_user = User(username="DemoUser", email="demo@example.com")
        demo_user.set_password("password123")
        db.session.add(demo_user)
        db.session.commit()
        
        print("Demo User created successfully: demo@example.com / password123")
        
        # 2. Create a fully populated resume for DemoUser
        sample_resume = Resume(
            user_id=demo_user.id,
            title="Senior Full-Stack Engineer Resume",
            template="modern",
            primary_color="#7a1b30",
            accent_color="#2d3748",
            font_family="Poppins",
            line_spacing=1.3,
            margin="15mm",
            full_name="Mayur Sharma",
            professional_title="Senior Full-Stack Software Engineer",
            email="mayur.sharma@example.com",
            phone="+1 (555) 123-4567",
            location="San Francisco, CA",
            website="https://mayursharma.dev",
            linkedin="linkedin.com/in/mayursharma",
            github="github.com/mayursharma",
            portfolio="mayursharma.dev/portfolio",
            summary="Detail-oriented and results-driven Senior Software Engineer with over 6 years of experience building high-performance web applications using Python (Flask/Django) and modern JavaScript (React/Node.js). Proven track record of architecting scalable cloud services, leading cross-functional engineering teams, and optimizing backend transaction speed by 30%."
        )
        db.session.add(sample_resume)
        db.session.commit()
        
        # 3. Add Educations
        edu1 = Education(
            resume_id=sample_resume.id,
            degree="M.S. in Computer Science",
            college="University of California, Berkeley",
            location="Berkeley, CA",
            cgpa="3.92/4.0",
            start_date="Sep 2018",
            end_date="Jun 2020",
            currently_pursuing=False,
            sort_order=0
        )
        edu2 = Education(
            resume_id=sample_resume.id,
            degree="B.Tech in Computer Science & Engineering",
            college="Indian Institute of Technology (IIT)",
            location="Delhi, India",
            cgpa="9.1/10.0",
            start_date="Aug 2014",
            end_date="May 2018",
            currently_pursuing=False,
            sort_order=1
        )
        db.session.add_all([edu1, edu2])
        
        # 4. Add Experience
        exp1 = Experience(
            resume_id=sample_resume.id,
            company="TechGiant Inc.",
            role="Senior Full-Stack Engineer",
            location="San Francisco, CA",
            start_date="Jul 2022",
            currently_working=True,
            description="Leading the developer experience team to build internal cloud management portals. Designing microservices architecture using Python Flask, RESTful APIs, and React frontend structures.",
            achievements="Architected new telemetry ingestion engine that reduced API latency by 40%.\nMentored 6 junior engineers and introduced agile CI/CD practices that cut deploy cycles in half.\nSpearheaded migration of legacy monolith to Docker/Kubernetes containerized stack.",
            certificate_link="https://drive.google.com/drive/folders/sample-certificate-link",
            sort_order=0
        )
        exp2 = Experience(
            resume_id=sample_resume.id,
            company="InnoSystems Co.",
            role="Software Engineer II",
            location="Austin, TX",
            start_date="Aug 2020",
            end_date="Jun 2022",
            currently_working=False,
            description="Developed core workflow automation engine and dashboard services. Designed relational SQL schemas, migration pipelines, and automated integration test suits.",
            achievements="Designed database replication protocol increasing data write throughput by 25%.\nImplemented real-time visual analytics dashboard using React, D3.js, and WebSocket connections.",
            sort_order=1
        )
        db.session.add_all([exp1, exp2])
        
        # 5. Add Projects
        proj1 = Project(
            resume_id=sample_resume.id,
            title="Antigravity Cloud Provisioner",
            github_link="https://github.com/mayursharma/antigravity-provisioner",
            live_link="https://provisioner.mayursharma.dev",
            technologies="Python, Flask, React, Docker, Terraform",
            description="A lightweight cloud orchestrator that provisions and boots container environments on AWS EC2 clusters using infrastructure-as-code scripts and webhooks.",
            sort_order=0
        )
        proj2 = Project(
            resume_id=sample_resume.id,
            title="Interactive Task Flow Engine",
            github_link="https://github.com/mayursharma/task-flow",
            live_link="https://taskflow.mayursharma.dev",
            technologies="React, WebSocket, Node.js, SQLite",
            description="A real-time Kanban board workspace designed with HTML5 drag and drop, collaborative edits via socket updates, and local database sync overrides.",
            sort_order=1
        )
        db.session.add_all([proj1, proj2])
        
        # 6. Add Skills
        sk1 = Skill(
            resume_id=sample_resume.id,
            category="Programming Languages",
            skills_list="Python, JavaScript, TypeScript, Go, SQL, HTML5, CSS3",
            sort_order=0
        )
        sk2 = Skill(
            resume_id=sample_resume.id,
            category="Frameworks & Databases",
            skills_list="Flask, Django, React.js, Node.js, PostgreSQL, SQLite, Redis",
            sort_order=1
        )
        sk3 = Skill(
            resume_id=sample_resume.id,
            category="Tools & Cloud Platforms",
            skills_list="AWS, Docker, Kubernetes, Git, GitHub Actions, Terraform, Linux",
            sort_order=2
        )
        db.session.add_all([sk1, sk2, sk3])
        
        # 7. Add Certificates
        cert1 = Certificate(
            resume_id=sample_resume.id,
            name="AWS Certified Solutions Architect – Associate",
            organization="Amazon Web Services (AWS)",
            date="Dec 2024",
            credential_link="https://aws.amazon.com/verification",
            sort_order=0
        )
        db.session.add(cert1)
        
        # 8. Commit All
        db.session.commit()
        print("Database seeded with high-quality sample resume successfully!")

if __name__ == '__main__':
    populate_sample_data()
