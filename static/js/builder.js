// Core JavaScript State and Controller for Resume Builder

let resumeData = {
    title: "My Resume",
    template: "classic",
    primary_color: "#7a1b30",
    accent_color: "#333333",
    font_family: "Inter",
    line_spacing: 1.2,
    margin: "15mm",
    full_name: "",
    professional_title: "",
    profile_pic: "",
    email: "",
    phone: "",
    location: "",
    website: "",
    linkedin: "",
    github: "",
    portfolio: "",
    summary: "",
    educations: [],
    experiences: [],
    projects: [],
    skills: [],
    certificates: [],
    achievements: [],
    languages: [],
    custom_sections: []
};

// Undo / Redo history stacks
let historyStack = [];
let historyPointer = -1;
let isApplyingHistory = false;

// Zoom preview scale
let zoomScale = 1.0;

document.addEventListener("DOMContentLoaded", () => {
    const resumeId = document.getElementById("resumeId").value;
    
    // Load resume data
    fetch(`/resume/${resumeId}/data`)
        .then(response => response.json())
        .then(data => {
            resumeData = { ...resumeData, ...data };
            
            // Set styles based on load
            document.getElementById("templateSelector").value = resumeData.template;
            
            initFormBindings();
            renderAllDynamicLists();
            pushHistoryState();
            updatePreview();
            calculateCompleteness();
        })
        .catch(err => console.error("Error loading resume details:", err));
        
    setupAutosave();
    setupEventListeners();
});

// Setup global event listeners
function setupEventListeners() {
    const resumeId = document.getElementById("resumeId").value;
    
    // Manual Save
    document.getElementById("btnSaveNow").addEventListener("click", () => {
        saveResumeData(true);
    });
    
    // Auto-save selector binds
    document.getElementById("templateSelector").addEventListener("change", (e) => {
        resumeData.template = e.target.value;
        pushHistoryState();
        updatePreview();
    });
    
    // Undo / Redo buttons
    document.getElementById("btnUndo").addEventListener("click", handleUndo);
    document.getElementById("btnRedo").addEventListener("click", handleRedo);
    
    // Zoom Canvas controls
    document.getElementById("btnScaleUp").addEventListener("click", () => {
        if (zoomScale < 1.5) {
            zoomScale += 0.1;
            applyZoom();
        }
    });
    document.getElementById("btnScaleDown").addEventListener("click", () => {
        if (zoomScale > 0.5) {
            zoomScale -= 0.1;
            applyZoom();
        }
    });
    
    // Dark Mode Toggle
    document.getElementById("btnDarkModeToggle").addEventListener("click", () => {
        document.body.classList.toggle("dark-mode-active");
    });
    
    // Image Upload
    const fileInput = document.getElementById("profilePicInput");
    const uploadBtn = document.getElementById("btnUploadTrigger");
    
    uploadBtn.addEventListener("click", () => fileInput.click());
    
    fileInput.addEventListener("change", () => {
        if (fileInput.files.length === 0) return;
        
        const formData = new FormData();
        formData.append("profile_pic", fileInput.files[0]);
        
        fetch(`/resume/${resumeId}/upload-photo`, {
            method: "POST",
            body: formData
        })
        .then(res => res.json())
        .then(resData => {
            if (resData.success) {
                resumeData.profile_pic = resData.url;
                document.getElementById("avatarPreviewContainer").style.backgroundImage = `url('${resData.url}')`;
                pushHistoryState();
                updatePreview();
            } else {
                alert(resData.message || "Failed to upload file");
            }
        })
        .catch(err => console.error("Error uploading picture:", err));
    });
    
    // AI Summary
    document.getElementById("btnAISummary").addEventListener("click", () => {
        const title = resumeData.professional_title || "Software Engineer";
        const skills = resumeData.skills.map(s => s.skills_list).join(", ");
        
        fetch("/resume/ai-summary", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ title, skills })
        })
        .then(res => res.json())
        .then(data => {
            if (data.summary) {
                document.getElementById("fieldSummary").value = data.summary;
                resumeData.summary = data.summary;
                pushHistoryState();
                updatePreview();
            }
        });
    });
    
    // AI Skills
    document.getElementById("btnAISkills").addEventListener("click", () => {
        const title = resumeData.professional_title || "Frontend Developer";
        
        fetch("/resume/ai-skills", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ title })
        })
        .then(res => res.json())
        .then(data => {
            if (data.skills && data.skills.length > 0) {
                resumeData.skills.push({
                    category: "Suggested Skills",
                    skills_list: data.skills.join(", ")
                });
                renderSkillsList();
                pushHistoryState();
                updatePreview();
            }
        });
    });
    
    // Pixel Perfect PDF Exporter
    document.getElementById("btnDownloadPDF").addEventListener("click", () => {
        const element = document.getElementById("resumeCanvas");
        const opt = {
            margin:       0,
            filename:     `${resumeData.full_name || 'Resume'}.pdf`,
            image:        { type: 'jpeg', quality: 0.98 },
            html2canvas:  { scale: 2, useCORS: true },
            jsPDF:        { unit: 'mm', format: 'a4', orientation: 'portrait' }
        };
        html2pdf().from(element).set(opt).save();
    });
    
    // ATS Keyword match
    document.getElementById("btnAnalyzeJob").addEventListener("click", runATSKeywordChecker);
    
    // Binds for dynamic lists add triggers
    document.getElementById("btnAddEducation").addEventListener("click", () => {
        resumeData.educations.push({ degree: "", college: "", location: "", cgpa: "", start_date: "", end_date: "", currently_pursuing: false });
        renderEducationForms();
        pushHistoryState();
        updatePreview();
    });
    
    document.getElementById("btnAddExperience").addEventListener("click", () => {
        resumeData.experiences.push({ company: "", role: "", location: "", start_date: "", end_date: "", currently_working: false, description: "", achievements: "" });
        renderExperienceForms();
        pushHistoryState();
        updatePreview();
    });
    
    document.getElementById("btnAddProject").addEventListener("click", () => {
        resumeData.projects.push({ title: "", github_link: "", live_link: "", description: "", technologies: "" });
        renderProjectForms();
        pushHistoryState();
        updatePreview();
    });
    
    document.getElementById("btnAddSkillGroup").addEventListener("click", () => {
        resumeData.skills.push({ category: "", skills_list: "" });
        renderSkillsList();
        pushHistoryState();
        updatePreview();
    });
    
    document.getElementById("btnAddCertificate").addEventListener("click", () => {
        resumeData.certificates.push({ name: "", organization: "", date: "", credential_link: "" });
        renderCertificateList();
        pushHistoryState();
        updatePreview();
    });
    
    document.getElementById("btnAddAchievement").addEventListener("click", () => {
        resumeData.achievements.push({ description: "" });
        renderAchievementList();
        pushHistoryState();
        updatePreview();
    });
    
    document.getElementById("btnAddLanguage").addEventListener("click", () => {
        resumeData.languages.push({ name: "", proficiency: "" });
        renderLanguageList();
        pushHistoryState();
        updatePreview();
    });
    
    document.getElementById("btnAddCustomSection").addEventListener("click", () => {
        resumeData.custom_sections.push({ section_title: "", content: "" });
        renderCustomSectionList();
        pushHistoryState();
        updatePreview();
    });
}

// Map inputs to data properties
function initFormBindings() {
    document.querySelectorAll(".state-bind").forEach(element => {
        const key = element.getAttribute("data-key");
        
        // Initial setup
        if (resumeData[key] !== undefined) {
            if (element.type === "checkbox") {
                element.checked = resumeData[key];
            } else {
                element.value = resumeData[key];
            }
        }
        
        // Listeners for updates
        element.addEventListener("input", (e) => {
            const val = e.target.type === "checkbox" ? e.target.checked : e.target.value;
            resumeData[key] = val;
            
            if (key === "line_spacing") {
                document.getElementById("lineSpacingVal").innerText = val;
            }
            
            updatePreview();
            calculateCompleteness();
        });
        
        element.addEventListener("change", () => {
            pushHistoryState();
        });
    });
    
    if (resumeData.profile_pic) {
        document.getElementById("avatarPreviewContainer").style.backgroundImage = `url('${resumeData.profile_pic}')`;
    }
}

