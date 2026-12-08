import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function BookParcelPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [hubs, setHubs] = useState([]);
  const [hubsLoading, setHubsLoading] = useState(true);
  const [originHubId, setOriginHubId] = useState('');
  const [destinationCity, setDestinationCity] = useState('');
  const [weightKg, setWeightKg] = useState('2');
  const [serviceType, setServiceType] = useState('standard');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [bookedParcel, setBookedParcel] = useState(null);

  useEffect(() => {
    let active = true;

    const loadHubs = async () => {
      try {
        const data = await apiRequest('/api/v1/hubs');
        if (!active) return;
        const list = data.hubs || [];
        setHubs(list);
        const firstOperational = list.find((h) => h.isOperational) || list[0];
        if (firstOperational) {
          setOriginHubId(firstOperational._id);
        }
      } catch {
        if (active) {
          setError('Unable to load dispatch hubs. Please refresh the page.');
        }
      } finally {
        if (active) setHubsLoading(false);
      }
    };

    loadHubs();
    return () => {
      active = false;
    };
  }, []);

  // Derived during render (not stored in separate state)
  const parsedWeight = Number(weightKg);
  const estimatedCharge =
    Number.isFinite(parsedWeight) && parsedWeight > 0
      ? Math.round((50 + 20 * parsedWeight) * (serviceType === 'express' ? 1.5 : 1))
      : 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBookedParcel(null);

    if (!originHubId) {
      setError('Please select an origin hub.');
      return;
    }

    if (!destinationCity.trim()) {
      setError('Destination city is required.');
      return;
    }

    if (!Number.isFinite(parsedWeight) || parsedWeight < 0.1 || parsedWeight > 30) {
      setError('Weight must be between 0.1 kg and 30 kg.');
      return;
    }

    setSubmitting(true);
    try {
      const data = await apiRequest('/api/v1/parcels', {
        method: 'POST',
        token,
        body: {
          originHubId,
          destinationCity: destinationCity.trim(),
          weightKg: parsedWeight,
          serviceType,
        },
      });

      setBookedParcel(data.parcel);
      setDestinationCity('');
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/');
        return;
      }
      setError(err.message || 'Failed to book parcel.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="page-container narrow">
      <div className="page-header">
        <h1>Book a Parcel</h1>
        <p className="muted-text">
          Base rate: &#8377;50 + &#8377;20/kg (1.5&times; multiplier for Express delivery).
        </p>
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      {bookedParcel && (
        <div className="alert alert-success" role="status">
          <strong>Parcel booked!</strong> Tracking ID:{' '}
          <code className="tracking-code">{bookedParcel.trackingId}</code> &mdash; Confirmed
          Charge: <strong>&#8377;{bookedParcel.charge}</strong>.{' '}
          <Link to="/my-parcels" className="inline-link">
            View in My Parcels
          </Link>
        </div>
      )}

      <div className="card">
        <form onSubmit={handleSubmit} className="form-stack">
          <div className="form-field">
            <label htmlFor="originHubId">Origin Hub</label>
            <select
              id="originHubId"
              value={originHubId}
              onChange={(e) => setOriginHubId(e.target.value)}
              disabled={hubsLoading}
              required
            >
              {hubsLoading ? (
                <option value="">Loading hubs...</option>
              ) : (
                hubs.map((hub) => (
                  <option key={hub._id} value={hub._id}>
                    {hub.name} ({hub.city} - {hub.pincode}){' '}
                    {hub.isOperational ? '' : '[Non-Operational]'}
                  </option>
                ))
              )}
            </select>
          </div>

          <div className="form-field">
            <label htmlFor="destinationCity">Destination City</label>
            <input
              id="destinationCity"
              type="text"
              value={destinationCity}
              onChange={(e) => setDestinationCity(e.target.value)}
              placeholder="e.g. Mumbai"
              required
            />
          </div>

          <div className="form-row">
            <div className="form-field">
              <label htmlFor="weightKg">Weight (kg)</label>
              <input
                id="weightKg"
                type="number"
                step="0.1"
                min="0.1"
                max="30"
                value={weightKg}
                onChange={(e) => setWeightKg(e.target.value)}
                required
              />
            </div>

            <div className="form-field">
              <label htmlFor="serviceType">Service Type</label>
              <select
                id="serviceType"
                value={serviceType}
                onChange={(e) => setServiceType(e.target.value)}
              >
                <option value="standard">Standard (1&times;)</option>
                <option value="express">Express (1.5&times;)</option>
              </select>
            </div>
          </div>

          <div className="estimate-banner" aria-live="polite">
            <span>Estimated charge: &#8377;{estimatedCharge}</span>
            <span className="estimate-hint">
              {serviceType === 'express' ? 'Express 1.5x applied' : 'Standard rate'}
            </span>
          </div>

          <button
            type="submit"
            className="btn btn-primary btn-block"
            disabled={submitting || hubsLoading}
          >
            {submitting ? 'Booking Parcel...' : 'Confirm Booking'}
          </button>
        </form>
      </div>
    </section>
  );
}
