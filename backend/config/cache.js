const NodeCache = require('node-cache');

// In-memory cache with 60-second TTL for frequently read hub list
const cache = new NodeCache({ stdTTL: 60, checkperiod: 120 });

const HUBS_CACHE_KEY = 'hubs:all';

module.exports = {
  cache,
  HUBS_CACHE_KEY,
};
