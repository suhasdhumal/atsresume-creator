// AlignCV - Client Side Application Logic

// Global Error Handler for user-facing debug visibility
window.addEventListener('error', (event) => {
    const msg = event.error ? event.error.message : event.message;
    if (typeof showToast !== 'undefined') {
        showToast(`JS Error: ${msg}`, 'error');
    } else {
        alert(`JS Error: ${msg}`);
    }
});

window.addEventListener('unhandledrejection', (event) => {
    const msg = event.reason ? (event.reason.message || event.reason) : 'Promise rejected';
    if (typeof showToast !== 'undefined') {
        showToast(`Promise Error: ${msg}`, 'error');
    } else {
        alert(`Promise Error: ${msg}`);
    }
});

// Initialize PDF.js worker safely
if (typeof pdfjsLib !== 'undefined') {
    const workerUrl = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
    try {
        // Fetch worker and load as Blob URL to prevent cross-origin worker script blocking in modern browsers
        fetch(workerUrl)
            .then(response => response.blob())
            .then(blob => {
                const blobUrl = URL.createObjectURL(blob);
                pdfjsLib.GlobalWorkerOptions.workerSrc = blobUrl;
            })
            .catch(err => {
                console.error("Failed to load PDF worker via Blob, falling back to direct URL", err);
                pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl;
            });
    } catch (err) {
        console.error("Fetch worker failed synchronously, falling back to direct URL", err);
        pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl;
    }
} else {
    console.error("PDF.js library (pdfjsLib) is not loaded. PDF upload support will be unavailable.");
}

// Safe LocalStorage recovery
let savedHistory = [];
try {
    const historyStr = localStorage.getItem('alignment_history');
    if (historyStr) {
        savedHistory = JSON.parse(historyStr);
        if (!Array.isArray(savedHistory)) {
            savedHistory = [];
        }
    }
} catch (e) {
    console.error("Failed to recover localStorage alignment history", e);
    savedHistory = [];
}

let savedApiKey = '';
try {
    savedApiKey = localStorage.getItem('gemini_api_key') || '';
} catch (e) {
    console.error("Failed to recover localStorage API key", e);
}

let savedTheme = 'dark';
try {
    savedTheme = localStorage.getItem('theme') || 'dark';
} catch (e) {
    console.error("Failed to recover localStorage theme", e);
}

let savedTemplate = 'sharp';
try {
    savedTemplate = localStorage.getItem('selected_template') || 'sharp';
} catch (e) {
    console.error("Failed to recover localStorage template", e);
}

// Application State
const state = {
    apiKey: savedApiKey,
    history: savedHistory,
    currentAlignment: {
        id: null,
        title: 'New Resume Alignment',
        sourceResume: '',
        targetJd: '',
        alignedResume: '',
        preScore: 0,
        postScore: 0,
        matchedKeywords: [],
        missingKeywords: [],
        modificationsCount: 0,
        timestamp: null
    },
    theme: savedTheme,
    selectedDriveFile: null,
    selectedTemplate: savedTemplate
};

// Mock Resume Files Content (used for Google Drive Simulation and demo state)
const MOCK_RESUMES = {
    'Resume_FullStack_Engineer.docx': `# Suhas Kumar
suhas.kumar@gmail.com | +91 98765 43210 | Bangalore, India | github.com/suhaskumar

## Professional Summary
Software Engineer with 3 years of experience specializing in building responsive web applications. Proficient in frontend technologies like HTML, CSS, JavaScript, and React, with foundational knowledge of backend systems. Passionate about writing clean, maintainable code and collaborating in agile teams.

## Core Skills
* Programming Languages: JavaScript (ES6+), TypeScript, HTML5, CSS3
* Libraries & Frameworks: React, Redux, Express.js
* Database: MongoDB, PostgreSQL
* Tools: Git, VS Code, Postman, Webpack

## Experience
### Software Engineer | TechSolutions Pvt Ltd
*June 2024 - Present*
* Developed and maintained 5+ React-based web applications, improving page load speeds by 20%.
* Designed responsive UI components using HTML5 and CSS Grid/Flexbox, ensuring mobile compatibility.
* Integrated RESTful APIs with React state management using Redux Toolkit.
* Participated in code reviews and daily stand-up meetings in an Agile Scrum environment.

### Associate Developer | CodeVantage Labs
*June 2023 - May 2024*
* Implemented UI bug fixes and small features for a customer-facing portal.
* Wrote unit tests for frontend utility functions, increasing coverage by 15%.
* Collaborated with UX designers to translate wireframes into interactive HTML/CSS prototypes.

## Education
* **Bachelor of Engineering in Computer Science** | Bangalore University (2019 - 2023)`,

    'Suhas_Senior_Developer_CV.pdf': `# Suhas Kumar
suhas.kumar@gmail.com | Bangalore, India | linkedin.com/in/suhas-kumar

## Summary
Lead Developer with over 6 years of expertise in software architecture, cloud engineering, and backend development. Strong background in designing scalable REST APIs, microservices, and setting up automated CI/CD pipelines. Proven record of mentoring junior developers and driving product delivery.

## Technical Skills
* Languages: JavaScript, Python, SQL, Go
* Backend: Node.js, Express, Django, FastAPI
* Cloud & DevOps: AWS (EC2, S3, Lambda, RDS), Docker, Kubernetes, GitHub Actions, Terraform
* Databases: PostgreSQL, MongoDB, Redis

## Professional Experience
### Technical Lead | CloudScale Innovations
*Jan 2024 - Present*
* Architected a real-time analytics engine processing 10M+ daily events using Node.js and PostgreSQL.
* Automated application deployments on AWS using Terraform and GitHub Actions, cutting setup time by 40%.
* Designed secure microservices using Docker and Kubernetes to ensure zero-downtime scaling.
* Mentor and lead a team of 4 junior developers, running design sprints and code reviews.

### Senior Software Engineer | DataStream Systems
*Jul 2021 - Dec 2023*
* Re-designed a legacy monolithic backend to Python/FastAPI microservices, boosting throughput by 50%.
* Implemented caching using Redis, reducing API response times from 350ms to 80ms.
* Managed relational databases, writing complex SQL queries and optimizing schema performance.

## Education
* **M.S. in Software Systems** | BITS Pilani (2020 - 2022)
* **B.Tech in Information Technology** | PES University (2016 - 2020)`,

    'Resume_UIUX_Designer.pdf': `# Suhas Kumar
suhas.design@gmail.com | Portfolio: suhaskumar.design | Bangalore, India

## Summary
Creative UI/UX Designer with 4 years of experience crafting user-centered web and mobile experiences. Skilled in user research, wireframing, prototyping, and user testing. Expert in designing intuitive design systems that bridge the gap between design and development.

## Areas of Expertise
* UI/UX Design, Interaction Design, Visual Design
* User Research, Personas, User Journeys, Usability Testing
* Figma, Adobe Creative Suite, Sketch, InVision
* HTML, CSS, Basic JavaScript (Design-to-code workflow)

## Work History
### Product Designer | PixelPerfect studio
*Mar 2024 - Present*
* Redesigned a mobile e-commerce application, resulting in a 25% increase in user conversion rate.
* Developed and documented a global Figma Design System used across 3 separate product lines.
* Conducted 15+ moderated user testing sessions, converting insights into actionable design improvements.
* Collaborated closely with frontend developers to ensure pixel-perfect CSS styling implementation.

### UX Designer | WebCrafters agency
*May 2022 - Feb 2024*
* Designed mockups, wireframes, and high-fidelity interactive prototypes for 12 client websites.
* Mapped user flows, site architectures, and task flows for complex SaaS platforms.
* Delivered brand assets and vector illustrations using Adobe Illustrator.

## Education
* **Bachelor of Design (B.Des)** | National Institute of Design (2018 - 2022)`,

    'Draft_Marketing_Resume.txt': `# Suhas Kumar
suhas.marketing@gmail.com | +91 99000 88888 | Bangalore

## Profile
Digital Marketing Specialist with 3+ years of experience managing SEO, content strategy, and social media campaigns. Proficient in analytics tools and dedicated to growing organic brand traffic and user acquisition.

## Skills
* SEO, SEM, Google Analytics, Google Search Console
* Content Writing, Email Marketing (Mailchimp), Social Media Management
* Competitor Analysis, Keyword Research, A/B Testing

## Experience
### Marketing Coordinator | GrowBiz Solutions
*2024 - Present*
* Executed SEO strategy that increased organic search traffic by 35% in 8 months.
* Wrote 4 SEO-optimized blog posts per week, ranking on page 1 of Google for 10+ target keywords.
* Created weekly email newsletters, achieving an average open rate of 28% (industry avg: 20%).

### Content Specialist | BrandJump Agency
*2023 - 2024*
* Managed social media channels (LinkedIn, Twitter, Instagram), growing total followers by 45%.
* Curated and scheduled promotional campaigns, coordinating design assets with graphics team.
* Monitored campaign metrics using Google Analytics and compiled monthly performance reports.

## Education
* **Bachelor of Business Administration (BBA)** | Christ University (2020 - 2023)`,

    'Suhas_Bio_Data.docx': `# BIODATA
Name: Suhas Kumar
Contact: suhas.kumar@gmail.com
Address: Bangalore, Karnataka

## Personal Details
Date of Birth: 15 August 2001
Marital Status: Single
Languages: English, Kannada, Hindi

## Educational Profile
* SSC - CBSE Board (92%)
* HSC - State Board (88%)
* B.Com - Bangalore University (85%)

## Experience Overview
* Worked as Junior Accountant at local auditing firm for 1 year.
* Handled ledger book maintenance, invoice filing, and basic taxation checks.`
};

