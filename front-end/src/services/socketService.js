import { io } from 'socket.io-client';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';

class SocketService {
  constructor() {
    this.socket = null;
  }

  connect() {
    if (!this.socket) {
      this.socket = io(SOCKET_URL, {
        autoConnect: true,
        reconnection: true,
        reconnectionDelay: 1000,
        reconnectionAttempts: 5,
      });

      this.socket.on('connect', () => {
        console.log('✅ Socket connected:', this.socket.id);
      });

      this.socket.on('disconnect', () => {
        console.log('❌ Socket disconnected');
      });

      this.socket.on('connect_error', (error) => {
        console.error('Socket connection error:', error);
      });
    }
    return this.socket;
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
  }

  joinTraining(trainingId) {
    if (this.socket) {
      this.socket.emit('join-training', trainingId);
    }
  }

  onTrainingUpdate(callback) {
    if (this.socket) {
      this.socket.on('training-update', callback);
    }
  }

  onTrainingComplete(callback) {
    if (this.socket) {
      this.socket.on('training-complete', callback);
    }
  }

  onTrainingLog(callback) {
    if (this.socket) {
      this.socket.on('training_log', callback);
    }
  }

  offTrainingUpdate() {
    if (this.socket) {
      this.socket.off('training-update');
    }
  }

  offTrainingComplete() {
    if (this.socket) {
      this.socket.off('training-complete');
    }
  }

  offTrainingLog() {
    if (this.socket) {
      this.socket.off('training_log');
    }
  }
}

export default new SocketService();
