// src/pages/Dashboard.js
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Header from '../components/Header';
import '../assets/css/style.css';
import '../assets/css/dashboard.css';
import { collection, getDocs, addDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { auth } from '../firebase';

const Dashboard = () => {
  const [groups, setGroups] = useState([]);
  const navigate = useNavigate();

  // Fetch only the groups where the user is a member
  useEffect(() => {
    const fetchUserGroups = async () => {
      try {
        const querySnapshot = await getDocs(collection(db, "groups"));
        const userUid = auth.currentUser.uid;
        const filteredGroups = [];

        querySnapshot.forEach((doc) => {
          const data = doc.data();
          if (Array.isArray(data.members) && data.members.includes(userUid)) {
            filteredGroups.push({ id: doc.id, ...data });
          }
        });

        setGroups(filteredGroups);
      } catch (error) {
        console.error("Error fetching user-specific groups:", error);
      }
    };

    fetchUserGroups();
  }, []);

  const handleGroupClick = (group) => {
    navigate(`/group/${group.id}`);
  };

  const handleAddGroup = async () => {
    const groupName = prompt("Enter new group name:");
    if (groupName) {
      try {
        const userUid = auth.currentUser.uid;
        const docRef = await addDoc(collection(db, "groups"), {
          name: groupName,
          createdBy: userUid,
          createdAt: new Date(),
          members: [userUid]
        });

        setGroups((prevGroups) => [
          ...prevGroups,
          {
            id: docRef.id,
            name: groupName,
            createdBy: userUid,
            createdAt: new Date(),
            members: [userUid]
          }
        ]);
      } catch (error) {
        console.error("Error adding group:", error);
      }
    }
  };

  return (
    <div className="dashboard-container">
      <Header />
      <h1>Your Group Projects</h1>
      <div className="dashboard-actions">
        <button className="add-group-btn" onClick={handleAddGroup}>
          Add Group
        </button>
      </div>
      <div className="groups-grid">
        {groups.map((group) => (
          <div 
            key={group.id} 
            className="group-card" 
            onClick={() => handleGroupClick(group)}
          >
            <h2>{group.name}</h2>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Dashboard;