// Re-scale preview page
function applyZoom() {
    const canvas = document.getElementById("resumeCanvas");
    canvas.style.transform = `scale(${zoomScale})`;
    document.getElementById("scalePercent").innerText = `${Math.round(zoomScale * 100)}%`;
}

// History Handling (Undo / Redo)
function pushHistoryState() {
    if (isApplyingHistory) return;
    
    // Clear future history states if we were in the middle of undoing
    historyStack = historyStack.slice(0, historyPointer + 1);
    
    historyStack.push(JSON.stringify(resumeData));
    historyPointer = historyStack.length - 1;
    
    if (historyStack.length > 50) {
        historyStack.shift();
        historyPointer--;
    }
}

function handleUndo() {
    if (historyPointer > 0) {
        isApplyingHistory = true;
        historyPointer--;
        applyState(historyStack[historyPointer]);
    }
}

function handleRedo() {
    if (historyPointer < historyStack.length - 1) {
        isApplyingHistory = true;
        historyPointer++;
        applyState(historyStack[historyPointer]);
    }
}

function applyState(stateJson) {
    resumeData = JSON.parse(stateJson);
    initFormBindings();
    renderAllDynamicLists();
    updatePreview();
    calculateCompleteness();
    isApplyingHistory = false;
}

// Render dynamic form groups for Education, Experience, Projects, etc.
function renderAllDynamicLists() {
    renderEducationForms();
    renderExperienceForms();
    renderProjectForms();
    renderSkillsList();
    renderCertificateList();
    renderAchievementList();
    renderLanguageList();
    renderCustomSectionList();
}

// Education form items template builder
function renderEducationForms() {
    const list = document.getElementById("educationList");
    list.innerHTML = "";
    
    resumeData.educations.forEach((item, idx) => {
        const entry = document.createElement("div");
        entry.className = "drag-item";
        entry.innerHTML = `
            <div class="d-flex align-items-center justify-content-between mb-2">
                <span class="small fw-bold text-muted"><i class="fa-solid fa-grip-vertical drag-handle me-2"></i>Education #${idx + 1}</span>
                <div class="btn-group btn-group-xs">
                    <button class="btn btn-sm btn-outline-secondary py-0" onclick="moveItem('educations', ${idx}, -1)" ${idx === 0 ? 'disabled' : ''}><i class="fa-solid fa-arrow-up"></i></button>
                    <button class="btn btn-sm btn-outline-secondary py-0" onclick="moveItem('educations', ${idx}, 1)" ${idx === resumeData.educations.length - 1 ? 'disabled' : ''}><i class="fa-solid fa-arrow-down"></i></button>
                    <button class="btn btn-sm btn-danger py-0" onclick="removeItem('educations', ${idx})"><i class="fa-solid fa-trash"></i></button>
                </div>
            </div>
            <div class="row g-1">
                <div class="col-md-6 mb-1">
                    <input type="text" class="form-control form-control-sm" placeholder="Degree (e.g. B.S. CS)" value="${item.degree}" oninput="updateItemField('educations', ${idx}, 'degree', this.value)">
                </div>
                <div class="col-md-6 mb-1">
                    <input type="text" class="form-control form-control-sm" placeholder="College / University" value="${item.college}" oninput="updateItemField('educations', ${idx}, 'college', this.value)">
                </div>
                <div class="col-md-6 mb-1">
                    <input type="text" class="form-control form-control-sm" placeholder="Location" value="${item.location}" oninput="updateItemField('educations', ${idx}, 'location', this.value)">
                </div>
                <div class="col-md-6 mb-1">
                    <input type="text" class="form-control form-control-sm" placeholder="CGPA / GPA" value="${item.cgpa}" oninput="updateItemField('educations', ${idx}, 'cgpa', this.value)">
                </div>
                <div class="col-md-6 mb-1">
                    <input type="text" class="form-control form-control-sm" placeholder="Start Date" value="${item.start_date}" oninput="updateItemField('educations', ${idx}, 'start_date', this.value)">
                </div>
                <div class="col-md-6 mb-1">
                    <input type="text" class="form-control form-control-sm" placeholder="End Date" value="${item.end_date}" oninput="updateItemField('educations', ${idx}, 'end_date', this.value)" ${item.currently_pursuing ? 'disabled' : ''}>
                </div>
                <div class="col-12 mb-1">
                    <div class="form-check">
                        <input class="form-check-input" type="checkbox" id="edu_pursuing_${idx}" ${item.currently_pursuing ? 'checked' : ''} onchange="updateItemField('educations', ${idx}, 'currently_pursuing', this.checked); renderEducationForms();">
                        <label class="form-check-label small" for="edu_pursuing_${idx}">Currently Pursuing</label>
                    </div>
                </div>
            </div>
        `;
        list.appendChild(entry);
    });
}

function renderExperienceForms() {
    const list = document.getElementById("experienceList");
    list.innerHTML = "";
    
    resumeData.experiences.forEach((item, idx) => {
        const entry = document.createElement("div");
        entry.className = "drag-item";
        entry.innerHTML = `
            <div class="d-flex align-items-center justify-content-between mb-2">
                <span class="small fw-bold text-muted"><i class="fa-solid fa-grip-vertical drag-handle me-2"></i>Experience #${idx + 1}</span>
                <div class="btn-group btn-group-xs">
                    <button class="btn btn-sm btn-outline-secondary py-0" onclick="moveItem('experiences', ${idx}, -1)" ${idx === 0 ? 'disabled' : ''}><i class="fa-solid fa-arrow-up"></i></button>
                    <button class="btn btn-sm btn-outline-secondary py-0" onclick="moveItem('experiences', ${idx}, 1)" ${idx === resumeData.experiences.length - 1 ? 'disabled' : ''}><i class="fa-solid fa-arrow-down"></i></button>
                    <button class="btn btn-sm btn-danger py-0" onclick="removeItem('experiences', ${idx})"><i class="fa-solid fa-trash"></i></button>
                </div>
            </div>
            <div class="row g-1">
                <div class="col-md-6 mb-1">
                    <input type="text" class="form-control form-control-sm" placeholder="Company Name" value="${item.company}" oninput="updateItemField('experiences', ${idx}, 'company', this.value)">
                </div>
                <div class="col-md-6 mb-1">
                    <input type="text" class="form-control form-control-sm" placeholder="Role (e.g. Developer)" value="${item.role}" oninput="updateItemField('experiences', ${idx}, 'role', this.value)">
                </div>
                <div class="col-md-6 mb-1">
                    <input type="text" class="form-control form-control-sm" placeholder="Location" value="${item.location}" oninput="updateItemField('experiences', ${idx}, 'location', this.value)">
                </div>
                <div class="col-md-6 mb-1">
                    <input type="text" class="form-control form-control-sm" placeholder="Start Date" value="${item.start_date}" oninput="updateItemField('experiences', ${idx}, 'start_date', this.value)">
                </div>
                <div class="col-md-6 mb-1">
                    <input type="text" class="form-control form-control-sm" placeholder="End Date" value="${item.end_date}" oninput="updateItemField('experiences', ${idx}, 'end_date', this.value)" ${item.currently_working ? 'disabled' : ''}>
                </div>
                <div class="col-12 mb-1">
                    <div class="form-check">
                        <input class="form-check-input" type="checkbox" id="exp_working_${idx}" ${item.currently_working ? 'checked' : ''} onchange="updateItemField('experiences', ${idx}, 'currently_working', this.checked); renderExperienceForms();">
                        <label class="form-check-label small" for="exp_working_${idx}">Currently Working Here</label>
                    </div>
                </div>
                <div class="col-12 mb-1">
                    <textarea class="form-control form-control-sm" placeholder="Description/Tasks..." rows="2" oninput="updateItemField('experiences', ${idx}, 'description', this.value)">${item.description}</textarea>
                </div>
                <div class="col-12 mb-1">
                    <textarea class="form-control form-control-sm" placeholder="Achievements (One bullet point per line)" rows="2" oninput="updateItemField('experiences', ${idx}, 'achievements', this.value)">${item.achievements}</textarea>
                </div>
                <div class="col-12 mb-1">
                    <input type="url" class="form-control form-control-sm" placeholder="Certificate Link (Google Drive, etc.)" value="${item.certificate_link || ''}" oninput="updateItemField('experiences', ${idx}, 'certificate_link', this.value)">
                </div>
            </div>
        `;
        list.appendChild(entry);
    });
}

