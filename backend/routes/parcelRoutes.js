const express = require('express');
const crypto = require('crypto');
const Parcel = require('../models/Parcel');
const Hub = require('../models/Hub');
const Customer = require('../models/Customer');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const validateParcel = require('../middleware/validateParcel');
const parcelEvents = require('../events/parcelEvents');

const router = express.Router();

const STATUS_FLOW = ['booked', 'in-transit', 'out-for-delivery', 'delivered'];

/**
 * Server-side parcel charge rule:
 * charge = Math.round((50 + 20 * weightKg) * (serviceType === 'express' ? 1.5 : 1))
 */
const calculateCharge = (weightKg, serviceType) => {
  const baseCharge = 50 + 20 * weightKg;
  const multiplier = serviceType === 'express' ? 1.5 : 1;
  return Math.round(baseCharge * multiplier);
};

const generateTrackingId = () => {
  const suffix = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `SP-${Date.now()}-${suffix}`;
};

/**
 * POST /api/v1/parcels
 * Customer-only route. Books a parcel, computes charge server-side,
 * emits 'parcel-booked' asynchronously, and returns 201 immediately.
 */
router.post('/', authGuard, authorize('customer'), validateParcel, async (req, res, next) => {
  try {
    const { originHubId, destinationCity, weightKg, serviceType = 'standard' } = req.body;

    const originHub = await Hub.findById(originHubId);
    if (!originHub) {
      return res.status(400).json({
        success: false,
        message: 'Selected origin hub does not exist.',
      });
    }

    if (!originHub.isOperational) {
      return res.status(400).json({
        success: false,
        message: `Origin hub "${originHub.name}" is currently not operational.`,
      });
    }

    const charge = calculateCharge(weightKg, serviceType);
    const trackingId = generateTrackingId();

    const parcel = await Parcel.create({
      trackingId,
      customerId: req.user.id,
      originHubId,
      destinationCity,
      weightKg,
      serviceType,
      charge,
      status: 'booked',
    });

    await parcel.populate('originHubId', 'name city');

    const customer = await Customer.findById(req.user.id).select('email').lean();

    // Fire-and-forget async notification event (does not block HTTP 201 response)
    parcelEvents.emit('parcel-booked', {
      trackingId: parcel.trackingId,
      destinationCity: parcel.destinationCity,
      customerEmail: customer?.email,
    });

    return res.status(201).json({
      success: true,
      message: 'Parcel booked successfully.',
      parcel,
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * GET /api/v1/parcels/my
 * Customer-only route. Returns logged-in customer's parcels sorted newest first.
 */
router.get('/my', authGuard, authorize('customer'), async (req, res, next) => {
  try {
    const parcels = await Parcel.find({ customerId: req.user.id })
      .sort({ createdAt: -1 })
      .populate('originHubId', 'name city');

    return res.status(200).json({
      success: true,
      count: parcels.length,
      parcels,
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * GET /api/v1/parcels
 * Agent-only route. Lists all parcels for delivery agent dispatch & status updates.
 */
router.get('/', authGuard, authorize('agent'), async (req, res, next) => {
  try {
    const parcels = await Parcel.find()
      .sort({ createdAt: -1 })
      .populate('originHubId', 'name city')
      .populate('customerId', 'name email');

    return res.status(200).json({
      success: true,
      count: parcels.length,
      parcels,
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * PATCH /api/v1/parcels/:id/cancel
 * Owner-only route. Cancels parcel only if status is currently 'booked'.
 */
router.patch('/:id/cancel', authGuard, async (req, res, next) => {
  try {
    const parcel = await Parcel.findById(req.params.id);
    if (!parcel) {
      return res.status(404).json({
        success: false,
        message: 'Parcel not found.',
      });
    }

    if (parcel.customerId.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: you can only cancel your own parcels.',
      });
    }

    if (parcel.status !== 'booked') {
      return res.status(400).json({
        success: false,
        message: `Cannot cancel parcel in "${parcel.status}" status. Only booked parcels can be cancelled.`,
      });
    }

    parcel.status = 'cancelled';
    await parcel.save();
    await parcel.populate('originHubId', 'name city');

    return res.status(200).json({
      success: true,
      message: 'Parcel cancelled successfully.',
      parcel,
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * PATCH /api/v1/parcels/:id/status
 * Agent-only route. Advances status strictly forward along:
 * booked -> in-transit -> out-for-delivery -> delivered
 */
router.patch('/:id/status', authGuard, authorize('agent'), async (req, res, next) => {
  try {
    const parcel = await Parcel.findById(req.params.id);
    if (!parcel) {
      return res.status(404).json({
        success: false,
        message: 'Parcel not found.',
      });
    }

    if (parcel.status === 'cancelled' || parcel.status === 'delivered') {
      return res.status(400).json({
        success: false,
        message: `Parcel is already "${parcel.status}" and cannot be advanced further.`,
      });
    }

    const currentIndex = STATUS_FLOW.indexOf(parcel.status);
    const nextAllowedStatus = STATUS_FLOW[currentIndex + 1];
    const requestedStatus = req.body?.status;

    if (requestedStatus !== undefined) {
      const nextIndex = STATUS_FLOW.indexOf(requestedStatus);
      if (nextIndex !== currentIndex + 1) {
        return res.status(400).json({
          success: false,
          message: `Invalid status transition from "${parcel.status}" to "${requestedStatus}". Next allowed status is "${nextAllowedStatus}".`,
        });
      }
      parcel.status = requestedStatus;
    } else {
      parcel.status = nextAllowedStatus;
    }

    await parcel.save();
    await parcel.populate('originHubId', 'name city');
    await parcel.populate('customerId', 'name email');

    return res.status(200).json({
      success: true,
      message: `Parcel status updated to "${parcel.status}".`,
      parcel,
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
