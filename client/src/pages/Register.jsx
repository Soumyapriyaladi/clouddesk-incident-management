import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Cloud, User, Mail, Lock, Eye, EyeOff, ArrowRight, ShieldCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';

export default function Register() {
  const { register, user, loading } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (password !== confirmPassword) {
      return toast.error('Passwords do not match');
    }

    if (password.length < 8) {
      return toast.error('Password must contain at least 8 characters');
    }

    setSubmitting(true);

    try {
      await register(name.trim(), email.trim(), password);
      toast.success('Account created successfully!');
      navigate('/login');
    } catch (error) {
      toast.error(
        error.response?.data?.error?.message ||
        'Registration failed. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div className="loading-screen">Loading...</div>;
  if (user) return <Navigate to="/dashboard" replace />;

  return (
    <div className="auth-page">

      <section className="auth-banner">
        <div className="brand">
          <Cloud size={34} />
          <span>CloudDesk</span>
        </div>

        <div className="banner-content">
          <span className="eyebrow">
            YOUR SUPPORT WORKSPACE
          </span>

          <h1>Better support.<br />Starts here.</h1>

          <p>
            Report incidents, track their progress and
            connect with your IT support team in one place.
          </p>

          <div className="feature">
            <ShieldCheck />
            Secure employee registration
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

          <h2>Create your account</h2>
          <p className="subtitle">
            Get started with CloudDesk.
          </p>

          <form onSubmit={handleSubmit}>

            <label>Full name</label>
            <div className="input-wrapper">
              <User size={19} />
              <input
                type="text"
                placeholder="Enter your full name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoComplete="name"
                required
              />
            </div>

            <label>Email address</label>
            <div className="input-wrapper">
              <Mail size={19} />
              <input
                type="email"
                placeholder="Enter your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                required
              />
            </div>

            <label>Password</label>
            <div className="input-wrapper">
              <Lock size={19} />
              <input
                type={showPassword ? 'text' : 'password'}
                placeholder="Minimum 8 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="new-password"
                minLength={8}
                required
              />

              <button
                type="button"
                className="icon-button"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
              </button>
            </div>

            <label>Confirm password</label>
            <div className="input-wrapper">
              <Lock size={19} />
              <input
                type={showPassword ? 'text' : 'password'}
                placeholder="Confirm your password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                autoComplete="new-password"
                required
              />
            </div>

            <button
              className="primary-button"
              type="submit"
              disabled={submitting}
            >
              {submitting ? 'Creating account...' : 'Create account'}
              <ArrowRight size={19} />
            </button>

          </form>

          <p className="auth-switch">
            Already have an account?{' '}
            <Link to="/login">Sign in</Link>
          </p>

        </div>
      </section>

    </div>
  );
}