function renderProjectForms() {
    const list = document.getElementById("projectList");
    list.innerHTML = "";
    
    resumeData.projects.forEach((item, idx) => {
        const entry = document.createElement("div");
        entry.className = "drag-item";
        entry.innerHTML = `
            <div class="d-flex align-items-center justify-content-between mb-2">
                <span class="small fw-bold text-muted"><i class="fa-solid fa-grip-vertical drag-handle me-2"></i>Project #${idx + 1}</span>
                <div class="btn-group btn-group-xs">
                    <button class="btn btn-sm btn-outline-secondary py-0" onclick="moveItem('projects', ${idx}, -1)" ${idx === 0 ? 'disabled' : ''}><i class="fa-solid fa-arrow-up"></i></button>
                    <button class="btn btn-sm btn-outline-secondary py-0" onclick="moveItem('projects', ${idx}, 1)" ${idx === resumeData.projects.length - 1 ? 'disabled' : ''}><i class="fa-solid fa-arrow-down"></i></button>
                    <button class="btn btn-sm btn-danger py-0" onclick="removeItem('projects', ${idx})"><i class="fa-solid fa-trash"></i></button>
                </div>
            </div>
            <div class="row g-1">
                <div class="col-md-12 mb-1">
                    <input type="text" class="form-control form-control-sm" placeholder="Project Title" value="${item.title}" oninput="updateItemField('projects', ${idx}, 'title', this.value)">
                </div>
                <div class="col-md-6 mb-1">
                    <input type="url" class="form-control form-control-sm" placeholder="Github URL" value="${item.github_link}" oninput="updateItemField('projects', ${idx}, 'github_link', this.value)">
                </div>
                <div class="col-md-6 mb-1">
                    <input type="url" class="form-control form-control-sm" placeholder="Live Link" value="${item.live_link}" oninput="updateItemField('projects', ${idx}, 'live_link', this.value)">
                </div>
                <div class="col-md-12 mb-1">
                    <input type="text" class="form-control form-control-sm" placeholder="Technologies Used (e.g. Flask, React)" value="${item.technologies}" oninput="updateItemField('projects', ${idx}, 'technologies', this.value)">
                </div>
                <div class="col-md-12 mb-1">
                    <textarea class="form-control form-control-sm" placeholder="Short description..." rows="2" oninput="updateItemField('projects', ${idx}, 'description', this.value)">${item.description}</textarea>
                </div>
            </div>
        `;
        list.appendChild(entry);
    });
}

function renderSkillsList() {
    const list = document.getElementById("skillsList");
    list.innerHTML = "";
    
    resumeData.skills.forEach((item, idx) => {
        const entry = document.createElement("div");
        entry.className = "drag-item";
        entry.innerHTML = `
            <div class="d-flex align-items-center justify-content-between mb-2">
                <span class="small fw-bold text-muted"><i class="fa-solid fa-grip-vertical drag-handle me-2"></i>Skill Group #${idx + 1}</span>
                <div class="btn-group btn-group-xs">
                    <button class="btn btn-sm btn-outline-secondary py-0" onclick="moveItem('skills', ${idx}, -1)" ${idx === 0 ? 'disabled' : ''}><i class="fa-solid fa-arrow-up"></i></button>
                    <button class="btn btn-sm btn-outline-secondary py-0" onclick="moveItem('skills', ${idx}, 1)" ${idx === resumeData.skills.length - 1 ? 'disabled' : ''}><i class="fa-solid fa-arrow-down"></i></button>
                    <button class="btn btn-sm btn-danger py-0" onclick="removeItem('skills', ${idx})"><i class="fa-solid fa-trash"></i></button>
                </div>
            </div>
            <div class="row g-1">
                <div class="col-md-12 mb-1">
                    <input type="text" class="form-control form-control-sm" placeholder="Category (e.g. Programming)" value="${item.category}" oninput="updateItemField('skills', ${idx}, 'category', this.value)">
                </div>
                <div class="col-md-12 mb-1">
                    <input type="text" class="form-control form-control-sm" placeholder="Skills (comma separated)" value="${item.skills_list}" oninput="updateItemField('skills', ${idx}, 'skills_list', this.value)">
                </div>
            </div>
        `;
        list.appendChild(entry);
    });
}

function renderCertificateList() {
    const list = document.getElementById("certificateList");
    list.innerHTML = "";
    
    resumeData.certificates.forEach((item, idx) => {
        const entry = document.createElement("div");
        entry.className = "drag-item";
        entry.innerHTML = `
            <div class="d-flex align-items-center justify-content-between mb-2">
                <span class="small fw-bold text-muted"><i class="fa-solid fa-grip-vertical drag-handle me-2"></i>Certificate #${idx + 1}</span>
                <div class="btn-group btn-group-xs">
                    <button class="btn btn-sm btn-outline-secondary py-0" onclick="moveItem('certificates', ${idx}, -1)" ${idx === 0 ? 'disabled' : ''}><i class="fa-solid fa-arrow-up"></i></button>
                    <button class="btn btn-sm btn-outline-secondary py-0" onclick="moveItem('certificates', ${idx}, 1)" ${idx === resumeData.certificates.length - 1 ? 'disabled' : ''}><i class="fa-solid fa-arrow-down"></i></button>
                    <button class="btn btn-sm btn-danger py-0" onclick="removeItem('certificates', ${idx})"><i class="fa-solid fa-trash"></i></button>
                </div>
            </div>
            <div class="row g-1">
                <div class="col-md-6 mb-1">
                    <input type="text" class="form-control form-control-sm" placeholder="Certificate Name" value="${item.name}" oninput="updateItemField('certificates', ${idx}, 'name', this.value)">
                </div>
                <div class="col-md-6 mb-1">
                    <input type="text" class="form-control form-control-sm" placeholder="Organization" value="${item.organization}" oninput="updateItemField('certificates', ${idx}, 'organization', this.value)">
                </div>
                <div class="col-md-6 mb-1">
                    <input type="text" class="form-control form-control-sm" placeholder="Date" value="${item.date}" oninput="updateItemField('certificates', ${idx}, 'date', this.value)">
                </div>
                <div class="col-md-6 mb-1">
                    <input type="url" class="form-control form-control-sm" placeholder="Credential Link" value="${item.credential_link}" oninput="updateItemField('certificates', ${idx}, 'credential_link', this.value)">
                </div>
            </div>
        `;
        list.appendChild(entry);
    });
}

function renderAchievementList() {
    const list = document.getElementById("achievementList");
    list.innerHTML = "";
    
    resumeData.achievements.forEach((item, idx) => {
        const entry = document.createElement("div");
        entry.className = "drag-item";
        entry.innerHTML = `
            <div class="d-flex align-items-center justify-content-between mb-2">
                <span class="small fw-bold text-muted"><i class="fa-solid fa-grip-vertical drag-handle me-2"></i>Achievement #${idx + 1}</span>
                <div class="btn-group btn-group-xs">
                    <button class="btn btn-sm btn-outline-secondary py-0" onclick="moveItem('achievements', ${idx}, -1)" ${idx === 0 ? 'disabled' : ''}><i class="fa-solid fa-arrow-up"></i></button>
                    <button class="btn btn-sm btn-outline-secondary py-0" onclick="moveItem('achievements', ${idx}, 1)" ${idx === resumeData.achievements.length - 1 ? 'disabled' : ''}><i class="fa-solid fa-arrow-down"></i></button>
                    <button class="btn btn-sm btn-danger py-0" onclick="removeItem('achievements', ${idx})"><i class="fa-solid fa-trash"></i></button>
                </div>
            </div>
            <input type="text" class="form-control form-control-sm" placeholder="Describe achievement..." value="${item.description}" oninput="updateItemField('achievements', ${idx}, 'description', this.value)">
        `;
        list.appendChild(entry);
    });
}

