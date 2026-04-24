import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';

const Register = () => {
  const [role, setRole] = useState('caregiver');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const navigate = useNavigate();
  const { configError, register, loginWithGoogle } = useAuth();

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    setIsSubmitting(true);

    try {
      const { user } = await register({ username, email, password, role });
      navigate(`/${user.role}/dashboard`, { replace: true });
    } catch (err) {
      setError(err.message || "Failed to create account.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError('');
    try {
      const { user } = await loginWithGoogle(role);
      navigate(`/${user.role}/dashboard`, { replace: true });
    } catch (err) {
      setError(err.message || "Failed to authenticate with Google.");
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card" style={{ padding: '3rem', maxWidth: '420px', borderRadius: '24px', textAlign: 'center' }}>
        
        <div style={{ width: 64, height: 64, borderRadius: '50%', background: '#d8b4e2', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.5rem auto' }}>
          <span style={{ fontSize: '1.8rem', color: '#000000', fontWeight: 700 }}>H</span>
        </div>

        <div className="auth-header" style={{ marginBottom: '2rem' }}>
          <h1 style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', margin: 0 }}>
            Create an Account <span style={{ fontSize: '1.5rem' }}>🌿</span>
          </h1>
          <p style={{ color: '#9ca3af', marginTop: '0.5rem' }}>Join HEPS to get started</p>
        </div>

        <div style={{ display: 'flex', background: '#f3f4f6', borderRadius: '999px', padding: '0.25rem', marginBottom: '2rem' }}>
          <button 
            type="button"
            style={{ flex: 1, padding: '0.75rem', borderRadius: '999px', border: 'none', background: role === 'caregiver' ? 'white' : 'transparent', color: role === 'caregiver' ? '#111827' : '#6b7280', fontWeight: 600, cursor: 'pointer', boxShadow: role === 'caregiver' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none', transition: 'all 0.2s', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}
            onClick={() => setRole('caregiver')}
          >
            👥 Caregiver
          </button>
          <button 
            type="button"
            style={{ flex: 1, padding: '0.75rem', borderRadius: '999px', border: 'none', background: role === 'pediatrician' ? 'white' : 'transparent', color: role === 'pediatrician' ? '#111827' : '#6b7280', fontWeight: 600, cursor: 'pointer', boxShadow: role === 'pediatrician' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none', transition: 'all 0.2s', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}
            onClick={() => setRole('pediatrician')}
          >
            🩺 Pediatrician
          </button>
        </div>

        <form onSubmit={handleRegister} style={{ textAlign: 'left' }}>
          {configError && <p className="form-message form-message--error" style={{ fontSize: '0.85rem' }}>{configError}</p>}
          {error && <p className="form-message form-message--error" style={{ fontSize: '0.85rem' }}>{error}</p>}

          <div className="input-group" style={{ marginBottom: '1rem' }}>
            <div style={{ position: 'relative' }}>
              <span style={{ position: 'absolute', left: 16, top: 12, opacity: 0.5 }}>👤</span>
              <input 
                type="text" 
                className="input-control" 
                placeholder="Username" 
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                style={{ paddingLeft: '2.5rem', borderRadius: '16px', background: '#f9fafb', border: '1px solid #e5e7eb' }}
              />
            </div>
          </div>

          <div className="input-group" style={{ marginBottom: '1rem' }}>
            <div style={{ position: 'relative' }}>
              <span style={{ position: 'absolute', left: 16, top: 12, opacity: 0.5 }}>✉️</span>
              <input 
                type="email" 
                className="input-control" 
                placeholder="Email" 
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                style={{ paddingLeft: '2.5rem', borderRadius: '16px', background: '#f9fafb', border: '1px solid #e5e7eb' }}
              />
            </div>
          </div>
          
          <div className="input-group" style={{ marginBottom: '2rem' }}>
            <div style={{ position: 'relative' }}>
              <span style={{ position: 'absolute', left: 16, top: 12, opacity: 0.5 }}>🔒</span>
              <input 
                type={showPassword ? "text" : "password"} 
                className="input-control" 
                placeholder="Password" 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                style={{ paddingLeft: '2.5rem', borderRadius: '16px', background: '#f9fafb', border: '1px solid #e5e7eb' }}
              />
              <span 
                style={{ position: 'absolute', right: 16, top: 12, opacity: 0.5, cursor: 'pointer' }}
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? '🫣' : '👁️'}
              </span>
            </div>
          </div>

          <button type="submit" className="btn btn-primary" disabled={isSubmitting} style={{ width: '100%', padding: '0.8rem', borderRadius: '999px', background: '#e9d5ff', color: '#000000', fontWeight: 600, fontSize: '1rem' }}>
            {isSubmitting ? 'Creating...' : 'Sign Up'}
          </button>
        </form>

        <div className="divider" style={{ margin: '2rem 0', color: '#9ca3af', fontSize: '0.85rem' }}>OR CONTINUE WITH</div>

        <button 
          type="button" 
          onClick={handleGoogleLogin} 
          style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.75rem', padding: '0.8rem', background: 'white', border: '1px solid #e5e7eb', borderRadius: '999px', fontWeight: 600, color: '#374151', cursor: 'pointer', transition: 'background 0.2s' }}
          onMouseOver={(e) => e.target.style.background = '#f9fafb'}
          onMouseOut={(e) => e.target.style.background = 'white'}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
            <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
            <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
            <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
            <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
          </svg>
          Sign up with Google
        </button>

        <p style={{ marginTop: '2rem', color: '#9ca3af', fontSize: '0.9rem' }}>
          Already have an account? <Link to="/login" style={{ color: '#d8b4e2', fontWeight: 600, textDecoration: 'none' }}>Log In</Link>
        </p>
      </div>
    </div>
  );
};

export default Register;
