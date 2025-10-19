const express = require('express');
const Resume = require('../models/Resume');
const auth = require('../middleware/auth');
const router = express.Router();

// Get user's resume
router.get('/', auth, async (req, res) => {
  try {
    let resume = await Resume.findOne({ userId: req.userId });
    
    if (!resume) {
      // Create empty resume if doesn't exist
      resume = new Resume({ 
        userId: req.userId,
        personalInfo: {},
        education: [],
        experience: [],
        skills: [],
        projects: []
      });
      await resume.save();
    }
    
    res.json(resume);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching resume', error: error.message });
  }
});

// Update resume
router.put('/', auth, async (req, res) => {
  try {
    const resume = await Resume.findOneAndUpdate(
      { userId: req.userId },
      { $set: req.body },
      { new: true, upsert: true }
    );
    
    res.json({ message: 'Resume updated successfully', resume });
  } catch (error) {
    res.status(500).json({ message: 'Error updating resume', error: error.message });
  }
});

module.exports = router;