function renderLanguageList() {
    const list = document.getElementById("languageList");
    list.innerHTML = "";
    
    resumeData.languages.forEach((item, idx) => {
        const entry = document.createElement("div");
        entry.className = "drag-item";
        entry.innerHTML = `
            <div class="d-flex align-items-center justify-content-between mb-2">
                <span class="small fw-bold text-muted"><i class="fa-solid fa-grip-vertical drag-handle me-2"></i>Language #${idx + 1}</span>
                <div class="btn-group btn-group-xs">
                    <button class="btn btn-sm btn-outline-secondary py-0" onclick="moveItem('languages', ${idx}, -1)" ${idx === 0 ? 'disabled' : ''}><i class="fa-solid fa-arrow-up"></i></button>
                    <button class="btn btn-sm btn-outline-secondary py-0" onclick="moveItem('languages', ${idx}, 1)" ${idx === resumeData.languages.length - 1 ? 'disabled' : ''}><i class="fa-solid fa-arrow-down"></i></button>
                    <button class="btn btn-sm btn-danger py-0" onclick="removeItem('languages', ${idx})"><i class="fa-solid fa-trash"></i></button>
                </div>
            </div>
            <div class="row g-1">
                <div class="col-md-6 mb-1">
                    <input type="text" class="form-control form-control-sm" placeholder="e.g. English" value="${item.name}" oninput="updateItemField('languages', ${idx}, 'name', this.value)">
                </div>
                <div class="col-md-6 mb-1">
                    <input type="text" class="form-control form-control-sm" placeholder="e.g. Native / Conversational" value="${item.proficiency}" oninput="updateItemField('languages', ${idx}, 'proficiency', this.value)">
                </div>
            </div>
        `;
        list.appendChild(entry);
    });
}

function renderCustomSectionList() {
    const list = document.getElementById("customSectionList");
    list.innerHTML = "";
    
    resumeData.custom_sections.forEach((item, idx) => {
        const entry = document.createElement("div");
        entry.className = "drag-item";
        entry.innerHTML = `
            <div class="d-flex align-items-center justify-content-between mb-2">
                <span class="small fw-bold text-muted"><i class="fa-solid fa-grip-vertical drag-handle me-2"></i>Custom Section #${idx + 1}</span>
                <div class="btn-group btn-group-xs">
                    <button class="btn btn-sm btn-outline-secondary py-0" onclick="moveItem('custom_sections', ${idx}, -1)" ${idx === 0 ? 'disabled' : ''}><i class="fa-solid fa-arrow-up"></i></button>
                    <button class="btn btn-sm btn-outline-secondary py-0" onclick="moveItem('custom_sections', ${idx}, 1)" ${idx === resumeData.custom_sections.length - 1 ? 'disabled' : ''}><i class="fa-solid fa-arrow-down"></i></button>
                    <button class="btn btn-sm btn-danger py-0" onclick="removeItem('custom_sections', ${idx})"><i class="fa-solid fa-trash"></i></button>
                </div>
            </div>
            <div class="row g-1">
                <div class="col-md-12 mb-1">
                    <input type="text" class="form-control form-control-sm" placeholder="Section Title (e.g. Publications)" value="${item.section_title}" oninput="updateItemField('custom_sections', ${idx}, 'section_title', this.value)">
                </div>
                <div class="col-md-12 mb-1">
                    <textarea class="form-control form-control-sm" placeholder="Content details..." rows="3" oninput="updateItemField('custom_sections', ${idx}, 'content', this.value)">${item.content}</textarea>
                </div>
            </div>
        `;
        list.appendChild(entry);
    });
}

// Helpers for mutating dynamic section arrays
function updateItemField(arrayKey, idx, fieldKey, val) {
    resumeData[arrayKey][idx][fieldKey] = val;
    updatePreview();
    calculateCompleteness();
}

function removeItem(arrayKey, idx) {
    resumeData[arrayKey].splice(idx, 1);
    renderAllDynamicLists();
    pushHistoryState();
    updatePreview();
    calculateCompleteness();
}

function moveItem(arrayKey, idx, direction) {
    const targetIdx = idx + direction;
    if (targetIdx < 0 || targetIdx >= resumeData[arrayKey].length) return;
    
    // Swap
    const temp = resumeData[arrayKey][idx];
    resumeData[arrayKey][idx] = resumeData[arrayKey][targetIdx];
    resumeData[arrayKey][targetIdx] = temp;
    
    renderAllDynamicLists();
    pushHistoryState();
    updatePreview();
}

// Autosave Routine (5s Interval + LocalStorage Sync)
function setupAutosave() {
    setInterval(() => {
        saveResumeData(false);
    }, 5000);
}

function saveResumeData(showNotification = false) {
    const resumeId = document.getElementById("resumeId").value;
    const saveStatus = document.getElementById("saveStatus");
    
    if (saveStatus) {
        saveStatus.innerHTML = `<i class="fa-solid fa-arrows-spin fa-spin me-1 text-warning"></i> Auto-saving...`;
    }
    
    // Backup to LocalStorage
    localStorage.setItem(`resume_backup_${resumeId}`, JSON.stringify(resumeData));
    
    // AJAX database sync
    fetch(`/resume/${resumeId}/save`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(resumeData)
    })
    .then(res => res.json())
    .then(resData => {
        if (resData.success) {
            if (saveStatus) {
                saveStatus.innerHTML = `<i class="fa-solid fa-circle-check text-success me-1"></i> Saved to Cloud`;
            }
            if (showNotification) {
                alert("Resume saved successfully!");
            }
        } else {
            if (saveStatus) {
                saveStatus.innerHTML = `<i class="fa-solid fa-circle-xmark text-danger me-1"></i> Save Failed`;
            }
        }
    })
    .catch(err => {
        console.error("Autosave Error:", err);
        if (saveStatus) {
            saveStatus.innerHTML = `<i class="fa-solid fa-triangle-exclamation text-danger me-1"></i> Offline`;
        }
    });
}

// Completeness Calculator
function calculateCompleteness() {
    let score = 0;
    let totalPoints = 0;
    
    // Scoring logic
    const criteria = [
        { check: resumeData.full_name, weight: 10 },
        { check: resumeData.professional_title, weight: 10 },
        { check: resumeData.email, weight: 10 },
        { check: resumeData.phone, weight: 10 },
        { check: resumeData.location, weight: 10 },
        { check: resumeData.summary, weight: 15 },
        { check: resumeData.educations.length > 0, weight: 10 },
        { check: resumeData.experiences.length > 0, weight: 15 },
        { check: resumeData.skills.length > 0, weight: 10 }
    ];
    
    criteria.forEach(item => {
        totalPoints += item.weight;
        if (item.check) score += item.weight;
    });
    
    const completeness = Math.round((score / totalPoints) * 100);
    document.getElementById("completenessPercent").innerText = `${completeness}%`;
    document.getElementById("completenessProgressBar").style.width = `${completeness}%`;
    
    // Update basic ATS optimization factor
    document.getElementById("atsScoreValue").innerText = completeness;
}