// // DOM Elements - late initialized when DOM is ready
const elements = {};

function initElements() {
    elements.btnNewAlign = document.getElementById('btn-new-align');
    elements.historyList = document.getElementById('history-list');
    elements.btnToggleSettings = document.getElementById('btn-toggle-settings');
    elements.settingsPanel = document.getElementById('settings-panel');
    elements.geminiApiKey = document.getElementById('gemini-api-key');
    elements.btnToggleApiVisibility = document.getElementById('btn-toggle-api-visibility');
    elements.btnSaveSettings = document.getElementById('btn-save-settings');
    elements.apiStatus = document.getElementById('api-status');
    elements.workspaceTitle = document.getElementById('workspace-title');
    elements.workspaceSubtitle = document.getElementById('workspace-subtitle');
    elements.btnThemeToggle = document.getElementById('btn-theme-toggle');
    
    // Screens
    elements.inputScreen = document.getElementById('input-screen');
    elements.loadingScreen = document.getElementById('loading-screen');
    elements.resultsScreen = document.getElementById('results-screen');
    
    // Input Fields
    elements.btnUploadFile = document.getElementById('btn-upload-file');
    elements.fileInput = document.getElementById('file-input');
    elements.btnGoogleDrive = document.getElementById('btn-google-drive');
    elements.sourceResumeText = document.getElementById('source-resume-text');
    elements.sourceCharCount = document.getElementById('source-char-count');
    elements.jdText = document.getElementById('jd-text');
    elements.jdCharCount = document.getElementById('jd-char-count');
    elements.btnAlignCv = document.getElementById('btn-align-cv');
    
    // Loading Steps
    elements.progressSteps = {
        step1: document.getElementById('step-1'),
        step2: document.getElementById('step-2'),
        step3: document.getElementById('step-3'),
        step4: document.getElementById('step-4'),
        progressBar: document.getElementById('progress-bar')
    };
    
    // Results
    elements.preScoreNumber = document.getElementById('pre-score-number');
    elements.preScoreRingProgress = document.getElementById('pre-score-ring-progress');
    elements.postScoreNumber = document.getElementById('post-score-number');
    elements.postScoreRingProgress = document.getElementById('post-score-ring-progress');
    elements.statMatches = document.getElementById('stat-matches');
    elements.statMissing = document.getElementById('stat-missing');
    elements.statChanges = document.getElementById('stat-changes');
    elements.matchedKeywordsContainer = document.getElementById('matched-keywords-container');
    elements.missingKeywordsContainer = document.getElementById('missing-keywords-container');
    elements.btnBackInputs = document.getElementById('btn-back-inputs');
    elements.btnDirectDownload = document.getElementById('btn-direct-download');
    elements.originalResumeViewer = document.getElementById('original-resume-viewer');
    elements.alignedResumeViewer = document.getElementById('aligned-resume-viewer');
    elements.btnEditAligned = document.getElementById('btn-edit-aligned');
    elements.alignedResumeEditorContainer = document.getElementById('aligned-resume-editor-container');
    elements.alignedResumeEditor = document.getElementById('aligned-resume-editor');
    elements.btnCancelEdit = document.getElementById('btn-cancel-edit');
    elements.btnSaveEdit = document.getElementById('btn-save-edit');
    
    // Google Drive Modal
    elements.gdriveModal = document.getElementById('gdrive-modal');
    elements.btnCloseGdrive = document.getElementById('btn-close-gdrive');
    elements.btnCancelGdrive = document.getElementById('btn-cancel-gdrive');
    elements.btnSelectGdrive = document.getElementById('btn-select-gdrive');
    elements.gdriveRows = document.querySelectorAll('.gdrive-row');
    
    // API Error Modal
    elements.apiErrorModal = document.getElementById('api-error-modal');
    elements.btnCloseApiError = document.getElementById('btn-close-api-error');
    elements.btnErrDemo = document.getElementById('btn-err-demo');
    elements.btnErrConfigure = document.getElementById('btn-err-configure');
    elements.apiErrorDetails = document.getElementById('api-error-details');
    
    // Notification Toast
    elements.toastContainer = document.getElementById('toast-container');

    // JobOwl Landing Page Elements
    elements.landingPage = document.getElementById('landing-page');
    elements.btnNavTailor = document.getElementById('btn-nav-tailor');
    elements.btnHeroStart = document.getElementById('btn-hero-start');
    elements.btnGoHome = document.getElementById('btn-go-home');
    elements.btnSidebarHome = document.getElementById('btn-sidebar-home');
    elements.btnPricingStarts = document.querySelectorAll('.btn-pricing-start');
    elements.exampleTabs = document.querySelectorAll('.example-tab-btn');
    elements.faqQuestions = document.querySelectorAll('.faq-question');
    
    // Templates Selection Elements
    elements.onboardingTplBtns = document.querySelectorAll('.onboarding-tpl-btn');
    elements.workspaceTplItems = document.querySelectorAll('.template-picker-item');
    elements.resultsTemplateSelect = document.getElementById('results-template-select');
}

// Core Event Listeners & Setup
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        initElements();
        initApp();
        setupTheme();
        setupEventListeners();
    });
} else {
    // DOM is already loaded/interactive, execute setup immediately
    initElements();
    initApp();
    setupTheme();
    setupEventListeners();
}

// App Initialization
function initApp() {
    // Populate API Key field from state
    if (state.apiKey) {
        elements.geminiApiKey.value = state.apiKey;
        updateApiStatus(true);
    } else {
        updateApiStatus(false);
    }
    
    // Render History list
    renderHistoryList();
    
    // Set initial template style
    applyTemplateStyle(state.selectedTemplate || 'sharp');
    
    // Show landing page initially
    showLandingPage();
}

// Theme Config
function setupTheme() {
    document.documentElement.setAttribute('data-theme', state.theme);
    updateThemeIcon();
}

function updateThemeIcon() {
    const icon = elements.btnThemeToggle.querySelector('i');
    if (state.theme === 'dark') {
        icon.className = 'fa-solid fa-sun';
    } else {
        icon.className = 'fa-solid fa-moon';
    }
}

// Toast Notification Helper
function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    
    let iconClass = 'fa-circle-info';
    if (type === 'success') iconClass = 'fa-circle-check';
    if (type === 'error') iconClass = 'fa-circle-exclamation';
    
    toast.innerHTML = `
        <i class="fa-solid ${iconClass}"></i>
        <span>${message}</span>
    `;
    
    // Safely append to container (avoid ReferenceError if elements is not yet initialized during early script errors)
    if (typeof elements !== 'undefined' && elements.toastContainer) {
        elements.toastContainer.appendChild(toast);
    } else {
        const container = document.getElementById('toast-container');
        if (container) {
            container.appendChild(toast);
        } else {
            console.error("Toast notification container not found. Msg: ", message);
        }
    }
    
    setTimeout(() => {
        toast.style.animation = 'slideInLeft 0.3s ease reverse';
        setTimeout(() => toast.remove(), 300);
    }, 4000);
}

// API Status indicator helper
function updateApiStatus(hasKey) {
    if (hasKey) {
        elements.apiStatus.className = 'api-status-badge api-active';
        elements.apiStatus.querySelector('.status-text').textContent = 'Gemini API Key Saved';
    } else {
        elements.apiStatus.className = 'api-status-badge mock-active';
        elements.apiStatus.querySelector('.status-text').textContent = 'Demo Mode (Mock API)';
    }
}

