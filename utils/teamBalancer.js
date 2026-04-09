const Match = require('../models/Match');
const Player = require('../models/Player');
const Team = require('../models/Team');
const { sendTeamRevealEmail } = require('./emailService');

// Fisher-Yates shuffle algorithm
const shuffleArray = (array) => {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
};

// Team balancing algorithm
const generateTeamsAndSendEmails = async (uniqueLinkId) => {
  try {
    const match = await Match.findOne({ uniqueLinkId });

    if (!match) {
      console.error('Match not found:', uniqueLinkId);
      return { success: false, message: 'Match not found' };
    }

    if (match.teamsGenerated) {
      console.log('Teams already generated for:', uniqueLinkId);
      return { success: true, message: 'Teams already generated' };
    }

    const players = await Player.find({ matchId: match._id });

    if (players.length === 0) {
      console.error('No players found for match:', uniqueLinkId);
      return { success: false, message: 'No players found' };
    }

    const numberOfTeams = match.numberOfTeams;
    const teamNames = match.teamNames;

    // Separate players by role
    const batsmen = players.filter(p => p.role === 'batsman');
    const bowlers = players.filter(p => p.role === 'bowler');
    const allRounders = players.filter(p => p.role === 'all-rounder');

    // Shuffle each role group
    const shuffledBatsmen = shuffleArray(batsmen);
    const shuffledBowlers = shuffleArray(bowlers);
    const shuffledAllRounders = shuffleArray(allRounders);

    // Calculate players per team
    const totalPlayers = players.length;
    const playersPerTeam = Math.floor(totalPlayers / numberOfTeams);
    const remainder = totalPlayers % numberOfTeams;

    // Determine if we need a dual player (X-Factor)
    let dualPlayer = null;
    let assignedPlayers = [...players];

    if (remainder !== 0) {
      // Select X-Factor player - prioritize all-rounders, then random
      const candidates = shuffledAllRounders.length > 0
        ? shuffledAllRounders
        : shuffleArray(players);

      dualPlayer = candidates[0];
      dualPlayer.isDualPlayer = true;
      await dualPlayer.save();

      // Remove dual player from assignment
      assignedPlayers = assignedPlayers.filter(p => p._id.toString() !== dualPlayer._id.toString());
    }

    // Initialize teams
    const teams = [];
    for (let i = 0; i < numberOfTeams; i++) {
      teams.push({
        matchId: match._id,
        teamName: teamNames[i],
        players: []
      });
    }

    // Distribute all-rounders first (most valuable players)
    const allRounderShare = Math.ceil(shuffledAllRounders.length / numberOfTeams);
    shuffledAllRounders.forEach((player, index) => {
      const teamIndex = index % numberOfTeams;
      if (teams[teamIndex].players.length < playersPerTeam + (remainder !== 0 && teamIndex < remainder ? 1 : 0)) {
        teams[teamIndex].players.push(player._id);
      } else {
        // Find next available slot
        for (let t = 0; t < numberOfTeams; t++) {
          const targetTeam = (teamIndex + t) % numberOfTeams;
          if (teams[targetTeam].players.length < playersPerTeam + (remainder !== 0 && targetTeam < remainder ? 1 : 0)) {
            teams[targetTeam].players.push(player._id);
            break;
          }
        }
      }
    });

    // Distribute batsmen
    shuffledBatsmen.forEach((player, index) => {
      const teamIndex = index % numberOfTeams;
      if (!teams[teamIndex].players.includes(player._id)) {
        if (teams[teamIndex].players.length < playersPerTeam + (remainder !== 0 && teamIndex < remainder ? 1 : 0)) {
          teams[teamIndex].players.push(player._id);
        } else {
          for (let t = 0; t < numberOfTeams; t++) {
            const targetTeam = (teamIndex + t) % numberOfTeams;
            if (teams[targetTeam].players.length < playersPerTeam + (remainder !== 0 && targetTeam < remainder ? 1 : 0) && !teams[targetTeam].players.includes(player._id)) {
              teams[targetTeam].players.push(player._id);
              break;
            }
          }
        }
      }
    });

    // Distribute bowlers
    shuffledBowlers.forEach((player, index) => {
      const teamIndex = index % numberOfTeams;
      if (!teams[teamIndex].players.includes(player._id)) {
        if (teams[teamIndex].players.length < playersPerTeam + (remainder !== 0 && teamIndex < remainder ? 1 : 0)) {
          teams[teamIndex].players.push(player._id);
        } else {
          for (let t = 0; t < numberOfTeams; t++) {
            const targetTeam = (teamIndex + t) % numberOfTeams;
            if (teams[targetTeam].players.length < playersPerTeam + (remainder !== 0 && targetTeam < remainder ? 1 : 0) && !teams[targetTeam].players.includes(player._id)) {
              teams[targetTeam].players.push(player._id);
              break;
            }
          }
        }
      }
    });

    // Ensure each team has equal players
    const minPlayers = Math.min(...teams.map(t => t.players.length));
    teams.forEach(team => {
      while (team.players.length > minPlayers) {
        const excessPlayer = team.players.pop();
        const smallestTeam = teams.reduce((min, t) => t.players.length < min.players.length ? t : min);
        smallestTeam.players.push(excessPlayer);
      }
    });

    // Save teams to database
    await Team.deleteMany({ matchId: match._id });
    const savedTeams = await Team.insertMany(teams);

    // Mark match as teams generated
    match.teamsGenerated = true;
    await match.save();

    // Send emails to all players
    const allPlayers = await Player.find({ matchId: match._id });
    const teamData = await Team.find({ matchId: match._id }).populate('players');

    for (const player of allPlayers) {
      const playerTeam = teamData.find(t =>
        t.players.some(p => p._id.toString() === player._id.toString())
      );
      const teamName = playerTeam ? playerTeam.teamName : null;

      await sendTeamRevealEmail(player, match, teamName, dualPlayer);
    }

    console.log(`Teams generated successfully for match: ${uniqueLinkId}`);

    return {
      success: true,
      teams: savedTeams,
      dualPlayer
    };
  } catch (err) {
    console.error('Team generation error:', err);
    return { success: false, message: err.message };
  }
};

module.exports = {
  generateTeamsAndSendEmails,
  shuffleArray
};
