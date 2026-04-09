const express = require('express');
const router = express.Router();
const Match = require('../models/Match');
const Player = require('../models/Player');
const Team = require('../models/Team');
const { sendRegistrationEmail } = require('../utils/emailService');

// Register a player for a match
router.post('/join/:linkId', async (req, res) => {
  try {
    const { name, email, gender, role } = req.body;

    if (!name || !email || !gender || !role) {
      return res.status(400).json({ success: false, message: 'All fields are required' });
    }

    const match = await Match.findOne({ uniqueLinkId: req.params.linkId });

    if (!match) {
      return res.status(404).json({ success: false, message: 'Match not found' });
    }

    // Check if registration is still open
    const matchDate = new Date(match.matchDate);
    const now = new Date();
    if (matchDate <= now || match.teamsGenerated) {
      return res.status(400).json({ success: false, message: 'Registration is closed' });
    }

    // Check for duplicate email
    const existingPlayer = await Player.findOne({ matchId: match._id, email: email.toLowerCase() });
    if (existingPlayer) {
      return res.status(400).json({ success: false, message: 'Email already registered for this match' });
    }

    const player = new Player({
      matchId: match._id,
      name,
      email: email.toLowerCase(),
      gender,
      role
    });

    await player.save();

    // Send registration email
    await sendRegistrationEmail(player, match);

    res.status(201).json({
      success: true,
      player: {
        id: player._id,
        name: player.name,
        email: player.email,
        role: player.role
      },
      message: 'Registration successful'
    });
  } catch (err) {
    console.error('Join match error:', err);
    if (err.code === 11000) {
      return res.status(400).json({ success: false, message: 'Email already registered for this match' });
    }
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// Get all players for a match
router.get('/players/:linkId', async (req, res) => {
  try {
    const match = await Match.findOne({ uniqueLinkId: req.params.linkId });

    if (!match) {
      return res.status(404).json({ success: false, message: 'Match not found' });
    }

    const players = await Player.find({ matchId: match._id }).sort({ createdAt: 1 });

    res.json({
      success: true,
      players,
      count: players.length
    });
  } catch (err) {
    console.error('Get players error:', err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// Get player details
router.get('/player/:linkId/:email', async (req, res) => {
  try {
    const match = await Match.findOne({ uniqueLinkId: req.params.linkId });

    if (!match) {
      return res.status(404).json({ success: false, message: 'Match not found' });
    }

    const player = await Player.findOne({ matchId: match._id, email: req.params.email.toLowerCase() });

    if (!player) {
      return res.status(404).json({ success: false, message: 'Player not found' });
    }

    // Check if teams have been generated
    if (match.teamsGenerated) {
      const teams = await Team.find({ matchId: match._id }).populate('players');
      let playerTeam = null;
      let isDualPlayer = player.isDualPlayer;

      for (const team of teams) {
        if (team.players.some(p => p._id.toString() === player._id.toString())) {
          playerTeam = team.teamName;
          break;
        }
      }

      return res.json({
        success: true,
        player: {
          ...player.toObject(),
          teamName: playerTeam,
          isDualPlayer
        },
        teamsGenerated: true
      });
    }

    res.json({
      success: true,
      player: player.toObject(),
      teamsGenerated: false
    });
  } catch (err) {
    console.error('Get player error:', err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

module.exports = router;