// ATS Keyword audit helper
function runATSKeywordChecker() {
    const jobText = document.getElementById("targetJobDescription").value.toLowerCase().strip;
    const feedbackNode = document.getElementById("atsAnalysisFeedback");
    
    if (!jobText) {
        feedbackNode.innerHTML = `<div class="alert alert-info py-2">Please paste a job description first.</div>`;
        return;
    }
    
    // Extract standard technical keywords
    const technicalKeywords = [
        "python", "javascript", "react", "flask", "django", "sql", "postgresql", "docker", "aws", 
        "git", "apis", "databases", "development", "engineer", "frontend", "backend", "fullstack",
        "testing", "agile", "scrum", "cloud", "security", "node", "typescript", "css", "html"
    ];
    
    const matched = [];
    const missing = [];
    
    // Resume text body
    const resumeText = JSON.stringify(resumeData).toLowerCase();
    
    technicalKeywords.forEach(kw => {
        if (jobText.includes(kw)) {
            if (resumeText.includes(kw)) {
                matched.push(kw);
            } else {
                missing.push(kw);
            }
        }
    });
    
    let feedbackHtml = `<div class="mt-2">`;
    if (matched.length > 0) {
        feedbackHtml += `<h6 class="fw-bold text-success mb-1">Matched Keywords (${matched.length}):</h6>`;
        feedbackHtml += `<div class="mb-2">${matched.map(m => `<span class="badge bg-success-subtle text-success border border-success-subtle me-1 mb-1 text-capitalize">${m}</span>`).join('')}</div>`;
    }
    if (missing.length > 0) {
        feedbackHtml += `<h6 class="fw-bold text-danger mb-1">Missing Keywords (${missing.length}):</h6>`;
        feedbackHtml += `<div class="mb-2">${missing.map(m => `<span class="badge bg-danger-subtle text-danger border border-danger-subtle me-1 mb-1 text-capitalize">${m}</span>`).join('')}</div>`;
        feedbackHtml += `<div class="text-muted small">Tip: Incorporate missing keywords naturally into summary, skills, or experience description.</div>`;
    } else {
        feedbackHtml += `<div class="alert alert-success py-2 mt-2">Excellent! Your resume covers all key job description keywords.</div>`;
    }
    feedbackHtml += `</div>`;
    
    feedbackNode.innerHTML = feedbackHtml;
    
    // Adjust ATS score slightly based on keyword match
    let finalATSScore = parseInt(document.getElementById("completenessPercent").innerText);
    if (matched.length > 0) {
        finalATSScore = Math.min(100, finalATSScore + Math.min(15, matched.length * 2));
    }
    document.getElementById("atsScoreValue").innerText = finalATSScore;
}


// ==========================================================================
// PREVIEW GENERATION ENGINE (Vanilla JS HTML builder)
// ==========================================================================
function updatePreview() {
    const canvas = document.getElementById("resumeCanvas");
    if (!canvas) return;
    
    // Set customization styles
    canvas.style.fontFamily = resumeData.font_family;
    canvas.style.lineHeight = resumeData.line_spacing;
    canvas.style.padding = resumeData.margin;
    canvas.style.setProperty('--theme-primary', resumeData.primary_color);
    
    // Render based on selected template
    let html = "";
    
    switch (resumeData.template) {
        case "classic":
            html = renderClassicTemplate();
            break;
        case "modern":
            html = renderModernTemplate();
            break;
        case "minimal":
            html = renderMinimalTemplate();
            break;
        case "professional":
            html = renderProfessionalTemplate();
            break;
        case "creative":
            html = renderCreativeTemplate();
            break;
        default:
            html = renderClassicTemplate();
    }
    
    canvas.innerHTML = html;
}

// Helper to normalize URLs for clickable anchor hrefs
function formatHref(url) {
    if (!url) return "";
    let clean = url.trim();
    if (!/^https?:\/\//i.test(clean)) {
        clean = "https://" + clean;
    }
    return clean;
}

// Global contacts block HTML helper
function getContactBarHTML() {
    let contacts = [];
    if (resumeData.email) contacts.push(`<span><i class="fa-solid fa-envelope"></i><a href="mailto:${resumeData.email}" style="color: inherit; text-decoration: none;">${resumeData.email}</a></span>`);
    if (resumeData.phone) contacts.push(`<span><i class="fa-solid fa-phone"></i><a href="tel:${resumeData.phone}" style="color: inherit; text-decoration: none;">${resumeData.phone}</a></span>`);
    if (resumeData.location) contacts.push(`<span><i class="fa-solid fa-location-dot"></i>${resumeData.location}</span>`);
    if (resumeData.website) contacts.push(`<span><i class="fa-solid fa-globe"></i><a href="${formatHref(resumeData.website)}" target="_blank" style="color: inherit; text-decoration: none;">Portfolio</a></span>`);
    if (resumeData.linkedin) contacts.push(`<span><i class="fa-brands fa-linkedin"></i><a href="${formatHref(resumeData.linkedin)}" target="_blank" style="color: inherit; text-decoration: none;">LinkedIn</a></span>`);
    if (resumeData.github) contacts.push(`<span><i class="fa-brands fa-github"></i><a href="${formatHref(resumeData.github)}" target="_blank" style="color: inherit; text-decoration: none;">GitHub</a></span>`);
    
    if (resumeData.portfolio) {
        let links = resumeData.portfolio.split(/[,\n\r;]+/).map(l => l.trim()).filter(l => l.length > 0);
        links.forEach(link => {
            contacts.push(`<span><i class="fa-solid fa-briefcase"></i><a href="${formatHref(link)}" target="_blank" style="color: inherit; text-decoration: none;">Portfolio</a></span>`);
        });
    }
    
    if (contacts.length === 0) return "";
    return `<div class="resume-contact-bar text-center">${contacts.join(' | ')}</div>`;
}

