const express = require('express');
const Hub = require('../models/Hub');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const { cache, HUBS_CACHE_KEY } = require('../config/cache');

const router = express.Router();

/**
 * GET /api/v1/hubs
 * Public route. Cached with node-cache (60s TTL). Sets X-Cache: HIT | MISS.
 */
router.get('/', async (req, res, next) => {
  try {
    const cachedHubs = cache.get(HUBS_CACHE_KEY);
    if (cachedHubs) {
      res.set('X-Cache', 'HIT');
      return res.status(200).json({
        success: true,
        count: cachedHubs.length,
        hubs: cachedHubs,
      });
    }

    const hubs = await Hub.find().sort({ name: 1 }).lean();
    cache.set(HUBS_CACHE_KEY, hubs);

    res.set('X-Cache', 'MISS');
    return res.status(200).json({
      success: true,
      count: hubs.length,
      hubs,
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * PATCH /api/v1/hubs/:id
 * Agent-only route. Toggles or updates isOperational and invalidates hubs cache.
 */
router.patch('/:id', authGuard, authorize('agent'), async (req, res, next) => {
  try {
    const hub = await Hub.findById(req.params.id);
    if (!hub) {
      return res.status(404).json({
        success: false,
        message: 'Hub not found.',
      });
    }

    if (typeof req.body?.isOperational === 'boolean') {
      hub.isOperational = req.body.isOperational;
    } else {
      hub.isOperational = !hub.isOperational;
    }

    await hub.save();
    cache.del(HUBS_CACHE_KEY);

    return res.status(200).json({
      success: true,
      message: `Hub ${hub.name} is now ${hub.isOperational ? 'operational' : 'non-operational'}.`,
      hub,
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
