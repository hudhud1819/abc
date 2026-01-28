import React, { useState, useEffect, createContext, useContext } from 'react';
import logo from './assets/logo.png';
import RequesterDashboard from './pages/RequesterDashboard';
import ApproverDashboard from './pages/ApproverDashboard';
import AdminDashboard from './pages/AdminDashboard';
import SupervisorDashboard from './pages/SupervisorDashboard';
import HeadDashboard from './pages/HeadDashboard';
import './App.css';

// Import the API functions
import { loginUser as apiLoginUser, logoutUser } from './services/formApi';

// Create User Context
export const UserContext = createContext();

// Route Protection Helper
export const requireAuth = (user, requiredRole, Component) => {
  if (!user) {
    return (
      <div className="access-denied insa-card">
        <h2>🔒 Access Denied</h2>
        <p>Please login to access this page.</p>
      </div>
    );
  }
  if (requiredRole && user.role !== requiredRole) {
    return (
      <div className="access-denied insa-card">
        <h2>🚫 Insufficient Permissions</h2>
        <p>Your role ({user.role}) does not have access to this page.</p>
        <p>Required role: {requiredRole}</p>
      </div>
    );
  }
  return <Component user={user} />;
};

export const useUser = () => {
  const context = useContext(UserContext);
  if (!context) {
    throw new Error('useUser must be used within a UserContext.Provider');
  }
  return context;
};

// Function to get sidebar items based on role
const getSidebarItems = (role) => {
  if (role === 'requester') {
    return [
      { id: 'notifications', label: 'Notifications', icon: '🔔' },
      { id: 'dashboard', label: 'Dashboard Overview', icon: '📊' },
      { id: 'create-request', label: 'Create Request', icon: '➕' },
      { id: 'customer-complaint', label: 'Customer Complaint', icon: '📋' },
      { id: 'my-requests', label: 'My Requests', icon: '📄' },
      { id: 'draft', label: 'Draft', icon: '📝' },
      { id: 'report', label: 'Report', icon: '📈' }
    ];
  } else if (role === 'approver') {
    return [
      { id: 'notifications', label: 'Notifications', icon: '🔔' },
      { id: 'dashboard', label: 'Dashboard Overview', icon: '📊' },
      { id: 'all-requests', label: 'All Requests', icon: '📄' },
      { id: 'pending-approval', label: 'Pending Approval', icon: '⏳' },
      { id: 'report', label: 'Report', icon: '📈' }
    ];
  } else if (role === 'admin') {
    return [
      { id: 'notifications', label: 'Notifications', icon: '🔔' },
      { id: 'dashboard', label: 'Dashboard Overview', icon: '📊' },
      { id: 'users', label: 'User Management', icon: '👥' },
      { id: 'all-requests', label: 'All Requests', icon: '📄' },
      { id: 'pending-approval', label: 'Pending Approval', icon: '⏳' },
      { id: 'report', label: 'Report', icon: '📈' }
    ];
  } else if (role === 'supervisor') {
    return [
      { id: 'dashboard', label: 'Team Dashboard', icon: '📊' },
      { id: 'my-team', label: 'My Team', icon: '👥' },
      { id: 'team-requests', label: 'Team Requests', icon: '📄' },
      { id: 'approvals', label: 'Approvals', icon: '✅' },
      { id: 'notifications', label: 'Notifications', icon: '🔔' },
      { id: 'report', label: 'Team Reports', icon: '📈' }
    ];
  } else if (role === 'head') {
    return [
      { id: 'dashboard', label: 'Department Dashboard', icon: '📊' },
      { id: 'department-requests', label: 'Department Requests', icon: '📄' },
      { id: 'approvals', label: 'Approvals', icon: '✅' },
      { id: 'team-management', label: 'Team Management', icon: '👥' },
      { id: 'reports', label: 'Reports', icon: '📊' },
      { id: 'settings', label: 'Department Settings', icon: '⚙️' }
    ];
  }
  return [];
};

