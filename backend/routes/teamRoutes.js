const express = require('express');
const router = express.Router();
const { registerTeam, uploadImage, getLeaderboard } = require('../controllers/teamController');
const { teamUpload } = require('../middleware/upload');

router.post('/register', registerTeam);
router.post('/upload/:teamId', teamUpload.single('image'), uploadImage);
router.get('/leaderboard', getLeaderboard);

module.exports = router;
