import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Send, Clock } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/axios';
import { getSlaTargetText } from '../utils/sla';

const CATEGORIES = [
  'Hardware',
  'Software',
  'Network',
  'Security',
  'Access',
  'Other'
];

const PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];

export default function NewIncident() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    title: '',
    description: '',
    category: '',
    priority: 'Medium'
  });

  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: value
    }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const validate = () => {
    const next = {};
    const title = form.title.trim();
    const description = form.description.trim();

    if (title.length < 5) {
      next.title = 'Title must contain at least 5 characters.';
    } else if (title.length > 150) {
      next.title = 'Title must not exceed 150 characters.';
    }

    if (description.length < 10) {
      next.description = 'Description must contain at least 10 characters.';
    } else if (description.length > 5000) {
      next.description = 'Description must not exceed 5000 characters.';
    }

    if (!form.category) {
      next.category = 'Please select an incident category.';
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validate()) {
      return;
    }

    try {
      setLoading(true);

      const { data } = await api.post('/incidents', {
        title: form.title.trim(),
        description: form.description.trim(),
        category: form.category,
        priority: form.priority
      });

      toast.success('Incident created successfully!');

      if (data?.incident?._id) {
        navigate(`/incidents/${data.incident._id}`);
      } else {
        navigate('/incidents');
      }
    } catch (error) {
      toast.error(
        error.response?.data?.error?.message ||
        'Failed to create incident'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="incident-create">
      <button
        type="button"
        className="incident-back"
        onClick={() => navigate('/incidents')}
      >
        <ArrowLeft size={18} />
        Back to Incidents
      </button>

      <h1>Report New Incident</h1>
      <p className="incident-subtitle">
        Submit an IT issue and our support team will review and assign it.
      </p>

      <form className="incident-form" onSubmit={handleSubmit} noValidate>
        <div className="incident-field">
          <label htmlFor="title">Incident Title *</label>
          <input
            id="title"
            name="title"
            value={form.title}
            onChange={handleChange}
            placeholder="e.g., Unable to connect to corporate VPN"
            maxLength={150}
            className={errors.title ? 'input-error' : ''}
            required
          />
          <div className="field-meta-row">
            <span className="field-error">{errors.title || ''}</span>
            <small>{form.title.length}/150 characters</small>
          </div>
        </div>

        <div className="incident-field">
          <label htmlFor="description">Description *</label>
          <textarea
            id="description"
            name="description"
            value={form.description}
            onChange={handleChange}
            placeholder="Describe the issue, affected systems, error messages, and any steps already tried..."
            rows={6}
            maxLength={5000}
            className={errors.description ? 'input-error' : ''}
            required
          />
          <div className="field-meta-row">
            <span className="field-error">{errors.description || ''}</span>
            <small>{form.description.length}/5000 characters</small>
          </div>
        </div>

        <div className="incident-form-row">
          <div className="incident-field">
            <label htmlFor="category">Category *</label>
            <select
              id="category"
              name="category"
              value={form.category}
              onChange={handleChange}
              className={errors.category ? 'input-error' : ''}
              required
            >
              <option value="">Select category</option>
              {CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
            {errors.category && (
              <span className="field-error">{errors.category}</span>
            )}
          </div>

          <div className="incident-field">
            <label htmlFor="priority">Priority *</label>
            <select
              id="priority"
              name="priority"
              value={form.priority}
              onChange={handleChange}
              required
            >
              {PRIORITIES.map((priority) => (
                <option key={priority} value={priority}>
                  {priority}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="incident-info">
          <Clock size={18} />
          <div>
            <strong>SLA Resolution Target: {getSlaTargetText(form.priority)}</strong>
            <p>
              Your incident will be submitted with <strong>Open</strong> status.
              An admin will review and assign it to a support agent.
            </p>
          </div>
        </div>

        <div className="incident-actions">
          <button
            type="button"
            className="incident-cancel"
            onClick={() => navigate('/incidents')}
            disabled={loading}
          >
            Cancel
          </button>

          <button
            type="submit"
            className="incident-submit"
            disabled={loading}
          >
            <Send size={17} />
            {loading ? 'Submitting...' : 'Submit Incident'}
          </button>
        </div>
      </form>
    </div>
  );
}
