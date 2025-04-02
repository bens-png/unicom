// src/pages/GroupDetails.js
import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { doc, getDoc, collection, getDocs, addDoc, updateDoc, deleteDoc } from 'firebase/firestore';
import { db, auth } from '../firebase';
import Header from '../components/Header';
import '../assets/css/style.css';
import '../assets/css/groupdetails.css';

const GroupDetails = () => {
  const { groupId } = useParams();
  const [group, setGroup] = useState(null);
  const [inviteEmail, setInviteEmail] = useState('');
  const [activeTab, setActiveTab] = useState('tasks'); // 'tasks', 'chat', 'documents', 'ai'
  
  // -- Tasks State --
  const [tasks, setTasks] = useState([]);
  const [newTask, setNewTask] = useState('');
  const [assignedTo, setAssignedTo] = useState('');

  // -- Editing State for Tasks --
  const [editingTaskId, setEditingTaskId] = useState(null);
  const [editedTaskName, setEditedTaskName] = useState('');
  const [editedAssignedTo, setEditedAssignedTo] = useState('');

  // -- Chat State --
  const [chatMessages, setChatMessages] = useState([]);
  const [newChatMessage, setNewChatMessage] = useState('');
  // 新增聊天搜索状态
  const [chatSearch, setChatSearch] = useState('');

  // -- Documents & Notes State --
  const [documents, setDocuments] = useState([]);
  const [newDocumentTitle, setNewDocumentTitle] = useState('');
  const [newDocumentContent, setNewDocumentContent] = useState('');
  // documentNotes 为对象，key 为 document id，value 为该 document 下的 note 数组
  const [documentNotes, setDocumentNotes] = useState({});
  // newNote 为对象，key 为 document id，value 为输入的 note 文本
  const [newNote, setNewNote] = useState({});
  // 编辑 note 状态（全局仅允许同时编辑一条 note）
  const [editingNoteId, setEditingNoteId] = useState(null);
  const [editingNoteText, setEditingNoteText] = useState('');

  // -- AI State --
  const [aiSummary, setAISummary] = useState('');
  const handleGenerateAISummary = () => {
    // 模拟生成会议摘要
    setAISummary("This is a dummy summary: Key decisions were made regarding project timelines and deliverables. Action points include task assignments and deadlines.");
  };

  const handleInviteMember = async (e) => {
    e.preventDefault();
    if (!inviteEmail.trim()) return;
    try {
      const usersRef = collection(db, "users");
      const userSnapshot = await getDocs(usersRef);
      let targetUid = null;
  
      userSnapshot.forEach(docSnap => {
        const data = docSnap.data();
        if (data.email === inviteEmail.trim()) {
          targetUid = docSnap.id;
        }
      });
  
      if (!targetUid) {
        alert("User not found with that email.");
        return;
      }
  
      const groupRef = doc(db, "groups", groupId);
      const groupSnap = await getDoc(groupRef);
      if (!groupSnap.exists()) return;
  
      const currentMembers = groupSnap.data().members || [];
      if (currentMembers.includes(targetUid)) {
        alert("User is already a member of this group.");
        return;
      }
  
      await updateDoc(groupRef, {
        members: [...currentMembers, targetUid]
      });
  
      alert("User successfully invited!");
      setInviteEmail('');
    } catch (error) {
      console.error("Error inviting member:", error);
      alert("An error occurred while inviting the user.");
    }
  };

  // -- Fetch Group & Tasks --
  useEffect(() => {
    const fetchGroupData = async () => {
      try {
        const groupDocRef = doc(db, "groups", groupId);
        const groupDocSnap = await getDoc(groupDocRef);
        if (groupDocSnap.exists()) {
          setGroup({ id: groupDocSnap.id, ...groupDocSnap.data() });
        } else {
          console.log("No such group!");
        }
      } catch (error) {
        console.error("Error fetching group:", error);
      }
    };

    const fetchTasks = async () => {
      try {
        const tasksRef = collection(db, "groups", groupId, "tasks");
        const querySnapshot = await getDocs(tasksRef);
        const tasksData = [];
        querySnapshot.forEach((docSnap) => {
          tasksData.push({ id: docSnap.id, ...docSnap.data() });
        });
        setTasks(tasksData);
      } catch (error) {
        console.error("Error fetching tasks:", error);
      }
    };

    fetchGroupData();
    fetchTasks();
  }, [groupId]);

  // -- Fetch Chat Messages --
  useEffect(() => {
    if (activeTab === 'chat') {
      const fetchChatMessages = async () => {
        try {
          const chatRef = collection(db, "groups", groupId, "chatMessages");
          const querySnapshot = await getDocs(chatRef);
          const messagesData = [];
          querySnapshot.forEach((docSnap) => {
            messagesData.push({ id: docSnap.id, ...docSnap.data() });
          });
          setChatMessages(messagesData);
        } catch (error) {
          console.error("Error fetching chat messages:", error);
        }
      };
      fetchChatMessages();
    }
  }, [activeTab, groupId]);

  // -- Fetch Documents & Their Notes --
  useEffect(() => {
    if (activeTab === 'documents') {
      const fetchDocuments = async () => {
        try {
          const documentsRef = collection(db, "groups", groupId, "documents");
          const querySnapshot = await getDocs(documentsRef);
          const docs = [];
          querySnapshot.forEach((docSnap) => {
            docs.push({ id: docSnap.id, ...docSnap.data() });
          });
          setDocuments(docs);

          // 为每个 document 获取其 notes
          docs.forEach(async (docItem) => {
            const notesRef = collection(db, "groups", groupId, "documents", docItem.id, "notes");
            const notesSnapshot = await getDocs(notesRef);
            const notesData = [];
            notesSnapshot.forEach((noteDoc) => {
              notesData.push({ id: noteDoc.id, ...noteDoc.data() });
            });
            setDocumentNotes(prev => ({ ...prev, [docItem.id]: notesData }));
          });
        } catch (error) {
          console.error("Error fetching documents:", error);
        }
      };
      fetchDocuments();
    }
  }, [activeTab, groupId]);

  // -- Tasks Handlers --
  const handleAddTask = async (e) => {
    e.preventDefault();
    if (!newTask.trim() || !assignedTo.trim()) return;
    try {
      const tasksRef = collection(db, "groups", groupId, "tasks");
      const docRef = await addDoc(tasksRef, {
        name: newTask,
        assignedTo: assignedTo,
        createdBy: auth.currentUser.uid,
        createdAt: new Date(),
        completed: false
      });
      setTasks([...tasks, { 
        id: docRef.id, 
        name: newTask, 
        assignedTo: assignedTo, 
        createdBy: auth.currentUser.uid, 
        createdAt: new Date(), 
        completed: false 
      }]);
      setNewTask('');
      setAssignedTo('');
    } catch (error) {
      console.error("Error adding task:", error);
    }
  };

  const handleToggleCompleteTask = async (taskId, currentStatus) => {
    try {
      const taskDocRef = doc(db, "groups", groupId, "tasks", taskId);
      await updateDoc(taskDocRef, { completed: !currentStatus });
      setTasks(tasks.map(task => task.id === taskId ? { ...task, completed: !currentStatus } : task));
    } catch (error) {
      console.error("Error updating task status:", error);
    }
  };

  const handleDeleteTask = async (taskId) => {
    try {
      const taskDocRef = doc(db, "groups", groupId, "tasks", taskId);
      await deleteDoc(taskDocRef);
      setTasks(tasks.filter(task => task.id !== taskId));
    } catch (error) {
      console.error("Error deleting task:", error);
    }
  };

  const handleEditTask = (task) => {
    setEditingTaskId(task.id);
    setEditedTaskName(task.name);
    setEditedAssignedTo(task.assignedTo);
  };

  const handleEditTaskSubmit = async (e, taskId) => {
    e.preventDefault();
    if (!editedTaskName.trim() || !editedAssignedTo.trim()) return;
    try {
      const taskDocRef = doc(db, "groups", groupId, "tasks", taskId);
      await updateDoc(taskDocRef, {
        name: editedTaskName,
        assignedTo: editedAssignedTo
      });
      setTasks(tasks.map(task => task.id === taskId ? { ...task, name: editedTaskName, assignedTo: editedAssignedTo } : task));
      setEditingTaskId(null);
      setEditedTaskName('');
      setEditedAssignedTo('');
    } catch (error) {
      console.error("Error editing task:", error);
    }
  };

  const handleCancelEdit = () => {
    setEditingTaskId(null);
    setEditedTaskName('');
    setEditedAssignedTo('');
  };

  // -- Chat Handlers --
  const handleSendChatMessage = async (e) => {
    e.preventDefault();
    if (!newChatMessage.trim()) return;
    try {
      const chatRef = collection(db, "groups", groupId, "chatMessages");
      const docRef = await addDoc(chatRef, {
        sender: auth.currentUser.uid,
        text: newChatMessage,
        createdAt: new Date(),
      });
      setChatMessages([...chatMessages, {
        id: docRef.id,
        sender: auth.currentUser.uid,
        text: newChatMessage,
        createdAt: new Date()
      }]);
      setNewChatMessage('');
    } catch (error) {
      console.error("Error sending chat message:", error);
    }
  };

  // -- Documents Handlers --
  const handleAddDocument = async (e) => {
    e.preventDefault();
    if (!newDocumentTitle.trim() || !newDocumentContent.trim()) return;
    try {
      const documentsRef = collection(db, "groups", groupId, "documents");
      const docRef = await addDoc(documentsRef, {
        title: newDocumentTitle,
        content: newDocumentContent,
        createdBy: auth.currentUser.uid,
        createdAt: new Date()
      });
      const newDoc = {
        id: docRef.id,
        title: newDocumentTitle,
        content: newDocumentContent,
        createdBy: auth.currentUser.uid,
        createdAt: new Date()
      };
      setDocuments([...documents, newDoc]);
      setDocumentNotes(prev => ({ ...prev, [docRef.id]: [] }));
      setNewDocumentTitle('');
      setNewDocumentContent('');
    } catch (error) {
      console.error("Error adding document:", error);
    }
  };

  const handleDeleteDocument = async (documentId) => {
    try {
      const docRef = doc(db, "groups", groupId, "documents", documentId);
      await deleteDoc(docRef);
      setDocuments(documents.filter(doc => doc.id !== documentId));
      setDocumentNotes(prev => {
        const newState = { ...prev };
        delete newState[documentId];
        return newState;
      });
    } catch (error) {
      console.error("Error deleting document:", error);
    }
  };

  // -- Notes Handlers --
  const handleAddNote = async (e, documentId) => {
    e.preventDefault();
    const noteText = newNote[documentId];
    if (!noteText || !noteText.trim()) return;
    try {
      const notesRef = collection(db, "groups", groupId, "documents", documentId, "notes");
      const noteDocRef = await addDoc(notesRef, {
        text: noteText,
        createdBy: auth.currentUser.uid,
        createdAt: new Date()
      });
      const newNoteObj = {
        id: noteDocRef.id,
        text: noteText,
        createdBy: auth.currentUser.uid,
        createdAt: new Date()
      };
      setDocumentNotes(prev => {
        const currentNotes = prev[documentId] || [];
        return { ...prev, [documentId]: [...currentNotes, newNoteObj] };
      });
      setNewNote(prev => ({ ...prev, [documentId]: '' }));
    } catch (error) {
      console.error("Error adding note:", error);
    }
  };

  const handleStartEditNote = (documentId, note) => {
    setEditingNoteId(note.id);
    setEditingNoteText(note.text);
  };

  const handleEditNoteSubmit = async (e, documentId, noteId) => {
    e.preventDefault();
    if (!editingNoteText.trim()) return;
    try {
      const noteDocRef = doc(db, "groups", groupId, "documents", documentId, "notes", noteId);
      await updateDoc(noteDocRef, { text: editingNoteText });
      setDocumentNotes(prev => {
        const updatedNotes = prev[documentId].map(note => 
          note.id === noteId ? { ...note, text: editingNoteText } : note
        );
        return { ...prev, [documentId]: updatedNotes };
      });
      setEditingNoteId(null);
      setEditingNoteText('');
    } catch (error) {
      console.error("Error editing note:", error);
    }
  };

  const handleCancelEditNote = () => {
    setEditingNoteId(null);
    setEditingNoteText('');
  };

  const handleDeleteNote = async (documentId, noteId) => {
    try {
      const noteDocRef = doc(db, "groups", groupId, "documents", documentId, "notes", noteId);
      await deleteDoc(noteDocRef);
      setDocumentNotes(prev => {
        const updatedNotes = prev[documentId].filter(note => note.id !== noteId);
        return { ...prev, [documentId]: updatedNotes };
      });
    } catch (error) {
      console.error("Error deleting note:", error);
    }
  };

  return (
    <div className="group-details-page">
      <Header />
      {/* Title */}
      <h1 className="group-title">
        {group ? group.name : "Loading group..."}
      </h1>

      {/* Tab Navigation */}
      <div className="tabs">
        <button
          className={`tab-button ${activeTab === 'tasks' ? 'active' : ''}`}
          onClick={() => setActiveTab('tasks')}
        >
          Tasks
        </button>
        <button
          className={`tab-button ${activeTab === 'chat' ? 'active' : ''}`}
          onClick={() => setActiveTab('chat')}
        >
          Chat
        </button>
        <button
          className={`tab-button ${activeTab === 'documents' ? 'active' : ''}`}
          onClick={() => setActiveTab('documents')}
        >
          Documents
        </button>
        <button
          className={`tab-button ${activeTab === 'ai' ? 'active' : ''}`}
          onClick={() => setActiveTab('ai')}
        >
          AI
        </button>
      </div>

      {/* Tab Content */}
      <div className="tab-content">
        {/* ------ Tasks Tab ------ */}
        {activeTab === 'tasks' && (
          <div className="tasks-section">
            <ul className="task-list">
              {tasks.map(task => (
                <li key={task.id} className="task-item">
                  {editingTaskId === task.id ? (
                    <form onSubmit={(e) => handleEditTaskSubmit(e, task.id)} className="task-form">
                      <input
                        type="text"
                        value={editedTaskName}
                        onChange={(e) => setEditedTaskName(e.target.value)}
                        className="task-input"
                      />
                      <input
                        type="text"
                        value={editedAssignedTo}
                        onChange={(e) => setEditedAssignedTo(e.target.value)}
                        className="task-input"
                      />
                      <button type="submit" className="task-button">Save</button>
                      <button type="button" className="task-button" onClick={handleCancelEdit}>Cancel</button>
                    </form>
                  ) : (
                    <>
                      <div style={{ textDecoration: task.completed ? 'line-through' : 'none' }}>
                        <strong>{task.name}</strong> - Assigned To: {task.assignedTo}
                      </div>
                      <div className="task-actions">
                        <button
                          className="task-button complete-button"
                          onClick={() => handleToggleCompleteTask(task.id, task.completed)}
                        >
                          {task.completed ? 'Undo' : 'Complete'}
                        </button>
                        <button
                          className="task-button edit-button"
                          onClick={() => handleEditTask(task)}
                        >
                          Edit
                        </button>
                        <button
                          className="task-button delete-button"
                          onClick={() => handleDeleteTask(task.id)}
                        >
                          Delete
                        </button>
                      </div>
                    </>
                  )}
                </li>
              ))}
            </ul>
            <form onSubmit={handleAddTask} className="task-form">
              <input
                type="text"
                placeholder="New Task"
                value={newTask}
                onChange={(e) => setNewTask(e.target.value)}
                className="task-input"
              />
              <input
                type="text"
                placeholder="Assigned To"
                value={assignedTo}
                onChange={(e) => setAssignedTo(e.target.value)}
                className="task-input"
              />
              <button type="submit" className="task-button">Add Task</button>
            </form>
          </div>
        )}

        {/* ------ Chat Tab ------ */}
        {activeTab === 'chat' && (
          <div className="chat-section">
            {/* 新增聊天搜索框 */}
            <div className="chat-search">
              <input
                type="text"
                placeholder="Search chat history..."
                value={chatSearch}
                onChange={(e) => setChatSearch(e.target.value)}
              />
            </div>
            <div className="chat-messages" id="chatWindow">
              {chatMessages
                .filter(msg =>
                  msg.text.toLowerCase().includes(chatSearch.toLowerCase())
                )
                .map(msg => (
                  <div
                    key={msg.id}
                    className={`chat-message ${msg.sender === auth.currentUser.uid ? 'you' : 'other'}`}
                  >
                    <strong>
                      {msg.sender === auth.currentUser.uid ? 'You' : msg.sender}:
                    </strong> {msg.text}
                    {msg.createdAt && msg.createdAt.seconds && (
                      <div className="chat-time">
                        {new Date(msg.createdAt.seconds * 1000).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </div>
                    )}
                  </div>
                ))
              }
            </div>
            <form onSubmit={handleSendChatMessage} className="chat-form">
              <input
                type="text"
                placeholder="Type your message..."
                value={newChatMessage}
                onChange={(e) => setNewChatMessage(e.target.value)}
              />
              <button type="submit">Send</button>
            </form>
          </div>
        )}

        {/* ------ Documents & Notes Tab ------ */}
        {activeTab === 'documents' && (
          <div className="documents-section">
            {/* Document Form */}
            <form onSubmit={handleAddDocument} className="document-form">
              <input
                type="text"
                placeholder="Document Title"
                value={newDocumentTitle}
                onChange={(e) => setNewDocumentTitle(e.target.value)}
                className="document-input"
              />
              <textarea
                placeholder="Document Content"
                value={newDocumentContent}
                onChange={(e) => setNewDocumentContent(e.target.value)}
                className="document-textarea"
              />
              <button type="submit" className="document-button">Add Document</button>
            </form>

            {/* Document Items */}
            {documents.map(docItem => (
              <div key={docItem.id} className="document-item">
                <div className="document-header">
                  <h3>{docItem.title}</h3>
                  <button className="document-button delete-button" onClick={() => handleDeleteDocument(docItem.id)}>
                    Delete Document
                  </button>
                </div>
                <p>{docItem.content}</p>
                {/* Notes Section */}
                <div className="notes-section">
                  <h4>Notes</h4>
                  <ul className="notes-list">
                    {(documentNotes[docItem.id] || []).map(note => (
                      <li key={note.id} className="note-item">
                        {editingNoteId === note.id ? (
                          <form onSubmit={(e) => handleEditNoteSubmit(e, docItem.id, note.id)} className="note-form">
                            <input
                              type="text"
                              value={editingNoteText}
                              onChange={(e) => setEditingNoteText(e.target.value)}
                              className="note-input"
                            />
                            <button type="submit" className="note-button">Save</button>
                            <button type="button" className="note-button" onClick={handleCancelEditNote}>
                              Cancel
                            </button>
                          </form>
                        ) : (
                          <div className="note-content">
                            <span>{note.text}</span>
                            <div className="note-actions">
                              <button className="note-button edit-button" onClick={() => handleStartEditNote(docItem.id, note)}>
                                Edit
                              </button>
                              <button className="note-button delete-button" onClick={() => handleDeleteNote(docItem.id, note.id)}>
                                Delete
                              </button>
                            </div>
                          </div>
                        )}
                      </li>
                    ))}
                  </ul>
                  <form onSubmit={(e) => handleAddNote(e, docItem.id)} className="note-form">
                    <input
                      type="text"
                      placeholder="Add a note..."
                      value={newNote[docItem.id] || ''}
                      onChange={(e) => setNewNote(prev => ({ ...prev, [docItem.id]: e.target.value }))}
                      className="note-input"
                    />
                    <button type="submit" className="note-button">Add Note</button>
                  </form>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ------ AI Tab ------ */}
        {activeTab === 'ai' && (
          <div className="ai-section">
            <h2>AI-generated Meeting Summaries</h2>
            <p>After the group discussion, the AI generates a brief summary with key decisions and action points.</p>
            <button className="ai-button" onClick={handleGenerateAISummary}>Generate Summary</button>
            {aiSummary && (
              <div className="ai-summary">
                <h3>Meeting Summary:</h3>
                <p>{aiSummary}</p>
              </div>
            )}
          </div>
        )}
      </div>

      <form onSubmit={handleInviteMember} className="invite-form">
        <input
          type="email"
          placeholder="Invite member by email"
          value={inviteEmail}
          onChange={(e) => setInviteEmail(e.target.value)}
          className="invite-input"
        />
        <button type="submit" className="invite-button">Invite</button>
      </form>

      {/* Back to Dashboard */}
      <Link to="/" className="back-link">
        Back to Dashboard
      </Link>
    </div>
  );
};

export default GroupDetails;