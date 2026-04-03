const express = require('express');
const router = express.Router();
const {
  adminLogin,
  uploadGoldenImage,
  deleteTeam,
  disqualifyTeam,
  getAllTeams,
  recalculateAll,
} = require('../controllers/adminController');
const authMiddleware = require('../middleware/auth');
const { goldenUpload } = require('../middleware/upload');

// Public
router.post('/login', adminLogin);

// Protected
router.get('/teams', authMiddleware, getAllTeams);
router.post('/golden', authMiddleware, goldenUpload.single('image'), uploadGoldenImage);
router.delete('/team/:id', authMiddleware, deleteTeam);
router.put('/team/:id/disqualify', authMiddleware, disqualifyTeam);
router.post('/recalculate', authMiddleware, recalculateAll);

module.exports = router;
