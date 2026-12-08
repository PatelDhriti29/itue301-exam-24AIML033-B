import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';

const NEXT_STATUS_MAP = {
  booked: 'in-transit',
  'in-transit': 'out-for-delivery',
  'out-for-delivery': 'delivered',
};

export default function AgentPanel() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [parcels, setParcels] = useState([]);
  const [hubs, setHubs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let active = true;

    const loadAgentData = async () => {
      setLoading(true);
      setError('');
      try {
        const [parcelsRes, hubsRes] = await Promise.all([
          apiRequest('/api/v1/parcels', { token }),
          apiRequest('/api/v1/hubs'),
        ]);
        if (!active) return;
        setParcels(parcelsRes.parcels || []);
        setHubs(hubsRes.hubs || []);
      } catch (err) {
        if (!active) return;
        if (err.status === 401) {
          logout();
          navigate('/');
          return;
        }
        setError(err.message || 'Unable to load agent operations data.');
      } finally {
        if (active) setLoading(false);
      }
    };

    loadAgentData();
    return () => {
      active = false;
    };
  }, [token, logout, navigate]);

  const handleAdvanceStatus = async (parcel) => {
    setError('');
    setNotice('');
    const nextStatus = NEXT_STATUS_MAP[parcel.status];
    if (!nextStatus) return;

    try {
      const data = await apiRequest(`/api/v1/parcels/${parcel._id}/status`, {
        method: 'PATCH',
        token,
        body: { status: nextStatus },
      });
      setParcels((prev) => prev.map((p) => (p._id === parcel._id ? data.parcel : p)));
      setNotice(`Updated ${parcel.trackingId} to "${data.parcel.status}".`);
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/');
        return;
      }
      setError(err.message || 'Failed to update parcel status.');
    }
  };

  const handleToggleHub = async (hub) => {
    setError('');
    setNotice('');
    try {
      const data = await apiRequest(`/api/v1/hubs/${hub._id}`, {
        method: 'PATCH',
        token,
      });
      setHubs((prev) => prev.map((h) => (h._id === hub._id ? data.hub : h)));
      setNotice(data.message || `Updated ${hub.name}.`);
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/');
        return;
      }
      setError(err.message || 'Failed to toggle hub status.');
    }
  };

  return (
    <section className="page-container">
      <div className="page-header">
        <h1>Agent Operations Panel</h1>
        <p className="muted-text">
          Advance parcel delivery stages sequentially and manage regional hub availability.
        </p>
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      {notice && (
        <div className="alert alert-success" role="status">
          {notice}
        </div>
      )}

      {loading ? (
        <div className="loading-box">Loading agent tools...</div>
      ) : (
        <div className="agent-grid">
          <div className="card">
            <h2>Parcel Status Updates</h2>
            <p className="muted-text">
              Flow: booked &rarr; in-transit &rarr; out-for-delivery &rarr; delivered
            </p>
            {parcels.length === 0 ? (
              <p className="muted-text">No parcels booked yet.</p>
            ) : (
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Tracking ID</th>
                      <th>Destination</th>
                      <th>Service</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {parcels.map((parcel) => {
                      const nextStatus = NEXT_STATUS_MAP[parcel.status];
                      return (
                        <tr key={parcel._id}>
                          <td>
                            <code>{parcel.trackingId}</code>
                          </td>
                          <td>{parcel.destinationCity}</td>
                          <td className="capitalize">{parcel.serviceType}</td>
                          <td>
                            <span className="status-text">{parcel.status}</span>
                          </td>
                          <td>
                            {nextStatus ? (
                              <button
                                type="button"
                                className="btn btn-primary btn-sm"
                                onClick={() => handleAdvanceStatus(parcel)}
                              >
                                Move to {nextStatus}
                              </button>
                            ) : (
                              <span className="muted-text">Finalized</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="card">
            <h2>Regional Hub Controls</h2>
            <p className="muted-text">
              Toggling a hub invalidates the server&apos;s node-cache immediately.
            </p>
            <div className="hub-list">
              {hubs.map((hub) => (
                <div key={hub._id} className="hub-row">
                  <div>
                    <strong>{hub.name}</strong>
                    <div className="muted-text">
                      {hub.city} &bull; {hub.pincode}
                    </div>
                  </div>
                  <button
                    type="button"
                    className={`btn btn-sm ${hub.isOperational ? 'btn-outline' : 'btn-primary'}`}
                    onClick={() => handleToggleHub(hub)}
                  >
                    {hub.isOperational ? 'Operational (Disable)' : 'Disabled (Enable)'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
