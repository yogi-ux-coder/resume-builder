import React, { useState, createContext, useContext } from 'react';
import axios from 'axios';
import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';
import './App.css';

const API = process.env.REACT_APP_API_URL || 'https://resume-builder-backend-npm-start.onrender.com';

// Create Auth Context
const AuthContext = createContext();

// API base URL
// const API = 'http://localhost:5000/api';

// PDF Export Function
// Enhanced PDF Export Function with Multi-page Support
export const exportToPDF = async (elementId, filename = 'resume.pdf') => {
  const input = document.getElementById(elementId);
  
  if (!input) {
    alert('Preview content not found!');
    return;
  }

  try {
    // Show loading state
    const originalText = document.querySelector('.export-btn')?.textContent;
    if (document.querySelector('.export-btn')) {
      document.querySelector('.export-btn').textContent = '🔄 Generating PDF...';
      document.querySelector('.export-btn').disabled = true;
    }

    const pdf = new jsPDF('p', 'mm', 'a4');
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    
    // Capture the element with higher quality
    const canvas = await html2canvas(input, {
      scale: 2, // Higher quality
      useCORS: true,
      logging: false,
      backgroundColor: '#ffffff',
      width: input.scrollWidth,
      height: input.scrollHeight,
      windowWidth: input.scrollWidth,
      windowHeight: input.scrollHeight
    });

    const imgData = canvas.toDataURL('image/png');
    const imgWidth = pageWidth - 20; // Margin of 10mm on each side
    const imgHeight = (canvas.height * imgWidth) / canvas.width;

    let heightLeft = imgHeight;
    let position = 10; // Start 10mm from top
    let page = 1;

    // Add first page
    pdf.addImage(imgData, 'PNG', 10, position, imgWidth, imgHeight);
    heightLeft -= pageHeight;

    // Add additional pages if content is too long
    while (heightLeft >= 0) {
      position = heightLeft - imgHeight + 10; // Adjust position for new page
      pdf.addPage();
      pdf.addImage(imgData, 'PNG', 10, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;
      page++;
    }

    // Add page numbers if multiple pages
    if (page > 1) {
      const totalPages = pdf.internal.getNumberOfPages();
      for (let i = 1; i <= totalPages; i++) {
        pdf.setPage(i);
        pdf.setFontSize(10);
        pdf.setTextColor(100);
        pdf.text(`Page ${i} of ${totalPages}`, pageWidth - 20, pageHeight - 10);
      }
    }

    pdf.save(filename);
    
    // Restore button state
    if (document.querySelector('.export-btn')) {
      document.querySelector('.export-btn').textContent = originalText;
      document.querySelector('.export-btn').disabled = false;
    }

  } catch (error) {
    console.error('PDF export error:', error);
    alert('Error generating PDF. Please try again.');
    
    // Restore button state on error
    if (document.querySelector('.export-btn')) {
      document.querySelector('.export-btn').textContent = 'Export PDF';
      document.querySelector('.export-btn').disabled = false;
    }
  }
};

function App() {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [currentView, setCurrentView] = useState('login');
  const [resumeData, setResumeData] = useState(null);

  // Login function
  const login = async (email, password) => {
    try {
      const response = await axios.post(`${API}/auth/login`, { email, password });
      const { token, user } = response.data;
      localStorage.setItem('token', token);
      setToken(token);
      setUser(user);
      setCurrentView('resume');
      loadResume();
      return { success: true };
    } catch (error) {
      return { success: false, error: error.response?.data?.message || 'Login failed' };
    }
  };

  // Register function
  const register = async (name, email, password) => {
    try {
      const response = await axios.post(`${API}/auth/register`, { name, email, password });
      const { token, user } = response.data;
      localStorage.setItem('token', token);
      setToken(token);
      setUser(user);
      setCurrentView('resume');
      loadResume();
      return { success: true };
    } catch (error) {
      return { success: false, error: error.response?.data?.message || 'Registration failed' };
    }
  };

  // Load resume data
  const loadResume = async () => {
    try {
      const response = await axios.get(`${API}/resume`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setResumeData(response.data);
    } catch (error) {
      console.log('Error loading resume:', error);
    }
  };

  // Save resume data
  const saveResume = async (data) => {
    try {
      await axios.put(`${API}/resume`, data, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setResumeData(data);
      return { success: true };
    } catch (error) {
      return { success: false, error: 'Save failed' };
    }
  };

  // Logout function
  const logout = () => {
    localStorage.removeItem('token');
    setToken(null);
    setUser(null);
    setCurrentView('login');
  };

  return (
    <AuthContext.Provider value={{ user, token, login, register, logout }}>
      <div className="App">
        <header className="app-header">
          <h1>🚀 Resume Builder</h1>
          {user && (
            <div className="user-info">
              <span>Welcome, {user.name}</span>
              <button onClick={logout} className="logout-btn">Logout</button>
            </div>
          )}
        </header>

        <main>
          {!user ? (
            currentView === 'login' ? (
              <LoginForm onLogin={login} onSwitchView={() => setCurrentView('register')} />
            ) : (
              <RegisterForm onRegister={register} onSwitchView={() => setCurrentView('login')} />
            )
          ) : (
            <ResumeBuilder 
              resumeData={resumeData} 
              onSave={saveResume} 
              onLoad={loadResume}
            />
          )}
        </main>
      </div>
    </AuthContext.Provider>
  );
}

// Login Form Component
function LoginForm({ onLogin, onSwitchView }) {
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    const result = await onLogin(formData.email, formData.password);
    setLoading(false);
    if (!result.success) {
      alert(result.error);
    }
  };

  return (
    <div className="auth-form">
      <h2>Login</h2>
      <form onSubmit={handleSubmit}>
        <input
          type="email"
          placeholder="Email"
          value={formData.email}
          onChange={(e) => setFormData({...formData, email: e.target.value})}
          required
        />
        <input
          type="password"
          placeholder="Password"
          value={formData.password}
          onChange={(e) => setFormData({...formData, password: e.target.value})}
          required
        />
        <button type="submit" disabled={loading}>
          {loading ? 'Logging in...' : 'Login'}
        </button>
      </form>
      <p>Don't have an account? <button onClick={onSwitchView} className="link-btn">Register</button></p>
    </div>
  );
}

// Register Form Component
function RegisterForm({ onRegister, onSwitchView }) {
  const [formData, setFormData] = useState({ name: '', email: '', password: '' });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    const result = await onRegister(formData.name, formData.email, formData.password);
    setLoading(false);
    if (!result.success) {
      alert(result.error);
    }
  };

  return (
    <div className="auth-form">
      <h2>Register</h2>
      <form onSubmit={handleSubmit}>
        <input
          type="text"
          placeholder="Full Name"
          value={formData.name}
          onChange={(e) => setFormData({...formData, name: e.target.value})}
          required
        />
        <input
          type="email"
          placeholder="Email"
          value={formData.email}
          onChange={(e) => setFormData({...formData, email: e.target.value})}
          required
        />
        <input
          type="password"
          placeholder="Password"
          value={formData.password}
          onChange={(e) => setFormData({...formData, password: e.target.value})}
          required
        />
        <button type="submit" disabled={loading}>
          {loading ? 'Registering...' : 'Register'}
        </button>
      </form>
      <p>Already have an account? <button onClick={onSwitchView} className="link-btn">Login</button></p>
    </div>
  );
}

// Resume Builder Component (COMPLETE WITH ALL 3 PHASES)
function ResumeBuilder({ resumeData, onSave, onLoad }) {
  const [formData, setFormData] = useState(resumeData || {
    personalInfo: { name: '', email: '', phone: '', location: '', summary: '' },
    education: [{ institution: '', degree: '', year: '', grade: '' }],
    experience: [{ company: '', position: '', duration: '', description: '' }],
    skills: [],
    projects: [{ title: '', description: '', technologies: [] }]
  });
  
  const [currentSkill, setCurrentSkill] = useState('');
  const [currentTemplate, setCurrentTemplate] = useState('modern');
  const [isGeneratingAI, setIsGeneratingAI] = useState(false);

  // Update form data when resumeData changes
  React.useEffect(() => {
    if (resumeData) {
      setFormData(resumeData);
    }
  }, [resumeData]);

  // Save resume function
  const handleSave = async () => {
    const result = await onSave(formData);
    if (result.success) {
      alert('Resume saved successfully!');
    } else {
      alert('Error saving resume');
    }
  };

  // Add skill function
  const addSkill = () => {
    if (currentSkill.trim()) {
      setFormData({
        ...formData,
        skills: [...formData.skills, currentSkill.trim()]
      });
      setCurrentSkill('');
    }
  };

  // Remove skill function
  const removeSkill = (indexToRemove) => {
    setFormData({
      ...formData,
      skills: formData.skills.filter((_, index) => index !== indexToRemove)
    });
  };

  // PHASE 2: AI FEATURES
  const generateAISummary = async () => {
    setIsGeneratingAI(true);
    
    // Simulate AI API call delay
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    const skills = formData.skills.length > 0 ? formData.skills.join(', ') : 'web development';
    const experience = formData.experience.length > 0 ? formData.experience[0]?.position : 'software development';
    const education = formData.education.length > 0 ? formData.education[0]?.degree : 'technical field';
    
    const summaries = [
      `Experienced ${experience} professional with strong skills in ${skills}. Proven track record of delivering high-quality solutions and passionate about creating efficient, scalable applications.`,
      
      `Skilled ${experience} specialist with expertise in ${skills}. Strong background in ${education} with excellent problem-solving abilities and commitment to continuous learning.`,
      
      `Results-driven ${experience} expert proficient in ${skills}. Dedicated to writing clean, maintainable code and collaborating effectively in team environments.`,
      
      `Innovative ${experience} developer with comprehensive knowledge of ${skills}. Excellent analytical skills and passion for building user-centric applications.`
    ];
    
    const randomSummary = summaries[Math.floor(Math.random() * summaries.length)];
    
    setFormData({
      ...formData,
      personalInfo: {
        ...formData.personalInfo,
        summary: randomSummary
      }
    });
    
    setIsGeneratingAI(false);
  };

  // AI Skill Suggester
  const suggestSkills = () => {
    const techSkills = ['JavaScript', 'React', 'Node.js', 'MongoDB', 'Express.js', 'Python', 'Git', 'REST APIs'];
    const softSkills = ['Problem Solving', 'Team Collaboration', 'Communication', 'Agile Methodology'];
    
    const suggestedSkills = [...techSkills, ...softSkills]
      .filter(skill => !formData.skills.includes(skill))
      .slice(0, 4);
    
    if (suggestedSkills.length > 0) {
      setFormData({
        ...formData,
        skills: [...formData.skills, ...suggestedSkills]
      });
      alert(`Added suggested skills: ${suggestedSkills.join(', ')}`);
    } else {
      alert('No new skills to suggest!');
    }
  };

  // PHASE 3: IMPORT FEATURES
  const importFromLinkedIn = () => {
    const linkedInData = {
      name: "Yogiraj Makar",
      headline: "Full Stack Developer | MERN Stack Specialist",
      summary: "Experienced Full Stack Developer with 3+ years of expertise in JavaScript, React, Node.js, and MongoDB. Passionate about building scalable web applications and solving complex problems. Strong collaborator in agile teams.",
      skills: ["JavaScript", "React", "Node.js", "MongoDB", "Express.js", "Git", "REST APIs", "HTML5", "CSS3", "TypeScript"],
      experience: [
        {
          company: "Tech Solutions Inc",
          position: "Senior Full Stack Developer",
          duration: "2022 - Present",
          description: "Led development of multiple web applications using MERN stack. Improved application performance by 40% and mentored junior developers."
        }
      ],
      education: [
        {
          institution: "University of Technology",
          degree: "Bachelor of Computer Science",
          year: "2021",
          grade: "3.8 GPA"
        }
      ]
    };
    
    setFormData({
      ...formData,
      personalInfo: {
        ...formData.personalInfo,
        name: linkedInData.name,
        summary: linkedInData.summary
      },
      skills: [...new Set([...formData.skills, ...linkedInData.skills])],
      experience: [...formData.experience, ...linkedInData.experience],
      education: [...formData.education, ...linkedInData.education]
    });
    
    alert('✅ LinkedIn data imported successfully!');
  };

  const importFromGitHub = () => {
    const githubData = {
      skills: ["Git", "GitHub", "CI/CD", "Docker", "AWS", "Linux"],
      projects: [
        {
          title: "E-Commerce Platform",
          description: "Full-stack e-commerce solution with React and Node.js",
          technologies: ["React", "Node.js", "MongoDB", "Stripe API"]
        },
        {
          title: "Task Management App",
          description: "Collaborative task management application",
          technologies: ["React", "Firebase", "Material-UI"]
        }
      ]
    };
    
    setFormData({
      ...formData,
      skills: [...new Set([...formData.skills, ...githubData.skills])],
      projects: [...formData.projects, ...githubData.projects]
    });
    
    alert('✅ GitHub data imported successfully!');
  };

  const handleResumeUpload = (event) => {
    const file = event.target.files[0];
    if (file) {
      alert(`📄 Resume "${file.name}" uploaded! Parsing would happen here in production.`);
      
      const parsedData = {
        skills: ["JSON", "Data Parsing", "File Processing", "Analytical Skills"],
        experience: [
          {
            company: "Previous Employer",
            position: "Software Engineer",
            duration: "2020 - 2022",
            description: "Developed and maintained web applications"
          }
        ]
      };
      
      setFormData({
        ...formData,
        skills: [...new Set([...formData.skills, ...parsedData.skills])],
        experience: [...formData.experience, ...parsedData.experience]
      });
    }
  };

  return (
    <div className="resume-builder">
      {/* Header */}
      <div className="builder-header">
        <h2>Build Your Resume</h2>
        <div className="header-actions">
          <button onClick={handleSave} className="save-btn">Save Resume</button>
          <button 
            onClick={() => exportToPDF('resume-preview-content')} 
            className="export-btn"
          >
            Export PDF
          </button>
        </div>
      </div>

      {/* PHASE 1: Template Selector */}
      <div className="template-selector">
        <h3>Choose Template</h3>
        <div className="template-options">
          <div 
            className={`template-option ${currentTemplate === 'modern' ? 'active' : ''}`}
            onClick={() => setCurrentTemplate('modern')}
          >
            <div className="template-preview modern-preview">
              <div className="preview-header"></div>
              <div className="preview-content-short"></div>
            </div>
            <span>Modern</span>
          </div>
          
          <div 
            className={`template-option ${currentTemplate === 'professional' ? 'active' : ''}`}
            onClick={() => setCurrentTemplate('professional')}
          >
            <div className="template-preview professional-preview">
              <div className="preview-sidebar"></div>
              <div className="preview-main"></div>
            </div>
            <span>Professional</span>
          </div>
          
          <div 
            className={`template-option ${currentTemplate === 'creative' ? 'active' : ''}`}
            onClick={() => setCurrentTemplate('creative')}
          >
            <div className="template-preview creative-preview">
              <div className="preview-creative-header"></div>
              <div className="preview-creative-content"></div>
            </div>
            <span>Creative</span>
          </div>
        </div>
      </div>

      {/* PHASE 3: Import Section */}
      <div className="import-section">
        <h3>Quick Import</h3>
        <div className="import-options">
          <button 
            onClick={importFromLinkedIn}
            className="import-btn linkedin"
          >
            <span className="import-icon">💼</span>
            Import from LinkedIn
          </button>
          
          <button 
            onClick={importFromGitHub}
            className="import-btn github"
          >
            <span className="import-icon">🐙</span>
            Import from GitHub
          </button>
          
          <label className="import-btn upload">
            <span className="import-icon">📄</span>
            Upload Resume
            <input 
              type="file" 
              accept=".pdf,.doc,.docx" 
              onChange={handleResumeUpload}
              style={{ display: 'none' }}
            />
          </label>
        </div>
        <p className="import-note">Note: These are mock imports for demonstration</p>
      </div>

      <div className="resume-form">
        {/* Personal Information with AI */}
        <section className="form-section">
          <h3>Personal Information</h3>
          
          {/* PHASE 2: AI Summary Generator */}
          <div className="ai-actions">
            <button 
              type="button" 
              onClick={generateAISummary}
              disabled={isGeneratingAI}
              className="ai-btn"
            >
              {isGeneratingAI ? '🔄 Generating...' : '🤖 AI Generate Summary'}
            </button>
          </div>
          
          <div className="form-grid">
            <input
              type="text"
              placeholder="Full Name"
              value={formData.personalInfo.name}
              onChange={(e) => setFormData({
                ...formData,
                personalInfo: { ...formData.personalInfo, name: e.target.value }
              })}
            />
            <input
              type="email"
              placeholder="Email"
              value={formData.personalInfo.email}
              onChange={(e) => setFormData({
                ...formData,
                personalInfo: { ...formData.personalInfo, email: e.target.value }
              })}
            />
            <input
              type="text"
              placeholder="Phone"
              value={formData.personalInfo.phone}
              onChange={(e) => setFormData({
                ...formData,
                personalInfo: { ...formData.personalInfo, phone: e.target.value }
              })}
            />
            <input
              type="text"
              placeholder="Location"
              value={formData.personalInfo.location}
              onChange={(e) => setFormData({
                ...formData,
                personalInfo: { ...formData.personalInfo, location: e.target.value }
              })}
            />
          </div>
          <textarea
            placeholder="Professional Summary"
            value={formData.personalInfo.summary}
            onChange={(e) => setFormData({
              ...formData,
              personalInfo: { ...formData.personalInfo, summary: e.target.value }
            })}
            rows="3"
          />
        </section>

        {/* Education */}
        <section className="form-section">
          <h3>Education</h3>
          {formData.education.map((edu, index) => (
            <div key={index} className="form-grid">
              <input
                type="text"
                placeholder="Institution"
                value={edu.institution}
                onChange={(e) => {
                  const newEducation = [...formData.education];
                  newEducation[index].institution = e.target.value;
                  setFormData({ ...formData, education: newEducation });
                }}
              />
              <input
                type="text"
                placeholder="Degree"
                value={edu.degree}
                onChange={(e) => {
                  const newEducation = [...formData.education];
                  newEducation[index].degree = e.target.value;
                  setFormData({ ...formData, education: newEducation });
                }}
              />
              <input
                type="text"
                placeholder="Year"
                value={edu.year}
                onChange={(e) => {
                  const newEducation = [...formData.education];
                  newEducation[index].year = e.target.value;
                  setFormData({ ...formData, education: newEducation });
                }}
              />
              <input
                type="text"
                placeholder="Grade"
                value={edu.grade}
                onChange={(e) => {
                  const newEducation = [...formData.education];
                  newEducation[index].grade = e.target.value;
                  setFormData({ ...formData, education: newEducation });
                }}
              />
            </div>
          ))}
        </section>

        {/* Skills with AI */}
        <section className="form-section">
          <h3>Skills</h3>
          
          {/* PHASE 2: AI Skill Suggester */}
          <div className="ai-actions">
            <button 
              type="button" 
              onClick={suggestSkills}
              className="ai-btn secondary"
            >
              🚀 AI Suggest Skills
            </button>
          </div>
          
          <div className="skills-input">
            <input
              type="text"
              placeholder="Add a skill"
              value={currentSkill}
              onChange={(e) => setCurrentSkill(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && addSkill()}
            />
            <button onClick={addSkill}>Add</button>
          </div>
          <div className="skills-list">
            {formData.skills.map((skill, index) => (
              <span key={index} className="skill-tag">
                {skill}
                <button 
                  onClick={() => removeSkill(index)}
                  className="remove-skill"
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        </section>

        {/* Experience */}
        <section className="form-section">
          <h3>Work Experience</h3>
          {formData.experience.map((exp, index) => (
            <div key={index} className="form-grid">
              <input
                type="text"
                placeholder="Company"
                value={exp.company}
                onChange={(e) => {
                  const newExperience = [...formData.experience];
                  newExperience[index].company = e.target.value;
                  setFormData({ ...formData, experience: newExperience });
                }}
              />
              <input
                type="text"
                placeholder="Position"
                value={exp.position}
                onChange={(e) => {
                  const newExperience = [...formData.experience];
                  newExperience[index].position = e.target.value;
                  setFormData({ ...formData, experience: newExperience });
                }}
              />
              <input
                type="text"
                placeholder="Duration"
                value={exp.duration}
                onChange={(e) => {
                  const newExperience = [...formData.experience];
                  newExperience[index].duration = e.target.value;
                  setFormData({ ...formData, experience: newExperience });
                }}
              />
              <textarea
                placeholder="Description"
                value={exp.description}
                onChange={(e) => {
                  const newExperience = [...formData.experience];
                  newExperience[index].description = e.target.value;
                  setFormData({ ...formData, experience: newExperience });
                }}
                rows="2"
              />
            </div>
          ))}
        </section>

        {/* Projects */}
        <section className="form-section">
          <h3>Projects</h3>
          {formData.projects.map((project, index) => (
            <div key={index} className="form-grid">
              <input
                type="text"
                placeholder="Project Title"
                value={project.title}
                onChange={(e) => {
                  const newProjects = [...formData.projects];
                  newProjects[index].title = e.target.value;
                  setFormData({ ...formData, projects: newProjects });
                }}
              />
              <textarea
                placeholder="Project Description"
                value={project.description}
                onChange={(e) => {
                  const newProjects = [...formData.projects];
                  newProjects[index].description = e.target.value;
                  setFormData({ ...formData, projects: newProjects });
                }}
                rows="2"
              />
              <input
                type="text"
                placeholder="Technologies (comma separated)"
                value={project.technologies.join(', ')}
                onChange={(e) => {
                  const newProjects = [...formData.projects];
                  newProjects[index].technologies = e.target.value.split(',').map(tech => tech.trim());
                  setFormData({ ...formData, projects: newProjects });
                }}
              />
            </div>
          ))}
        </section>
      </div>

      {/* Resume Preview with Templates */}
      <div className="resume-preview">
        <h3>Live Preview - {currentTemplate.charAt(0).toUpperCase() + currentTemplate.slice(1)} Template</h3>
        <div className={`preview-content template-${currentTemplate}`} id="resume-preview-content">
          
          {/* Modern Template */}
          {currentTemplate === 'modern' && (
            <div className="modern-template">
              <div className="modern-header">
                <h2>{formData.personalInfo.name || 'Your Name'}</h2>
                <p className="contact-info">
                  {formData.personalInfo.email} | {formData.personalInfo.phone} | {formData.personalInfo.location}
                </p>
              </div>
              
              {formData.personalInfo.summary && (
                <div className="summary-section">
                  <h4>Summary</h4>
                  <p>{formData.personalInfo.summary}</p>
                </div>
              )}

              {formData.skills.length > 0 && (
                <div className="skills-section">
                  <h4>Skills</h4>
                  <div className="preview-skills">
                    {formData.skills.map((skill, index) => (
                      <span key={index} className="preview-skill">{skill}</span>
                    ))}
                  </div>
                </div>
              )}

              {formData.education.some(edu => edu.institution) && (
                <div className="education-section">
                  <h4>Education</h4>
                  {formData.education.map((edu, index) => (
                    edu.institution && (
                      <div key={index} className="education-item">
                        <strong>{edu.institution}</strong> - {edu.degree} ({edu.year}) {edu.grade && `- ${edu.grade}`}
                      </div>
                    )
                  ))}
                </div>
              )}

              {formData.experience.some(exp => exp.company) && (
                <div className="experience-section">
                  <h4>Experience</h4>
                  {formData.experience.map((exp, index) => (
                    exp.company && (
                      <div key={index} className="experience-item">
                        <strong>{exp.company}</strong> - {exp.position} ({exp.duration})
                        {exp.description && <p>{exp.description}</p>}
                      </div>
                    )
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Professional Template */}
          {currentTemplate === 'professional' && (
            <div className="professional-template">
              <div className="professional-header">
                <div className="name-title">
                  <h1>{formData.personalInfo.name || 'Your Name'}</h1>
                  {formData.personalInfo.summary && (
                    <p className="professional-title">{formData.personalInfo.summary.split('.')[0]}</p>
                  )}
                </div>
                <div className="contact-details">
                  <p>{formData.personalInfo.email}</p>
                  <p>{formData.personalInfo.phone}</p>
                  <p>{formData.personalInfo.location}</p>
                </div>
              </div>

              <div className="professional-content">
                {formData.experience.some(exp => exp.company) && (
                  <section className="professional-section">
                    <h2>Professional Experience</h2>
                    {formData.experience.map((exp, index) => (
                      exp.company && (
                        <div key={index} className="professional-item">
                          <div className="item-header">
                            <strong>{exp.position}</strong>
                            <span className="company">{exp.company}</span>
                            <span className="duration">{exp.duration}</span>
                          </div>
                          {exp.description && <p>{exp.description}</p>}
                        </div>
                      )
                    ))}
                  </section>
                )}

                {formData.education.some(edu => edu.institution) && (
                  <section className="professional-section">
                    <h2>Education</h2>
                    {formData.education.map((edu, index) => (
                      edu.institution && (
                        <div key={index} className="professional-item">
                          <div className="item-header">
                            <strong>{edu.degree}</strong>
                            <span className="institution">{edu.institution}</span>
                            <span className="year">{edu.year}</span>
                          </div>
                          {edu.grade && <p>Grade: {edu.grade}</p>}
                        </div>
                      )
                    ))}
                  </section>
                )}

                {formData.skills.length > 0 && (
                  <section className="professional-section">
                    <h2>Skills</h2>
                    <div className="skills-grid">
                      {formData.skills.map((skill, index) => (
                        <span key={index} className="professional-skill">{skill}</span>
                      ))}
                    </div>
                  </section>
                )}
              </div>
            </div>
          )}

          {/* Creative Template */}
          {currentTemplate === 'creative' && (
            <div className="creative-template">
              <div className="creative-sidebar">
                <div className="creative-profile">
                  <div className="profile-avatar">
                    {formData.personalInfo.name ? formData.personalInfo.name.charAt(0) : 'Y'}
                  </div>
                  <h2>{formData.personalInfo.name || 'Your Name'}</h2>
                  {formData.personalInfo.summary && (
                    <p className="creative-tagline">{formData.personalInfo.summary}</p>
                  )}
                </div>

                <div className="creative-contact">
                  <h3>Contact</h3>
                  <p>{formData.personalInfo.email}</p>
                  <p>{formData.personalInfo.phone}</p>
                  <p>{formData.personalInfo.location}</p>
                </div>

                {formData.skills.length > 0 && (
                  <div className="creative-skills">
                    <h3>Skills</h3>
                    {formData.skills.map((skill, index) => (
                      <div key={index} className="creative-skill">
                        <span>{skill}</span>
                        <div className="skill-bar">
                          <div className="skill-level" style={{width: `${Math.min(100, 70 + (index * 10))}%`}}></div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="creative-main">
                {formData.experience.some(exp => exp.company) && (
                  <section className="creative-section">
                    <h2>Experience</h2>
                    {formData.experience.map((exp, index) => (
                      exp.company && (
                        <div key={index} className="creative-item">
                          <h4>{exp.position}</h4>
                          <div className="creative-meta">
                            <span className="company">{exp.company}</span>
                            <span className="duration">{exp.duration}</span>
                          </div>
                          {exp.description && <p>{exp.description}</p>}
                        </div>
                      )
                    ))}
                  </section>
                )}

                {formData.education.some(edu => edu.institution) && (
                  <section className="creative-section">
                    <h2>Education</h2>
                    {formData.education.map((edu, index) => (
                      edu.institution && (
                        <div key={index} className="creative-item">
                          <h4>{edu.degree}</h4>
                          <div className="creative-meta">
                            <span className="institution">{edu.institution}</span>
                            <span className="year">{edu.year}</span>
                          </div>
                          {edu.grade && <p>Grade: {edu.grade}</p>}
                        </div>
                      )
                    ))}
                  </section>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default App;