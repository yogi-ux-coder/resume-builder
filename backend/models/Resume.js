const mongoose = require('mongoose');

const resumeSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  personalInfo: {
    name: String,
    email: String,
    phone: String,
    location: String,
    summary: String
  },
  education: [{
    institution: String,
    degree: String,
    year: String,
    grade: String
  }],
  experience: [{
    company: String,
    position: String,
    duration: String,
    description: String
  }],
  skills: [String],
  projects: [{
    title: String,
    description: String,
    technologies: [String]
  }]
}, { timestamps: true });

module.exports = mongoose.model('Resume', resumeSchema);