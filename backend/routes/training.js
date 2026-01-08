import express from 'express';
import axios from 'axios';
import Training from '../models/Training.js';
import { protect } from '../middleware/auth.js';
import { updateUserStats } from '../utils/gamification.js';

const router = express.Router();

// @route   POST /api/training/start
// @desc    Start a new training session
// @access  Private
router.post('/start', protect, async (req, res) => {
  try {
    const { modelName, config } = req.body;

    // Create training record
    const training = await Training.create({
      userId: req.user._id,
      modelName: modelName || 'GPT-2 Custom',
      config: config || {},
      status: 'pending',
      startTime: new Date()
    });

    // Send training request to Python backend
    const pythonApiUrl = process.env.PYTHON_API_URL || 'http://localhost:5001';
    
    try {
      const response = await axios.post(`${pythonApiUrl}/api/train/start`, {
        trainingId: training._id.toString(),
        config: training.config
      });

      training.status = 'running';
      await training.save();

      // Mettre à jour les stats et XP de l'utilisateur
      const statsUpdate = await updateUserStats(req.user._id, 'training_start');

      res.status(201).json({
        success: true,
        training,
        pythonResponse: response.data,
        gamification: statsUpdate
      });
    } catch (pythonError) {
      training.status = 'failed';
      training.logs.push({
        message: `Failed to start Python training: ${pythonError.message}`,
        level: 'error'
      });
      await training.save();
      
      res.status(500).json({
        success: false,
        message: 'Failed to start training on Python backend',
        training
      });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   POST /api/training/:id/stop
// @desc    Stop a training session
// @access  Private
router.post('/:id/stop', protect, async (req, res) => {
  try {
    const training = await Training.findById(req.params.id);

    if (!training) {
      return res.status(404).json({ message: 'Training not found' });
    }

    if (training.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    // Send stop request to Python backend
    const pythonApiUrl = process.env.PYTHON_API_URL || 'http://localhost:5001';
    await axios.post(`${pythonApiUrl}/api/train/stop`, {
      trainingId: training._id.toString()
    });

    training.status = 'cancelled';
    training.endTime = new Date();
    training.duration = training.endTime - training.startTime;
    await training.save();

    res.json({ success: true, training });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   GET /api/training
// @desc    Get all training sessions for user
// @access  Private
router.get('/', protect, async (req, res) => {
  try {
    const trainings = await Training.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .limit(20);

    res.json({ success: true, trainings });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   GET /api/training/:id
// @desc    Get single training session
// @access  Private
router.get('/:id', protect, async (req, res) => {
  try {
    const training = await Training.findById(req.params.id);

    if (!training) {
      return res.status(404).json({ message: 'Training not found' });
    }

    if (training.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    res.json({ success: true, training });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   PUT /api/training/:id/metrics
// @desc    Update training metrics (called by Python backend)
// @access  Public (should be secured with API key in production)
router.put('/:id/metrics', async (req, res) => {
  try {
    const training = await Training.findById(req.params.id);

    if (!training) {
      return res.status(404).json({ message: 'Training not found' });
    }

    // Update metrics
    training.metrics = { ...training.metrics, ...req.body.metrics };
    
    if (req.body.log) {
      training.logs.push(req.body.log);
    }

    if (req.body.checkpoint) {
      training.checkpoints.push(req.body.checkpoint);
    }

    await training.save();

    // Emit real-time update via Socket.IO
    const io = req.app.get('io');
    io.to(`training-${training._id}`).emit('training-update', training);

    res.json({ success: true, training });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   PUT /api/training/:id/complete
// @desc    Mark training as complete
// @access  Public
router.put('/:id/complete', async (req, res) => {
  try {
    const training = await Training.findById(req.params.id);

    if (!training) {
      return res.status(404).json({ message: 'Training not found' });
    }

    training.status = req.body.success ? 'completed' : 'failed';
    training.endTime = new Date();
    training.duration = training.endTime - training.startTime;
    training.modelPath = req.body.modelPath;

    if (req.body.log) {
      training.logs.push(req.body.log);
    }

    await training.save();

    // Mettre à jour les stats et XP si l'entraînement est terminé avec succès
    let statsUpdate = null;
    if (req.body.success && training.userId) {
      statsUpdate = await updateUserStats(training.userId, 'training_complete');
      
      // Mettre à jour les métriques de loss et perplexity si disponibles
      if (training.metrics?.loss) {
        await updateUserStats(training.userId, 'loss', training.metrics.loss);
      }
      if (training.metrics?.perplexity) {
        await updateUserStats(training.userId, 'perplexity', training.metrics.perplexity);
      }
    }

    // Emit completion via Socket.IO
    const io = req.app.get('io');
    io.to(`training-${training._id}`).emit('training-complete', { 
      training, 
      gamification: statsUpdate 
    });

    res.json({ success: true, training, gamification: statsUpdate });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;
