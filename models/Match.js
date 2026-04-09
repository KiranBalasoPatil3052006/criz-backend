const mongoose = require('mongoose');

const matchSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true
  },
  numberOfTeams: {
    type: Number,
    required: true,
    min: 2,
    max: 4
  },
  teamNames: [{
    type: String,
    required: true
  }],
  matchDate: {
    type: Date,
    required: true
  },
  createdBy: {
    type: String,
    default: 'Host'
  },
  uniqueLinkId: {
    type: String,
    required: true,
    unique: true
  },
  teamsGenerated: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('Match', matchSchema);
