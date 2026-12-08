const ALLOWED_SERVICE_TYPES = ['standard', 'express'];

/**
 * Validates POST /api/v1/parcels request body before any database call.
 * Checks originHubId, destinationCity, weightKg, and serviceType.
 */
const validateParcel = (req, res, next) => {
  const { originHubId, destinationCity, weightKg, serviceType } = req.body || {};
  const errors = [];

  if (!originHubId || typeof originHubId !== 'string' || !originHubId.trim()) {
    errors.push('originHubId is required.');
  }

  if (typeof destinationCity !== 'string' || destinationCity.trim().length === 0) {
    errors.push('destinationCity must be a non-empty string.');
  }

  const parsedWeight = typeof weightKg === 'number' ? weightKg : Number(weightKg);
  if (
    weightKg === undefined ||
    weightKg === null ||
    weightKg === '' ||
    typeof weightKg === 'boolean' ||
    !Number.isFinite(parsedWeight)
  ) {
    errors.push('weightKg must be a valid number.');
  }

  if (serviceType !== undefined && !ALLOWED_SERVICE_TYPES.includes(serviceType)) {
    errors.push('serviceType must be either "standard" or "express".');
  }

  if (errors.length > 0) {
    return res.status(400).json({
      success: false,
      message: errors[0],
      errors,
    });
  }

  req.body.weightKg = parsedWeight;
  req.body.destinationCity = destinationCity.trim();
  return next();
};

module.exports = validateParcel;
