import mongoose from 'mongoose';

const generationSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  trainingId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Training'
  },
  prompt: {
    type: String,
    required: true
  },
  generatedText: {
    type: String,
    required: true
  },
  parameters: {
    maxLength: { type: Number, default: 100 },
    temperature: { type: Number, default: 0.7 },
    topK: { type: Number, default: 50 },
    topP: { type: Number, default: 0.95 },
    numReturn: { type: Number, default: 1 }
  },
  metadata: {
    modelCheckpoint: String,
    generationTime: Number,
    tokensGenerated: Number
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

export default mongoose.model('Generation', generationSchema);