// Setup Event Handlers
function setupEventListeners() {
    // Theme toggler
    elements.btnThemeToggle.addEventListener('click', () => {
        state.theme = state.theme === 'dark' ? 'light' : 'dark';
        localStorage.setItem('theme', state.theme);
        setupTheme();
        showToast(`Switched to ${state.theme} mode`, 'info');
    });

    // API settings section toggle
    elements.btnToggleSettings.addEventListener('click', () => {
        elements.btnToggleSettings.classList.toggle('active');
        elements.settingsPanel.classList.toggle('collapsed');
    });

    // Toggle API Key visibility
    elements.btnToggleApiVisibility.addEventListener('click', () => {
        const type = elements.geminiApiKey.type === 'password' ? 'text' : 'password';
        elements.geminiApiKey.type = type;
        const icon = elements.btnToggleApiVisibility.querySelector('i');
        icon.className = type === 'password' ? 'fa-solid fa-eye' : 'fa-solid fa-eye-slash';
    });

    // Save API key
    elements.btnSaveSettings.addEventListener('click', () => {
        const key = elements.geminiApiKey.value.trim();
        state.apiKey = key;
        localStorage.setItem('gemini_api_key', key);
        updateApiStatus(!!key);
        showToast(key ? 'API key saved successfully!' : 'API Key removed. Switched to Demo Mode.', 'success');
        elements.btnToggleSettings.click(); // Collapse panel
    });

    // New Alignment Button
    elements.btnNewAlign.addEventListener('click', () => {
        resetWorkspaceState();
        showScreen('input');
        showToast('Created new alignment workspace', 'info');
    });

    // Character counters for textareas
    elements.sourceResumeText.addEventListener('input', () => {
        const len = elements.sourceResumeText.value.length;
        elements.sourceCharCount.textContent = `${len.toLocaleString()} chars`;
    });

    elements.jdText.addEventListener('input', () => {
        const len = elements.jdText.value.length;
        elements.jdCharCount.textContent = `${len.toLocaleString()} chars`;
    });

    // File inputs & Drag-and-Drop functionality
    const uploadBtn = elements.btnUploadFile;
    if (uploadBtn) {
        uploadBtn.addEventListener('click', (e) => {
            e.preventDefault();
            if (elements.fileInput) {
                elements.fileInput.click();
            }
        });

        // Add visual states and drag-drop handlers
        ['dragenter', 'dragover'].forEach(eventName => {
            uploadBtn.addEventListener(eventName, (e) => {
                e.preventDefault();
                e.stopPropagation();
                uploadBtn.classList.add('drag-over');
            }, false);
        });

        ['dragleave', 'drop'].forEach(eventName => {
            uploadBtn.addEventListener(eventName, (e) => {
                e.preventDefault();
                e.stopPropagation();
                uploadBtn.classList.remove('drag-over');
            }, false);
        });

        uploadBtn.addEventListener('drop', async (e) => {
            const dt = e.dataTransfer;
            const file = dt.files?.[0];
            if (file) {
                await extractTextFromFile(file);
            }
        }, false);
    }

    if (elements.fileInput) {
        elements.fileInput.addEventListener('change', handleFileSelected);
    }

    // Google Drive Dialog Triggers
    if (elements.btnGoogleDrive) {
        elements.btnGoogleDrive.addEventListener('click', (e) => {
            e.preventDefault();
            openGoogleDriveModal();
        });
    }

    if (elements.btnCloseGdrive) elements.btnCloseGdrive.addEventListener('click', closeGoogleDriveModal);
    if (elements.btnCancelGdrive) elements.btnCancelGdrive.addEventListener('click', closeGoogleDriveModal);
    
    // Google Drive row selection (dynamically queried to prevent timing/initialization issues)
    const gdriveRows = document.querySelectorAll('.gdrive-row');
    gdriveRows.forEach(row => {
        row.addEventListener('click', () => {
            gdriveRows.forEach(r => r.classList.remove('selected'));
            row.classList.add('selected');
            state.selectedDriveFile = {
                filename: row.dataset.filename,
                filetype: row.dataset.filetype
            };
            if (elements.btnSelectGdrive) {
                elements.btnSelectGdrive.disabled = false;
            }
        });
        
        // Double-click row directly selects it
        row.addEventListener('dblclick', () => {
            state.selectedDriveFile = {
                filename: row.dataset.filename,
                filetype: row.dataset.filetype
            };
            selectDriveFile();
        });
    });

    if (elements.btnSelectGdrive) {
        elements.btnSelectGdrive.addEventListener('click', selectDriveFile);
    }

    // Align Button Action
    elements.btnAlignCv.addEventListener('click', startResumeAlignment);

    // Results screen actions
    elements.btnBackInputs.addEventListener('click', () => {
        showScreen('input');
    });

    // Export to PDF
    elements.btnDirectDownload.addEventListener('click', printResumeToPdf);

    // Aligned Resume Inline Editing
    elements.btnEditAligned.addEventListener('click', () => {
        // Toggle view / edit mode
        const isEditing = elements.alignedResumeEditorContainer.classList.contains('active');
        if (isEditing) {
            cancelEditMode();
        } else {
            enterEditMode();
        }
    });

    elements.btnCancelEdit.addEventListener('click', cancelEditMode);
    elements.btnSaveEdit.addEventListener('click', saveEditMode);

    // API Error Modal Dialog Event Listeners
    elements.btnCloseApiError.addEventListener('click', () => {
        elements.apiErrorModal.classList.remove('active');
    });
    
    elements.btnErrConfigure.addEventListener('click', () => {
        elements.apiErrorModal.classList.remove('active');
        // Expand settings panel to help them re-enter/verify their key
        elements.btnToggleSettings.classList.add('active');
        elements.settingsPanel.classList.remove('collapsed');
        elements.geminiApiKey.focus();
    });
    
    elements.btnErrDemo.addEventListener('click', () => {
        elements.apiErrorModal.classList.remove('active');
        // Clear key
        elements.geminiApiKey.value = '';
        state.apiKey = '';
        localStorage.removeItem('gemini_api_key');
        updateApiStatus(false);
        showToast('Switched to Demo Mode. Retrying alignment...', 'info');
        // Automatically restart alignment in Mock Mode
        startResumeAlignment();
    });

    // JobOwl Landing Page Navigation & Actions
    if (elements.btnNavTailor) {
        elements.btnNavTailor.addEventListener('click', showWorkspaceApp);
    }
    if (elements.btnHeroStart) {
        elements.btnHeroStart.addEventListener('click', showWorkspaceApp);
    }
    if (elements.btnGoHome) {
        elements.btnGoHome.addEventListener('click', showLandingPage);
    }
    if (elements.btnSidebarHome) {
        elements.btnSidebarHome.addEventListener('click', showLandingPage);
    }
    if (elements.btnPricingStarts) {
        elements.btnPricingStarts.forEach(btn => {
            btn.addEventListener('click', showWorkspaceApp);
        });
    }

    // Template Selector Event Listeners
    if (elements.onboardingTplBtns) {
        elements.onboardingTplBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                const template = btn.dataset.template;
                applyTemplateStyle(template);
                showToast(`Selected ${template.charAt(0).toUpperCase() + template.slice(1)} template`, 'success');
            });
        });
    }

    if (elements.workspaceTplItems) {
        elements.workspaceTplItems.forEach(item => {
            item.addEventListener('click', () => {
                const template = item.dataset.template;
                applyTemplateStyle(template);
                showToast(`Selected ${template.charAt(0).toUpperCase() + template.slice(1)} template`, 'success');
            });
        });
    }

    if (elements.resultsTemplateSelect) {
        elements.resultsTemplateSelect.addEventListener('change', (e) => {
            const template = e.target.value;
            applyTemplateStyle(template);
            showToast(`Applied ${template.charAt(0).toUpperCase() + template.slice(1)} template style`, 'success');
        });
    }

    // Interactive Before/After Resume Example Tabs
    if (elements.exampleTabs) {
        elements.exampleTabs.forEach(tab => {
            tab.addEventListener('click', () => {
                elements.exampleTabs.forEach(t => t.classList.remove('active'));
                tab.classList.add('active');
                
                const target = tab.dataset.tab;
                const originalPane = document.getElementById('tab-original');
                const tailoredPane = document.getElementById('tab-tailored');
                
                if (target === 'original') {
                    originalPane.classList.add('active');
                    tailoredPane.classList.remove('active');
                } else {
                    originalPane.classList.remove('active');
                    tailoredPane.classList.add('active');
                }
            });
        });
    }

    // FAQ Accordion items
    if (elements.faqQuestions) {
        elements.faqQuestions.forEach(question => {
            question.addEventListener('click', () => {
                const item = question.parentElement;
                const answer = question.nextElementSibling;
                const isActive = item.classList.contains('active');
                
                // Toggle active state
                if (isActive) {
                    item.classList.remove('active');
                    answer.style.maxHeight = null;
                } else {
                    // Close other open FAQ items to keep UI tidy
                    document.querySelectorAll('.faq-item').forEach(i => {
                        i.classList.remove('active');
                        const ans = i.querySelector('.faq-answer');
                        if (ans) ans.style.maxHeight = null;
                    });
                    
                    item.classList.add('active');
                    answer.style.maxHeight = answer.scrollHeight + "px";
                }
            });
        });
    }
}

