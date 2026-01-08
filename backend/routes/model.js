import express from 'express';
import axios from 'axios';
import Generation from '../models/Generation.js';
import { protect } from '../middleware/auth.js';
import { updateUserStats } from '../utils/gamification.js';

const router = express.Router();

// @route   POST /api/model/generate
// @desc    Generate text from trained model
// @access  Private
router.post('/generate', protect, async (req, res) => {
  try {
    const { prompt, parameters, trainingId } = req.body;

    if (!prompt) {
      return res.status(400).json({ message: 'Prompt is required' });
    }

    // Send generation request to Python backend
    const pythonApiUrl = process.env.PYTHON_API_URL || 'http://localhost:5001';
    
    const response = await axios.post(`${pythonApiUrl}/api/model/generate`, {
      prompt,
      parameters: parameters || {},
      trainingId
    });

    // Save generation to database
    const generation = await Generation.create({
      userId: req.user._id,
      trainingId,
      prompt,
      generatedText: response.data.text,
      parameters: parameters || {},
      metadata: response.data.metadata || {}
    });

    // Mettre à jour les stats et XP de l'utilisateur
    const statsUpdate = await updateUserStats(req.user._id, 'generation');

    res.json({
      success: true,
      generation,
      text: response.data.text,
      gamification: statsUpdate
    });
  } catch (error) {
    res.status(500).json({ 
      message: error.response?.data?.message || error.message 
    });
  }
});

// @route   GET /api/model/generations
// @desc    Get user's generation history
// @access  Private
router.get('/generations', protect, async (req, res) => {
  try {
    const generations = await Generation.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .limit(50);

    res.json({ success: true, generations });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   GET /api/model/info
// @desc    Get model information
// @access  Private
router.get('/info', protect, async (req, res) => {
  try {
    const pythonApiUrl = process.env.PYTHON_API_URL || 'http://localhost:5001';
    const response = await axios.get(`${pythonApiUrl}/api/model/info`);

    res.json({ success: true, modelInfo: response.data });
  } catch (error) {
    res.status(500).json({ 
      message: error.response?.data?.message || error.message 
    });
  }
});

export default router;
