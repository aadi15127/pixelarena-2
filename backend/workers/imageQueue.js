/**
 * Image comparison service — no queue, no Redis.
 * Uses sharp (prebuilt binaries, zero Python) to resize images,
 * pngjs to read raw pixels, and pixelmatch to diff them.
 * compareAndSave() runs in the background (fire-and-forget from controllers).
 */

const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const { PNG } = require('pngjs');
const pixelmatch = require('pixelmatch');
const Team = require('../models/Team');

let _io = null;
const setIO = (io) => { _io = io; };

/**
 * Read an image file, resize to (width × height), return raw RGBA Buffer.
 */
async function toRawRGBA(filePath, width, height) {
  const raw = await sharp(filePath)
    .resize(width, height, { fit: 'fill' })
    .ensureAlpha()
    .raw()
    .toBuffer();
  return raw;
}

/**
 * Compare two image files and return accuracy 0-100.
 */
async function compareImages(goldenPath, teamPath) {
  // Get golden image dimensions to use as reference
  const meta = await sharp(goldenPath).metadata();
  const width = meta.width;
  const height = meta.height;

  const [goldenRaw, teamRaw] = await Promise.all([
    toRawRGBA(goldenPath, width, height),
    toRawRGBA(teamPath, width, height),
  ]);

  const totalPixels = width * height;
  const diffBuffer = Buffer.alloc(totalPixels * 4);

  const mismatched = pixelmatch(
    goldenRaw,
    teamRaw,
    diffBuffer,
    width,
    height,
    { threshold: 0.1 }
  );

  const accuracy = ((totalPixels - mismatched) / totalPixels) * 100;
  return Math.round(accuracy * 100) / 100;
}

/**
 * Run comparison for a team and save result to DB.
 * Called fire-and-forget — does NOT block the HTTP response.
 */
async function compareAndSave(teamId, goldenPath, teamPath) {
  try {
    console.log(`🔄 Comparing images for team: ${teamId}`);

    const team = await Team.findOne({ teamId });
    if (!team) {
      console.error(`❌ Team ${teamId} not found`);
      return;
    }

    const accuracy = await compareImages(goldenPath, teamPath);

    team.accuracy = accuracy;
    await team.save();

    console.log(`✅ Team ${team.name}: ${accuracy}% accuracy`);

    if (_io) {
      _io.emit('team-update', {
        teamId: team.teamId,
        _id: team._id,
        name: team.name,
        accuracy: team.accuracy,
        isDisqualified: team.isDisqualified,
        imageUrl: team.imageUrl,
        members: team.members,
        uploadedAt: team.uploadedAt,
        updatedAt: team.updatedAt,
      });
    }
  } catch (err) {
    console.error(`❌ Comparison failed for team ${teamId}:`, err.message);
  }
}

// Keep imageQueue as a thin wrapper so controllers don't need changes
const imageQueue = {
  add: (_name, data, _opts) => {
    // Fire and forget — runs in background, doesn't block
    compareAndSave(data.teamId, data.goldenPath, data.teamPath);
    return Promise.resolve();
  },
};

module.exports = { imageQueue, setIO, compareAndSave };
