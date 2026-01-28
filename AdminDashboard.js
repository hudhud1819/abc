import React, { useState, useEffect, useCallback, useMemo } from 'react';
import './AdminDashboard.css';

// ==================== MODAL COMPONENTS ====================

const AddUserModal = React.memo(({ 
  show, 
  onClose, 
  newUser, 
  setNewUser,
  availableSubdepartments,
  departmentStructure,
  passwordError,
  setPasswordError,
  passwordStrength,
  setPasswordStrength,
  handleAddUser,
  users
}) => {
  if (!show) return null;

  const handleLocalClose = () => {
    onClose();
    setPasswordError('');
    setPasswordStrength('');
  };

  // Password strength checker
  const checkPasswordStrength = (password) => {
    if (!password) return '';
    
    let strength = 0;
    if (password.length >= 8) strength++;
    if (/[A-Z]/.test(password)) strength++;
    if (/[a-z]/.test(password)) strength++;
    if (/[0-9]/.test(password)) strength++;
    if (/[^A-Za-z0-9]/.test(password)) strength++;
    
    if (strength < 3) return 'Weak';
    if (strength < 5) return 'Good';
    return 'Strong';
  };

  // Handle password change
  const handlePasswordChange = (e) => {
    const password = e.target.value;
    setNewUser(prev => ({ ...prev, password }));
    setPasswordStrength(checkPasswordStrength(password));
    
    if (newUser.confirmPassword && password === newUser.confirmPassword) {
      setPasswordError('');
    }
  };

  const handleConfirmPasswordChange = (e) => {
    const confirmPassword = e.target.value;
    setNewUser(prev => ({ ...prev, confirmPassword }));
    if (newUser.password !== confirmPassword) {
      setPasswordError('Passwords do not match');
    } else {
      setPasswordError('');
    }
  };

  // Email validation
  const validateEmail = (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  // Check if sub-department already has a head
  const checkSubDeptHasHead = () => {
    if (!newUser.subdepartment) return false;
    
    // For HEAD sub-department, check if there's already a department head
    if (newUser.subdepartment === 'HEAD') {
      return users.some(user => 
        user.department === newUser.department &&
        user.subdepartment === 'HEAD' &&
        user.role === 'head' &&
        user.status === 'active' &&
        user._id !== newUser._id
      );
    }
    
    // For regular sub-departments, check isSubDeptHead
    return users.some(user => 
      user.department === newUser.department &&
      user.subdepartment === newUser.subdepartment &&
      user.isSubDeptHead === true &&
      user.status === 'active' &&
      user._id !== newUser._id
    );
  };

  // Check if user is eligible to be sub-department head
  const canBeSubDeptHead = () => {
    if (!newUser.subdepartment) return false;
    
    // For HEAD sub-department, user must have 'head' role
    if (newUser.subdepartment === 'HEAD') {
      return newUser.role === 'head';
    }
    
    // For other sub-departments, user must be supervisor, head, or admin
    return ['supervisor', 'head', 'admin'].includes(newUser.role);
  };

  // Get current sub-department head (if exists)
  const getCurrentSubDeptHead = () => {
    if (!newUser.subdepartment) return null;
    
    if (newUser.subdepartment === 'HEAD') {
      return users.find(user => 
        user.department === newUser.department &&
        user.subdepartment === 'HEAD' &&
        user.role === 'head' &&
        user.status === 'active' &&
        user._id !== newUser._id
      );
    }
    
    return users.find(user => 
      user.department === newUser.department &&
      user.subdepartment === newUser.subdepartment &&
      user.isSubDeptHead === true &&
      user.status === 'active' &&
      user._id !== newUser._id
    );
  };

  // Handle role change with validation
  const handleRoleChange = (e) => {
    const newRole = e.target.value;
    const updatedUser = { ...newUser, role: newRole };
    
    // If user is assigned to HEAD sub-department, role must be 'head'
    if (newUser.subdepartment === 'HEAD' && newRole !== 'head') {
      alert('Users in HEAD sub-department must have "Head" role');
      return;
    }
    
    // Reset isSubDeptHead if role doesn't qualify
    if (newUser.subdepartment && newUser.subdepartment !== 'HEAD') {
      updatedUser.isSubDeptHead = ['supervisor', 'head', 'admin'].includes(newRole) 
        ? newUser.isSubDeptHead 
        : false;
    }
    
    setNewUser(updatedUser);
  };

  // Handle sub-department change
  const handleSubDeptChange = (e) => {
    const subdept = e.target.value;
    const updatedUser = { 
      ...newUser, 
      subdepartment: subdept,
      isSubDeptHead: subdept === 'HEAD' ? false : newUser.isSubDeptHead
    };
    
    // If selecting HEAD sub-department, set role to 'head'
    if (subdept === 'HEAD') {
      updatedUser.role = 'head';
      updatedUser.isSubDeptHead = false; // HEAD sub-department doesn't use isSubDeptHead flag
    }
    
    setNewUser(updatedUser);
  };

  // Check if the user can be assigned as sub-dept head
  const checkSubDeptHeadAssignment = () => {
    if (!newUser.subdepartment || newUser.subdepartment === 'HEAD') return true;
    
    const currentHead = getCurrentSubDeptHead();
    if (currentHead && newUser.isSubDeptHead) {
      return window.confirm(
        `Sub-department "${newUser.subdepartment}" already has a head: ${currentHead.name} (${currentHead.role}).\n\n` +
        `Do you want to replace ${currentHead.name} as the head of this sub-department?`
      );
    }
    return true;
  };

  // Handle form submission with validation
  const handleSubmit = () => {
    if (newUser.subdepartment === 'HEAD' && newUser.role !== 'head') {
      alert('Users in HEAD sub-department must have "Head" role');
      return;
    }

    if (newUser.isSubDeptHead && !canBeSubDeptHead()) {
      alert('Only Supervisor, Head, or Admin can be Sub-department Head');
      return;
    }

    if (newUser.isSubDeptHead && newUser.subdepartment && newUser.subdepartment !== 'HEAD') {
      if (!checkSubDeptHeadAssignment()) {
        return;
      }
    }

    handleAddUser();
  };

  // Get current department head
  const getDepartmentHead = (deptName) => {
    return users.find(u => 
      u.department === deptName && 
      u.subdepartment === 'HEAD' && 
      u.role === 'head' &&
      u.status === 'active'
    );
  };

  return (
    <div className="modal-overlay" onClick={handleLocalClose}>
      <div className="modal-content large" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>👥 {newUser._id ? 'Edit User' : 'Add New User'}</h2>
          <button className="modal-close" onClick={handleLocalClose}>
            ×
          </button>
        </div>
        
        <div className="modal-body">
          <div className="form-row">
            <div className="form-group">
              <label>Full Name *</label>
              <input
                type="text"
                value={newUser.name}
                onChange={(e) => setNewUser(prev => ({ ...prev, name: e.target.value }))}
                placeholder="Enter full name"
                required
                minLength={3}
                maxLength={100}
              />
              {newUser.name && newUser.name.length < 3 && (
                <div className="form-error">Name must be at least 3 characters</div>
              )}
            </div>
            <div className="form-group">
              <label>Email Address *</label>
              <input
                type="email"
                value={newUser.email}
                onChange={(e) => setNewUser(prev => ({ ...prev, email: e.target.value }))}
                placeholder="user@company.com"
                required
                pattern="[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$"
              />
              {newUser.email && !validateEmail(newUser.email) && (
                <div className="form-error">Please enter a valid email address</div>
              )}
            </div>
          </div>
          
          <div className="form-row">
            <div className="form-group">
              <label>Employee ID *</label>
              <input
                type="text"
                value={newUser.employeeId}
                onChange={(e) => setNewUser(prev => ({ ...prev, employeeId: e.target.value.toUpperCase() }))}
                placeholder="EMP001"
                required
                pattern="[A-Z0-9]+"
                title="Only uppercase letters and numbers allowed"
              />
              {newUser.employeeId && !/^[A-Z0-9]+$/.test(newUser.employeeId) && (
                <div className="form-error">Only uppercase letters and numbers allowed</div>
              )}
            </div>
            <div className="form-group">
              <label>Status *</label>
              <select
                value={newUser.status}
                onChange={(e) => setNewUser(prev => ({ ...prev, status: e.target.value }))}
                required
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
                <option value="pending">Pending</option>
                <option value="on-leave">On Leave</option>
              </select>
            </div>
          </div>
          
          {!newUser._id && (
            <div className="form-row">
              <div className="form-group">
                <label>Password *</label>
                <input
                  type="password"
                  value={newUser.password}
                  onChange={handlePasswordChange}
                  placeholder="Enter password"
                  required
                  minLength={8}
                />
                {newUser.password && (
                  <div className={`password-strength ${passwordStrength.toLowerCase()}`}>
                    Password Strength: {passwordStrength}
                    {newUser.password.length < 8 && " (Minimum 8 characters)"}
                  </div>
                )}
              </div>
              <div className="form-group">
                <label>Confirm Password *</label>
                <input
                  type="password"
                  value={newUser.confirmPassword}
                  onChange={handleConfirmPasswordChange}
                  placeholder="Confirm password"
                  required
                  minLength={8}
                />
              </div>
            </div>
          )}
          
          {passwordError && (
            <div className="error-message">
              ⚠️ {passwordError}
            </div>
          )}
          
          <div className="form-row">
            <div className="form-group">
              <label>Department *</label>
              <select
                value={newUser.department}
                onChange={(e) => setNewUser(prev => ({ 
                  ...prev, 
                  department: e.target.value,
                  subdepartment: '' // Reset subdepartment when department changes
                }))}
                required
              >
                <option value="">Select Department</option>
                {Object.keys(departmentStructure).map(dept => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label>Subdepartment</label>
              <select
                value={newUser.subdepartment}
                onChange={handleSubDeptChange}
                disabled={!newUser.department}
              >
                <option value="">Select Subdepartment</option>
                {availableSubdepartments.map(subdept => (
                  <option key={subdept} value={subdept}>
                    {subdept === 'HEAD' ? '👑 HEAD (Department Head)' : subdept}
                  </option>
                ))}
              </select>
              {newUser.department && !newUser.subdepartment && (
                <div className="form-hint">
                  Optional: Select a subdepartment within {newUser.department}
                </div>
              )}
            </div>
          </div>
          
          {newUser.subdepartment && newUser.subdepartment !== 'HEAD' && (
            <div className="form-row">
              <div className="form-group">
                <div className="subdept-head-section">
                  <label className="checkbox-label">
                    <input
                      type="checkbox"
                      checked={newUser.isSubDeptHead || false}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        if (checked && !canBeSubDeptHead()) {
                          alert('Only Supervisor, Head, or Admin can be Sub-department Head');
                          return;
                        }
                        setNewUser(prev => ({ ...prev, isSubDeptHead: checked }));
                      }}
                      disabled={!canBeSubDeptHead()}
                    />
                    <span className="subdept-head-label">
                      👑 Assign as Sub-department Head of "{newUser.subdepartment}"
                    </span>
                  </label>
                  
                  {checkSubDeptHasHead() && newUser.isSubDeptHead && (
                    <div className="form-warning">
                      ⚠️ Warning: This sub-department already has a head
                    </div>
                  )}
                  
                  {!canBeSubDeptHead() && newUser.subdepartment && (
                    <div className="form-info">
                      ℹ️ Only Supervisor, Head, or Admin can be Sub-department Head
                    </div>
                  )}
                  
                  <div className="form-hint">
                    The sub-department head will have special privileges and responsibilities for "{newUser.subdepartment}"
                  </div>
                </div>
              </div>
            </div>
          )}
          
          {newUser.subdepartment === 'HEAD' && (
            <div className="form-row">
              <div className="form-group">
                <div className="dept-head-section">
                  
                </div>
              </div>
            </div>
          )}
          
          <div className="form-row">
            <div className="form-group">
              <label>Role *</label>
              <select
                value={newUser.role}
                onChange={handleRoleChange}
                required
                disabled={newUser.subdepartment === 'HEAD'}
              >
                <option value="requester">Requester</option>
                <option value="approver">Approver</option>
                <option value="supervisor">Supervisor</option>
                <option value="head">Head</option>
                <option value="admin">Admin</option>
              </select>
              <div className="form-hint">
                <strong>Roles:</strong><br/>
                • Requester: Can submit requests<br/>
                • Approver: Can approve requests<br/>
                • Supervisor: Can manage team members<br/>
                • Head: Department/Sub-department head<br/>
                • Admin: Full system access
              </div>
            </div>
            <div className="form-group">
              <label>Phone Number</label>
              <input
                type="tel"
                value={newUser.phone || ''}
                onChange={(e) => setNewUser(prev => ({ ...prev, phone: e.target.value }))}
                placeholder="+1234567890"
                pattern="[+]?[0-9\s\-\(\)]{10,}"
              />
            </div>
          </div>
          
          <div className="form-row">
            <div className="form-group full-width">
              <label>Department Hierarchy</label>
              <div className="department-path-display">
                {newUser.department ? (
                  <div className="path-items">
                    <span className="dept-item">
                      {newUser.department}
                      {newUser.subdepartment === 'HEAD' && (
                        <span className="dept-head-badge">👑 Department Head</span>
                      )}
                    </span>
                    {newUser.subdepartment && newUser.subdepartment !== 'HEAD' && (
                      <>
                        <span className="path-separator">/</span>
                        <span className="subdept-item">
                          {newUser.subdepartment}
                          {newUser.isSubDeptHead && (
                            <span className="head-badge">👑 Sub-dept Head</span>
                          )}
                        </span>
                      </>
                    )}
                  </div>
                ) : (
                  <span className="dept-path-placeholder">Select department to see hierarchy</span>
                )}
              </div>
            </div>
          </div>
          
         
        </div>
        
        <div className="modal-footer">
          <button 
            className="insa-btn secondary"
            onClick={handleLocalClose}
          >
            Cancel
          </button>
          <button 
            className="insa-btn primary"
            onClick={handleSubmit}
            disabled={!!passwordError || !newUser.name || !newUser.email || 
                     !newUser.employeeId || (!newUser._id && !newUser.password) || 
                     !newUser.department || !newUser.role}
          >
            {newUser._id ? 'Update User' : 'Create User'}
          </button>
        </div>
      </div>
    </div>
  );
});

// Form Builder Modal (same as before)
const FormBuilderModal = React.memo(({
  show,
  onClose,
  newForm,
  setNewForm,
  currentField,
  setCurrentField,
  handleCreateForm,
  handleAddField,
  handleRemoveField
}) => {
  if (!show) return null;

  const handleLocalClose = () => {
    onClose();
  };

  return (
    <div className="modal-overlay" onClick={handleLocalClose}>
      <div className="modal-content large" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>📋 Form Builder</h2>
          <button className="modal-close" onClick={handleLocalClose}>
            ×
          </button>
        </div>
        
        <div className="modal-body">
          <div className="form-builder">
            <div className="form-settings">
              <h3>Form Settings</h3>
              <div className="form-group">
                <label>Form Name *</label>
                <input
                  type="text"
                  value={newForm.name}
                  onChange={(e) => setNewForm(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="Enter form name"
                  required
                />
              </div>
              <div className="form-group">
                <label>Description</label>
                <textarea
                  value={newForm.description}
                  onChange={(e) => setNewForm(prev => ({ ...prev, description: e.target.value }))}
                  placeholder="Describe what this form is for..."
                  rows="3"
                />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Category *</label>
                  <select
                    value={newForm.category}
                    onChange={(e) => setNewForm(prev => ({ ...prev, category: e.target.value }))}
                    required
                  >
                    <option value="">Select Category</option>
                    <option value="Document Control">Document Control</option>
                    <option value="Training">Training</option>
                    <option value="Access Request">Access Request</option>
                    <option value="Purchase Request">Purchase Request</option>
                    <option value="Leave Request">Leave Request</option>
                    <option value="Travel Request">Travel Request</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Icon</label>
                  <select
                    value={newForm.icon}
                    onChange={(e) => setNewForm(prev => ({ ...prev, icon: e.target.value }))}
                  >
                    <option value="📋">📋 Form</option>
                    <option value="📄">📄 Document</option>
                    <option value="👥">👥 Access</option>
                    <option value="💰">💰 Purchase</option>
                    <option value="🎓">🎓 Training</option>
                    <option value="🏖️">🏖️ Leave</option>
                    <option value="✈️">✈️ Travel</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="fields-builder">
              <h3>Form Fields</h3>
              {newForm.fields.length === 0 ? (
                <div className="empty-fields">
                  <p>No fields added yet</p>
                </div>
              ) : (
                <div className="fields-list">
                  {newForm.fields.map((field, index) => (
                    <div key={index} className="field-item">
                      <div className="field-header">
                        <span className="field-label">{field.label} ({field.type})</span>
                        {field.required && <span className="required-badge">Required</span>}
                      </div>
                      <button 
                        className="btn-danger btn-sm"
                        onClick={() => handleRemoveField(index)}
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="add-field-section">
                <h4>Add New Field</h4>
                <div className="field-inputs">
                  <input
                    type="text"
                    placeholder="Field label"
                    value={currentField.label}
                    onChange={(e) => setCurrentField(prev => ({ ...prev, label: e.target.value }))}
                  />
                  <select
                    value={currentField.type}
                    onChange={(e) => setCurrentField(prev => ({ ...prev, type: e.target.value }))}
                  >
                    <option value="text">Text</option>
                    <option value="textarea">Text Area</option>
                    <option value="number">Number</option>
                    <option value="date">Date</option>
                    <option value="select">Dropdown</option>
                    <option value="checkbox">Checkbox</option>
                    <option value="radio">Radio Button</option>
                    <option value="file">File Upload</option>
                    <option value="email">Email</option>
                    <option value="phone">Phone</option>
                  </select>
                  <label className="checkbox-label">
                    <input
                      type="checkbox"
                      checked={currentField.required}
                      onChange={(e) => setCurrentField(prev => ({ ...prev, required: e.target.checked }))}
                    />
                    Required
                  </label>
                  <button 
                    className="insa-btn primary"
                    onClick={handleAddField}
                  >
                    Add Field
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
        
        <div className="modal-footer">
          <button 
            className="insa-btn secondary"
            onClick={handleLocalClose}
          >
            Cancel
          </button>
          <button 
            className="insa-btn primary"
            onClick={handleCreateForm}
            disabled={!newForm.name || !newForm.category}
          >
            Create Form
          </button>
        </div>
      </div>
    </div>
  );
});

// System Settings Modal (same as before)
const SystemSettingsModal = React.memo(({
  show,
  onClose,
  systemSettings,
  setSystemSettings,
  handleSaveSettings
}) => {
  if (!show) return null;

  const handleLocalClose = () => {
    onClose();
  };

  return (
    <div className="modal-overlay" onClick={handleLocalClose}>
      <div className="modal-content large" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>⚙️ System Settings</h2>
          <button className="modal-close" onClick={handleLocalClose}>
            ×
          </button>
        </div>
        
        <div className="modal-body">
          <div className="settings-tabs">
            <div className="settings-section">
              <h3>SLA Configuration</h3>
              <div className="sla-settings">
                {Object.entries(systemSettings.slaDefaults).map(([priority, hours]) => (
                  <div key={priority} className="sla-setting">
                    <label>{priority.charAt(0).toUpperCase() + priority.slice(1)}:</label>
                    <input
                      type="number"
                      value={hours}
                      onChange={(e) => setSystemSettings(prev => ({
                        ...prev,
                        slaDefaults: { ...prev.slaDefaults, [priority]: parseInt(e.target.value) || 0 }
                      }))}
                      min="1"
                      max="720"
                    />
                    <span>hours</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="settings-section">
              <h3>System Preferences</h3>
              <div className="preference-settings">
                <div className="preference-setting">
                  <label>Auto Archive After:</label>
                  <input
                    type="number"
                    value={systemSettings.autoArchiveDays}
                    onChange={(e) => setSystemSettings(prev => ({
                      ...prev,
                      autoArchiveDays: parseInt(e.target.value) || 0
                    }))}
                    min="1"
                    max="365"
                  />
                  <span>days</span>
                </div>
                <div className="preference-setting">
                  <label>Max File Upload Size:</label>
                  <input
                    type="number"
                    value={systemSettings.maxFileSize}
                    onChange={(e) => setSystemSettings(prev => ({
                      ...prev,
                      maxFileSize: parseInt(e.target.value) || 0
                    }))}
                    min="1"
                    max="100"
                  />
                  <span>MB</span>
                </div>
                <div className="preference-setting">
                  <label>System Timezone:</label>
                  <select
                    value={systemSettings.systemTimezone}
                    onChange={(e) => setSystemSettings(prev => ({
                      ...prev,
                      systemTimezone: e.target.value
                    }))}
                  >
                    <option value="UTC">UTC</option>
                    <option value="EST">EST (Eastern Time)</option>
                    <option value="PST">PST (Pacific Time)</option>
                    <option value="CET">CET (Central European Time)</option>
                    <option value="IST">IST (Indian Standard Time)</option>
                    <option value="GMT">GMT (Greenwich Mean Time)</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="settings-section">
              <h3>Notification Settings</h3>
              <div className="notification-settings">
                <div className="notification-setting">
                  <label className="checkbox-label">
                    <input
                      type="checkbox"
                      checked={systemSettings.notifications.email}
                      onChange={(e) => setSystemSettings(prev => ({
                        ...prev,
                        notifications: { ...prev.notifications, email: e.target.checked }
                      }))}
                    />
                    Email Notifications
                  </label>
                </div>
                <div className="notification-setting">
                  <label className="checkbox-label">
                    <input
                      type="checkbox"
                      checked={systemSettings.notifications.push}
                      onChange={(e) => setSystemSettings(prev => ({
                        ...prev,
                        notifications: { ...prev.notifications, push: e.target.checked }
                      }))}
                    />
                    Push Notifications
                  </label>
                </div>
                <div className="notification-setting">
                  <label className="checkbox-label">
                    <input
                      type="checkbox"
                      checked={systemSettings.notifications.slack}
                      onChange={(e) => setSystemSettings(prev => ({
                        ...prev,
                        notifications: { ...prev.notifications, slack: e.target.checked }
                      }))}
                    />
                    Slack Notifications
                  </label>
                </div>
              </div>
            </div>
          </div>
        </div>
        
        <div className="modal-footer">
          <button 
            className="insa-btn secondary"
            onClick={handleLocalClose}
          >
            Cancel
          </button>
          <button 
            className="insa-btn primary"
            onClick={handleSaveSettings}
          >
            Save Settings
          </button>
        </div>
      </div>
    </div>
  );
});

// ==================== MAIN ADMIN DASHBOARD COMPONENT ====================

const AdminDashboard = ({ user, activeTab }) => {
  // States for different sections
  const [users, setUsers] = useState([]);
  const [forms, setForms] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [systemSettings, setSystemSettings] = useState({
    slaDefaults: {
      urgent: 24,
      high: 48,
      medium: 72,
      low: 120
    },
    notifications: {
      email: true,
      push: false,
      slack: false
    },
    autoArchiveDays: 90,
    maxFileSize: 10,
    systemTimezone: 'UTC'
  });
  
  // Modal states
  const [showAddUserModal, setShowAddUserModal] = useState(false);
  const [showFormBuilder, setShowFormBuilder] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  
  // New item states
  const [newUser, setNewUser] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    employeeId: '',
    department: '',
    subdepartment: '',
    role: 'requester',
    status: 'active',
    isSubDeptHead: false,
    phone: ''
  });
  
  // Validation states
  const [passwordError, setPasswordError] = useState('');
  const [passwordStrength, setPasswordStrength] = useState('');
  
  const [newForm, setNewForm] = useState({
    name: '',
    description: '',
    category: '',
    icon: '📋',
    fields: []
  });
  const [currentField, setCurrentField] = useState({
    label: '',
    type: 'text',
    required: false,
    options: []
  });

  // Department structure - HEAD is now a special sub-department
  const departmentStructure = {
    'IAS': ['HEAD', 'CGP', 'AEAD', 'CACDD', 'CAC', 'GPSEC'],
    'DG': ['HEAD', 'CAD', 'PLDC', 'BDPDC', 'OSC', 'OTSC', 'CEC'], // UPDATED: Added new subdepartments
    'IWIS': ['HEAD', 'CDD', 'CIC'],
    'ISS': ['HEAD', 'CSD'],
    'DPIS': ['HEAD', 'PRD', 'NPD', 'IC', 'AS']
  };

  // Subdepartments based on department selection
  const [availableSubdepartments, setAvailableSubdepartments] = useState([]);

  // Analytics
  const [analyticsData, setAnalyticsData] = useState({
    totalUsers: 0,
    totalForms: 0,
    activeUsers: 0,
    inactiveUsers: 0,
    activeForms: 0,
    supervisors: 0,
    heads: 0,
    admins: 0,
    approvers: 0,
    requesters: 0,
    subDeptHeads: 0,
    departmentsWithHeads: 0,
    subdeptsWithHeads: 0,
    totalSubdepts: 0
  });

  // API base URL
  const API_BASE_URL = 'http://localhost:5001/api';

  // Helper functions
  const getRoleBadge = (role) => {
    const roles = {
      admin: { emoji: '👑', class: 'role-admin' },
      head: { emoji: '🎖️', class: 'role-head' },
      supervisor: { emoji: '👨‍💼', class: 'role-supervisor' },
      approver: { emoji: '👨‍⚖️', class: 'role-approver' },
      requester: { emoji: '👤', class: 'role-requester' }
    };
    const config = roles[role] || roles.requester;
    return <span className={`role-badge ${config.class}`}>{config.emoji} {role}</span>;
  };

  const getStatusBadge = (status) => {
    const statuses = {
      active: { emoji: '🟢', class: 'status-active' },
      inactive: { emoji: '⚫', class: 'status-inactive' },
      pending: { emoji: '🟡', class: 'status-pending' },
      'on-leave': { emoji: '🏖️', class: 'status-leave' }
    };
    const config = statuses[status] || statuses.inactive;
    return <span className={`status-badge ${config.class}`}>{config.emoji} {status}</span>;
  };

  // Get department head (user in HEAD sub-department with head role)
  const getDepartmentHead = (deptName) => {
    return users.find(u => 
      u.department === deptName && 
      u.subdepartment === 'HEAD' && 
      u.role === 'head' &&
      u.status === 'active'
    );
  };

  // Get sub-department head (for non-HEAD sub-departments)
  const getSubDepartmentHead = (deptName, subdeptName) => {
    if (subdeptName === 'HEAD') return null; // HEAD uses different logic
    return users.find(u => 
      u.department === deptName && 
      u.subdepartment === subdeptName && 
      u.isSubDeptHead === true &&
      u.status === 'active'
    );
  };

  // Password strength checker
  const checkPasswordStrength = (password) => {
    if (!password) return '';
    
    let strength = 0;
    if (password.length >= 8) strength++;
    if (/[A-Z]/.test(password)) strength++;
    if (/[a-z]/.test(password)) strength++;
    if (/[0-9]/.test(password)) strength++;
    if (/[^A-Za-z0-9]/.test(password)) strength++;
    
    if (strength < 3) return 'Weak';
    if (strength < 5) return 'Good';
    return 'Strong';
  };

  // Enhanced password validation
  const validatePassword = (password, confirmPassword) => {
    const errors = [];
    
    if (password.length < 8) {
      errors.push('Password must be at least 8 characters long');
    }
    if (!/[A-Z]/.test(password)) {
      errors.push('Password must contain at least one uppercase letter');
    }
    if (!/[a-z]/.test(password)) {
      errors.push('Password must contain at least one lowercase letter');
    }
    if (!/[0-9]/.test(password)) {
      errors.push('Password must contain at least one number');
    }
    if (password !== confirmPassword) {
      errors.push('Passwords do not match');
    }
    
    return errors.length > 0 ? errors.join('. ') : '';
  };

  // Email validation
  const validateEmail = (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  // Employee ID validation
  const validateEmployeeId = (employeeId) => {
    return /^[A-Z0-9]+$/.test(employeeId);
  };

  // Comprehensive user validation
  const validateUser = (userData) => {
    const errors = {};
    
    if (!userData.name || userData.name.length < 3) {
      errors.name = 'Name must be at least 3 characters';
    }
    
    if (!userData.email || !validateEmail(userData.email)) {
      errors.email = 'Please enter a valid email address';
    }
    
    if (!userData.employeeId || !validateEmployeeId(userData.employeeId)) {
      errors.employeeId = 'Employee ID must contain only uppercase letters and numbers';
    }
    
    if (!userData.department) {
      errors.department = 'Department is required';
    }
    
    if (!userData.role) {
      errors.role = 'Role is required';
    }
    
    // Special validation for HEAD sub-department
    if (userData.subdepartment === 'HEAD') {
      if (userData.role !== 'head') {
        errors.role = 'Users in HEAD sub-department must have "Head" role';
      }
    }
    
    // Check if user is trying to be sub-dept head without proper role
    if (userData.isSubDeptHead && userData.subdepartment && userData.subdepartment !== 'HEAD') {
      if (!['supervisor', 'head', 'admin'].includes(userData.role)) {
        errors.role = 'Only Supervisor, Head, or Admin can be Sub-department Head';
      }
    }
    
    return errors;
  };

  // Update subdepartments when department changes
  useEffect(() => {
    if (newUser.department && departmentStructure[newUser.department]) {
      setAvailableSubdepartments(departmentStructure[newUser.department]);
      // Reset subdepartment when department changes
      if (!departmentStructure[newUser.department].includes(newUser.subdepartment)) {
        setNewUser(prev => ({ ...prev, subdepartment: '' }));
      }
    } else {
      setAvailableSubdepartments([]);
      setNewUser(prev => ({ ...prev, subdepartment: '' }));
    }
  }, [newUser.department]);

  // Fetch data functions
  const fetchUsers = useCallback(async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/users`);
      const result = await response.json();
      if (result.success) {
        setUsers(result.data);
      }
    } catch (error) {
      console.error('Error fetching users:', error);
    }
  }, [API_BASE_URL]);

  const fetchForms = useCallback(async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/forms`);
      const result = await response.json();
      if (result.success) {
        setForms(result.data);
      }
    } catch (error) {
      console.error('Error fetching forms:', error);
    }
  }, [API_BASE_URL]);

  const fetchDepartments = useCallback(async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/departments`);
      const result = await response.json();
      if (result.success) {
        setDepartments(result.data);
      }
    } catch (error) {
      console.error('Error fetching departments:', error);
    }
  }, [API_BASE_URL]);

  // Load data and update analytics
  useEffect(() => {
    if (activeTab === 'users' || activeTab === 'dashboard') {
      fetchUsers();
    }
    if (activeTab === 'all-requests' || activeTab === 'dashboard') {
      fetchForms();
    }
    if (activeTab === 'department' || activeTab === 'dashboard') {
      fetchDepartments();
    }
    
    // Calculate department head statistics
    const departmentsWithHeads = Object.keys(departmentStructure).filter(dept => 
      getDepartmentHead(dept)
    ).length;
    
    // Calculate sub-department head statistics (excluding HEAD)
    let totalSubdepts = 0;
    let subdeptsWithHeads = 0;
    
    Object.entries(departmentStructure).forEach(([dept, subdepts]) => {
      subdepts.forEach(subdept => {
        if (subdept !== 'HEAD') {
          totalSubdepts++;
          if (getSubDepartmentHead(dept, subdept)) {
            subdeptsWithHeads++;
          }
        }
      });
    });
    
    // Update analytics when data changes
    const totalUsers = users.length;
    const totalForms = forms.length;
    const activeUsers = users.filter(u => u.status === 'active').length;
    const inactiveUsers = users.filter(u => u.status === 'inactive').length;
    const activeForms = forms.filter(f => f.active).length;
    const supervisors = users.filter(u => u.role === 'supervisor').length;
    const heads = users.filter(u => u.role === 'head').length;
    const admins = users.filter(u => u.role === 'admin').length;
    const approvers = users.filter(u => u.role === 'approver').length;
    const requesters = users.filter(u => u.role === 'requester').length;
    const subDeptHeads = users.filter(u => u.isSubDeptHead === true).length;
    
    setAnalyticsData({
      totalUsers,
      totalForms,
      activeUsers,
      inactiveUsers,
      activeForms,
      supervisors,
      heads,
      admins,
      approvers,
      requesters,
      subDeptHeads,
      departmentsWithHeads,
      subdeptsWithHeads,
      totalSubdepts
    });
  }, [activeTab, fetchUsers, fetchForms, fetchDepartments, users, forms]);

  // Enhanced User Management Functions
  const handleAddUser = async () => {
    // Validate all fields
    const validationErrors = validateUser(newUser);
    if (Object.keys(validationErrors).length > 0) {
      alert('Please fix the validation errors:\n' + Object.values(validationErrors).join('\n'));
      return;
    }

    // Validate password for new users
    if (!newUser._id) {
      const passwordValidationError = validatePassword(newUser.password, newUser.confirmPassword);
      if (passwordValidationError) {
        setPasswordError(passwordValidationError);
        alert(passwordValidationError);
        return;
      }
    }

    // Special handling for HEAD sub-department (Department Head)
    if (newUser.subdepartment === 'HEAD') {
      const existingDeptHead = getDepartmentHead(newUser.department);
      if (existingDeptHead && existingDeptHead._id !== newUser._id) {
        if (!window.confirm(`Department ${newUser.department} already has a head (${existingDeptHead.name}). Do you want to replace them?`)) {
          return;
        }
        // Remove the existing department head from HEAD sub-department
        try {
          const response = await fetch(`${API_BASE_URL}/users/${existingDeptHead._id}`, {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              ...existingDeptHead,
              subdepartment: null // Remove from HEAD sub-department
            })
          });
          if (!response.ok) {
            console.error('Failed to remove existing department head');
          }
        } catch (error) {
          console.error('Error removing existing department head:', error);
        }
      }
    } else if (newUser.isSubDeptHead && newUser.subdepartment) {
      // Check if sub-department already has a head (for non-HEAD sub-departments)
      const existingHead = users.find(u => 
        u.department === newUser.department &&
        u.subdepartment === newUser.subdepartment &&
        u.isSubDeptHead === true &&
        u.status === 'active' &&
        u._id !== newUser._id
      );
      
      if (existingHead) {
        if (!window.confirm(`Sub-department ${newUser.subdepartment} already has a head (${existingHead.name}). Do you want to replace them?`)) {
          return;
        }
        // Demote the existing head
        try {
          const response = await fetch(`${API_BASE_URL}/users/${existingHead._id}`, {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              ...existingHead,
              isSubDeptHead: false
            })
          });
          if (!response.ok) {
            console.error('Failed to demote existing head');
          }
        } catch (error) {
          console.error('Error demoting existing head:', error);
        }
      }
    }

    try {
      const userToSend = {
        name: newUser.name,
        email: newUser.email,
        employeeId: newUser.employeeId,
        department: newUser.department,
        subdepartment: newUser.subdepartment || null,
        role: newUser.role,
        status: newUser.status,
        isSubDeptHead: newUser.isSubDeptHead || false,
        phone: newUser.phone || ''
      };

      // Add password only for new users or when changing password
      if (!newUser._id || newUser.password) {
        userToSend.password = newUser.password;
      }

      const method = newUser._id ? 'PUT' : 'POST';
      const url = newUser._id ? `${API_BASE_URL}/users/${newUser._id}` : `${API_BASE_URL}/users`;

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(userToSend)
      });
      
      const result = await response.json();
      if (result.success) {
        setShowAddUserModal(false);
        resetUserForm();
        fetchUsers();
        alert(newUser._id ? 'User updated successfully!' : 'User added successfully!');
      } else {
        alert(result.message || 'Error saving user');
      }
    } catch (error) {
      console.error('Error saving user:', error);
      alert('Failed to save user. Please try again.');
    }
  };

  const resetUserForm = () => {
    setNewUser({
      name: '',
      email: '',
      password: '',
      confirmPassword: '',
      employeeId: '',
      department: '',
      subdepartment: '',
      role: 'requester',
      status: 'active',
      isSubDeptHead: false,
      phone: ''
    });
    setPasswordError('');
    setPasswordStrength('');
    setAvailableSubdepartments([]);
  };

  const handleDeleteUser = async (userId) => {
    const userToDelete = users.find(u => u._id === userId || u.id === userId);
    if (!userToDelete) return;

    if (window.confirm(`Are you sure you want to delete user "${userToDelete.name}"?`)) {
      try {
        const response = await fetch(`${API_BASE_URL}/users/${userId}`, {
          method: 'DELETE'
        });
        
        const result = await response.json();
        if (result.success) {
          fetchUsers();
          alert('User deleted successfully!');
        }
      } catch (error) {
        console.error('Error deleting user:', error);
      }
    }
  };

  const handleEditUser = (user) => {
    setNewUser({
      _id: user._id || user.id,
      name: user.name,
      email: user.email,
      password: '', // Don't pre-fill password for security
      confirmPassword: '',
      employeeId: user.employeeId,
      department: user.department || '',
      subdepartment: user.subdepartment || '',
      role: user.role || 'requester',
      status: user.status || 'active',
      isSubDeptHead: user.isSubDeptHead || false,
      phone: user.phone || ''
    });
    setShowAddUserModal(true);
  };

  // Form Management Functions
  const handleCreateForm = async () => {
    if (!newForm.name || !newForm.category) {
      alert('Form name and category are required');
      return;
    }

    try {
      const response = await fetch(`${API_BASE_URL}/forms`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(newForm)
      });
      
      const result = await response.json();
      if (result.success) {
        setShowFormBuilder(false);
        setNewForm({
          name: '',
          description: '',
          category: '',
          icon: '📋',
          fields: []
        });
        setCurrentField({
          label: '',
          type: 'text',
          required: false,
          options: []
        });
        fetchForms();
        alert('Form created successfully!');
      }
    } catch (error) {
      console.error('Error creating form:', error);
      alert('Failed to create form. Please try again.');
    }
  };

  const handleAddField = () => {
    if (!currentField.label || !currentField.type) {
      alert('Field label and type are required');
      return;
    }

    const fieldToAdd = {
      ...currentField,
      id: `field_${Date.now()}`,
      fieldName: currentField.label.toLowerCase().replace(/\s+/g, '_')
    };

    setNewForm(prev => ({
      ...prev,
      fields: [...prev.fields, fieldToAdd]
    }));

    setCurrentField({
      label: '',
      type: 'text',
      required: false,
      options: []
    });
  };

  const handleRemoveField = (fieldIndex) => {
    setNewForm(prev => ({
      ...prev,
      fields: prev.fields.filter((_, index) => index !== fieldIndex)
    }));
  };

  // Get department statistics
  const getDepartmentStats = (deptName) => {
    const deptUsers = users.filter(u => u.department === deptName);
    const subDeptHeads = deptUsers.filter(u => u.isSubDeptHead === true).length;
    const deptHead = getDepartmentHead(deptName);
    
    // Calculate sub-departments with heads (excluding HEAD)
    const regularSubdepts = departmentStructure[deptName].filter(subdept => subdept !== 'HEAD');
    const subdeptsWithHeads = regularSubdepts.filter(subdept => 
      getSubDepartmentHead(deptName, subdept)
    ).length;
    
    return {
      totalUsers: deptUsers.length,
      subDeptHeads,
      subdeptsWithHeads,
      totalSubdepts: regularSubdepts.length,
      deptHead: deptHead ? deptHead.name : 'No head assigned',
      deptHeadEmail: deptHead ? deptHead.email : ''
    };
  };

  // Handle assign department head
  const handleAssignDeptHead = (dept) => {
    resetUserForm();
    setNewUser(prev => ({
      ...prev,
      department: dept,
      subdepartment: 'HEAD',
      role: 'head',
      isSubDeptHead: false
    }));
    setShowAddUserModal(true);
  };

  // Handle assign sub-department head
  const handleAssignSubDeptHead = (dept, subdept) => {
    resetUserForm();
    setNewUser(prev => ({
      ...prev,
      department: dept,
      subdepartment: subdept,
      role: 'supervisor',
      isSubDeptHead: true
    }));
    setShowAddUserModal(true);
  };

  // System Settings Functions
  const handleSaveSettings = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/settings`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(systemSettings)
      });
      
      const result = await response.json();
      if (result.success) {
        alert('System settings saved successfully');
        setShowSettingsModal(false);
      }
    } catch (error) {
      console.error('Error saving settings:', error);
      alert('Failed to save settings. Please try again.');
    }
  };

  // Render content based on active tab
  const renderContent = () => {
    switch(activeTab) {
      case 'dashboard':
        return (
          <div className="dashboard-content">
            <h2>📊 Admin Dashboard</h2>
            
            {/* Stats Overview */}
            <div className="stats-grid">
              <div className="insa-card stat-card">
                <h3>Total Users</h3>
                <p className="stat-number">{analyticsData.totalUsers}</p>
                <div className="stat-detail">
                  <span className="active-count">{analyticsData.activeUsers} active</span>
                  <span className="inactive-count">{analyticsData.inactiveUsers} inactive</span>
                </div>
              </div>
              <div className="insa-card stat-card">
                <h3>Total Forms</h3>
                <p className="stat-number">{analyticsData.totalForms}</p>
                <div className="stat-detail">
                  <span className="active-count">{analyticsData.activeForms} active</span>
                </div>
              </div>
              <div className="insa-card stat-card">
                <h3>Management Roles</h3>
                <div className="role-stats">
                  <div className="role-stat">
                    <span className="role-icon">👑</span>
                    <span className="role-count">{analyticsData.admins}</span>
                    <span className="role-label">Admins</span>
                  </div>
                  <div className="role-stat">
                    <span className="role-icon">🎖️</span>
                    <span className="role-count">{analyticsData.heads}</span>
                    <span className="role-label">Heads</span>
                  </div>
                  <div className="role-stat">
                    <span className="role-icon">👨‍💼</span>
                    <span className="role-count">{analyticsData.supervisors}</span>
                    <span className="role-label">Supervisors</span>
                  </div>
                  <div className="role-stat">
                    <span className="role-icon">👑</span>
                    <span className="role-count">{analyticsData.subDeptHeads}</span>
                    <span className="role-label">Sub-dept Heads</span>
                  </div>
                </div>
              </div>
              <div className="insa-card stat-card">
                <h3>Head Assignments</h3>
                <p className="stat-number">{analyticsData.departmentsWithHeads}/{Object.keys(departmentStructure).length}</p>
                <div className="stat-detail">
                  <span>Departments with heads</span>
                  <span>{analyticsData.subdeptsWithHeads}/{analyticsData.totalSubdepts} sub-depts with heads</span>
                </div>
              </div>
            </div>
            
            {/* Quick Actions */}
            <div className="insa-card">
              <h3>Quick Actions</h3>
              <div className="quick-actions-grid">
                <button 
                  className="insa-btn primary"
                  onClick={() => {
                    resetUserForm();
                    setShowAddUserModal(true);
                  }}
                >
                  👥 Add User
                </button>
                <button 
                  className="insa-btn secondary"
                  onClick={() => setShowFormBuilder(true)}
                >
                  📋 Create Form
                </button>
                <button 
                  className="insa-btn admin"
                  onClick={() => {
                    resetUserForm();
                    setNewUser(prev => ({ ...prev, role: 'head' }));
                    setShowAddUserModal(true);
                  }}
                >
                  👑 Add Department Head
                </button>
                <button 
                  className="insa-btn admin"
                  onClick={() => setShowSettingsModal(true)}
                >
                  ⚙️ System Settings
                </button>
              </div>
            </div>
            
            {/* Department Heads Summary */}
            <div className="insa-card">
              <h3>Department Heads Overview</h3>
              <div className="dept-heads-summary">
                {Object.keys(departmentStructure).map(dept => {
                  const deptHead = getDepartmentHead(dept);
                  return (
                    <div key={dept} className="dept-head-item">
                      <div className="dept-name">{dept}</div>
                      <div className="dept-info">
                        <span className="dept-head">
                          {deptHead ? `👑 ${deptHead.name}` : '⚠️ No head assigned'}
                        </span>
                        <span className="dept-stats">
                          {users.filter(u => u.department === dept).length} users
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        );
      
      case 'users':
        return (
          <div className="dashboard-content">
            <h2>👥 User Management ({users.length} users)</h2>
            
            <div className="insa-card">
              <div className="section-header">
                <button 
                  className="insa-btn primary"
                  onClick={() => {
                    resetUserForm();
                    setShowAddUserModal(true);
                  }}
                >
                  👥 Add New User
                </button>
                <div className="search-filter">
                  <input
                    type="text"
                    placeholder="Search users..."
                    className="search-input"
                  />
                </div>
              </div>
              
              {users.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-icon">👥</div>
                  <h3>No users found</h3>
                  <p>Add your first user to get started</p>
                </div>
              ) : (
                <div className="users-table">
                  <table>
                    <thead>
                      <tr>
                        <th>ID</th>
                        <th>Name</th>
                        <th>Email</th>
                        <th>Department</th>
                        <th>Subdepartment</th>
                        <th>Role</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {users.map(user => (
                        <tr key={user._id || user.id}>
                          <td>{user.employeeId}</td>
                          <td>{user.name}</td>
                          <td>{user.email}</td>
                          <td>{user.department || 'Not assigned'}</td>
                          <td>
                            {user.subdepartment || '-'}
                            {user.subdepartment === 'HEAD' && (
                              <span className="head-indicator" title="Department Head">👑</span>
                            )}
                            {user.isSubDeptHead && (
                              <span className="subdept-head-indicator" title="Sub-department Head">⭐</span>
                            )}
                          </td>
                          <td>{getRoleBadge(user.role)}</td>
                          <td>{getStatusBadge(user.status)}</td>
                          <td>
                            <div className="action-buttons">
                              <button 
                                className="btn-edit"
                                onClick={() => handleEditUser(user)}
                              >
                                Edit
                              </button>
                              <button 
                                className="btn-danger"
                                onClick={() => handleDeleteUser(user._id || user.id)}
                              >
                                Delete
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        );
      
      case 'all-requests':
        return (
          <div className="dashboard-content">
            <h2>📄 All Forms ({forms.length} forms)</h2>
            
            <div className="insa-card">
              <div className="section-header">
                <button 
                  className="insa-btn primary"
                  onClick={() => setShowFormBuilder(true)}
                >
                  📋 Create New Form
                </button>
                <div className="search-filter">
                  <input
                    type="text"
                    placeholder="Search forms..."
                    className="search-input"
                  />
                </div>
              </div>
              
              {forms.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-icon">📋</div>
                  <h3>No forms found</h3>
                  <p>Create your first form to get started</p>
                </div>
              ) : (
                <div className="forms-grid">
                  {forms.map(form => (
                    <div key={form._id || form.id} className="form-card">
                      <div className="form-header">
                        <div className="form-icon">{form.icon || '📋'}</div>
                        <div className="form-status">
                          <span className={`status-label ${form.active ? 'active' : 'inactive'}`}>
                            {form.active ? 'Active' : 'Inactive'}
                          </span>
                        </div>
                      </div>
                      <div className="form-content">
                        <h3>{form.name}</h3>
                        <p className="form-description">{form.description}</p>
                        <div className="form-meta">
                          <span className="form-category">{form.category}</span>
                          <span className="form-fields">{form.fields?.length || 0} fields</span>
                        </div>
                      </div>
                      <div className="form-actions">
                        <button className="insa-btn secondary">Edit</button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        );
      
      case 'department':
        return (
          <div className="dashboard-content">
            <h2>🏢 Department Management ({Object.keys(departmentStructure).length} departments)</h2>
            
            <div className="insa-card">
              <div className="section-header">
                <button 
                  className="insa-btn primary"
                  onClick={() => {
                    resetUserForm();
                    setShowAddUserModal(true);
                  }}
                >
                  👥 Add User
                </button>
              </div>
              
              {Object.keys(departmentStructure).length === 0 ? (
                <div className="empty-state">
                  <div className="empty-icon">🏢</div>
                  <h3>No departments found</h3>
                  <p>Add your first department to get started</p>
                </div>
              ) : (
                <div className="departments-grid">
                  {Object.keys(departmentStructure).map(dept => {
                    const stats = getDepartmentStats(dept);
                    const deptHead = getDepartmentHead(dept);
                    
                    return (
                      <div key={dept} className="department-card">
                        <div className="department-header">
                          <div className="department-icon">🏢</div>
                          <div className="department-name">{dept}</div>
                          <div className="department-head-status">
                            {deptHead ? (
                              <span className="has-head">👑 Has Department Head</span>
                            ) : (
                              <span className="no-head">⚠️ No Department Head</span>
                            )}
                          </div>
                        </div>
                        
                        <div className="department-stats">
                          <div className="stat">
                            <div className="stat-number">{stats.totalUsers}</div>
                            <div className="stat-label">Users</div>
                          </div>
                          <div className="stat">
                            <div className="stat-number">{stats.totalSubdepts}</div>
                            <div className="stat-label">Sub-depts</div>
                          </div>
                          <div className="stat">
                            <div className="stat-number">{stats.subdeptsWithHeads}/{stats.totalSubdepts}</div>
                            <div className="stat-label">Sub-dept Heads</div>
                          </div>
                        </div>
                        
                        {/* Department Head Section */}
                        <div className="dept-head-section">
                          <h4>👑 Department Head:</h4>
                          {deptHead ? (
                            <div className="dept-head-info">
                              <div className="dept-head-name">{deptHead.name}</div>
                              <div className="dept-head-details">
                                {deptHead.email} • {deptHead.employeeId}
                              </div>
                              <button 
                                className="btn-sm"
                                onClick={() => handleAssignDeptHead(dept)}
                              >
                                Change Department Head
                              </button>
                            </div>
                          ) : (
                            <div className="no-dept-head">
                              <span className="warning">⚠️ No department head assigned</span>
                              <button 
                                className="btn-sm primary"
                                onClick={() => handleAssignDeptHead(dept)}
                              >
                                Assign Department Head
                              </button>
                            </div>
                          )}
                        </div>
                        
                        {/* Sub-departments List */}
                        <div className="subdept-list">
                          <h4>Sub-departments:</h4>
                          <div className="subdept-items">
                            {departmentStructure[dept]
                              .filter(subdept => subdept !== 'HEAD')
                              .map(subdept => {
                                const head = getSubDepartmentHead(dept, subdept);
                                return (
                                  <div key={subdept} className="subdept-item">
                                    <div className="subdept-name">{subdept}</div>
                                    <div className="subdept-head">
                                      {head ? (
                                        <span className="has-head">⭐ {head.name} ({head.role})</span>
                                      ) : (
                                        <span className="no-head">⚠️ No head</span>
                                      )}
                                    </div>
                                    <button 
                                      className="btn-sm"
                                      onClick={() => handleAssignSubDeptHead(dept, subdept)}
                                    >
                                      {head ? 'Change Head' : 'Assign Head'}
                                    </button>
                                  </div>
                                );
                              })}
                          </div>
                        </div>
                        
                        <div className="department-actions">
                          <button 
                            className="insa-btn secondary"
                            onClick={() => {
                              // Show all users in this department
                              const deptUsers = users.filter(u => u.department === dept);
                              alert(`${dept} has ${deptUsers.length} users`);
                            }}
                          >
                            View Users ({stats.totalUsers})
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        );
      
      case 'settings':
        return (
          <div className="dashboard-content">
            <h2>⚙️ System Settings</h2>
            
            <div className="insa-card">
              <div className="settings-grid">
                <div className="settings-section">
                  <h3>SLA Configuration</h3>
                  <div className="sla-settings">
                    {Object.entries(systemSettings.slaDefaults).map(([priority, hours]) => (
                      <div key={priority} className="sla-setting">
                        <label>{priority.charAt(0).toUpperCase() + priority.slice(1)}:</label>
                        <span>{hours} hours</span>
                      </div>
                    ))}
                  </div>
                </div>
                
                <div className="settings-section">
                  <h3>System Preferences</h3>
                  <div className="system-settings">
                    <div className="setting">
                      <label>Auto Archive:</label>
                      <span>{systemSettings.autoArchiveDays} days</span>
                    </div>
                    <div className="setting">
                      <label>Max File Size:</label>
                      <span>{systemSettings.maxFileSize} MB</span>
                    </div>
                    <div className="setting">
                      <label>Timezone:</label>
                      <span>{systemSettings.systemTimezone}</span>
                    </div>
                  </div>
                </div>
              </div>
              
              <div className="settings-actions">
                <button 
                  className="insa-btn primary"
                  onClick={() => setShowSettingsModal(true)}
                >
                  Edit Settings
                </button>
              </div>
            </div>
          </div>
        );
      
      case 'analytics':
        return (
          <div className="dashboard-content">
            <h2>📈 Analytics</h2>
            
            <div className="insa-card">
              <div className="analytics-summary">
                <div className="stat-row">
                  <div className="stat-item">
                    <div className="stat-number">{analyticsData.totalUsers}</div>
                    <div className="stat-label">Total Users</div>
                  </div>
                  <div className="stat-item">
                    <div className="stat-number">{analyticsData.activeUsers}</div>
                    <div className="stat-label">Active Users</div>
                  </div>
                  <div className="stat-item">
                    <div className="stat-number">{analyticsData.totalForms}</div>
                    <div className="stat-label">Total Forms</div>
                  </div>
                  <div className="stat-item">
                    <div className="stat-number">{Object.keys(departmentStructure).length}</div>
                    <div className="stat-label">Departments</div>
                  </div>
                </div>
                <div className="role-distribution">
                  <h4>Role Distribution</h4>
                  <div className="role-bars">
                    <div className="role-bar">
                      <div className="bar-label">Admins</div>
                      <div className="bar-container">
                        <div 
                          className="bar-fill admin" 
                          style={{width: `${(analyticsData.admins / analyticsData.totalUsers) * 100 || 0}%`}}
                        ></div>
                      </div>
                      <div className="bar-count">{analyticsData.admins}</div>
                    </div>
                    <div className="role-bar">
                      <div className="bar-label">Heads</div>
                      <div className="bar-container">
                        <div 
                          className="bar-fill head" 
                          style={{width: `${(analyticsData.heads / analyticsData.totalUsers) * 100 || 0}%`}}
                        ></div>
                      </div>
                      <div className="bar-count">{analyticsData.heads}</div>
                    </div>
                    <div className="role-bar">
                      <div className="bar-label">Supervisors</div>
                      <div className="bar-container">
                        <div 
                          className="bar-fill supervisor" 
                          style={{width: `${(analyticsData.supervisors / analyticsData.totalUsers) * 100 || 0}%`}}
                        ></div>
                      </div>
                      <div className="bar-count">{analyticsData.supervisors}</div>
                    </div>
                    <div className="role-bar">
                      <div className="bar-label">Sub-dept Heads</div>
                      <div className="bar-container">
                        <div 
                          className="bar-fill subdept-head" 
                          style={{width: `${(analyticsData.subDeptHeads / analyticsData.totalUsers) * 100 || 0}%`}}
                        ></div>
                      </div>
                      <div className="bar-count">{analyticsData.subDeptHeads}</div>
                    </div>
                  </div>
                </div>
              </div>
              
              <div className="analytics-charts">
                <p>Analytics charts and detailed reports would appear here.</p>
              </div>
            </div>
          </div>
        );
      
      default:
        return (
          <div className="dashboard-content">
            <h2>Welcome to Admin Portal</h2>
            <div className="insa-card">
              <p>Select an option from the sidebar to manage the system.</p>
            </div>
          </div>
        );
    }
  };

  return (
    <div className="admin-dashboard">
      {/* Use the modal components defined OUTSIDE */}
      <AddUserModal
        show={showAddUserModal}
        onClose={() => {
          setShowAddUserModal(false);
          resetUserForm();
        }}
        newUser={newUser}
        setNewUser={setNewUser}
        availableSubdepartments={availableSubdepartments}
        departmentStructure={departmentStructure}
        passwordError={passwordError}
        setPasswordError={setPasswordError}
        passwordStrength={passwordStrength}
        setPasswordStrength={setPasswordStrength}
        handleAddUser={handleAddUser}
        users={users}
      />
      
      <FormBuilderModal
        show={showFormBuilder}
        onClose={() => setShowFormBuilder(false)}
        newForm={newForm}
        setNewForm={setNewForm}
        currentField={currentField}
        setCurrentField={setCurrentField}
        handleCreateForm={handleCreateForm}
        handleAddField={handleAddField}
        handleRemoveField={handleRemoveField}
      />
      
      <SystemSettingsModal
        show={showSettingsModal}
        onClose={() => setShowSettingsModal(false)}
        systemSettings={systemSettings}
        setSystemSettings={setSystemSettings}
        handleSaveSettings={handleSaveSettings}
      />
      
      {/* Main Content */}
      {renderContent()}
    </div>
  );
};

export default AdminDashboard;