// ✅ UPDATED: All users with MongoDB ObjectId format and new admin account
const allUsers = {
  'requester': [
    {
      _id: '697877ddb78b882d21b3a001',
      name: 'Hannah',
      employeeId: 'EMP001',
      email: 'hannah@insa.gov.et',
      password: '123',
      department: 'IT Department',
      role: 'requester',
      division: 'IT',
      status: 'active',
      createdAt: '2026-01-27T08:31:25.917+00:00'
    },
    {
      _id: '697877ddb78b882d21b3a002',
      name: 'Beza',
      employeeId: 'EMP002',
      email: 'beza@insa.gov.et',
      password: '123',
      department: 'QA Department',
      role: 'requester',
      division: 'QA',
      status: 'active',
      createdAt: '2026-01-27T08:31:25.917+00:00'
    },
    {
      _id: '697877ddb78b882d21b3a003',
      name: 'Biniyam',
      employeeId: 'EMP003',
      email: 'biniyam@insa.gov.et',
      password: '123',
      department: 'Maintenance Department',
      role: 'requester',
      division: 'MAINTENANCE',
      status: 'active',
      createdAt: '2026-01-27T08:31:25.917+00:00'
    },
    {
      _id: '697877ddb78b882d21b3a004',
      name: 'Dagim',
      employeeId: 'EMP004',
      email: 'dagim@insa.gov.et',
      password: '123',
      department: 'HR Department',
      role: 'requester',
      division: 'HR',
      status: 'active',
      createdAt: '2026-01-27T08:31:25.917+00:00'
    }
  ],
  'approver': [
    {
      _id: '697877ddb78b882d21b3a005',
      name: 'Selam (IT Approver)',
      employeeId: 'EMP005',
      email: 'selam.it@insa.gov.et',
      password: '123',
      department: 'IT Department',
      role: 'approver',
      division: 'IT',
      status: 'active',
      createdAt: '2026-01-27T08:31:25.917+00:00'
    },
    {
      _id: '697877ddb78b882d21b3a006',
      name: 'Mark (QA Approver)',
      employeeId: 'EMP006',
      email: 'mark@insa.gov.et',
      password: '123',
      department: 'QA Department',
      role: 'approver',
      division: 'QA',
      status: 'active',
      createdAt: '2026-01-27T08:31:25.917+00:00'
    },
    {
      _id: '697877ddb78b882d21b3a007',
      name: 'Tizita (Maintenance Approver)',
      employeeId: 'EMP007',
      email: 'tizita@insa.gov.et',
      password: '123',
      department: 'Maintenance Department',
      role: 'approver',
      division: 'MAINTENANCE',
      status: 'active',
      createdAt: '2026-01-27T08:31:25.917+00:00'
    },
    {
      _id: '697877ddb78b882d21b3a008',
      name: 'Demeke (HR Approver)',
      employeeId: 'EMP008',
      email: 'demeke@insa.gov.et',
      password: '123',
      department: 'HR Department',
      role: 'approver',
      division: 'HR',
      status: 'active',
      createdAt: '2026-01-27T08:31:25.917+00:00'
    }
  ],
  'admin': [
    {
      _id: '697877ddb78b882d21b3a009',
      name: 'Nahom',
      employeeId: 'EMP009',
      email: 'nahom@insa.gov.et',
      password: '123',
      department: 'HR Department',
      role: 'admin',
      division: 'HR',
      status: 'active',
      createdAt: '2026-01-27T08:31:25.917+00:00'
    },
    // ✅ NEW MongoDB ADMIN ACCOUNT
    {
      _id: '697877ddb78b882d21b3a04e',
      name: 'Adminn',
      employeeId: 'AD001',
      email: 'admn@insa.com',
      password: 'Admin1234',
      department: 'IAS',
      subdepartment: null,
      division: 'IT',
      role: 'admin',
      status: 'active',
      isSubDeptHead: false,
      phone: '0911223344',
      notificationSettings: {},
      createdAt: '2026-01-27T08:31:25.917+00:00',
      updatedAt: '2026-01-27T08:31:25.917+00:00',
      __v: 0
    }
  ],
  'supervisor': [
    {
      _id: '697877ddb78b882d21b3a010',
      name: 'John (IT Supervisor)',
      employeeId: 'EMP010',
      email: 'john.it@insa.gov.et',
      password: '123',
      department: 'IT Department',
      role: 'supervisor',
      division: 'IT',
      teamSize: 8,
      status: 'active',
      createdAt: '2026-01-27T08:31:25.917+00:00'
    },
    {
      _id: '697877ddb78b882d21b3a011',
      name: 'Sarah (QA Supervisor)',
      employeeId: 'EMP011',
      email: 'sarah.qa@insa.gov.et',
      password: '123',
      department: 'QA Department',
      role: 'supervisor',
      division: 'QA',
      teamSize: 6,
      status: 'active',
      createdAt: '2026-01-27T08:31:25.917+00:00'
    },
    {
      _id: '697877ddb78b882d21b3a012',
      name: 'David (Maintenance Supervisor)',
      employeeId: 'EMP012',
      email: 'david.maint@insa.gov.et',
      password: '123',
      department: 'Maintenance Department',
      role: 'supervisor',
      division: 'MAINTENANCE',
      teamSize: 10,
      status: 'active',
      createdAt: '2026-01-27T08:31:25.917+00:00'
    },
    {
      _id: '697877ddb78b882d21b3a013',
      name: 'Lisa (HR Supervisor)',
      employeeId: 'EMP013',
      email: 'lisa.hr@insa.gov.et',
      password: '123',
      department: 'HR Department',
      role: 'supervisor',
      division: 'HR',
      teamSize: 5,
      status: 'active',
      createdAt: '2026-01-27T08:31:25.917+00:00'
    }
  ],
  'head': [
    {
      _id: '697877ddb78b882d21b3a014',
      name: 'Alex (IT Department Head)',
      employeeId: 'EMP014',
      email: 'alex.it@insa.gov.et',
      password: '123',
      department: 'IT Department',
      role: 'head',
      division: 'IT',
      departmentSize: 45,
      status: 'active',
      createdAt: '2026-01-27T08:31:25.917+00:00'
    },
    {
      _id: '697877ddb78b882d21b3a015',
      name: 'Michael (QA Department Head)',
      employeeId: 'EMP015',
      email: 'michael.qa@insa.gov.et',
      password: '123',
      department: 'QA Department',
      role: 'head',
      division: 'QA',
      departmentSize: 32,
      status: 'active',
      createdAt: '2026-01-27T08:31:25.917+00:00'
    },
    {
      _id: '697877ddb78b882d21b3a016',
      name: 'Robert (Maintenance Department Head)',
      employeeId: 'EMP016',
      email: 'robert.maint@insa.gov.et',
      password: '123',
      department: 'Maintenance Department',
      role: 'head',
      division: 'MAINTENANCE',
      departmentSize: 58,
      status: 'active',
      createdAt: '2026-01-27T08:31:25.917+00:00'
    },
    {
      _id: '697877ddb78b882d21b3a017',
      name: 'Jennifer (HR Department Head)',
      employeeId: 'EMP017',
      email: 'jennifer.hr@insa.gov.et',
      password: '123',
      department: 'HR Department',
      role: 'head',
      division: 'HR',
      departmentSize: 22,
      status: 'active',
      createdAt: '2026-01-27T08:31:25.917+00:00'
    }
  ]
};