// Reset workspace
function resetWorkspaceState() {
    state.currentAlignment = {
        id: null,
        title: 'New Resume Alignment',
        sourceResume: '',
        targetJd: '',
        alignedResume: '',
        preScore: 0,
        postScore: 0,
        matchedKeywords: [],
        missingKeywords: [],
        modificationsCount: 0,
        timestamp: null
    };
    elements.sourceResumeText.value = '';
    elements.sourceCharCount.textContent = '0 chars';
    elements.jdText.value = '';
    elements.jdCharCount.textContent = '0 chars';
    elements.workspaceTitle.textContent = 'New Resume Alignment';
    elements.workspaceSubtitle.textContent = 'Align a resume to your target job description side-by-side';
    
    // Remove selected state from history items
    document.querySelectorAll('.history-item').forEach(item => item.classList.remove('active'));
}

// File Reading Handler
async function handleFileSelected(event) {
    const file = event.target.files[0];
    if (!file) return;

    await extractTextFromFile(file);
    elements.fileInput.value = ''; // clear input
}

// Core File Text Extraction
async function extractTextFromFile(file) {
    const fileName = file.name;
    const fileType = fileName.substring(fileName.lastIndexOf('.')).toLowerCase();
    
    showToast(`Reading file: ${fileName}...`, 'info');
    
    try {
        let text = '';
        if (fileType === '.txt' || fileType === '.md') {
            text = await readAsText(file);
        } else if (fileType === '.pdf') {
            text = await readAsPdf(file);
        } else if (fileType === '.docx') {
            text = await readAsDocx(file);
        } else {
            throw new Error('Unsupported file extension. Please upload PDF, DOCX, TXT, or MD.');
        }
        
        elements.sourceResumeText.value = text.trim();
        elements.sourceCharCount.textContent = `${text.trim().length.toLocaleString()} chars`;
        showToast('Resume file content successfully imported!', 'success');
        
    } catch (err) {
        console.error(err);
        showToast(`Failed to parse file: ${err.message}`, 'error');
    }
}

// Helper: FileReader Text
function readAsText(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (e) => resolve(e.target.result);
        reader.onerror = (e) => reject(new Error('Failed to read text file.'));
        reader.readAsText(file);
    });
}

// Helper: PDF Text Reader
async function readAsPdf(file) {
    if (typeof pdfjsLib === 'undefined') {
        throw new Error('PDF reader engine is not loaded. Please check your internet connection or reload the page.');
    }
    const arrayBuffer = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (e) => resolve(e.target.result);
        reader.onerror = (e) => reject(new Error('Failed to read PDF binary.'));
        reader.readAsArrayBuffer(file);
    });
    
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    let text = '';
    
    for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const textContent = await page.getTextContent();
        const pageText = textContent.items.map(item => item.str).join(' ');
        text += pageText + '\n\n';
    }
    
    if (!text.trim()) {
        throw new Error('This PDF appears to be empty or an scanned image. Text extraction was unsuccessful.');
    }
    return text;
}

// Helper: DOCX Mammoth reader
async function readAsDocx(file) {
    if (typeof mammoth === 'undefined') {
        throw new Error('Word document reader engine is not loaded. Please check your internet connection or reload the page.');
    }
    const arrayBuffer = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (e) => resolve(e.target.result);
        reader.onerror = (e) => reject(new Error('Failed to read Word file.'));
        reader.readAsArrayBuffer(file);
    });
    
    const result = await mammoth.extractRawText({ arrayBuffer: arrayBuffer });
    return result.value;
}

// Google Drive Simulated Dialog Actions
function openGoogleDriveModal() {
    elements.gdriveModal.classList.add('active');
    elements.btnSelectGdrive.disabled = true;
    document.querySelectorAll('.gdrive-row').forEach(row => row.classList.remove('selected'));
    state.selectedDriveFile = null;
}

function closeGoogleDriveModal() {
    elements.gdriveModal.classList.remove('active');
}

function selectDriveFile() {
    if (!state.selectedDriveFile) return;
    
    const filename = state.selectedDriveFile.filename;
    const content = MOCK_RESUMES[filename];
    
    if (content) {
        elements.sourceResumeText.value = content.trim();
        elements.sourceCharCount.textContent = `${content.trim().length.toLocaleString()} chars`;
        showToast(`Imported "${filename}" from Google Drive!`, 'success');
        closeGoogleDriveModal();
    } else {
        showToast('Google Drive connection error.', 'error');
    }
}

// Navigation between views
function showScreen(screen) {
    elements.inputScreen.classList.remove('active');
    elements.loadingScreen.classList.remove('active');
    elements.resultsScreen.classList.remove('active');
    
    if (screen === 'input') {
        elements.inputScreen.classList.add('active');
    } else if (screen === 'loading') {
        elements.loadingScreen.classList.add('active');
    } else if (screen === 'results') {
        elements.resultsScreen.classList.add('active');
    }
}

function showLandingPage() {
    if (elements.landingPage) {
        elements.landingPage.classList.add('active');
    }
    const appCont = document.querySelector('.app-container');
    if (appCont) {
        appCont.classList.remove('active');
        appCont.style.display = 'none';
    }
}

function showWorkspaceApp() {
    if (elements.landingPage) {
        elements.landingPage.classList.remove('active');
    }
    const appCont = document.querySelector('.app-container');
    if (appCont) {
        appCont.classList.add('active');
        appCont.style.display = 'flex';
    }
    showScreen('input');
}

// Loading Phase triggers
function runLoadingAnimation(durationMs, onComplete) {
    showScreen('loading');
    
    // Reset steps
    const steps = [elements.progressSteps.step1, elements.progressSteps.step2, elements.progressSteps.step3, elements.progressSteps.step4];
    steps.forEach(step => {
        step.className = 'step';
    });
    elements.progressSteps.progressBar.style.width = '0%';
    
    let currentStep = 0;
    steps[0].className = 'step active';
    
    const stepInterval = durationMs / 4;
    
    const interval = setInterval(() => {
        steps[currentStep].className = 'step completed';
        currentStep++;
        
        // Update bar width
        elements.progressSteps.progressBar.style.width = `${currentStep * 25}%`;
        
        if (currentStep < 4) {
            steps[currentStep].className = 'step active';
        } else {
            clearInterval(interval);
            setTimeout(onComplete, 300);
        }
    }, stepInterval);
}

// Popular Certifications mapping for dynamic alignment matching
const POPULAR_CERTS = [
    {
        name: "AWS Certified Solutions Architect - Associate",
        keywords: ["aws certified solutions architect", "aws solutions architect", "aws architect", "solutions architect certification"],
        domain: ["aws", "cloud", "solutions architect", "devops", "infrastructure"]
    },
    {
        name: "AWS Certified Developer - Associate",
        keywords: ["aws certified developer", "aws developer", "aws dev certification"],
        domain: ["aws", "developer", "node.js", "python", "backend", "software engineer"]
    },
    {
        name: "Certified ScrumMaster (CSM)",
        keywords: ["certified scrummaster", "csm", "scrum master", "scrummaster certification"],
        domain: ["scrum", "agile", "project manager", "scrum master", "delivery"]
    },
    {
        name: "Project Management Professional (PMP)",
        keywords: ["project management professional", "pmp", "pmp certification"],
        domain: ["project manager", "pmp", "program manager", "management"]
    },
    {
        name: "Salesforce Certified Administrator",
        keywords: ["salesforce certified administrator", "salesforce administrator", "salesforce admin"],
        domain: ["salesforce", "crm", "admin"]
    },
    {
        name: "Google Cloud Certified Associate Cloud Engineer",
        keywords: ["google cloud certified", "gcp certified", "gcp cloud engineer", "google cloud engineer"],
        domain: ["gcp", "google cloud", "devops"]
    },
    {
        name: "Microsoft Certified: Azure Solutions Architect Expert",
        keywords: ["azure solutions architect", "azure architect", "azure certified"],
        domain: ["azure", "cloud", "architect"]
    },
    {
        name: "Certified Information Systems Security Professional (CISSP)",
        keywords: ["cissp", "certified information systems security professional", "cybersecurity certification"],
        domain: ["security", "cybersecurity", "cissp", "compliance"]
    },
    {
        name: "Google UX Design Professional Certificate",
        keywords: ["ux design certificate", "google ux", "ux certification", "figma certification"],
        domain: ["ux", "ui/ux", "designer", "figma", "product design"]
    }
];

