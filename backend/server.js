import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { createServer } from 'http';
import { Server } from 'socket.io';
import fileUpload from 'express-fileupload';
import connectDB from './config/db.js';
import authRoutes from './routes/auth.js';
import trainingRoutes from './routes/training.js';
import modelRoutes from './routes/model.js';
import gamificationRoutes from './routes/gamification.js';
import ragRoutes from './routes/rag.js';
import { initializeAchievements } from './models/Achievement.js';

dotenv.config();

// Vérifier que JWT_SECRET est défini
if (!process.env.JWT_SECRET) {
  console.error('❌ FATAL ERROR: JWT_SECRET is not defined in .env file!');
  console.log('💡 Please add JWT_SECRET to your .env file');
  process.exit(1);
}

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
    credentials: true
  }
});

// Middleware
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true
}));
app.use(express.json());
app.use(fileUpload({
  limits: { fileSize: 50 * 1024 * 1024 }, // 50MB max
  abortOnLimit: true
}));

// Database connection
connectDB();

// Initialize achievements
initializeAchievements();

// Make io accessible to routes
app.set('io', io);

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/training', trainingRoutes);
app.use('/api/model', modelRoutes);
app.use('/api/gamification', gamificationRoutes);
app.use('/api/rag', ragRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'Server is running' });
});

// Socket.IO connection handling
io.on('connection', (socket) => {
  console.log(`✅ Client connected: ${socket.id}`);

  socket.on('join-training', (trainingId) => {
    socket.join(`training-${trainingId}`);
    console.log(`🎓 Socket ${socket.id} joined training room: ${trainingId}`);
  });

  socket.on('disconnect', () => {
    console.log(`❌ Client disconnected: ${socket.id}`);
  });
});

const PORT = process.env.PORT || 3000;

// Error handling for port in use
httpServer.on('error', (error) => {
  if (error.code === 'EADDRINUSE') {
    console.error(`❌ Port ${PORT} is already in use!`);
    console.log(`💡 Solutions:`);
    console.log(`   1. Stop the process using port ${PORT}:`);
    console.log(`      Windows: Get-Process -Name node | Stop-Process -Force`);
    console.log(`      Or use: netstat -ano | findstr :${PORT}`);
    console.log(`   2. Change the PORT in your .env file`);
    process.exit(1);
  } else {
    console.error(`❌ Server error:`, error);
    process.exit(1);
  }
});

httpServer.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`🔗 Frontend URL: ${process.env.FRONTEND_URL || 'http://localhost:5173'}`);
  console.log(`🐍 Python API URL: ${process.env.PYTHON_API_URL || 'http://localhost:5001'}`);
});