// Helper function to get role display name
const getRoleDisplayName = (role) => {
  const roleNames = {
    'requester': 'Employee',
    'approver': 'Approver',
    'supervisor': 'Supervisor',
    'head': 'Department Head',
    'admin': 'Administrator'
  };
  return roleNames[role] || role;
};

function App() {
  const [currentUser, setCurrentUser] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [activeSidebarItem, setActiveSidebarItem] = useState('dashboard');
  const [showUserDropdown, setShowUserDropdown] = useState(false);
  const [showSwitchAccount, setShowSwitchAccount] = useState(false);
  const [loginCredentials, setLoginCredentials] = useState({
    employeeId: '',
    password: '',
    email: ''
  });
  const [showLoginForm, setShowLoginForm] = useState(true);

  // Handle input changes for login form
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setLoginCredentials(prev => ({
      ...prev,
      [name]: value
    }));
  };

  // ✅ REAL login function that communicates with backend
  const loginUser = async (email, password) => {
    setIsLoading(true);
    setLoginError('');
    
    try {
      console.log('🔄 Attempting login for:', email);
      
      // Call the actual backend API
      const result = await apiLoginUser(email, password);
      
      if (result.success) {
        console.log('✅ Login successful:', result.user);
        
        const userData = result.user;
        setCurrentUser(userData);
        localStorage.setItem('insa_user', JSON.stringify(userData));
        setActiveSidebarItem('dashboard');
        
        return { success: true, message: 'Login successful' };
      } else {
        console.log('❌ Login failed:', result.error);
        
        // Fallback to demo users if backend is not running
        const demoResult = await demoLoginFallback(email, password);
        if (demoResult.success) {
          return demoResult;
        }
        
        setLoginError(result.error || 'Invalid email or password');
        return { success: false, message: result.error };
      }
    } catch (error) {
      console.error('❌ Login error:', error);
      
      const demoResult = await demoLoginFallback(email, password);
      if (demoResult.success) {
        return demoResult;
      }
      
      setLoginError('Cannot connect to server. Please check if backend is running.');
      return { success: false, message: 'Connection failed' };
    } finally {
      setIsLoading(false);
    }
  };

  // ✅ Handle form submission for login
  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setLoginError('');

    const { employeeId, password } = loginCredentials;

    if (!employeeId.trim() || !password.trim()) {
      setLoginError('Please enter both Employee ID and Password');
      setIsLoading(false);
      return;
    }

    try {
      // Combine all demo users
      const allDemoUsers = [
        ...allUsers.requester, 
        ...allUsers.approver, 
        ...allUsers.admin,
        ...allUsers.supervisor,
        ...allUsers.head
      ];
      
      // Find user by employee ID (case-insensitive) or email
      const user = allDemoUsers.find(u => 
        (u.employeeId.toLowerCase() === employeeId.toLowerCase() || 
         u.email.toLowerCase() === employeeId.toLowerCase()) && 
        u.password === password
      );
      
      if (user) {
        console.log('✅ Login successful for:', user.name);
        
        // Prepare user data with MongoDB structure
        const userData = {
          _id: user._id,
          id: user._id, // For backward compatibility
          name: user.name,
          email: user.email,
          employeeId: user.employeeId,
          role: user.role,
          division: user.division,
          department: user.department,
          status: user.status || 'active',
          createdAt: user.createdAt,
          ...(user.subdepartment && { subdepartment: user.subdepartment }),
          ...(user.phone && { phone: user.phone }),
          ...(user.isSubDeptHead !== undefined && { isSubDeptHead: user.isSubDeptHead }),
          ...(user.notificationSettings && { notificationSettings: user.notificationSettings }),
          ...(user.teamSize && { teamSize: user.teamSize }),
          ...(user.departmentSize && { departmentSize: user.departmentSize })
        };
        
        setCurrentUser(userData);
        localStorage.setItem('insa_user', JSON.stringify(userData));
        setActiveSidebarItem('dashboard');
        
        // Clear login form
        setLoginCredentials({
          employeeId: '',
          password: '',
          email: ''
        });
        
        setLoginError('');
      } else {
        setLoginError('Invalid Employee ID/Email or Password');
      }
    } catch (error) {
      console.error('Login error:', error);
      setLoginError('An error occurred during login');
    } finally {
      setIsLoading(false);
    }
  };

  // ✅ Demo login fallback (for development/testing)
  const demoLoginFallback = async (email, password) => {
    console.log('🔄 Trying demo login fallback for:', email);
    
    try {
      // Combine all demo users
      const allDemoUsers = [
        ...allUsers.requester, 
        ...allUsers.approver, 
        ...allUsers.admin,
        ...allUsers.supervisor,
        ...allUsers.head
      ];
      const user = allDemoUsers.find(u => u.email === email && u.password === password);
      
      if (user) {
        console.log('✅ Demo login successful for:', user.name);
        
        const userData = {
          _id: user._id,
          id: user._id,
          name: user.name,
          email: user.email,
          employeeId: user.employeeId,
          role: user.role,
          division: user.division,
          department: user.department,
          status: user.status || 'active',
          createdAt: user.createdAt,
          ...(user.subdepartment && { subdepartment: user.subdepartment }),
          ...(user.phone && { phone: user.phone }),
          ...(user.isSubDeptHead !== undefined && { isSubDeptHead: user.isSubDeptHead }),
          ...(user.notificationSettings && { notificationSettings: user.notificationSettings }),
          ...(user.teamSize && { teamSize: user.teamSize }),
          ...(user.departmentSize && { departmentSize: user.departmentSize })
        };
        
        setCurrentUser(userData);
        localStorage.setItem('insa_user', JSON.stringify(userData));
        setActiveSidebarItem('dashboard');
        
        return { success: true, message: 'Demo login successful' };
      }
    } catch (error) {
      console.error('Demo login fallback error:', error);
    }
    
    return { success: false, message: 'Invalid credentials' };
  };

  // ✅ Function to switch to a different user
  const switchUser = (user) => {
    setIsLoading(true);
    setShowUserDropdown(false);
    setShowSwitchAccount(false);
    
    setTimeout(() => {
      const userData = {
        _id: user._id,
        id: user._id,
        name: user.name,
        email: user.email,
        employeeId: user.employeeId,
        role: user.role,
        division: user.division,
        department: user.department,
        status: user.status || 'active',
        createdAt: user.createdAt,
        ...(user.subdepartment && { subdepartment: user.subdepartment }),
        ...(user.phone && { phone: user.phone }),
        ...(user.isSubDeptHead !== undefined && { isSubDeptHead: user.isSubDeptHead }),
        ...(user.notificationSettings && { notificationSettings: user.notificationSettings }),
        ...(user.teamSize && { teamSize: user.teamSize }),
        ...(user.departmentSize && { departmentSize: user.departmentSize })
      };
      
      setCurrentUser(userData);
      localStorage.setItem('insa_user', JSON.stringify(userData));
      setActiveSidebarItem('dashboard');
      setIsLoading(false);
      
      console.log(`🔄 Switched to user: ${user.name} (${user.role}, ${user.division})`);
    }, 500);
  };

  // ✅ Logout function
  const logout = async () => {
    try {
      logoutUser();
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      setCurrentUser(null);
      setShowUserDropdown(false);
      setShowSwitchAccount(false);
      localStorage.removeItem('insa_user');
      setActiveSidebarItem('dashboard');
      setLoginCredentials({
        employeeId: '',
        password: '',
        email: ''
      });
      console.log('👋 User logged out');
    }
  };

  // ✅ Demo login helper for button clicks
  const demoLogin = async (role, specificUser = null) => {
    let credentials;
    
    if (specificUser) {
      // Login with specific user
      const user = allUsers[role].find(u => u.employeeId === specificUser || u.email === specificUser);
      if (user) {
        credentials = { email: user.email, password: user.password };
      }
    } else {
      // Default login for role
      switch(role) {
        case 'requester':
          credentials = { email: 'hannah@insa.gov.et', password: '123' };
          break;
        case 'approver':
          credentials = { email: 'selam.it@insa.gov.et', password: '123' };
          break;
        case 'admin':
          // Default to the new MongoDB admin account
          credentials = { email: 'admn@insa.com', password: 'Admin1234' };
          break;
        case 'supervisor':
          credentials = { email: 'john.it@insa.gov.et', password: '123' };
          break;
        case 'head':
          credentials = { email: 'alex.it@insa.gov.et', password: '123' };
          break;
        default:
          credentials = { email: 'hannah@insa.gov.et', password: '123' };
      }
    }
    
    if (credentials) {
      const result = await loginUser(credentials.email, credentials.password);
      return result;
    }
    
    return { success: false, message: 'User not found' };
  };

  // ✅ Get other users of the same role for switching
  const getOtherUsers = () => {
    if (!currentUser) return [];
    
    let sameRoleUsers = [];
    if (currentUser.role === 'requester') {
      sameRoleUsers = allUsers.requester;
    } else if (currentUser.role === 'approver') {
      sameRoleUsers = allUsers.approver;
    } else if (currentUser.role === 'admin') {
      sameRoleUsers = allUsers.admin;
    } else if (currentUser.role === 'supervisor') {
      sameRoleUsers = allUsers.supervisor;
    } else if (currentUser.role === 'head') {
      sameRoleUsers = allUsers.head;
    }
    
    return sameRoleUsers.filter(user => user.email !== currentUser.email);
  };

  // Toggle switch account visibility
  const toggleSwitchAccount = () => {
    setShowSwitchAccount(!showSwitchAccount);
  };

  // Toggle between login form and demo buttons
  const toggleLoginView = () => {
    setShowLoginForm(!showLoginForm);
    setLoginError('');
  };

  // ✅ Check for existing user session on app load
  useEffect(() => {
    const savedUser = localStorage.getItem('insa_user');
    if (savedUser) {
      try {
        const userData = JSON.parse(savedUser);
        setCurrentUser(userData);
        console.log('🔄 Restored user session:', userData);
        
        if (!userData.division && userData.department) {
          const dept = userData.department.toLowerCase();
          if (dept.includes('it')) userData.division = 'IT';
          else if (dept.includes('qa')) userData.division = 'QA';
          else if (dept.includes('maintenance')) userData.division = 'MAINTENANCE';
          else if (dept.includes('hr')) userData.division = 'HR';
          else userData.division = 'Unknown';
          
          localStorage.setItem('insa_user', JSON.stringify(userData));
        }
      } catch (error) {
        console.error('Error restoring user session:', error);
        localStorage.removeItem('insa_user');
      }
    }
  }, []);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (!event.target.closest('.user-dropdown-container')) {
        setShowUserDropdown(false);
        setShowSwitchAccount(false);
      }
    };

    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, []);

  return (
    <UserContext.Provider value={{ currentUser, logout, isLoading, switchUser }}>
      <div className="App insa-theme">
        {/* INSA Header with Logo & Dropdown */}
        <header className="insa-header">
          <div className="header-top-row">
            <div className="insa-logo-section">
              <div className="insa-logo">
                <img 
                  src={logo} 
                  alt="INSA Logo" 
                  className="insa-logo-image"
                />
              </div>
              <div className="insa-titles">
                <h1>Information Network Security Agency</h1>
                <p>Federal Democratic Republic of Ethiopia</p>
              </div>
              
              {/* User Dropdown in top-right */}
              {currentUser && (
                <div className="user-dropdown-container">
                  <button 
                    className="user-dropdown-trigger"
                    onClick={() => setShowUserDropdown(!showUserDropdown)}
                  >
                    <div className="user-info-header">
                      <div className="user-avatar-small">{currentUser.name.charAt(0)}</div>
                      <div className="user-details-header">
                        <div className="user-name-header">{currentUser.name}</div>
                        <div className="user-role-header">{getRoleDisplayName(currentUser.role)}</div>
                      </div>
                    </div>
                    <span className="dropdown-arrow">▼</span>
                  </button>
                  
                  {showUserDropdown && (
                    <div className="user-dropdown-menu">
                      <div className="dropdown-user-info">
                        <div className="dropdown-avatar">
                          {currentUser.name.charAt(0)}
                        </div>
                        <div className="dropdown-user-details">
                          <h4>{currentUser.name}</h4>
                          <p className="dropdown-user-role">{getRoleDisplayName(currentUser.role)}</p>
                          <p className="dropdown-user-dept">{currentUser.department}</p>
                          <p className="dropdown-user-division">Division: {currentUser.division}</p>
                          <p className="dropdown-user-id">Employee ID: {currentUser.employeeId}</p>
                          {currentUser.phone && (
                            <p className="dropdown-user-phone">Phone: {currentUser.phone}</p>
                          )}
                          {currentUser.teamSize && (
                            <p className="dropdown-user-team">Team Size: {currentUser.teamSize}</p>
                          )}
                          {currentUser.departmentSize && (
                            <p className="dropdown-user-dept-size">Department Size: {currentUser.departmentSize}</p>
                          )}
                          <p className="dropdown-user-email">{currentUser.email}</p>
                          <p className="dropdown-user-status">
                            <span className={`status-badge ${currentUser.status}`}>
                              {currentUser.status}
                            </span>
                          </p>
                        </div>
                      </div>
                      
                      <div className="dropdown-divider"></div>
                      
                      {/* Switch Account Section */}
                      {getOtherUsers().length > 0 && (
                        <>
                          <button 
                            className="switch-account-toggle"
                            onClick={toggleSwitchAccount}
                          >
                            <span className="switch-account-icon">🔄</span>
                            <span className="switch-account-label">Switch Account</span>
                            <span className={`switch-account-arrow ${showSwitchAccount ? 'expanded' : ''}`}>
                              {showSwitchAccount ? '▲' : '▼'}
                            </span>
                          </button>
                          
                          {showSwitchAccount && (
                            <div className="switch-account-section">
                              <div className="switch-account-users">
                                {getOtherUsers().map(user => (
                                  <button
                                    key={user._id}
                                    className="switch-account-user"
                                    onClick={() => switchUser(user)}
                                  >
                                    <span className="user-avatar-small">{user.name.charAt(0)}</span>
                                    <span className="user-info">
                                      <span className="user-name">{user.name}</span>
                                      <span className="user-role">{getRoleDisplayName(user.role)}</span>
                                      <span className="user-employee-id">{user.employeeId}</span>
                                    </span>
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}
                          <div className="dropdown-divider"></div>
                        </>
                      )}
                      
                      <button className="dropdown-logout" onClick={logout}>
                        <span className="logout-icon">🚪</span>
                        <span>Logout</span>
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="insa-main">
          {isLoading ? (
            <div className="loading insa-card">
              <h2>🔄 {currentUser ? 'Loading Dashboard...' : 'Authenticating...'}</h2>
              <p>Please wait while we process your request</p>
              <div className="loading-spinner"></div>
            </div>
          ) : !currentUser ? (
            <div className="login-container">
              <div className="login-card insa-card">
                <div className="login-header">
                  <h2>🔐 INSA Workflow System Login</h2>
                  <p>Enter your credentials to access the system</p>
                </div>
                
                {showLoginForm ? (
                  <form className="login-form" onSubmit={handleLoginSubmit}>
                    {/* Login Error Display */}
                    {loginError && (
                      <div className="error-message">
                        ❌ {loginError}
                      </div>
                    )}
                    
                    <div className="form-group">
                      <label htmlFor="employeeId">
                        <span className="label-icon">🆔</span>
                        Employee ID / Email
                      </label>
                      <input
                        type="text"
                        id="employeeId"
                        name="employeeId"
                        value={loginCredentials.employeeId}
                        onChange={handleInputChange}
                        placeholder="Enter your Employee ID or Email"
                        disabled={isLoading}
                        autoComplete="username"
                        className="insa-input"
                      />
                      <div className="input-hint">
                        Use EMP001, AD001, etc. or your email address
                      </div>
                    </div>
                    
                    <div className="form-group">
                      <label htmlFor="password">
                        <span className="label-icon">🔒</span>
                        Password
                      </label>
                      <input
                        type="password"
                        id="password"
                        name="password"
                        value={loginCredentials.password}
                        onChange={handleInputChange}
                        placeholder="Enter your password"
                        disabled={isLoading}
                        autoComplete="current-password"
                        className="insa-input"
                      />
                      <div className="input-hint">
                        Default passwords: 123 for most accounts, Admin1234 for MongoDB Admin
                      </div>
                    </div>
                    
                    <button 
                      type="submit" 
                      className="insa-btn primary login-btn"
                      disabled={isLoading || !loginCredentials.employeeId || !loginCredentials.password}
                    >
                      {isLoading ? (
                        <>
                          <span className="spinner"></span>
                          Authenticating...
                        </>
                      ) : (
                        <>
                          <span className="login-icon">🔑</span>
                          Login to System
                        </>
                      )}
                    </button>
                    
                    <div className="login-divider">
                      <span>OR</span>
                    </div>
                    
                    <button 
                      type="button" 
                      className="insa-btn secondary quick-login-btn"
                      onClick={toggleLoginView}
                    >
                      <span className="quick-login-icon">⚡</span>
                      Quick Login with Demo Accounts
                    </button>
                    
                    <div className="login-footer">
                      <p className="system-info">
                        <span className="info-icon">ℹ️</span>
                        System Version: 2.1.0 | Backend: http://localhost:5001 | MongoDB Connected
                      </p>
                      <p className="support-info">
                        <span className="support-icon">🆘</span>
                        Having trouble? Contact IT Support at support@insa.gov.et
                      </p>
                    </div>
                  </form>
                ) : (
                  <div className="demo-login-section">
                    <div className="demo-login-header">
                      <button 
                        className="back-to-login-btn"
                        onClick={toggleLoginView}
                      >
                        <span className="back-icon">←</span>
                        Back to Login Form
                      </button>
                      <h3>⚡ Quick Login with Demo Accounts</h3>
                      <p>Select a pre-configured role to test the system</p>
                    </div>
                    
                    <div className="demo-user-buttons">
                      <button 
                        onClick={() => demoLogin('requester')} 
                        className="demo-role-btn employee"
                        disabled={isLoading}
                      >
                        <div className="demo-role-icon">👤</div>
                        <div className="demo-role-info">
                          <div className="demo-role-title">Employee Access</div>
                          <div className="demo-role-desc">Submit requests and track status</div>
                          <div className="demo-users">
                            <span className="demo-user">Hannah (EMP001)</span>
                            <span className="demo-user">Beza (EMP002)</span>
                            <span className="demo-user">Biniyam (EMP003)</span>
                            <span className="demo-user">Dagim (EMP004)</span>
                          </div>
                        </div>
                      </button>
                      
                      <button 
                        onClick={() => demoLogin('approver')} 
                        className="demo-role-btn approver"
                        disabled={isLoading}
                      >
                        <div className="demo-role-icon">👔</div>
                        <div className="demo-role-info">
                          <div className="demo-role-title">Manager Access</div>
                          <div className="demo-role-desc">Review and approve requests</div>
                          <div className="demo-users">
                            <span className="demo-user">Selam (EMP005)</span>
                            <span className="demo-user">Mark (EMP006)</span>
                            <span className="demo-user">Tizita (EMP007)</span>
                            <span className="demo-user">Demeke (EMP008)</span>
                          </div>
                        </div>
                      </button>
                      
                      <button 
                        onClick={() => demoLogin('supervisor')} 
                        className="demo-role-btn supervisor"
                        disabled={isLoading}
                      >
                        <div className="demo-role-icon">👨‍💼</div>
                        <div className="demo-role-info">
                          <div className="demo-role-title">Supervisor Access</div>
                          <div className="demo-role-desc">Manage team and oversee workflows</div>
                          <div className="demo-users">
                            <span className="demo-user">John (EMP010)</span>
                            <span className="demo-user">Sarah (EMP011)</span>
                            <span className="demo-user">David (EMP012)</span>
                            <span className="demo-user">Lisa (EMP013)</span>
                          </div>
                        </div>
                      </button>
                      
                      <button 
                        onClick={() => demoLogin('head')} 
                        className="demo-role-btn head"
                        disabled={isLoading}
                      >
                        <div className="demo-role-icon">🎖️</div>
                        <div className="demo-role-info">
                          <div className="demo-role-title">Department Head</div>
                          <div className="demo-role-desc">Department oversight and decisions</div>
                          <div className="demo-users">
                            <span className="demo-user">Alex (EMP014)</span>
                            <span className="demo-user">Michael (EMP015)</span>
                            <span className="demo-user">Robert (EMP016)</span>
                            <span className="demo-user">Jennifer (EMP017)</span>
                          </div>
                        </div>
                      </button>
                      
                      <div className="admin-demo-buttons">
                        <button 
                          onClick={() => demoLogin('admin', 'admn@insa.com')} 
                          className="demo-role-btn admin primary-admin"
                          disabled={isLoading}
                        >
                          <div className="demo-role-icon">👑</div>
                          <div className="demo-role-info">
                            <div className="demo-role-title">MongoDB Admin</div>
                            <div className="demo-role-desc">Admin account with MongoDB ObjectId</div>
                            <div className="demo-users">
                              <span className="demo-user">Adminn (AD001)</span>
                              <span className="demo-user-password">Password: Admin1234</span>
                            </div>
                            <div className="demo-user-details">
                              <span className="demo-user-detail">Department: IAS</span>
                              <span className="demo-user-detail">Division: IT</span>
                              <span className="demo-user-detail">Phone: 0911223344</span>
                            </div>
                          </div>
                        </button>
                        
                        <button 
                          onClick={() => demoLogin('admin', 'nahom@insa.gov.et')} 
                          className="demo-role-btn admin secondary-admin"
                          disabled={isLoading}
                        >
                          <div className="demo-role-icon">👨‍💼</div>
                          <div className="demo-role-info">
                            <div className="demo-role-title">HR Admin</div>
                            <div className="demo-role-desc">HR department administration</div>
                            <div className="demo-users">
                              <span className="demo-user">Nahom (EMP009)</span>
                              <span className="demo-user-password">Password: 123</span>
                            </div>
                          </div>
                        </button>
                      </div>
                    </div>
                    
                    <div className="demo-login-footer">
                      <p className="demo-instructions">
                        <span className="instruction-icon">📝</span>
                        <strong>Instructions:</strong> 
                        <ul className="password-list">
                          <li>Most accounts use "123" as password</li>
                          <li>MongoDB Admin account uses "Admin1234"</li>
                          <li>You can login with Employee ID (EMP001, AD001, etc.) or email address</li>
                          <li>All accounts use MongoDB ObjectId format for _id field</li>
                        </ul>
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="dashboard-layout">
              {/* Sidebar */}
              <div className="insa-sidebar">
                {/* Sidebar navigation items */}
                <div className="sidebar-nav">
                  {getSidebarItems(currentUser.role).map(item => (
                    <button
                      key={item.id}
                      className={`sidebar-item ${activeSidebarItem === item.id ? 'active' : ''}`}
                      onClick={() => setActiveSidebarItem(item.id)}
                    >
                      <span className="sidebar-icon">{item.icon}</span>
                      <span className="sidebar-label">{item.label}</span>
                    </button>
                  ))}
                </div>
              </div>
              
              {/* Main content area */}
              <div className="dashboard-main-content">
                {currentUser.role === 'requester' ? (
                  <RequesterDashboard 
                    user={currentUser}
                    activeTab={activeSidebarItem}
                    sidebarItems={getSidebarItems('requester')}
                    onLogout={logout}
                    onSwitchUser={switchUser}
                  />
                ) : currentUser.role === 'approver' ? (
                  <ApproverDashboard
                    user={currentUser}
                    activeTab={activeSidebarItem}
                    sidebarItems={getSidebarItems('approver')}
                    onLogout={logout}
                    onSwitchUser={switchUser}
                  />
                ) : currentUser.role === 'supervisor' ? (
                  <SupervisorDashboard
                    user={currentUser}
                    activeTab={activeSidebarItem}
                    sidebarItems={getSidebarItems('supervisor')}
                    onLogout={logout}
                    onSwitchUser={switchUser}
                  />
                ) : currentUser.role === 'head' ? (
                  <HeadDashboard
                    user={currentUser}
                    activeTab={activeSidebarItem}
                    sidebarItems={getSidebarItems('head')}
                    onLogout={logout}
                    onSwitchUser={switchUser}
                  />
                ) : currentUser.role === 'admin' ? (
                  <AdminDashboard
                    user={currentUser}
                    activeTab={activeSidebarItem}
                    sidebarItems={getSidebarItems('admin')}
                    onLogout={logout}
                    onSwitchUser={switchUser}
                  />
                ) : (
                  <div className="insa-card">
                    <h2>Unknown User Role</h2>
                    <p>Your role ({currentUser.role}) is not recognized.</p>
                    <button onClick={logout} className="insa-btn primary">
                      Switch User
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </main>
      </div>
    </UserContext.Provider>
  );
}

export default App;