import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import {
  Cloud, Mail, Lock, Eye, EyeOff,
  ArrowRight, ShieldCheck, Headphones, Activity
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const { login, user, loading } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      await login(email.trim(), password);
      toast.success('Welcome to CloudDesk!');
      navigate('/dashboard', { replace: true });
    } catch (error) {
      toast.error(
        error.response?.data?.error?.message ||
        'Unable to sign in. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="loading-screen">Loading...</div>;
  }

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <div className="auth-page">

      <section className="auth-banner">
        <div className="brand">
          <Cloud size={34} />
          <span>CloudDesk</span>
        </div>

        <div className="banner-content">
          <span className="eyebrow">
            IT INCIDENT MANAGEMENT
          </span>

          <h1>Resolve smarter.<br />Work better.</h1>

          <p>
            A centralized workspace to manage incidents,
            streamline support and keep your organization running.
          </p>

          <div className="feature">
            <ShieldCheck />
            Secure role-based access
          </div>

          <div className="feature">
            <Headphones />
            Streamlined incident resolution
          </div>

          <div className="feature">
            <Activity />
            Incident tracking
          </div>
        </div>

        <div className="banner-footer">
          CloudDesk · Incident Management Platform
        </div>
      </section>

      <section className="auth-main">
        <div className="auth-card">

          <div className="auth-icon">
            <Cloud size={30} />
          </div>

          <h2>Welcome back</h2>

          <p className="subtitle">
            Sign in to your CloudDesk workspace.
          </p>

          <form onSubmit={handleSubmit}>

            <label htmlFor="email">Email address</label>

            <div className="input-wrapper">
              <Mail size={19} />

              <input
                id="email"
                type="email"
                placeholder="Enter your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                required
              />
            </div>

            <label htmlFor="password">Password</label>

            <div className="input-wrapper">
              <Lock size={19} />

              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                required
              />

              <button
                type="button"
                className="icon-button"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? (
                  <EyeOff size={19} />
                ) : (
                  <Eye size={19} />
                )}
              </button>
            </div>

            <button
              className="primary-button"
              type="submit"
              disabled={submitting}
            >
              {submitting ? 'Signing in...' : 'Sign in'}
              <ArrowRight size={19} />
            </button>

          </form>

          <p className="auth-switch">
            Don't have an account?{' '}
            <Link to="/register">Create account</Link>
          </p>

          <div className="secure-note">
            <ShieldCheck size={16} />
            Secure workspace access
          </div>

        </div>
      </section>

    </div>
  );
}