// Helper: Merges two separate company experiences into a distinct combined block, retaining all dates, titles, and details
function mergeCompanyExperiences(text, comp1, comp2) {
    if (!text) return '';
    
    const escapeRegex = (str) => str.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
    
    // Pattern to match header starting with '###' and containing company name, followed by its body.
    // Body is anything up to the next line starting with '###' or '##' or end of string.
    const makeSectionRegex = (compName) => new RegExp(
        `(###[^\\n]*?${escapeRegex(compName)}[^\\n]*?\\n)([\\s\\S]*?)(?=\\n###|\\n##|$)`, 
        'i'
    );
    
    const regex1 = makeSectionRegex(comp1);
    const regex2 = makeSectionRegex(comp2);
    
    const match1 = text.match(regex1);
    const match2 = text.match(regex2);
    
    if (match1 && match2) {
        const fullMatch1 = match1[0];
        const header1 = match1[1].replace(/^###\s*/, '').trim();
        const content1 = match1[2].trim();
        
        const fullMatch2 = match2[0];
        const header2 = match2[1].replace(/^###\s*/, '').trim();
        const content2 = match2[2].trim();
        
        const combinedHeader = `### ++${comp1} & ${comp2} (Combined Experience)++`;
        
        const subBlock1 = `**${header1}**\n${content1}`;
        const subBlock2 = `**${header2}**\n${content2}`;
        
        const mergedBlock = `${combinedHeader}\n\n${subBlock1}\n\n${subBlock2}\n\n`;
        
        let updatedText = text.replace(fullMatch1, mergedBlock);
        updatedText = updatedText.replace(fullMatch2, '');
        
        return updatedText;
    }
    
    return text;
}

// Helper: Extracts a mandatory/preferred certification from JD and injects/highlights it in the resume
function extractAndInjectCertification(alignedResume, jdText, sourceResume) {
    if (!alignedResume) return '';
    const jdLower = jdText.toLowerCase();
    const sourceLower = sourceResume.toLowerCase();
    
    let selectedCert = null;
    let certFoundInJd = false;
    
    for (const cert of POPULAR_CERTS) {
        for (const kw of cert.keywords) {
            if (jdLower.includes(kw)) {
                selectedCert = cert.name;
                certFoundInJd = true;
                break;
            }
        }
        if (certFoundInJd) break;
    }
    
    if (!selectedCert) {
        const certRegex = /(?:required|mandatory|preferred)\s+(?:certification|certifications|certificate):\s*([A-Za-z0-9\s#\-+:]+)/i;
        const match = jdText.match(certRegex);
        if (match && match[1] && match[1].trim().length > 5 && match[1].trim().length < 60) {
            selectedCert = match[1].trim();
        }
    }
    
    if (!selectedCert) {
        let maxMatchCount = -1;
        let bestCert = "AWS Certified Solutions Architect - Associate";
        
        for (const cert of POPULAR_CERTS) {
            let matchCount = 0;
            for (const domKw of cert.domain) {
                if (sourceLower.includes(domKw)) {
                    matchCount++;
                }
            }
            if (matchCount > maxMatchCount) {
                maxMatchCount = matchCount;
                bestCert = cert.name;
            }
        }
        selectedCert = bestCert;
    }
    
    if (alignedResume.toLowerCase().includes(selectedCert.toLowerCase())) {
        const regex = new RegExp(`(${selectedCert.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&')})`, 'gi');
        return alignedResume.replace(regex, '++$1 (Mandatory Certification)++');
    }
    
    const certsHeaderRegex = /##\s*(Certifications|Certificates|Credentials|Accreditations|Professional Certifications|Professional Certificates)/i;
    const hasCertsSection = certsHeaderRegex.test(alignedResume);
    
    let updatedResume = alignedResume;
    if (hasCertsSection) {
        updatedResume = alignedResume.replace(certsHeaderRegex, (match) => {
            return `${match}\n* ++${selectedCert} (Mandatory Certification)++`;
        });
    } else {
        const eduHeaderRegex = /##\s*(Education|Academic Background)/i;
        const hasEduSection = eduHeaderRegex.test(alignedResume);
        
        if (hasEduSection) {
            updatedResume = alignedResume.replace(eduHeaderRegex, (match) => {
                return `## Certifications\n* ++${selectedCert} (Mandatory Certification)++\n\n${match}`;
            });
        } else {
            updatedResume = alignedResume.trim() + `\n\n## Certifications\n* ++${selectedCert} (Mandatory Certification)++\n`;
        }
    }
    
    return updatedResume;
}

// Master Aligned Resume Post-Processing Coordinator
function postProcessAlignedResume(alignedCv, jdText, sourceResume) {
    let result = alignedCv;
    result = mergeCompanyExperiences(result, 'Persistent', 'Globant');
    result = mergeCompanyExperiences(result, 'Royal Cyber', 'Accion Labs');
    result = mergeCompanyExperiences(result, 'Black Piano', 'Cytel');
    result = mergeCompanyExperiences(result, 'Katalyst', 'Reliance BPO');
    result = extractAndInjectCertification(result, jdText, sourceResume);
    return result;
}

// Diff Generator & Formatter
// Highlighting custom markers: ++addition++ to <span class="diff-added">addition</span>
// and ~~removal~~ to <span class="diff-removed">removal</span>
function parseDiffHighlighting(markdownText) {
    if (!markdownText) return '';
    
    // Replace ++text++ with spans
    let html = markdownText.replace(/\+\+([^+]+)\+\+/g, '<span class="diff-added">$1</span>');
    
    // Replace ~~text~~ with spans
    html = html.replace(/~~([^~]+)~~/g, '<span class="diff-removed">$1</span>');
    
    return html;
}

// Apply Selected Template classes to Viewers
function applyTemplateStyle(templateName) {
    if (!templateName) templateName = 'sharp';
    
    // Update state
    state.selectedTemplate = templateName;
    try {
        localStorage.setItem('selected_template', templateName);
    } catch (e) {
        console.error("Failed to save template to localStorage", e);
    }
    
    // Update UI controls to match the selected template
    if (elements.onboardingTplBtns) {
        elements.onboardingTplBtns.forEach(btn => {
            if (btn.dataset.template === templateName) {
                btn.classList.add('active');
            } else {
                btn.classList.remove('active');
            }
        });
    }
    
    if (elements.workspaceTplItems) {
        elements.workspaceTplItems.forEach(item => {
            if (item.dataset.template === templateName) {
                item.classList.add('selected');
            } else {
                item.classList.remove('selected');
            }
        });
    }
    
    if (elements.resultsTemplateSelect) {
        elements.resultsTemplateSelect.value = templateName;
    }
    
    // Apply classes to viewers
    const viewers = [elements.alignedResumeViewer, elements.originalResumeViewer];
    viewers.forEach(viewer => {
        if (viewer) {
            viewer.classList.remove('template-sharp', 'template-minimal', 'template-classic');
            viewer.classList.add(`template-${templateName}`);
        }
    });
}

// Wrap Languages and Certifications sections in custom style containers
function wrapResumeSections(html) {
    if (!html) return '';
    
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = html;
    
    const headings = tempDiv.querySelectorAll('h1, h2, h3, h4, h5, h6');
    headings.forEach(heading => {
        const text = heading.textContent.toLowerCase();
        
        let className = '';
        if (text.includes('language')) {
            className = 'resume-section-languages';
        } else if (text.includes('certification')) {
            className = 'resume-section-certifications';
        } else if (text.includes('certificate') || text.includes('credential') || text.includes('accreditat')) {
            className = 'resume-section-certificates';
        }
        
        if (className) {
            let sibling = heading.nextElementSibling;
            let listFound = null;
            
            while (sibling) {
                if (sibling.tagName.match(/^H[1-6]$/i)) {
                    break;
                }
                if (sibling.tagName === 'UL') {
                    listFound = sibling;
                    break;
                }
                sibling = sibling.nextElementSibling;
            }
            
            if (listFound) {
                const wrapper = document.createElement('div');
                wrapper.className = className;
                heading.parentNode.insertBefore(wrapper, heading);
                
                let current = heading;
                const elementsToMove = [];
                while (current && current !== listFound.nextSibling) {
                    elementsToMove.push(current);
                    current = current.nextSibling;
                }
                
                elementsToMove.forEach(el => {
                    wrapper.appendChild(el);
                });
            }
        }
    });
    
    return tempDiv.innerHTML;
}

// Simple Offline Mock Alignment Engine
function generateMockAlignment(source, jd) {
    // Extract words from JD to simulate keyword search
    const cleanJd = jd.toLowerCase().replace(/[^a-zA-Z\s]/g, '');
    const jdWords = new Set(cleanJd.split(/\s+/).filter(w => w.length > 3));
    
    // Some popular target industry terms to look for
    const techDict = [
        'react', 'redux', 'node.js', 'node', 'express', 'python', 'django', 'fastapi', 'aws', 'docker', 'kubernetes',
        'terraform', 'github actions', 'ci/cd', 'typescript', 'mongodb', 'postgresql', 'sql', 'figma', 'design system',
        'wireframe', 'prototyping', 'seo', 'sem', 'google analytics', 'email marketing', 'scrum', 'agile', 'ledger', 'tax'
    ];
    
    const matched = [];
    const missing = [];
    
    techDict.forEach(tech => {
        if (cleanJd.includes(tech)) {
            if (source.toLowerCase().includes(tech)) {
                matched.push(tech);
            } else {
                missing.push(tech);
            }
        }
    });
    
    // Ensure we have some items
    if (matched.length === 0 && missing.length === 0) {
        // Fallbacks
        matched.push('communication', 'problem solving');
        missing.push('agile workflow', 'performance optimization');
    }
    
    // Calculate simulated fit score
    const totalKeywords = matched.length + missing.length;
    const matchedRatio = totalKeywords > 0 ? (matched.length / totalKeywords) : 0.65;
    
    // Original Match Score (usually lower)
    const rawPreScore = Math.round(matchedRatio * 100);
    const preScore = Math.min(Math.max(rawPreScore - Math.round(Math.random() * 5), 25), 65);
    
    // Aligned Match Score (high match after alignment inserts keywords)
    const postScore = Math.min(Math.max(Math.round(90 + (Math.random() * 8)), 85), 98);
    
    // Generate modifications count
    const modificationsCount = missing.length + 3;
    
    // Inject modifications into resume text (create aligned CV Markdown)
    let alignedCv = source;
    
    // 1. Simulating space-saving role merges using robust helper
    alignedCv = mergeCompanyExperiences(alignedCv, 'Persistent', 'Globant');
    alignedCv = mergeCompanyExperiences(alignedCv, 'Royal Cyber', 'Accion Labs');
    alignedCv = mergeCompanyExperiences(alignedCv, 'Black Piano', 'Cytel');
    alignedCv = mergeCompanyExperiences(alignedCv, 'Katalyst', 'Reliance BPO');

    // 2. Space-Saving Bullet Point Pruning (Simulates aggressive AI trimming to fit 2-page budget)
    // We parse experience section by section and keep only up to 2 high-impact bullets for older jobs
    let expSections = alignedCv.split('\n### ');
    if (expSections.length > 3) {
        // Keep full list for recent jobs (index 0, 1), prune index 2 onwards
        for (let i = 2; i < expSections.length; i++) {
            let lines = expSections[i].split('\n');
            let bulletCount = 0;
            let prunedLines = [];
            for (let j = 0; j < lines.length; j++) {
                if (lines[j].trim().startsWith('*') || lines[j].trim().startsWith('-')) {
                    bulletCount++;
                    if (bulletCount <= 2) {
                        prunedLines.push(lines[j]); // Keep only top 2 bullets
                    }
                } else {
                    prunedLines.push(lines[j]);
                }
            }
            expSections[i] = prunedLines.join('\n');
        }
        alignedCv = expSections.join('\n### ');
    }

    // 3. Remove Visa info if present (Simulate domestic opening Visa clean-up)
    alignedCv = alignedCv.replace(/visa\s*:\s*[a-zA-Z0-9\s]+/gi, '');
    alignedCv = alignedCv.replace(/h1b|l1|b1|schengen/gi, '');

    // 4. Bold font control (Keep it for titles, skills, certs, and section names, do NOT over-bold bullet prefixes)

    // Highlight some existing matches in the resume
    matched.forEach(tech => {
        const regex = new RegExp(`\\b(${tech})\\b`, 'gi');
        alignedCv = alignedCv.replace(regex, '++$1++');
    });
    
    // Formulate a tailored profile summary insertion
    const missingTextString = missing.slice(0, 3).map(m => m.toUpperCase()).join(', ');
    
    // Inject at the beginning or top sections
    const lines = alignedCv.split('\n');
    let summaryLineIdx = lines.findIndex(l => l.toLowerCase().includes('summary') || l.toLowerCase().includes('profile'));
    
    if (summaryLineIdx !== -1 && summaryLineIdx + 1 < lines.length) {
        // Append tailored line in summary
        lines[summaryLineIdx + 1] = `++Tailored qualifications matching JD: Managed and automated **100+ deployment workflows** utilizing ${missingTextString} to boost delivery times.++ ` + lines[summaryLineIdx + 1];
    } else {
        // Append at top
        lines.splice(2, 0, `\n* ++Added Focus: Managed and automated **100+ deployment workflows** utilizing ${missingTextString}.++\n`);
    }
    
    // Also inject in skills section
    let skillsLineIdx = lines.findIndex(l => l.toLowerCase().includes('skills') || l.toLowerCase().includes('expertise'));
    if (skillsLineIdx !== -1 && skillsLineIdx + 1 < lines.length) {
        lines[skillsLineIdx + 1] = lines[skillsLineIdx + 1] + ` * ++${missing.join(', ')}++`;
    }
    
    alignedCv = lines.join('\n');
    
    // Append mock languages section to demonstrate formatting and styling in demo/mock mode
    if (!alignedCv.toLowerCase().includes('## languages')) {
        alignedCv = alignedCv.trim() + `\n\n## Languages\n* English (Full Professional Proficiency)\n* Spanish (Conversational)\n* German (Basic)\n`;
    }
    
    return {
        preScore: preScore,
        postScore: postScore,
        matchedKeywords: matched.map(m => m.charAt(0).toUpperCase() + m.slice(1)),
        missingKeywords: missing.map(m => m.charAt(0).toUpperCase() + m.slice(1)),
        alignedResume: alignedCv,
        modificationsCount: modificationsCount
    };
}

// Online Gemini API Alignment Connector
async function generateGeminiAlignment(source, jd, apiKey) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;
    
    const systemInstruction = `You are a professional resume strategist. Your goal is to optimize the Candidate's original Resume to align closely with the provided Job Description (JD).
Modify and rephrase the resume content to emphasize requirements, skills, and tools mentioned in the Job Description, while preserving truthful background structure.

CRITICAL RESUME WRITING RULES:
1. STRICT PAGE BUDGET (MAX 2 PAGES): The output resume must fit STRICTLY on exactly 2 pages when printed using standard, professional resume margins and spacing (10.5pt font, 1.45 line-height). 
   To achieve this, you must AGGRESSIVELY summarize, combine, or trim less relevant bullet points and project descriptions (especially for older roles), while preserving all job history entries. 
   - Spend more bullet points (3-4) on your most recent, highly relevant roles.
   - Limit older or less relevant roles to 1-2 concise, high-impact bullet points.
   - Remove fluffy, repetitive, or low-impact project descriptions.
   - Target a total character length of the generated Markdown between 4,200 and 5,300 characters to guarantee it fits on exactly 2 pages.
2. NO INVENTIONS: Use ONLY information available in the Source Resume. Do NOT invent employers, dates, projects, tools, metrics, achievements, education, or certifications unless explicitly present in the Source Resume.
3. JD CUSTOMIZATION: Customize the resume according to the Job Description. Naturally include relevant JD keywords, tools, technologies, responsibilities, cloud/platform skills, DevOps terms, infrastructure skills, monitoring tools, security practices, and automation terms where they truthfully match the Source Resume.
4. EXPERIENCE INTEGRITY: Do NOT delete any job history or experience. Keep the experience sequence exactly as given in the Source Resume (do not rearrange the order based on your own judgment).
5. NO TABLES: Use bullet points. Tables are strictly forbidden.
6. SPACE-SAVING ROLE MERGING: To save space, merge only the following similar roles where applicable. Each merged pair must be combined into a single, separate, distinct merge block under a unified heading (e.g. `### Persistent & Globant (Combined Experience)`), preserving and formatting all respective experience details (job titles, dates, and bullet points) correctly under sub-labels in that block, without losing any experience content:
   - "Persistent" & "Globant"
   - "Royal Cyber" & "Accion Labs"
   - "Black Piano" & "Cytel Inc"
   - "Katalyst" & "Reliance BPO"
7. VISA DETAILS: For domestic openings, remove Visa details. For international openings, add Visa details only if they exist in the Source Resume.
8. CERTIFICATIONS: Cross-reference certifications from the Source Resume with the JD. Retain and prioritize JD-relevant certifications. If the JD clearly requires or prefers a certification, select the certification closest to the candidate's profile and add it to the Certifications section of the tailored resume, wrapping it in double-plus highlights (e.g. `++AWS Certified Solutions Architect - Associate (Mandatory Certification)++`).
9. MEASURABLE SCALE: Naturally highlight a strong measurable achievement such as managing, optimizing, or automating 100+ deployment workflows, application workflows, resume workflows, infrastructure workflows, or similar systems only if supported by the Source Resume.
10. BULLET STYLE: Use short, action-oriented bullets. Start bullets with strong verbs. Each bullet should show responsibility, tool usage, business impact, or scale. Avoid generic statements like "responsible for".
11. LAYOUT: Keep the use of bold fonts to a strict minimum (approximately 10% of total words or less). Do not overuse bold formatting. Use bold and italic fonts selectively and only as needed. Specifically:
    - Bold ONLY section titles (Professional Summary, Experience, Skills, Certifications, Education), job titles, company names, and degrees.
    - Do NOT bold starting words, key phrases, or entire lines in description bullet points.
    - Use italics selectively (e.g. for dates, locations, or secondary sub-titles) to establish a clean and professional visual hierarchy. Use standard spacing and minimal design.
12. GRAMMAR & SPELLING: The tailored resume must be written in impeccable, grammatically correct professional English. Ensure zero typos, spelling mistakes, or punctuation errors. Maintain consistent tenses (past tense for previous roles, present tense only for ongoing roles) and use active voice.

FIT SCORES CALCULATION:
Calculate two fit scores:
1. preScore: The percentage match of the ORIGINAL resume against the Job Description (typically 20% to 65% depending on relevance).
2. postScore: The percentage match of the newly TAILORED/ALIGNED resume against the Job Description (typically much higher, around 85% to 98%).

CRITICAL HIGHLIGHTING INSTRUCTION:
You must explicitly highlight all key additions, modified achievements, and skills you injected into the tailored resume by wrapping them in double-plus characters '++'. For example: '++React++' or '++Led migration of 4 core REST APIs to Python/FastAPI++'. This will be parsed in the frontend display to highlight difference views. Do not use standard markdown formatting for diffs, ONLY use '++' wrapping.

You must output your complete analysis as a single JSON object matching the JSON schema below. Do not wrap the JSON in markdown code blocks like \`\`\`json. Return the raw JSON string directly.`;

    const userPrompt = `
### ORIGINAL RESUME:
${source}

### TARGET JOB DESCRIPTION (JD):
${jd}
`;

    const payload = {
        contents: [
            {
                role: 'user',
                parts: [
                    { text: userPrompt }
                ]
            }
        ],
        systemInstruction: {
            parts: [
                { text: systemInstruction }
            ]
        },
        generationConfig: {
            responseMimeType: "application/json",
            responseSchema: {
                type: "OBJECT",
                properties: {
                    preScore: { 
                        type: "INTEGER",
                        description: "Calculated match fit score of the ORIGINAL resume against the JD, from 0 to 100."
                    },
                    postScore: { 
                        type: "INTEGER",
                        description: "Calculated match fit score of the newly tailored resume against the JD, from 0 to 100."
                    },
                    matchedKeywords: {
                        type: "ARRAY",
                        items: { type: "STRING" },
                        description: "Key technologies, tools, or methodologies that matched between resume and JD."
                    },
                    missingKeywords: {
                        type: "ARRAY",
                        items: { type: "STRING" },
                        description: "Skills or requirements from the JD that were missing or weak in the original resume but have now been strategically incorporated/tailored."
                    },
                    alignedResume: {
                        type: "STRING",
                        description: "The complete, optimized resume written in Markdown. All adjusted bullet points or added sections MUST be enclosed in ++highlights++."
                    },
                    modificationsCount: {
                        type: "INTEGER",
                        description: "The approximate count of rephrased bullets, added keywords, or modifications made."
                    }
                },
                required: ["preScore", "postScore", "matchedKeywords", "missingKeywords", "alignedResume", "modificationsCount"]
            }
        }
    };

    const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
    });

    if (!response.ok) {
        const errJson = await response.json().catch(() => ({}));
        throw new Error(errJson.error?.message || `API HTTP Error ${response.status}`);
    }

    const resJson = await response.json();
    const responseText = resJson.candidates?.[0]?.content?.parts?.[0]?.text;
    
    if (!responseText) {
        throw new Error('Received an empty response from Gemini API.');
    }
    
    return JSON.parse(responseText);
}

// Master Alignment Execution Trigger
async function startResumeAlignment() {
    const sourceText = elements.sourceResumeText.value.trim();
    const jdText = elements.jdText.value.trim();
    
    if (!sourceText) {
        showToast('Please insert your source resume details first.', 'error');
        return;
    }
    
    if (!jdText) {
        showToast('Please insert the target job description to align against.', 'error');
        return;
    }
    
    const isMock = !state.apiKey;
    const duration = isMock ? 2500 : 4000; // time window for display purposes
    
    runLoadingAnimation(duration, async () => {
        try {
            let result;
            if (isMock) {
                result = generateMockAlignment(sourceText, jdText);
            } else {
                result = await generateGeminiAlignment(sourceText, jdText, state.apiKey);
            }
            
            // Post-process to ensure correct role merging and certification injection
            result.alignedResume = postProcessAlignedResume(result.alignedResume, jdText, sourceText);
            
            // Build new alignment state
            const cleanTitle = extractRoleNameFromJd(jdText);
            
            state.currentAlignment = {
                id: state.currentAlignment.id || Date.now(),
                title: cleanTitle,
                sourceResume: sourceText,
                targetJd: jdText,
                alignedResume: result.alignedResume,
                preScore: result.preScore,
                postScore: result.postScore,
                matchedKeywords: result.matchedKeywords,
                missingKeywords: result.missingKeywords,
                modificationsCount: result.modificationsCount,
                timestamp: state.currentAlignment.timestamp || new Date().toLocaleString()
            };
            
            // Save to state history
            saveCurrentAlignmentToHistory();
            
            // Load dashboard data & transition
            loadAlignmentToResultsView();
            showScreen('results');
            showToast('Resume successfully aligned with Job Description!', 'success');
            
        } catch (err) {
            console.error(err);
            showScreen('input');
            const errMsg = err.message || '';
            if (errMsg.includes('denied access') || errMsg.includes('API key') || errMsg.includes('Forbidden') || errMsg.includes('project')) {
                // Show custom details modal
                elements.apiErrorDetails.textContent = errMsg;
                elements.apiErrorModal.classList.add('active');
            } else {
                showToast(`Alignment process failed: ${errMsg}`, 'error');
            }
        }
    });
}

// Helper: Extract job title from JD text
function extractRoleNameFromJd(jd) {
    const lines = jd.split('\n');
    // Read first 2 non-empty lines
    const candidateLines = lines.map(l => l.trim()).filter(l => l.length > 5).slice(0, 2);
    
    if (candidateLines.length > 0) {
        let firstLine = candidateLines[0];
        // Clean markdown indicators
        firstLine = firstLine.replace(/[#*`_]/g, '').trim();
        if (firstLine.length > 40) {
            firstLine = firstLine.substring(0, 37) + '...';
        }
        return `Align to: ${firstLine}`;
    }
    return 'Aligned Resume ' + new Date().toLocaleDateString();
}

// Save Alignment Details in History Array & Sync LocalStorage
function saveCurrentAlignmentToHistory() {
    const idx = state.history.findIndex(item => item.id === state.currentAlignment.id);
    
    if (idx !== -1) {
        // update existing item
        state.history[idx] = { ...state.currentAlignment };
    } else {
        // insert new at beginning
        state.history.unshift({ ...state.currentAlignment });
    }
    
    // Cap history length at 25 items
    if (state.history.length > 25) {
        state.history.pop();
    }
    
    localStorage.setItem('alignment_history', JSON.stringify(state.history));
    renderHistoryList();
}

// Render list items in sidebar history panel
function renderHistoryList() {
    elements.historyList.innerHTML = '';
    
    if (state.history.length === 0) {
        elements.historyList.innerHTML = '<div class="no-history-msg">No previous alignments</div>';
        return;
    }
    
    state.history.forEach(item => {
        const activeClass = state.currentAlignment.id === item.id ? 'active' : '';
        
        const historyItem = document.createElement('div');
        historyItem.className = `history-item ${activeClass}`;
        historyItem.dataset.id = item.id;
        
        historyItem.innerHTML = `
            <span class="job-title" title="${item.title}">${item.title}</span>
            <div class="item-meta">
                <span>${item.timestamp.split(',')[0]}</span>
                <span class="item-score">${item.preScore}% ➔ ${item.postScore}%</span>
            </div>
            <button class="btn-delete-history" title="Delete record">
                <i class="fa-solid fa-trash-can"></i>
            </button>
        `;
        
        // Load history event
        historyItem.addEventListener('click', (e) => {
            // If clicking delete trash icon, don't trigger load
            if (e.target.closest('.btn-delete-history')) {
                deleteHistoryItem(item.id);
                return;
            }
            loadPastAlignment(item.id);
        });
        
        elements.historyList.appendChild(historyItem);
    });
}

// Load chosen history items
function loadPastAlignment(id) {
    const item = state.history.find(h => h.id === id);
    if (!item) return;
    
    state.currentAlignment = { ...item };
    
    // Pre-populate text fields in inputs
    elements.sourceResumeText.value = item.sourceResume;
    elements.sourceCharCount.textContent = `${item.sourceResume.length.toLocaleString()} chars`;
    elements.jdText.value = item.targetJd;
    elements.jdCharCount.textContent = `${item.targetJd.length.toLocaleString()} chars`;
    
    // Load Results Dashboard
    loadAlignmentToResultsView();
    showScreen('results');
    
    // Update active visual list indicators
    document.querySelectorAll('.history-item').forEach(el => {
        el.classList.toggle('active', el.dataset.id === String(id));
    });
    
    showToast(`Loaded: ${item.title}`, 'info');
}

// Delete item
function deleteHistoryItem(id) {
    state.history = state.history.filter(h => h.id !== id);
    localStorage.setItem('alignment_history', JSON.stringify(state.history));
    
    // If deleted the active view, reset
    if (state.currentAlignment.id === id) {
        resetWorkspaceState();
        showScreen('input');
    }
    
    renderHistoryList();
    showToast('Record deleted from history', 'info');
}

// Render loaded state details to dashboard comparison components
function loadAlignmentToResultsView() {
    const align = state.currentAlignment;
    
    // Set Header
    elements.workspaceTitle.textContent = align.title;
    elements.workspaceSubtitle.textContent = `Aligned on ${align.timestamp}`;
    
    // Set Score Ring Gauges
    // 1. Pre Score Ring
    elements.preScoreNumber.textContent = align.preScore || 0;
    const preStrokeOffset = 314 - (314 * (align.preScore || 0)) / 100;
    elements.preScoreRingProgress.style.strokeDashoffset = preStrokeOffset;
    
    if ((align.preScore || 0) >= 80) {
        elements.preScoreRingProgress.style.stroke = 'var(--green)';
    } else if ((align.preScore || 0) >= 60) {
        elements.preScoreRingProgress.style.stroke = 'var(--yellow)';
    } else {
        elements.preScoreRingProgress.style.stroke = 'var(--red)';
    }

    // 2. Post Score Ring
    elements.postScoreNumber.textContent = align.postScore || 0;
    const postStrokeOffset = 314 - (314 * (align.postScore || 0)) / 100;
    elements.postScoreRingProgress.style.strokeDashoffset = postStrokeOffset;
    
    if ((align.postScore || 0) >= 80) {
        elements.postScoreRingProgress.style.stroke = 'var(--green)';
    } else if ((align.postScore || 0) >= 60) {
        elements.postScoreRingProgress.style.stroke = 'var(--yellow)';
    } else {
        elements.postScoreRingProgress.style.stroke = 'var(--red)';
    }
    
    // Dashboard Stats
    elements.statMatches.textContent = align.matchedKeywords.length;
    elements.statMissing.textContent = align.missingKeywords.length;
    elements.statChanges.textContent = align.modificationsCount;
    
    // Keyword Pills
    elements.matchedKeywordsContainer.innerHTML = align.matchedKeywords.map(
        k => `<span class="keyword-pill matched">${k}</span>`
    ).join('') || '<span class="text-muted text-xs">None identified</span>';
    
    elements.missingKeywordsContainer.innerHTML = align.missingKeywords.map(
        k => `<span class="keyword-pill missing">${k}</span>`
    ).join('') || '<span class="text-muted text-xs">None identified</span>';
    
    const hasMarked = typeof marked !== 'undefined';

    // Original Resume Rendering (Parsed with Marked.js)
    if (elements.sourceResumeText.value.trim().startsWith('#') || elements.sourceResumeText.value.trim().includes('\n*')) {
        let originalHtml = hasMarked ? marked.parse(align.sourceResume) : align.sourceResume;
        elements.originalResumeViewer.innerHTML = wrapResumeSections(originalHtml);
    } else {
        // Fallback for simple line-break plain text
        let originalHtml = align.sourceResume.split('\n').map(l => `<p>${l}</p>`).join('');
        elements.originalResumeViewer.innerHTML = wrapResumeSections(originalHtml);
    }
    
    // Aligned Tailored Resume Diff Highlight Rendering
    const diffHtml = parseDiffHighlighting(align.alignedResume);
    let renderedHtml = hasMarked ? marked.parse(diffHtml) : diffHtml;
    elements.alignedResumeViewer.innerHTML = wrapResumeSections(renderedHtml);
    
    // Ensure active template class is applied to viewers
    applyTemplateStyle(state.selectedTemplate || 'sharp');
    
    // Editor fields
    elements.alignedResumeEditor.value = align.alignedResume;
}

// Aligned Resume Edit Modes
function enterEditMode() {
    elements.alignedResumeEditorContainer.classList.add('active');
    elements.btnEditAligned.innerHTML = '<i class="fa-solid fa-xmark"></i> Cancel';
    elements.btnEditAligned.className = 'btn btn-secondary btn-sm';
    elements.alignedResumeEditor.focus();
}

function cancelEditMode() {
    elements.alignedResumeEditorContainer.classList.remove('active');
    elements.btnEditAligned.innerHTML = '<i class="fa-solid fa-pen"></i> Edit';
    elements.btnEditAligned.className = 'btn btn-secondary btn-sm';
    // Restore editor content
    elements.alignedResumeEditor.value = state.currentAlignment.alignedResume;
}

function saveEditMode() {
    const updatedContent = elements.alignedResumeEditor.value.trim();
    if (!updatedContent) {
        showToast('Resume content cannot be completely empty.', 'error');
        return;
    }
    
    state.currentAlignment.alignedResume = updatedContent;
    
    // Re-save in history
    saveCurrentAlignmentToHistory();
    
    // Re-render
    const diffHtml = parseDiffHighlighting(updatedContent);
    let renderedHtml = typeof marked !== 'undefined' ? marked.parse(diffHtml) : diffHtml;
    elements.alignedResumeViewer.innerHTML = wrapResumeSections(renderedHtml);
    
    // Exit edit mode
    elements.alignedResumeEditorContainer.classList.remove('active');
    elements.btnEditAligned.innerHTML = '<i class="fa-solid fa-pen"></i> Edit';
    elements.btnEditAligned.className = 'btn btn-secondary btn-sm';
    
    showToast('Changes saved successfully!', 'success');
}

// Clipboard export helper
function copyMarkdownToClipboard() {
    // Remove custom ++ and ~~ highlights from copy text to keep it professional
    const cleanMarkdown = state.currentAlignment.alignedResume
        .replace(/\+\+/g, '')
        .replace(/~~/g, '');
        
    navigator.clipboard.writeText(cleanMarkdown)
        .then(() => showToast('Clean tailored markdown copied to clipboard!', 'success'))
        .catch(err => showToast('Failed to copy text: ' + err.message, 'error'));
}

// Direct Download Button handler (Markdown with professional output name)
function downloadAlignedResumeFile() {
    const cleanMarkdown = state.currentAlignment.alignedResume
        .replace(/\+\+/g, '')
        .replace(/~~/g, '');
        
    const blob = new Blob([cleanMarkdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    
    const a = document.createElement('a');
    a.href = url;
    a.download = `Suhas_Dhumal_CV.md`;
    a.click();
    
    setTimeout(() => URL.revokeObjectURL(url), 100);
    showToast('Aligned resume downloaded as "Suhas_Dhumal_CV.md"', 'success');
}

// Text File Download
function downloadMarkdownAsText() {
    const cleanMarkdown = state.currentAlignment.alignedResume
        .replace(/\+\+/g, '')
        .replace(/~~/g, '');
        
    const blob = new Blob([cleanMarkdown], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    
    const a = document.createElement('a');
    a.href = url;
    a.download = `Suhas_Dhumal_CV.txt`;
    a.click();
    
    setTimeout(() => URL.revokeObjectURL(url), 100);
    showToast('Text resume downloaded as "Suhas_Dhumal_CV.txt"', 'success');
}

// JSON Package Download
function downloadAlignmentPackageJson() {
    const payload = {
        meta: {
            title: state.currentAlignment.title,
            timestamp: state.currentAlignment.timestamp,
            preScore: state.currentAlignment.preScore,
            postScore: state.currentAlignment.postScore,
            matchedKeywords: state.currentAlignment.matchedKeywords,
            missingKeywords: state.currentAlignment.missingKeywords
        },
        originalResume: state.currentAlignment.sourceResume,
        targetJd: state.currentAlignment.targetJd,
        alignedResume: state.currentAlignment.alignedResume
    };
    
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    
    const a = document.createElement('a');
    a.href = url;
    a.download = `Suhas_Dhumal_CV_DataPack.json`;
    a.click();
    
    setTimeout(() => URL.revokeObjectURL(url), 100);
    showToast('JSON backup package downloaded.', 'success');
}

// Browser Print integration (Customized print styles filter results card to white background A4 page)
function printResumeToPdf() {
    if (window.AndroidInterface && window.AndroidInterface.printResume) {
        showToast('Preparing native print job...', 'info');
        window.AndroidInterface.printResume();
    } else {
        const oldTitle = document.title;
        document.title = 'Suhas_Dhumal_CV';
        showToast('Opening print dialog. Set layout to Portrait & Background Graphics: ON for best results.', 'info');
        window.print();
        setTimeout(() => {
            document.title = oldTitle;
        }, 1000);
    }
}