// 1. CLASSIC TEMPLATE RENDERER
function renderClassicTemplate() {
    let html = `
        <div class="template-classic">
            <div class="resume-header">
                <div class="resume-name" style="color: var(--theme-primary);">${resumeData.full_name || 'Your Full Name'}</div>
                <div class="resume-title">${resumeData.professional_title || 'Professional Title'}</div>
            </div>
            
            ${getContactBarHTML()}
            
            ${resumeData.summary ? `
                <div class="resume-section-title">Summary</div>
                <div class="resume-summary-text">${resumeData.summary}</div>
            ` : ''}
            
            ${resumeData.experiences.length > 0 ? `
                <div class="resume-section-title">Experience</div>
                ${resumeData.experiences.map(exp => `
                    <div class="resume-item">
                        <div class="resume-item-header">
                            <span>${exp.role || 'Role'} ${exp.certificate_link ? ` | <a href="${formatHref(exp.certificate_link)}" target="_blank" style="color: var(--theme-primary); text-decoration: none; font-size: 0.85rem; font-weight: 500;"><i class="fa-solid fa-link me-1"></i>Link</a>` : ''}</span>
                            <span>${exp.start_date} - ${exp.currently_working ? 'Present' : exp.end_date}</span>
                        </div>
                        <div class="resume-item-subheader">
                            <span>${exp.company || 'Company'}</span>
                            <span>${exp.location}</span>
                        </div>
                        ${exp.description ? `<div class="resume-item-desc">${exp.description}</div>` : ''}
                        ${exp.achievements ? `
                            <ul class="ps-3 mt-1 mb-0" style="font-size: 0.85rem; color: #444;">
                                ${exp.achievements.split('\n').filter(a => a.trim()).map(a => `<li>${a}</li>`).join('')}
                            </ul>
                        ` : ''}
                    </div>
                `).join('')}
            ` : ''}
            
            ${resumeData.educations.length > 0 ? `
                <div class="resume-section-title">Education</div>
                ${resumeData.educations.map(ed => `
                    <div class="resume-item">
                        <div class="resume-item-header">
                            <span>${ed.degree || 'Degree'}</span>
                            <span>${ed.start_date} - ${ed.currently_pursuing ? 'Present' : ed.end_date}</span>
                        </div>
                        <div class="resume-item-subheader">
                            <span>${ed.college || 'College'}</span>
                            <span>${ed.location} ${ed.cgpa ? `| GPA: ${ed.cgpa}` : ''}</span>
                        </div>
                    </div>
                `).join('')}
            ` : ''}
            
            ${resumeData.projects.length > 0 ? `
                <div class="resume-section-title">Projects</div>
                ${resumeData.projects.map(proj => `
                    <div class="resume-item">
                        <div class="resume-item-header">
                            <span>${proj.title || 'Project Title'}</span>
                            <span>${proj.technologies ? `<span class="small fw-semibold text-muted">(${proj.technologies})</span>` : ''}</span>
                        </div>
                        ${proj.github_link || proj.live_link ? `
                            <div class="small text-muted mb-1">
                                ${proj.github_link ? `<a href="${formatHref(proj.github_link)}" target="_blank" class="me-2 text-decoration-none"><i class="fa-brands fa-github me-1"></i>Repo</a>` : ''}
                                ${proj.live_link ? `<a href="${formatHref(proj.live_link)}" target="_blank" class="text-decoration-none"><i class="fa-solid fa-arrow-up-right-from-square me-1"></i>Live</a>` : ''}
                            </div>
                        ` : ''}
                        <div class="resume-item-desc">${proj.description}</div>
                    </div>
                `).join('')}
            ` : ''}
            
            ${resumeData.skills.length > 0 ? `
                <div class="resume-section-title">Skills</div>
                ${resumeData.skills.map(sk => `
                    <div class="mb-1" style="font-size: 0.9rem;">
                        <strong>${sk.category || 'Category'}:</strong> ${sk.skills_list}
                    </div>
                `).join('')}
            ` : ''}
            
            ${resumeData.certificates.length > 0 ? `
                <div class="resume-section-title">Certifications</div>
                ${resumeData.certificates.map(cert => `
                    <div class="d-flex justify-content-between small mb-1">
                        <span><strong>${cert.credential_link ? `<a href="${formatHref(cert.credential_link)}" target="_blank" style="color: inherit; text-decoration: none; border-bottom: 1px dashed var(--theme-primary);">${cert.name}</a>` : cert.name}</strong> - ${cert.organization}</span>
                        <span>${cert.date}</span>
                    </div>
                `).join('')}
            ` : ''}
            
            ${resumeData.achievements.length > 0 ? `
                <div class="resume-section-title">Achievements</div>
                <ul class="ps-3 mb-0" style="font-size: 0.9rem;">
                    ${resumeData.achievements.map(ach => `<li>${ach.description}</li>`).join('')}
                </ul>
            ` : ''}
            
            ${resumeData.languages.length > 0 ? `
                <div class="resume-section-title">Languages</div>
                <div style="font-size: 0.9rem;">
                    ${resumeData.languages.map(l => `${l.name} (${l.proficiency})`).join(', ')}
                </div>
            ` : ''}
            
            ${resumeData.custom_sections.map(sec => `
                <div class="resume-section-title">${sec.section_title || 'Custom Section'}</div>
                <div class="resume-item-desc" style="white-space: pre-line;">${sec.content}</div>
            `).join('')}
        </div>
    `;
    return html;
}

// 2. MODERN TEMPLATE RENDERER
function renderModernTemplate() {
    let sidebarHtml = `
        <div class="sidebar">
            <div class="profile-circle" style="background-image: url('${resumeData.profile_pic || '/static/css/default-avatar.png'}');"></div>
            <div class="resume-name" style="color: var(--theme-primary);">${resumeData.full_name || 'Your Name'}</div>
            <div class="resume-title">${resumeData.professional_title || 'Professional Title'}</div>
            
            <div class="sidebar-section-title">Contact</div>
            ${resumeData.email ? `<div class="sidebar-contact-item"><i class="fa-solid fa-envelope"></i><a href="mailto:${resumeData.email}" style="color: inherit; text-decoration: none;">${resumeData.email}</a></div>` : ''}
            ${resumeData.phone ? `<div class="sidebar-contact-item"><i class="fa-solid fa-phone"></i><a href="tel:${resumeData.phone}" style="color: inherit; text-decoration: none;">${resumeData.phone}</a></div>` : ''}
            ${resumeData.location ? `<div class="sidebar-contact-item"><i class="fa-solid fa-location-dot"></i>${resumeData.location}</div>` : ''}
            ${resumeData.website ? `<div class="sidebar-contact-item"><i class="fa-solid fa-globe"></i><a href="${formatHref(resumeData.website)}" target="_blank" style="color: inherit; text-decoration: none;">Portfolio</a></div>` : ''}
            ${resumeData.linkedin ? `<div class="sidebar-contact-item"><i class="fa-brands fa-linkedin"></i><a href="${formatHref(resumeData.linkedin)}" target="_blank" style="color: inherit; text-decoration: none;">LinkedIn</a></div>` : ''}
            ${resumeData.github ? `<div class="sidebar-contact-item"><i class="fa-brands fa-github"></i><a href="${formatHref(resumeData.github)}" target="_blank" style="color: inherit; text-decoration: none;">GitHub</a></div>` : ''}
            ${resumeData.portfolio ? resumeData.portfolio.split(/[,\n\r;]+/).map(l => l.trim()).filter(l => l.length > 0).map(link => `
                <div class="sidebar-contact-item"><i class="fa-solid fa-briefcase"></i><a href="${formatHref(link)}" target="_blank" style="color: inherit; text-decoration: none;">Portfolio</a></div>
            `).join('') : ''}
            
            ${resumeData.skills.length > 0 ? `
                <div class="sidebar-section-title">Skills</div>
                ${resumeData.skills.map(sk => `
                    <div class="mb-2">
                        <div class="fw-bold small">${sk.category}</div>
                        <div class="resume-chips mt-1">
                            ${sk.skills_list.split(',').filter(s => s.trim()).map(s => `<span class="resume-chip">${s.trim()}</span>`).join('')}
                        </div>
                    </div>
                `).join('')}
            ` : ''}
            
            ${resumeData.languages.length > 0 ? `
                <div class="sidebar-section-title">Languages</div>
                ${resumeData.languages.map(l => `<div class="small mb-1"><strong>${l.name}</strong> - ${l.proficiency}</div>`).join('')}
            ` : ''}
        </div>
    `;
    
    let mainHtml = `
        <div class="main-content">
            ${resumeData.summary ? `
                <div class="resume-section-title" style="margin-top: 0;">Profile Summary</div>
                <div class="resume-summary-text">${resumeData.summary}</div>
            ` : ''}
            
            ${resumeData.experiences.length > 0 ? `
                <div class="resume-section-title">Work Experience</div>
                ${resumeData.experiences.map(exp => `
                    <div class="resume-item">
                        <div class="resume-item-header">
                            <span style="color: var(--theme-primary);">${exp.role} ${exp.certificate_link ? ` | <a href="${formatHref(exp.certificate_link)}" target="_blank" style="color: var(--theme-primary); text-decoration: none; font-size: 0.85rem; font-weight: 500;"><i class="fa-solid fa-link me-1"></i>Link</a>` : ''}</span>
                            <span class="small">${exp.start_date} - ${exp.currently_working ? 'Present' : exp.end_date}</span>
                        </div>
                        <div class="resume-item-subheader">
                            <span>${exp.company} | ${exp.location}</span>
                        </div>
                        ${exp.description ? `<div class="resume-item-desc">${exp.description}</div>` : ''}
                        ${exp.achievements ? `
                            <ul class="ps-3 mt-1" style="font-size: 0.85rem; color: #444;">
                                ${exp.achievements.split('\n').filter(a => a.trim()).map(a => `<li>${a}</li>`).join('')}
                            </ul>
                        ` : ''}
                    </div>
                `).join('')}
            ` : ''}
            
            ${resumeData.educations.length > 0 ? `
                <div class="resume-section-title">Education</div>
                ${resumeData.educations.map(ed => `
                    <div class="resume-item">
                        <div class="resume-item-header">
                            <span>${ed.degree}</span>
                            <span class="small">${ed.start_date} - ${ed.currently_pursuing ? 'Present' : ed.end_date}</span>
                        </div>
                        <div class="resume-item-subheader">
                            <span>${ed.college} | ${ed.location} ${ed.cgpa ? `| GPA: ${ed.cgpa}` : ''}</span>
                        </div>
                    </div>
                `).join('')}
            ` : ''}
            
            ${resumeData.projects.length > 0 ? `
                <div class="resume-section-title">Projects</div>
                ${resumeData.projects.map(proj => `
                    <div class="resume-item">
                        <div class="resume-item-header">
                            <span>${proj.title}</span>
                            <span class="small text-muted">${proj.technologies}</span>
                        </div>
                        ${proj.github_link || proj.live_link ? `
                            <div class="small text-muted mb-1">
                                ${proj.github_link ? `<a href="${formatHref(proj.github_link)}" target="_blank" class="me-2 text-decoration-none"><i class="fa-brands fa-github me-1"></i>Repo</a>` : ''}
                                ${proj.live_link ? `<a href="${formatHref(proj.live_link)}" target="_blank" class="text-decoration-none"><i class="fa-solid fa-arrow-up-right-from-square me-1"></i>Live</a>` : ''}
                            </div>
                        ` : ''}
                        <div class="resume-item-desc mt-1">${proj.description}</div>
                    </div>
                `).join('')}
            ` : ''}
            
            ${resumeData.certificates.length > 0 ? `
                <div class="resume-section-title">Certifications</div>
                ${resumeData.certificates.map(cert => `
                    <div class="d-flex justify-content-between small mb-1">
                        <span><strong>${cert.credential_link ? `<a href="${formatHref(cert.credential_link)}" target="_blank" style="color: inherit; text-decoration: none; border-bottom: 1px dashed var(--theme-primary);">${cert.name}</a>` : cert.name}</strong> - ${cert.organization}</span>
                        <span>${cert.date}</span>
                    </div>
                `).join('')}
            ` : ''}
            
            ${resumeData.custom_sections.map(sec => `
                <div class="resume-section-title">${sec.section_title}</div>
                <div class="resume-item-desc" style="white-space: pre-line;">${sec.content}</div>
            `).join('')}
        </div>
    `;
    
    return `<div class="template-modern">${sidebarHtml}${mainHtml}</div>`;
}

