const STATUS_COLOR_MAP = {
  booked: '#2563eb',
  'in-transit': '#ea580c',
  'out-for-delivery': '#7c3aed',
  delivered: '#16a34a',
  cancelled: '#6b7280',
};

/**
 * Presentational ParcelCard component.
 * Displays trackingId, destinationCity, weightKg, serviceType, status, and charge,
 * and invokes onCancel(trackingId) when Cancel is clicked on a booked parcel.
 */
export default function ParcelCard({
  trackingId,
  destinationCity,
  weightKg,
  serviceType,
  status,
  charge,
  onCancel,
}) {
  const badgeColor = STATUS_COLOR_MAP[status] || '#6b7280';

  return (
    <article className="parcel-card">
      <div className="parcel-card-header">
        <div>
          <span className="tracking-label">Tracking ID</span>
          <h3 className="tracking-id">{trackingId}</h3>
        </div>

        <div className="badge-group">
          {serviceType === 'express' && <span className="express-tag">EXPRESS</span>}
          <span className="status-pill" style={{ backgroundColor: badgeColor }}>
            {status}
          </span>
        </div>
      </div>

      <dl className="parcel-details">
        <div className="detail-item">
          <dt>Destination City</dt>
          <dd>{destinationCity}</dd>
        </div>
        <div className="detail-item">
          <dt>Weight</dt>
          <dd>{weightKg} kg</dd>
        </div>
        <div className="detail-item">
          <dt>Service Type</dt>
          <dd className="capitalize">{serviceType}</dd>
        </div>
        <div className="detail-item">
          <dt>Charge</dt>
          <dd className="charge-value">&#8377;{charge}</dd>
        </div>
      </dl>

      {status === 'booked' && typeof onCancel === 'function' && (
        <div className="parcel-card-actions">
          <button
            type="button"
            className="btn btn-danger btn-sm"
            onClick={() => onCancel(trackingId)}
          >
            Cancel
          </button>
        </div>
      )}
    </article>
  );
}
