const jwt = require('jsonwebtoken');
const path = require('path');
const fs = require('fs');
const Team = require('../models/Team');
const GoldenImage = require('../models/GoldenImage');
const { imageQueue } = require('../workers/imageQueue');

/**
 * POST /api/admin/login
 * Admin login with predefined credentials from .env
 */
const adminLogin = async (req, res) => {
  try {
    const { username, password } = req.body;

    if (
      username !== process.env.ADMIN_USERNAME ||
      password !== process.env.ADMIN_PASSWORD
    ) {
      return res.status(401).json({ message: 'Invalid admin credentials' });
    }

    const token = jwt.sign(
      { username, role: 'admin' },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({ message: 'Login successful', token });
  } catch (error) {
    console.error('Admin login error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

/**
 * POST /api/admin/golden
 * Upload the golden image and trigger comparison jobs for all teams
 */
const uploadGoldenImage = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No golden image provided' });
    }

    const imageUrl = `/uploads/golden/${req.file.filename}`;

    // Save new golden image (keep only one)
    await GoldenImage.deleteMany({});
    const golden = await GoldenImage.create({
      imageUrl,
      imagePath: req.file.path,
    });

    // Find all teams with uploaded images
    const teams = await Team.find({
      imageUrl: { $ne: null },
      isDisqualified: false,
    });

    if (teams.length === 0) {
      return res.json({
        message: 'Golden image uploaded. No team images to compare yet.',
        golden,
      });
    }

    // Enqueue comparison jobs for all eligible teams
    const jobs = teams.map((team) =>
      imageQueue.add('compare', 
        { teamId: team.teamId, goldenPath: golden.imagePath, teamPath: team.imagePath },
        { attempts: 3, backoff: { type: 'exponential', delay: 2000 } }
      )
    );
    await Promise.all(jobs);

    res.json({
      message: `Golden image uploaded. ${teams.length} comparison job(s) queued.`,
      golden,
      jobsQueued: teams.length,
    });
  } catch (error) {
    console.error('Upload golden image error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

/**
 * DELETE /api/admin/team/:id
 * Delete a team and their uploaded image
 */
const deleteTeam = async (req, res) => {
  try {
    const team = await Team.findById(req.params.id);
    if (!team) {
      return res.status(404).json({ message: 'Team not found' });
    }

    // Delete uploaded image file if exists
    if (team.imagePath && fs.existsSync(team.imagePath)) {
      fs.unlinkSync(team.imagePath);
    }

    await Team.findByIdAndDelete(req.params.id);

    res.json({ message: `Team "${team.name}" deleted successfully` });
  } catch (error) {
    console.error('Delete team error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

/**
 * PUT /api/admin/team/:id/disqualify
 * Toggle disqualified status of a team
 */
const disqualifyTeam = async (req, res) => {
  try {
    const team = await Team.findById(req.params.id);
    if (!team) {
      return res.status(404).json({ message: 'Team not found' });
    }

    team.isDisqualified = !team.isDisqualified;
    await team.save();

    res.json({
      message: `Team "${team.name}" ${team.isDisqualified ? 'disqualified' : 'reinstated'}`,
      isDisqualified: team.isDisqualified,
    });
  } catch (error) {
    console.error('Disqualify team error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

/**
 * GET /api/admin/teams
 * Get all teams for admin dashboard
 */
const getAllTeams = async (req, res) => {
  try {
    const teams = await Team.find({}, '-__v').sort({ createdAt: -1 }).lean();
    const golden = await GoldenImage.findOne().sort({ createdAt: -1 }).lean();
    res.json({ teams, golden });
  } catch (error) {
    console.error('Get all teams error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

/**
 * POST /api/admin/recalculate
 * Re-trigger accuracy calculation for all teams
 */
const recalculateAll = async (req, res) => {
  try {
    const golden = await GoldenImage.findOne().sort({ createdAt: -1 });
    if (!golden) {
      return res.status(404).json({ message: 'No golden image uploaded yet' });
    }

    const teams = await Team.find({
      imageUrl: { $ne: null },
      isDisqualified: false,
    });

    if (teams.length === 0) {
      return res.json({ message: 'No team images to compare' });
    }

    const jobs = teams.map((team) =>
      imageQueue.add('compare', 
        { teamId: team.teamId, goldenPath: golden.imagePath, teamPath: team.imagePath },
        { attempts: 3, backoff: { type: 'exponential', delay: 2000 } }
      )
    );
    await Promise.all(jobs);

    res.json({ message: `${teams.length} job(s) queued for recalculation` });
  } catch (error) {
    console.error('Recalculate error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

module.exports = { adminLogin, uploadGoldenImage, deleteTeam, disqualifyTeam, getAllTeams, recalculateAll };
