const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const Match = require('../models/Match');
const Player = require('../models/Player');
const Team = require('../models/Team');
const { sendRegistrationEmail, sendTeamRevealEmail } = require('../utils/emailService');

// Create a new match
router.post('/create-match', async (req, res) => {
  try {
    const { title, numberOfTeams, teamNames, matchDate, createdBy } = req.body;

    if (!title || !numberOfTeams || !teamNames || !matchDate) {
      return res.status(400).json({ success: false, message: 'All fields are required' });
    }

    if (teamNames.length !== numberOfTeams) {
      return res.status(400).json({ success: false, message: 'Team names must match number of teams' });
    }

    const uniqueLinkId = uuidv4();

    const match = new Match({
      title,
      numberOfTeams,
      teamNames,
      matchDate: new Date(matchDate),
      createdBy: createdBy || 'Host',
      uniqueLinkId
    });

    await match.save();

    res.status(201).json({
      success: true,
      matchId: match._id,
      uniqueLinkId,
      message: 'Match created successfully'
    });
  } catch (err) {
    console.error('Create match error:', err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// Get match by unique link ID
router.get('/match/:linkId', async (req, res) => {
  try {
    const match = await Match.findOne({ uniqueLinkId: req.params.linkId });

    if (!match) {
      return res.status(404).json({ success: false, message: 'Match not found' });
    }

    const playerCount = await Player.countDocuments({ matchId: match._id });

    res.json({
      success: true,
      match: {
        ...match.toObject(),
        playerCount
      }
    });
  } catch (err) {
    console.error('Get match error:', err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// Generate teams for a match
router.post('/generate-teams/:linkId', async (req, res) => {
  try {
    const match = await Match.findOne({ uniqueLinkId: req.params.linkId });

    if (!match) {
      return res.status(404).json({ success: false, message: 'Match not found' });
    }

    if (match.teamsGenerated) {
      return res.status(400).json({ success: false, message: 'Teams already generated' });
    }

    // Call team generation utility
    const { generateTeamsAndSendEmails } = require('../utils/teamBalancer');
    await generateTeamsAndSendEmails(req.params.linkId);

    res.json({ success: true, message: 'Teams generated and emails sent' });
  } catch (err) {
    console.error('Generate teams error:', err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// Get match status
router.get('/match-status/:linkId', async (req, res) => {
  try {
    const match = await Match.findOne({ uniqueLinkId: req.params.linkId });

    if (!match) {
      return res.status(404).json({ success: false, message: 'Match not found' });
    }

    const matchDate = new Date(match.matchDate);
    const now = new Date();
    const registrationOpen = matchDate > now && !match.teamsGenerated;

    res.json({
      success: true,
      registrationOpen,
      teamsGenerated: match.teamsGenerated,
      matchDate: match.matchDate
    });
  } catch (err) {
    console.error('Get match status error:', err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

module.exports = router;
