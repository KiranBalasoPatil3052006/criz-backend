const cron = require('node-cron');
const Match = require('../models/Match');
const { generateTeamsAndSendEmails } = require('./teamBalancer');

const scheduleTeamGeneration = (match) => {
  const matchDate = new Date(match.matchDate);
  const cronDate = new Date(matchDate);
  cronDate.setHours(9, 0, 0, 0);

  if (cronDate > new Date()) {
    const cronExpression = `${cronDate.getMinutes()} ${cronDate.getHours()} ${cronDate.getDate()} ${cronDate.getMonth() + 1} *`;

    cron.schedule(cronExpression, async () => {
      console.log(`⏰ Running scheduled team generation for match: ${match.uniqueLinkId}`);
      try {
        await generateTeamsAndSendEmails(match.uniqueLinkId);
        console.log(`✅ Team generation completed for match: ${match.uniqueLinkId}`);
      } catch (err) {
        console.error(`❌ Team generation failed for match ${match.uniqueLinkId}:`, err.message);
      }
    });

    console.log(`📅 Cron scheduled for match ${match.uniqueLinkId} at ${cronDate}`);
  }
};

const scheduleExistingMatches = async () => {
  try {
    const matches = await Match.find({ teamsGenerated: false });
    console.log(`Found ${matches.length} matches to schedule`);
    matches.forEach(scheduleTeamGeneration);
  } catch (err) {
    console.error('Error scheduling existing matches:', err.message);
  }
};

module.exports = { scheduleExistingMatches, scheduleTeamGeneration };
