// src/pages/Settings.js
import React, { useState } from 'react';
import { auth } from '../firebase';
import { updateProfile, updateEmail, updatePassword } from 'firebase/auth';
import { Link } from 'react-router-dom'; // ✅ Add this line
import Header from '../components/Header';
import '../assets/css/style.css';
import '../assets/css/settings.css';

const Settings = () => {
  const currentUser = auth.currentUser;
  const [displayName, setDisplayName] = useState(currentUser?.displayName || '');
  const [email, setEmail] = useState(currentUser?.email || '');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    try {
      if (displayName !== currentUser.displayName) {
        await updateProfile(currentUser, { displayName });
      }
      if (email !== currentUser.email) {
        await updateEmail(currentUser, email);
      }
      if (password) {
        await updatePassword(currentUser, password);
      }
      setMessage("Profile updated successfully.");
    } catch (error) {
      setMessage(error.message);
    }
  };

  return (
    <div className="settings-page">
      <Header />
      <h1>Account Settings</h1>
      <form onSubmit={handleUpdateProfile} className="settings-form">
        <div className="form-group">
          <label>Display Name</label>
          <input
            type="text"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
          />
        </div>
        <div className="form-group">
          <label>Email</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <div className="form-group">
          <label>New Password</label>
          <input
            type="password"
            placeholder="Enter new password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        <button type="submit" className="settings-btn">
          Save Changes
        </button>
        {message && <p className="message">{message}</p>}
      </form>

      {/* ✅ Back to Dashboard */}
      <div style={{ textAlign: 'center', marginTop: '20px' }}>
        <Link to="/" className="back-btn">Back to Dashboard</Link>
      </div>
    </div>
  );
};

export default Settings;