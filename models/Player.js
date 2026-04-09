const mongoose = require('mongoose');

const playerSchema = new mongoose.Schema({
  matchId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Match',
    required: true
  },
  name: {
    type: String,
    required: true,
    trim: true
  },
  email: {
    type: String,
    required: true,
    trim: true,
    lowercase: true
  },
  gender: {
    type: String,
    enum: ['male', 'female', 'other'],
    required: true
  },
  role: {
    type: String,
    enum: ['batsman', 'bowler', 'all-rounder'],
    required: true
  },
  isDualPlayer: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

// Prevent duplicate email per match
playerSchema.index({ matchId: 1, email: 1 }, { unique: true });

module.exports = mongoose.model('Player', playerSchema);