// 3. MINIMAL TEMPLATE RENDERER
function renderMinimalTemplate() {
    let html = `
        <div class="template-minimal">
            <div class="resume-header">
                <h1 class="resume-name m-0" style="color: var(--theme-primary);">${resumeData.full_name || 'Full Name'}</h1>
                <div class="resume-title mb-2 fw-semibold">${resumeData.professional_title || 'Professional Title'}</div>
                <div class="small text-muted d-flex flex-wrap gap-2">
                    ${resumeData.email ? `<span><a href="mailto:${resumeData.email}" style="color: inherit; text-decoration: none;">${resumeData.email}</a></span>` : ''}
                    ${resumeData.phone ? `<span>• <a href="tel:${resumeData.phone}" style="color: inherit; text-decoration: none;">${resumeData.phone}</a></span>` : ''}
                    ${resumeData.location ? `<span>• ${resumeData.location}</span>` : ''}
                    ${resumeData.website ? `<span>• <a href="${formatHref(resumeData.website)}" target="_blank" style="color: inherit; text-decoration: none;">Portfolio</a></span>` : ''}
                    ${resumeData.linkedin ? `<span>• <a href="${formatHref(resumeData.linkedin)}" target="_blank" style="color: inherit; text-decoration: none;">LinkedIn</a></span>` : ''}
                    ${resumeData.github ? `<span>• <a href="${formatHref(resumeData.github)}" target="_blank" style="color: inherit; text-decoration: none;">GitHub</a></span>` : ''}
                    ${resumeData.portfolio ? resumeData.portfolio.split(/[,\n\r;]+/).map(l => l.trim()).filter(l => l.length > 0).map(link => `
                        <span>• <a href="${formatHref(link)}" target="_blank" style="color: inherit; text-decoration: none;">Portfolio</a></span>
                    `).join('') : ''}
                </div>
            </div>
            
            ${resumeData.summary ? `<p class="resume-summary-text" style="font-size: 0.9rem; border-left: 2px solid #ddd; padding-left: 10px;">${resumeData.summary}</p>` : ''}
            
            ${resumeData.experiences.length > 0 ? `
                <div class="resume-section-title">Work Experience</div>
                ${resumeData.experiences.map(exp => `
                    <div class="mb-3">
                        <div class="d-flex justify-content-between fw-bold small">
                            <span>${exp.role} — ${exp.company} ${exp.certificate_link ? ` | <a href="${formatHref(exp.certificate_link)}" target="_blank" style="color: var(--theme-primary); text-decoration: none; font-size: 0.8rem; font-weight: 500;"><i class="fa-solid fa-link me-1"></i>Link</a>` : ''}</span>
                            <span>${exp.start_date} - ${exp.currently_working ? 'Present' : exp.end_date}</span>
                        </div>
                        <div class="small text-muted mb-1">${exp.location}</div>
                        <div class="small" style="color: #555;">${exp.description}</div>
                    </div>
                `).join('')}
            ` : ''}
            
            ${resumeData.educations.length > 0 ? `
                <div class="resume-section-title">Education</div>
                ${resumeData.educations.map(ed => `
                    <div class="mb-2">
                        <div class="d-flex justify-content-between fw-semibold small">
                            <span>${ed.degree} — ${ed.college}</span>
                            <span>${ed.start_date} - ${ed.currently_pursuing ? 'Present' : ed.end_date}</span>
                        </div>
                        <div class="small text-muted">${ed.location} ${ed.cgpa ? `| GPA: ${ed.cgpa}` : ''}</div>
                    </div>
                `).join('')}
            ` : ''}
            
            ${resumeData.skills.length > 0 ? `
                <div class="resume-section-title">Skills</div>
                <div class="small" style="line-height: 1.6;">
                    ${resumeData.skills.map(sk => `<strong>${sk.category}:</strong> ${sk.skills_list}`).join(' | ')}
                </div>
            ` : ''}
            
            ${resumeData.projects.length > 0 ? `
                <div class="resume-section-title">Projects</div>
                ${resumeData.projects.map(proj => `
                    <div class="mb-2 small">
                        <strong>${proj.title}</strong> — <span class="text-muted">${proj.technologies}</span>
                        ${proj.github_link || proj.live_link ? `
                            <div class="small text-muted my-1">
                                ${proj.github_link ? `<a href="${formatHref(proj.github_link)}" target="_blank" class="me-2 text-decoration-none"><i class="fa-brands fa-github me-1"></i>Repo</a>` : ''}
                                ${proj.live_link ? `<a href="${formatHref(proj.live_link)}" target="_blank" class="text-decoration-none"><i class="fa-solid fa-arrow-up-right-from-square me-1"></i>Live</a>` : ''}
                            </div>
                        ` : ''}
                        <div>${proj.description}</div>
                    </div>
                `).join('')}
            ` : ''}
        </div>
    `;
    return html;
}

