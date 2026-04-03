const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Ensure upload directories exist
const ensureDir = (dir) => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
};

// Storage for team uploads
const teamStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = path.join(__dirname, '..', 'public', 'uploads', 'teams');
    ensureDir(dir);
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    const teamId = req.params.teamId || 'unknown';
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `team_${teamId}_${Date.now()}${ext}`);
  },
});

// Storage for golden image
const goldenStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = path.join(__dirname, '..', 'public', 'uploads', 'golden');
    ensureDir(dir);
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `golden_${Date.now()}${ext}`);
  },
});

// File filter - PNG and JPG only
const fileFilter = (req, file, cb) => {
  const allowed = ['.png', '.jpg', '.jpeg'];
  const ext = path.extname(file.originalname).toLowerCase();
  if (allowed.includes(ext)) {
    cb(null, true);
  } else {
    cb(new Error('Only PNG and JPG files are allowed'), false);
  }
};

const teamUpload = multer({
  storage: teamStorage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
});

const goldenUpload = multer({
  storage: goldenStorage,
  fileFilter,
  limits: { fileSize: 20 * 1024 * 1024 }, // 20MB for golden
});

module.exports = { teamUpload, goldenUpload };
