import mongoose from 'mongoose';

const trainingSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  modelName: {
    type: String,
    required: true,
    default: 'GPT-2 Custom'
  },
  status: {
    type: String,
    enum: ['pending', 'running', 'completed', 'failed', 'cancelled'],
    default: 'pending'
  },
  config: {
    numEpochs: { type: Number, default: 3 },
    batchSize: { type: Number, default: 8 },
    learningRate: { type: Number, default: 5e-5 },
    maxLength: { type: Number, default: 128 },
    vocabSize: { type: Number },
    nLayers: { type: Number, default: 6 },
    nEmbd: { type: Number, default: 256 },
    nHead: { type: Number, default: 4 }
  },
  metrics: {
    currentEpoch: { type: Number, default: 0 },
    totalEpochs: { type: Number, default: 3 },
    currentStep: { type: Number, default: 0 },
    totalSteps: { type: Number, default: 0 },
    loss: { type: Number },
    perplexity: { type: Number },
    learningRate: { type: Number },
    progress: { type: Number, default: 0 }
  },
  logs: [{
    timestamp: { type: Date, default: Date.now },
    message: String,
    level: { type: String, enum: ['info', 'warning', 'error'], default: 'info' }
  }],
  modelPath: String,
  checkpoints: [{
    step: Number,
    path: String,
    loss: Number,
    timestamp: { type: Date, default: Date.now }
  }],
  startTime: Date,
  endTime: Date,
  duration: Number,
  createdAt: {
    type: Date,
    default: Date.now
  }
});

export default mongoose.model('Training', trainingSchema);