// 4. PROFESSIONAL TEMPLATE RENDERER
function renderProfessionalTemplate() {
    let html = `
        <div class="template-professional">
            <div class="resume-header">
                <div class="resume-name">${resumeData.full_name || 'Your Full Name'}</div>
                <div class="resume-title">${resumeData.professional_title || 'Professional Title'}</div>
                <div class="resume-contact-bar mt-2">
                    ${resumeData.email ? `<span><i class="fa-solid fa-envelope"></i> <a href="mailto:${resumeData.email}" style="color: inherit; text-decoration: none;">${resumeData.email}</a></span>` : ''}
                    ${resumeData.phone ? `<span><i class="fa-solid fa-phone"></i> <a href="tel:${resumeData.phone}" style="color: inherit; text-decoration: none;">${resumeData.phone}</a></span>` : ''}
                    ${resumeData.location ? `<span><i class="fa-solid fa-location-dot"></i> ${resumeData.location}</span>` : ''}
                    ${resumeData.website ? `<span><i class="fa-solid fa-globe"></i> <a href="${formatHref(resumeData.website)}" target="_blank" style="color: inherit; text-decoration: none;">Portfolio</a></span>` : ''}
                    ${resumeData.linkedin ? `<span><i class="fa-brands fa-linkedin"></i> <a href="${formatHref(resumeData.linkedin)}" target="_blank" style="color: inherit; text-decoration: none;">LinkedIn</a></span>` : ''}
                    ${resumeData.github ? `<span><i class="fa-brands fa-github"></i> <a href="${formatHref(resumeData.github)}" target="_blank" style="color: inherit; text-decoration: none;">GitHub</a></span>` : ''}
                    ${resumeData.portfolio ? resumeData.portfolio.split(/[,\n\r;]+/).map(l => l.trim()).filter(l => l.length > 0).map(link => `
                        <span><i class="fa-solid fa-briefcase"></i> <a href="${formatHref(link)}" target="_blank" style="color: inherit; text-decoration: none;">Portfolio</a></span>
                    `).join('') : ''}
                </div>
            </div>
            
            <div style="padding: 0 20px 20px 20px;">
                ${resumeData.summary ? `<div class="resume-summary-text">${resumeData.summary}</div>` : ''}
                
                ${resumeData.experiences.length > 0 ? `
                    <div class="resume-section-title">Professional Experience</div>
                    ${resumeData.experiences.map(exp => `
                        <div class="resume-item">
                            <div class="resume-item-header">
                                <span>${exp.role} ${exp.certificate_link ? ` | <a href="${formatHref(exp.certificate_link)}" target="_blank" style="color: var(--theme-primary); text-decoration: none; font-size: 0.85rem; font-weight: 500;"><i class="fa-solid fa-link me-1"></i>Link</a>` : ''}</span>
                                <span>${exp.start_date} - ${exp.currently_working ? 'Present' : exp.end_date}</span>
                            </div>
                            <div class="resume-item-subheader">
                                <span>${exp.company}</span>
                                <span>${exp.location}</span>
                            </div>
                            <div class="resume-item-desc">${exp.description}</div>
                        </div>
                    `).join('')}
                ` : ''}
                
                ${resumeData.educations.length > 0 ? `
                    <div class="resume-section-title">Education</div>
                    ${resumeData.educations.map(ed => `
                        <div class="resume-item">
                            <div class="resume-item-header">
                                <span>${ed.degree}</span>
                                <span>${ed.start_date} - ${ed.currently_pursuing ? 'Present' : ed.end_date}</span>
                            </div>
                            <div class="resume-item-subheader">
                                <span>${ed.college}</span>
                                <span>${ed.location} ${ed.cgpa ? `| GPA: ${ed.cgpa}` : ''}</span>
                            </div>
                        </div>
                    `).join('')}
                ` : ''}
                
                ${resumeData.skills.length > 0 ? `
                    <div class="resume-section-title">Skills & Proficiencies</div>
                    ${resumeData.skills.map(sk => `
                        <div class="mb-1 small">
                            <strong>${sk.category}:</strong> ${sk.skills_list}
                        </div>
                    `).join('')}
                ` : ''}
            </div>
        </div>
    `;
    return html;
}

// 5. CREATIVE TEMPLATE RENDERER
function renderCreativeTemplate() {
    let html = `
        <div class="template-creative">
            <div class="resume-header">
                ${resumeData.profile_pic ? `<div class="profile-pic-box" style="background-image: url('${resumeData.profile_pic}');"></div>` : ''}
                <div>
                    <h1 class="resume-name m-0">${resumeData.full_name || 'Creative Mind'}</h1>
                    <div class="resume-title">${resumeData.professional_title || 'Visual Designer'}</div>
                    <div class="small text-muted mt-2">
                        ${resumeData.email ? `<span class="me-2"><i class="fa-solid fa-envelope"></i> <a href="mailto:${resumeData.email}" style="color: inherit; text-decoration: none;">${resumeData.email}</a></span>` : ''}
                        ${resumeData.phone ? `<span class="me-2"><i class="fa-solid fa-phone"></i> <a href="tel:${resumeData.phone}" style="color: inherit; text-decoration: none;">${resumeData.phone}</a></span>` : ''}
                        ${resumeData.website ? `<span class="me-2"><i class="fa-solid fa-globe"></i> <a href="${formatHref(resumeData.website)}" target="_blank" style="color: inherit; text-decoration: none;">Portfolio</a></span>` : ''}
                        ${resumeData.linkedin ? `<span class="me-2"><i class="fa-brands fa-linkedin"></i> <a href="${formatHref(resumeData.linkedin)}" target="_blank" style="color: inherit; text-decoration: none;">LinkedIn</a></span>` : ''}
                        ${resumeData.github ? `<span class="me-2"><i class="fa-brands fa-github"></i> <a href="${formatHref(resumeData.github)}" target="_blank" style="color: inherit; text-decoration: none;">GitHub</a></span>` : ''}
                        ${resumeData.portfolio ? resumeData.portfolio.split(/[,\n\r;]+/).map(l => l.trim()).filter(l => l.length > 0).map(link => `
                            <span class="me-2"><i class="fa-solid fa-briefcase"></i> <a href="${formatHref(link)}" target="_blank" style="color: inherit; text-decoration: none;">Portfolio</a></span>
                        `).join('') : ''}
                    </div>
                </div>
            </div>
            
            ${resumeData.summary ? `<p class="resume-summary-text" style="font-size: 0.95rem; line-height: 1.5;">${resumeData.summary}</p>` : ''}
            
            ${resumeData.experiences.length > 0 ? `
                <div class="resume-section-title">Career Milestones</div>
                ${resumeData.experiences.map(exp => `
                    <div class="mb-3">
                        <div class="d-flex justify-content-between fw-bold" style="color: var(--theme-primary);">
                            <span>${exp.role} @ ${exp.company} ${exp.certificate_link ? ` | <a href="${formatHref(exp.certificate_link)}" target="_blank" style="color: var(--theme-primary); text-decoration: none; font-size: 0.85rem; font-weight: 500;"><i class="fa-solid fa-link me-1"></i>Link</a>` : ''}</span>
                            <span class="small">${exp.start_date} - ${exp.currently_working ? 'Present' : exp.end_date}</span>
                        </div>
                        <p class="small m-0 text-muted">${exp.location}</p>
                        <p class="small mt-1 text-dark">${exp.description}</p>
                    </div>
                `).join('')}
            ` : ''}
            
            ${resumeData.skills.length > 0 ? `
                <div class="resume-section-title">Superpowers</div>
                ${resumeData.skills.map(sk => `
                    <div class="mb-2">
                        <div class="small fw-semibold text-muted">${sk.category}</div>
                        <div class="resume-chips mt-1">
                            ${sk.skills_list.split(',').filter(s => s.trim()).map(s => `<span class="resume-chip" style="background-color: var(--theme-primary); color: white;">${s.trim()}</span>`).join('')}
                        </div>
                    </div>
                `).join('')}
            ` : ''}
            
            ${resumeData.projects.length > 0 ? `
                <div class="resume-section-title">Featured Creations</div>
                ${resumeData.projects.map(proj => `
                    <div class="mb-2 small">
                        <strong>${proj.title}</strong> — <span class="text-muted font-italic">${proj.technologies}</span>
                        ${proj.github_link || proj.live_link ? `
                            <div class="small text-muted my-1">
                                ${proj.github_link ? `<a href="${formatHref(proj.github_link)}" target="_blank" class="me-2 text-decoration-none" style="color: var(--theme-primary);"><i class="fa-brands fa-github me-1"></i>Repo</a>` : ''}
                                ${proj.live_link ? `<a href="${formatHref(proj.live_link)}" target="_blank" class="text-decoration-none" style="color: var(--theme-primary);"><i class="fa-solid fa-arrow-up-right-from-square me-1"></i>Live</a>` : ''}
                            </div>
                        ` : ''}
                        <div class="text-secondary">${proj.description}</div>
                    </div>
                `).join('')}
            ` : ''}
        </div>
    `;
    return html;
}

