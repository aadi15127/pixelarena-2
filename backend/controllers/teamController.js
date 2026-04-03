const { v4: uuidv4 } = require('uuid');
const path = require('path');
const Team = require('../models/Team');
const GoldenImage = require('../models/GoldenImage');
const { imageQueue } = require('../workers/imageQueue');

/**
 * POST /api/teams/register
 * Register a new team and return a unique team ID
 */
const registerTeam = async (req, res) => {
  try {
    const { name, members } = req.body;

    if (!name || name.trim().length === 0) {
      return res.status(400).json({ message: 'Team name is required' });
    }

    // Check for duplicate team name
    const existing = await Team.findOne({ name: name.trim() });
    if (existing) {
      return res.status(409).json({ message: 'Team name already taken' });
    }

    const teamId = uuidv4();

    const team = await Team.create({
      teamId,
      name: name.trim(),
      members: Array.isArray(members) ? members.filter((m) => m.trim()) : [],
    });

    res.status(201).json({
      message: 'Team registered successfully',
      teamId: team.teamId,
      name: team.name,
      members: team.members,
    });
  } catch (error) {
    console.error('Register team error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

/**
 * POST /api/teams/upload/:teamId
 * Upload a screenshot for a specific team and auto-queue comparison if golden image exists
 */
const uploadImage = async (req, res) => {
  try {
    const { teamId } = req.params;

    const team = await Team.findOne({ teamId });
    if (!team) {
      return res.status(404).json({ message: 'Team not found' });
    }

    if (team.isDisqualified) {
      return res.status(403).json({ message: 'Team is disqualified and cannot upload' });
    }

    if (!req.file) {
      return res.status(400).json({ message: 'No image file provided' });
    }

    const imageUrl = `/uploads/teams/${req.file.filename}`;

    team.imageUrl = imageUrl;
    team.imagePath = req.file.path;
    team.accuracy = null; // Reset to pending when new image uploaded
    team.uploadedAt = new Date();
    await team.save();

    // Auto-queue comparison job if a golden image already exists
    const golden = await GoldenImage.findOne().sort({ createdAt: -1 });
    if (golden) {
      await imageQueue.add(
        'compare',
        { teamId: team.teamId, goldenPath: golden.imagePath, teamPath: req.file.path },
        { attempts: 3, backoff: { type: 'exponential', delay: 2000 } }
      );
      console.log(`🔄 Auto-queued comparison for team: ${team.name}`);
    }

    res.status(200).json({
      message: golden
        ? 'Image uploaded! Scoring in progress...'
        : 'Image uploaded! Accuracy will be calculated once the golden image is set.',
      imageUrl,
      scoringQueued: !!golden,
    });
  } catch (error) {
    console.error('Upload image error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

/**
 * GET /api/teams/leaderboard
 * Return all teams sorted by accuracy descending
 */
const getLeaderboard = async (req, res) => {
  try {
    const teams = await Team.find({}, '-__v -imagePath')
      .sort({ accuracy: -1, createdAt: 1 })
      .lean();

    // Put teams with no accuracy (null) at the bottom
    const withScore = teams.filter((t) => t.accuracy !== null);
    const pending = teams.filter((t) => t.accuracy === null);

    res.json([...withScore, ...pending]);
  } catch (error) {
    console.error('Leaderboard error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

module.exports = { registerTeam, uploadImage, getLeaderboard };
