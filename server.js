const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');

const app = express();
app.use(cors());
app.use(express.json());

// MongoDB connection
mongoose.connect('mongodb://127.0.0.1:27017/insa_system')
  .then(() => console.log('✅ MongoDB Connected'))
  .catch(err => console.log('❌ MongoDB Error:', err.message));

// ✅ CRITICAL: Clear mongoose model cache to force fresh schema compilation
console.log('🧹 Clearing mongoose model cache...');
delete mongoose.connection.models['Request'];
delete mongoose.connection.models['User'];
delete mongoose.connection.models['Notification']; // Clear notification model too

// Also clear from mongoose.models if it exists
if (mongoose.models.Request) delete mongoose.models.Request;
if (mongoose.models.User) delete mongoose.models.User;
if (mongoose.models.Notification) delete mongoose.models.Notification;

// Welcome page
app.get('/', (req, res) => {
  res.send(`
    <html>
      <body style="font-family: Arial; padding: 20px;">
        <h1>INSA Workflow System Backend</h1>
        <p>✅ Server is running!</p>
        
        <h3>🏢 UPDATED DEPARTMENT STRUCTURE:</h3>
        <p>Departments have been updated from IT/QA/MAINTENANCE/HR to:</p>
        <ul>
          <li><strong>IAS Department:</strong> CGD, AEAD, CACD, CAC, GPSEC</li>
          <li><strong>DG Department:</strong> CAD, PLDC, BDPDC, OSC, OTSC, CEC</li>
          <li><strong>IWIS Department:</strong> CDD, CIC</li>
          <li><strong>ISS Department:</strong> CSD</li>
          <li><strong>DPIS Department:</strong> PRD, NPD, IC, AS</li>
        </ul>
        
        <h3>🚀 4-STEP WORKFLOW SYSTEM:</h3>
        <ol>
          <li><strong>STEP 1: Employee submits</strong> → Request appears in their dashboard (pending)</li>
          <li><strong>STEP 2: Own division approver</strong> → Request appears in approver's pending approval</li>
          <li><strong>STEP 3: Division approver decides</strong> → Forward to target division OR Reject</li>
          <li><strong>STEP 4: Target division</strong> → Final processing and completion</li>
        </ol>
        
        <h3>🔔 NOTIFICATION SYSTEM:</h3>
        <ul>
          <li><strong>Real-time notifications</strong> for all status changes</li>
          <li><strong>Notifications for Requesters:</strong> When approver takes action</li>
          <li><strong>Notifications for Approvers:</strong> When new requests arrive or are updated</li>
        </ul>
        
        <h3>🔗 API ENDPOINTS:</h3>
        <ul>
          <li><strong>POST /api/requests</strong>: Submit new request</li>
          <li><strong>POST /api/requests/my-queue</strong>: Get requester's requests (dashboard data)</li>
          <li><strong>GET /api/requests/requester/:email</strong>: Get all requests for a requester</li>
          <li><strong>POST /api/auth/login</strong>: User login</li>
          <li><strong>GET /api/users</strong>: Get all users</li>
          <li><strong>POST /api/users</strong>: Create new user</li>
          <li><strong>GET /api/users/:email</strong>: Get user by email</li>
        </ul>
      </body>
    </html>
  `);
});

// Health check
app.get('/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    time: new Date().toISOString(),
    database: mongoose.connection.readyState === 1 ? 'Connected' : 'Disconnected'
  });
});

// ============ SCHEMAS ============
const userSchema = new mongoose.Schema({
  name: String,
  email: { type: String, unique: true },
  password: String,
  employeeId: String,
  role: { type: String, enum: ['requester', 'approver', 'admin', 'supervisor', 'head'] },
  division: String,
  department: String,
  subdepartment: String,
  isSubDeptHead: { type: Boolean, default: false },
  phone: String,
  notificationSettings: {
    emailNotifications: { type: Boolean, default: true },
    pushNotifications: { type: Boolean, default: true },
    desktopNotifications: { type: Boolean, default: true }
  },
  status: { type: String, enum: ['active', 'inactive', 'pending', 'on-leave'], default: 'active' },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

// ✅ ADDED: Notification Schema
const notificationSchema = new mongoose.Schema({
  userId: { type: String, required: true },
  userEmail: { type: String, required: true },
  type: { 
    type: String, 
    enum: [
      'request_submitted',
      'request_approved',
      'request_rejected',
      'request_returned',
      'request_completed',
      'request_forwarded',
      'request_activated',
      'system_alert',
      'info'
    ],
    required: true 
  },
  title: { type: String, required: true },
  message: { type: String, required: true },
  requestId: { type: mongoose.Schema.Types.ObjectId, ref: 'Request' },
  requestName: String,
  requesterName: String,
  approverName: String,
  targetDivision: String,
  status: { type: String, enum: ['unread', 'read', 'archived'], default: 'unread' },
  priority: { type: String, enum: ['low', 'medium', 'high'], default: 'medium' },
  actionable: { type: Boolean, default: false },
  actionLink: String,
  metadata: Object,
  createdAt: { type: Date, default: Date.now },
  readAt: Date
});

// UPDATED: Request schema with requester dashboard visibility
const requestSchema = new mongoose.Schema({
  // Form info
  formId: String,
  formName: String,
  formType: String,
  
  // Requester info
  requesterId: mongoose.Schema.Types.ObjectId,
  requesterName: String,
  requesterEmail: String,
  requesterDivision: String,
  requesterDepartment: String,
  
  // Form data
  formData: Object,
  priority: { type: String, enum: ['low', 'medium', 'high', 'urgent'], default: 'medium' },
  
  // WORKFLOW FIELDS
  currentDivision: String,      // Who has it NOW
  assignedToDivision: String,   // Where it's assigned (for processing)
  forwardedToDivision: String,  // Where it was forwarded to
  
  // Status
  status: { 
    type: String, 
    default: 'pending'
  },
  
  // Dashboard visibility
  visibleToRequester: { type: Boolean, default: true },
  visibleToApprover: { type: Boolean, default: false },
  
  // Request categorization for dashboard
  dashboardCategory: { 
    type: String, 
    enum: ['recent', 'pending', 'in-review', 'forwarded', 'completed', 'rejected', 'returned'],
    default: 'recent'
  },
  
  // Approval history
  approvalHistory: [{
    division: String,           // Which division took action
    action: String,             // 'submitted', 'approved', 'forwarded', 'rejected', 'completed', 'returned'
    comment: String,
    decidedBy: {
      id: { type: String, required: true }, // ✅ EXPLICIT TYPE DEFINITION
      name: String,
      role: String,
      division: String
    },
    targetDivision: String,     // Where it was sent (if forwarded)
    timestamp: { type: Date, default: Date.now }
  }],
  
  // Notification tracking
  lastNotifiedAt: Date,
  notificationCount: { type: Number, default: 0 },
  
  // Timestamps
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

const User = mongoose.model('User', userSchema);
const Request = mongoose.model('Request', requestSchema);
const Notification = mongoose.model('Notification', notificationSchema);

// ============ NOTIFICATION HELPER FUNCTIONS ============
async function createNotification(data) {
  try {
    const notification = await Notification.create(data);
    console.log(`🔔 Notification created: ${notification.title}`);
    return notification;
  } catch (error) {
    console.error('❌ Error creating notification:', error.message);
    return null;
  }
}

async function notifyRequesterOnStatusChange(request, action, decidedBy) {
  try {
    const requester = await User.findById(request.requesterId);
    if (!requester) {
      console.log(`❌ Requester not found for notification: ${request.requesterId}`);
      return;
    }

    let notificationType, title, message;
    
    switch (action) {
      case 'approved':
        notificationType = 'request_approved';
        title = 'Request Approved';
        message = `Your request "${request.formName}" has been approved by ${decidedBy.name}`;
        break;
        
      case 'rejected':
        notificationType = 'request_rejected';
        title = 'Request Rejected';
        message = `Your request "${request.formName}" has been rejected by ${decidedBy.name}`;
        break;
        
      case 'returned':
        notificationType = 'request_returned';
        title = 'Request Returned for Modification';
        message = `Your request "${request.formName}" has been returned by ${decidedBy.name} for modifications`;
        break;
        
      case 'completed':
        notificationType = 'request_completed';
        title = 'Request Completed';
        message = `Your request "${request.formName}" has been completed by ${decidedBy.name}`;
        break;
        
      case 'forwarded':
        notificationType = 'request_forwarded';
        title = 'Request Forwarded';
        message = `Your request "${request.formName}" has been forwarded to ${request.forwardedToDivision} division`;
        break;
        
      case 'activated':
        notificationType = 'request_activated';
        title = 'Request Under Review';
        message = `Your request "${request.formName}" is now being reviewed by ${decidedBy.division} division`;
        break;
        
      default:
        notificationType = 'info';
        title = 'Request Status Updated';
        message = `Your request "${request.formName}" status has been updated`;
    }
    
    await createNotification({
      userId: requester._id,
      userEmail: requester.email,
      type: notificationType,
      title: title,
      message: message,
      requestId: request._id,
      requestName: request.formName,
      approverName: decidedBy.name,
      targetDivision: request.forwardedToDivision,
      priority: request.priority === 'urgent' || request.priority === 'high' ? 'high' : 'medium',
      actionable: true,
      actionLink: `/requests/${request._id}`
    });
    
    console.log(`📧 Notification sent to requester: ${requester.email}`);
  } catch (error) {
    console.error('❌ Error notifying requester:', error.message);
  }
}

async function notifyApproverOnNewRequest(request, approverEmail) {
  try {
    const approver = await User.findOne({ 
      email: approverEmail,
      role: 'approver'
    });
    
    if (!approver) {
      console.log(`❌ Approver not found: ${approverEmail}`);
      return;
    }
    
    const notification = await createNotification({
      userId: approver._id,
      userEmail: approver.email,
      type: 'request_submitted',
      title: 'New Request Submitted',
      message: `${request.requesterName} from ${request.requesterDivision} submitted a new request: "${request.formName}"`,
      requestId: request._id,
      requestName: request.formName,
      requesterName: request.requesterName,
      priority: request.priority === 'urgent' || request.priority === 'high' ? 'high' : 'medium',
      actionable: true,
      actionLink: `/approver/pending/${request._id}`,
      metadata: {
        division: request.requesterDivision,
        priority: request.priority,
        formType: request.formType
      }
    });
    
    console.log(`📧 Notification sent to approver: ${approver.email}`);
    return notification;
  } catch (error) {
    console.error('❌ Error notifying approver:', error.message);
  }
}

async function notifyTargetDivisionOnForward(request, targetDivision, forwardedBy) {
  try {
    console.log(`🔔 [NOTIFY-TARGET] Starting notification for target division: "${targetDivision}"`);
    
    // Find approvers in the target division
    let targetApprovers = await User.find({
      division: targetDivision,
      role: 'approver'
    });
    
    console.log(`   • Found ${targetApprovers.length} approvers in ${targetDivision} division`);
    
    if (!targetApprovers || targetApprovers.length === 0) {
      console.error(`❌ No approvers found in "${targetDivision}" division!`);
      return;
    }
    
    // Create notification for each approver in target division
    const notificationPromises = targetApprovers.map(async (approver) => {
      const notificationData = {
        userId: approver._id,
        userEmail: approver.email,
        type: 'request_forwarded',
        title: 'Request Forwarded to Your Division',
        message: `A request "${request.formName}" has been forwarded to ${targetDivision} division by ${forwardedBy.name} from ${forwardedBy.division}`,
        requestId: request._id,
        requestName: request.formName,
        requesterName: request.requesterName,
        targetDivision: targetDivision,
        priority: 'high',
        actionable: true,
        actionLink: `/approver/pending/${request._id}`,
        metadata: {
          fromDivision: request.requesterDivision,
          forwardedBy: forwardedBy.name,
          originalDivision: forwardedBy.division
        }
      };
      
      const notification = await createNotification(notificationData);
      return notification;
    });
    
    await Promise.all(notificationPromises);
    console.log(`✅ Created notifications for ${targetDivision} division approvers`);
    
  } catch (error) {
    console.error('❌ Error in notifyTargetDivisionOnForward:', error.message);
  }
}

// ============ NOTIFICATION API ENDPOINTS ============

// Get notifications for a user
app.get('/api/notifications/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const { limit = 50, status } = req.query;
    
    let query = { userId: userId };
    
    if (status && status !== 'all') {
      query.status = status;
    }
    
    const notifications = await Notification.find(query)
      .sort({ createdAt: -1 })
      .limit(parseInt(limit));
    
    // Get counts
    const unreadCount = await Notification.countDocuments({ 
      userId: userId, 
      status: 'unread' 
    });
    
    const totalCount = await Notification.countDocuments({ userId: userId });
    
    res.json({
      success: true,
      data: notifications,
      counts: {
        unread: unreadCount,
        total: totalCount
      }
    });
  } catch (error) {
    console.error('❌ Error fetching notifications:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// Get unread notification count
app.get('/api/notifications/unread-count/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    
    const count = await Notification.countDocuments({ 
      userId: userId, 
      status: 'unread' 
    });
    
    res.json({
      success: true,
      count: count
    });
  } catch (error) {
    console.error('❌ Error counting notifications:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// Mark notifications as read
app.post('/api/notifications/mark-read', async (req, res) => {
  try {
    const { userId, notificationIds } = req.body;
    
    let query = { userId: userId };
    
    if (notificationIds && notificationIds.length > 0) {
      query._id = { $in: notificationIds.map(id => new mongoose.Types.ObjectId(id)) };
    }
    
    const result = await Notification.updateMany(
      query,
      { 
        $set: { 
          status: 'read',
          readAt: new Date()
        }
      }
    );
    
    res.json({
      success: true,
      message: `Marked ${result.modifiedCount} notifications as read`,
      modifiedCount: result.modifiedCount
    });
  } catch (error) {
    console.error('❌ Error marking notifications as read:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// Clear all notifications for a user
app.post('/api/notifications/clear-all', async (req, res) => {
  try {
    const { userId } = req.body;
    
    const result = await Notification.deleteMany({ userId: userId });
    
    res.json({
      success: true,
      message: `Cleared ${result.deletedCount} notifications`,
      deletedCount: result.deletedCount
    });
  } catch (error) {
    console.error('❌ Error clearing notifications:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// ============ SAMPLE DATA INITIALIZATION ============
async function initData() {
  try {
    const count = await User.countDocuments();
    
    if (count === 0) {
      console.log('📝 Creating initial admin user...');
      
      // Create only the admin user initially
      const adminUser = {
        name: 'Admin',
        email: 'admin@insa.gov.et',
        password: 'Admin1234',
        employeeId: 'AD001',
        role: 'admin',
        division: 'IT',
        department: 'IAS',
        status: 'active',
        notificationSettings: {
          emailNotifications: true,
          pushNotifications: true,
          desktopNotifications: true
        }
      };
      
      await User.create(adminUser);
      console.log('✅ Admin user created');
      
      // Create sample notifications for admin
      await createNotification({
        userId: (await User.findOne({ email: 'admin@insa.gov.et' }))._id,
        userEmail: 'admin@insa.gov.et',
        type: 'system_alert',
        title: 'Welcome to INSA Workflow System',
        message: 'System has been initialized with new department structure.',
        priority: 'medium',
        actionable: false
      });
    } else {
      console.log(`📊 Found ${count} existing users`);
    }
    
  } catch (error) {
    console.log('Note:', error.message);
  }
}

mongoose.connection.once('open', () => {
  console.log('🔗 MongoDB connection open');
  initData();
});

// ============ API ENDPOINTS ============

// Test endpoint
app.get('/api/test', (req, res) => {
  res.json({ 
    success: true, 
    message: 'API is working!',
    timestamp: new Date().toISOString()
  });
});

// ============ ENHANCED USER MANAGEMENT ENDPOINTS ============

// Get all users
app.get('/api/users', async (req, res) => {
  try {
    const users = await User.find().select('-password');
    res.json({ success: true, data: users });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Create new user (ENHANCED with frontend validation)
app.post('/api/users', async (req, res) => {
  try {
    const userData = req.body;
    
    console.log('📝 Creating new user with data:', userData);
    
    // Check if user already exists
    const existingUser = await User.findOne({ 
      $or: [
        { email: userData.email },
        { employeeId: userData.employeeId }
      ]
    });
    
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'User with this email or employee ID already exists'
      });
    }
    
    // Validate required fields
    const requiredFields = ['name', 'email', 'employeeId', 'department', 'role', 'status'];
    for (const field of requiredFields) {
      if (!userData[field]) {
        return res.status(400).json({
          success: false,
          message: `${field} is required`
        });
      }
    }
    
    // Set division same as department (for compatibility with existing workflow)
    if (!userData.division && userData.department) {
      userData.division = userData.department;
    }
    
    // Handle HEAD sub-department - user must have 'head' role
    if (userData.subdepartment === 'HEAD' && userData.role !== 'head') {
      return res.status(400).json({
        success: false,
        message: 'Users in HEAD sub-department must have "Head" role'
      });
    }
    
    // Handle sub-department head validation
    if (userData.isSubDeptHead && userData.subdepartment && userData.subdepartment !== 'HEAD') {
      if (!['supervisor', 'head', 'admin'].includes(userData.role)) {
        return res.status(400).json({
          success: false,
          message: 'Only Supervisor, Head, or Admin can be Sub-department Head'
        });
      }
      
      // Check if sub-department already has a head
      const existingSubDeptHead = await User.findOne({
        department: userData.department,
        subdepartment: userData.subdepartment,
        isSubDeptHead: true,
        status: 'active',
        _id: { $ne: userData._id }
      });
      
      if (existingSubDeptHead) {
        return res.status(400).json({
          success: false,
          message: `Sub-department "${userData.subdepartment}" already has a head: ${existingSubDeptHead.name}`,
          existingHead: existingSubDeptHead
        });
      }
    }
    
    // Handle department head (HEAD sub-department)
    if (userData.subdepartment === 'HEAD') {
      const existingDeptHead = await User.findOne({
        department: userData.department,
        subdepartment: 'HEAD',
        role: 'head',
        status: 'active',
        _id: { $ne: userData._id }
      });
      
      if (existingDeptHead) {
        return res.status(400).json({
          success: false,
          message: `Department "${userData.department}" already has a head: ${existingDeptHead.name}`,
          existingHead: existingDeptHead
        });
      }
    }
    
    // Create notification settings if not provided
    if (!userData.notificationSettings) {
      userData.notificationSettings = {
        emailNotifications: true,
        pushNotifications: true,
        desktopNotifications: true
      };
    }
    
    const user = await User.create(userData);
    
    console.log(`✅ User created: ${user.name} (${user.email})`);
    
    // Create welcome notification
    await createNotification({
      userId: user._id,
      userEmail: user.email,
      type: 'system_alert',
      title: 'Welcome to INSA Workflow System',
      message: `Welcome ${user.name}! Your account has been created with role: ${user.role}`,
      priority: 'medium',
      actionable: false
    });
    
    res.json({
      success: true,
      message: 'User created successfully',
      data: {
        _id: user._id,
        name: user.name,
        email: user.email,
        employeeId: user.employeeId,
        department: user.department,
        subdepartment: user.subdepartment,
        role: user.role,
        status: user.status,
        isSubDeptHead: user.isSubDeptHead,
        phone: user.phone,
        createdAt: user.createdAt
      }
    });
  } catch (error) {
    console.error('❌ Error creating user:', error);
    res.status(500).json({ 
      success: false, 
      message: error.message || 'Failed to create user' 
    });
  }
});

// Update user (ENHANCED for frontend compatibility)
app.put('/api/users/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const userData = req.body;
    
    console.log('📝 Updating user:', id);
    
    // Find existing user
    const existingUser = await User.findById(id);
    if (!existingUser) {
      return res.status(404).json({ 
        success: false, 
        message: 'User not found' 
      });
    }
    
    // Check for email/ID conflicts (excluding current user)
    if (userData.email !== existingUser.email) {
      const emailExists = await User.findOne({ 
        email: userData.email,
        _id: { $ne: id }
      });
      if (emailExists) {
        return res.status(400).json({
          success: false,
          message: 'Another user already has this email'
        });
      }
    }
    
    if (userData.employeeId !== existingUser.employeeId) {
      const idExists = await User.findOne({ 
        employeeId: userData.employeeId,
        _id: { $ne: id }
      });
      if (idExists) {
        return res.status(400).json({
          success: false,
          message: 'Another user already has this employee ID'
        });
      }
    }
    
    // Handle HEAD sub-department - user must have 'head' role
    if (userData.subdepartment === 'HEAD' && userData.role !== 'head') {
      return res.status(400).json({
        success: false,
        message: 'Users in HEAD sub-department must have "Head" role'
      });
    }
    
    // Handle sub-department head validation
    if (userData.isSubDeptHead && userData.subdepartment && userData.subdepartment !== 'HEAD') {
      if (!['supervisor', 'head', 'admin'].includes(userData.role)) {
        return res.status(400).json({
          success: false,
          message: 'Only Supervisor, Head, or Admin can be Sub-department Head'
        });
      }
      
      // Check if sub-department already has a head (excluding current user)
      const existingSubDeptHead = await User.findOne({
        department: userData.department,
        subdepartment: userData.subdepartment,
        isSubDeptHead: true,
        status: 'active',
        _id: { $ne: id }
      });
      
      if (existingSubDeptHead) {
        return res.status(400).json({
          success: false,
          message: `Sub-department "${userData.subdepartment}" already has a head: ${existingSubDeptHead.name}`,
          existingHead: existingSubDeptHead
        });
      }
    }
    
    // Handle department head (HEAD sub-department)
    if (userData.subdepartment === 'HEAD') {
      const existingDeptHead = await User.findOne({
        department: userData.department,
        subdepartment: 'HEAD',
        role: 'head',
        status: 'active',
        _id: { $ne: id }
      });
      
      if (existingDeptHead) {
        return res.status(400).json({
          success: false,
          message: `Department "${userData.department}" already has a head: ${existingDeptHead.name}`,
          existingHead: existingDeptHead
        });
      }
    }
    
    // Update user
    const updatedUser = await User.findByIdAndUpdate(
      id,
      { 
        ...userData,
        division: userData.department, // Keep division in sync with department
        updatedAt: new Date() 
      },
      { new: true }
    ).select('-password');
    
    console.log(`✅ User updated: ${updatedUser.name}`);
    
    // Create notification about profile update
    await createNotification({
      userId: updatedUser._id,
      userEmail: updatedUser.email,
      type: 'system_alert',
      title: 'Profile Updated',
      message: `Your profile has been updated. Role: ${updatedUser.role}, Status: ${updatedUser.status}`,
      priority: 'low',
      actionable: false
    });
    
    res.json({
      success: true,
      message: 'User updated successfully',
      data: updatedUser
    });
  } catch (error) {
    console.error('❌ Error updating user:', error);
    res.status(500).json({ 
      success: false, 
      message: error.message || 'Failed to update user' 
    });
  }
});

// Delete user (updated with better validation)
app.delete('/api/users/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    const userToDelete = await User.findById(id);
    if (!userToDelete) {
      return res.status(404).json({ 
        success: false, 
        message: 'User not found' 
      });
    }
    
    // Check if user has active requests
    const activeRequests = await Request.countDocuments({
      $or: [
        { requesterId: id, status: { $nin: ['completed', 'rejected', 'cancelled'] } },
        { 'approvalHistory.decidedBy.id': String(id) }
      ]
    });
    
    if (activeRequests > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete user with ${activeRequests} active requests or approvals. Please reassign requests first.`
      });
    }
    
    // Delete user
    await User.findByIdAndDelete(id);
    
    // Clean up notifications for this user
    await Notification.deleteMany({ userId: id });
    
    console.log(`🗑️ User deleted: ${userToDelete.name} (${userToDelete.email})`);
    
    res.json({
      success: true,
      message: 'User deleted successfully'
    });
  } catch (error) {
    console.error('❌ Error deleting user:', error);
    res.status(500).json({ 
      success: false, 
      message: error.message || 'Failed to delete user' 
    });
  }
});

// Get user by email
app.get('/api/users/:email', async (req, res) => {
  try {
    const { email } = req.params;
    const user = await User.findOne({ email: email }).select('-password');
    
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    
    // Get unread notification count
    const unreadCount = await Notification.countDocuments({ 
      userId: user._id, 
      status: 'unread' 
    });
    
    res.json({
      success: true,
      data: {
        ...user.toObject(),
        unreadNotificationCount: unreadCount
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Get users by role
app.get('/api/users/role/:role', async (req, res) => {
  try {
    const { role } = req.params;
    const users = await User.find({ role: role }).select('-password');
    
    res.json({
      success: true,
      data: users
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Get users by department
app.get('/api/users/department/:department', async (req, res) => {
  try {
    const { department } = req.params;
    const users = await User.find({ department: department }).select('-password');
    
    // Get department head
    const deptHead = await User.findOne({
      department: department,
      subdepartment: 'HEAD',
      role: 'head',
      status: 'active'
    }).select('-password');
    
    // Get sub-department heads
    const subDeptHeads = await User.find({
      department: department,
      isSubDeptHead: true,
      status: 'active',
      subdepartment: { $ne: 'HEAD' }
    }).select('-password');
    
    // Get users by subdepartment
    const usersBySubdept = {};
    const subdepts = [...new Set(users.map(u => u.subdepartment).filter(s => s))];
    
    for (const subdept of subdepts) {
      usersBySubdept[subdept] = users.filter(u => u.subdepartment === subdept);
    }
    
    res.json({
      success: true,
      data: users,
      deptHead: deptHead,
      subDeptHeads: subDeptHeads,
      usersBySubdept: usersBySubdept,
      stats: {
        total: users.length,
        active: users.filter(u => u.status === 'active').length,
        inactive: users.filter(u => u.status === 'inactive').length,
        pending: users.filter(u => u.status === 'pending').length,
        onLeave: users.filter(u => u.status === 'on-leave').length
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Get department heads
app.get('/api/users/department-heads', async (req, res) => {
  try {
    const deptHeads = await User.find({
      subdepartment: 'HEAD',
      role: 'head',
      status: 'active'
    }).select('-password');
    
    res.json({
      success: true,
      data: deptHeads
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Get users by role and department
app.post('/api/users/filter', async (req, res) => {
  try {
    const { department, role, subdepartment, status } = req.body;
    
    let query = {};
    if (department) query.department = department;
    if (role) query.role = role;
    if (subdepartment) query.subdepartment = subdepartment;
    if (status) query.status = status;
    
    const users = await User.find(query).select('-password');
    
    res.json({
      success: true,
      data: users,
      count: users.length
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Bulk update users
app.post('/api/users/bulk-update', async (req, res) => {
  try {
    const { userIds, updates } = req.body;
    
    if (!userIds || !Array.isArray(userIds) || userIds.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'User IDs are required'
      });
    }
    
    const result = await User.updateMany(
      { _id: { $in: userIds } },
      { ...updates, updatedAt: new Date() },
      { multi: true }
    );
    
    res.json({
      success: true,
      message: `Updated ${result.modifiedCount} users`,
      modifiedCount: result.modifiedCount
    });
  } catch (error) {
    console.error('❌ Error in bulk update:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// Search users with advanced filters
app.get('/api/users/search/advanced', async (req, res) => {
  try {
    const { 
      query, 
      department, 
      role, 
      status, 
      hasSubdeptHead 
    } = req.query;
    
    let searchQuery = {};
    
    // Text search
    if (query) {
      searchQuery.$or = [
        { name: { $regex: query, $options: 'i' } },
        { email: { $regex: query, $options: 'i' } },
        { employeeId: { $regex: query, $options: 'i' } },
        { department: { $regex: query, $options: 'i' } },
        { subdepartment: { $regex: query, $options: 'i' } }
      ];
    }
    
    // Department filter
    if (department && department !== 'all') {
      searchQuery.department = department;
    }
    
    // Role filter
    if (role && role !== 'all') {
      searchQuery.role = role;
    }
    
    // Status filter
    if (status && status !== 'all') {
      searchQuery.status = status;
    }
    
    // Sub-department head filter
    if (hasSubdeptHead === 'true') {
      searchQuery.isSubDeptHead = true;
    } else if (hasSubdeptHead === 'false') {
      searchQuery.isSubDeptHead = false;
    }
    
    const users = await User.find(searchQuery)
      .select('-password')
      .sort({ createdAt: -1 })
      .limit(100);
    
    res.json({
      success: true,
      data: users,
      count: users.length
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Get user statistics
app.get('/api/users/stats/overview', async (req, res) => {
  try {
    const totalUsers = await User.countDocuments();
    const activeUsers = await User.countDocuments({ status: 'active' });
    const inactiveUsers = await User.countDocuments({ status: 'inactive' });
    const pendingUsers = await User.countDocuments({ status: 'pending' });
    const onLeaveUsers = await User.countDocuments({ status: 'on-leave' });
    
    // Role distribution
    const roleCounts = await User.aggregate([
      { $group: { _id: '$role', count: { $sum: 1 } } }
    ]);
    
    // Department distribution
    const deptCounts = await User.aggregate([
      { $group: { _id: '$department', count: { $sum: 1 } } }
    ]);
    
    // Sub-department heads count
    const subDeptHeadsCount = await User.countDocuments({ 
      isSubDeptHead: true,
      status: 'active'
    });
    
    // Department heads count
    const deptHeadsCount = await User.countDocuments({
      subdepartment: 'HEAD',
      role: 'head',
      status: 'active'
    });
    
    res.json({
      success: true,
      data: {
        totalUsers,
        activeUsers,
        inactiveUsers,
        pendingUsers,
        onLeaveUsers,
        roleDistribution: roleCounts,
        departmentDistribution: deptCounts,
        subDeptHeadsCount,
        deptHeadsCount,
        statsByStatus: {
          active: activeUsers,
          inactive: inactiveUsers,
          pending: pendingUsers,
          onLeave: onLeaveUsers
        }
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Get user by ID (for editing)
app.get('/api/users/id/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const user = await User.findById(id).select('-password');
    
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    
    // Get unread notification count
    const unreadCount = await Notification.countDocuments({ 
      userId: user._id, 
      status: 'unread' 
    });
    
    res.json({
      success: true,
      data: {
        ...user.toObject(),
        unreadNotificationCount: unreadCount
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Check if department/sub-department already has a head
app.get('/api/users/check-head/:department/:subdepartment', async (req, res) => {
  try {
    const { department, subdepartment } = req.params;
    
    let query;
    
    if (subdepartment === 'HEAD') {
      // Check for department head
      query = {
        department: department,
        subdepartment: 'HEAD',
        role: 'head',
        status: 'active'
      };
    } else {
      // Check for sub-department head
      query = {
        department: department,
        subdepartment: subdepartment,
        isSubDeptHead: true,
        status: 'active'
      };
    }
    
    const existingHead = await User.findOne(query).select('name email role employeeId');
    
    res.json({
      success: true,
      hasHead: !!existingHead,
      existingHead: existingHead
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Get all sub-department heads for a department
app.get('/api/users/subdept-heads/:department', async (req, res) => {
  try {
    const { department } = req.params;
    
    const subDeptHeads = await User.find({
      department: department,
      isSubDeptHead: true,
      status: 'active',
      subdepartment: { $ne: 'HEAD' }
    }).select('-password');
    
    res.json({
      success: true,
      data: subDeptHeads
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Login endpoint
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    
    if (!user) return res.json({ success: false, message: 'User not found' });
    if (user.password !== password) return res.json({ success: false, message: 'Wrong password' });
    
    // Get unread notification count
    const unreadCount = await Notification.countDocuments({ 
      userId: user._id, 
      status: 'unread' 
    });
    
    res.json({
      success: true,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        employeeId: user.employeeId,
        role: user.role,
        division: user.division,
        department: user.department,
        subdepartment: user.subdepartment,
        isSubDeptHead: user.isSubDeptHead,
        phone: user.phone,
        status: user.status,
        unreadNotificationCount: unreadCount
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ============ REQUEST MANAGEMENT ENDPOINTS ============

// Submit new request
app.post('/api/requests', async (req, res) => {
  try {
    const { formId, formName, formType, formData, priority, user } = req.body;
    
    console.log('📥 Form submission from:', user.email, 'in', user.division, '-', user.name);
    
    const requester = await User.findOne({ email: user.email });
    if (!requester) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    
    const request = await Request.create({
      formId,
      formName,
      formType,
      formData,
      priority: priority || 'medium',
      requesterId: requester._id,
      requesterName: requester.name,
      requesterEmail: requester.email,
      requesterDivision: requester.division,
      requesterDepartment: requester.department,
      currentDivision: requester.division,
      
      status: 'pending',
      dashboardCategory: 'pending',
      
      visibleToRequester: true,
      visibleToApprover: true,
      
      approvalHistory: [{
        division: requester.division,
        action: 'submitted',
        comment: 'Request submitted',
        decidedBy: {
          id: String(requester._id),
          name: requester.name,
          role: requester.role,
          division: requester.division
        },
        timestamp: new Date()
      }]
    });
    
    console.log(`✅ Request created for ${requester.name}`);
    
    // Notify requester
    await createNotification({
      userId: requester._id,
      userEmail: requester.email,
      type: 'request_submitted',
      title: 'Request Submitted Successfully',
      message: `Your request "${request.formName}" has been submitted successfully.`,
      requestId: request._id,
      requestName: request.formName,
      priority: request.priority === 'urgent' || request.priority === 'high' ? 'high' : 'medium',
      actionable: true,
      actionLink: `/requests/${request._id}`
    });
    
    // Notify approver in same division
    const divisionApprover = await User.findOne({ 
      division: requester.division, 
      role: 'approver' 
    });
    
    if (divisionApprover) {
      await notifyApproverOnNewRequest(request, divisionApprover.email);
    }
    
    res.json({ 
      success: true, 
      message: 'Request submitted successfully!',
      data: request 
    });
    
  } catch (error) {
    console.error('❌ Error creating request:', error.message);
    res.status(500).json({ success: false, message: error.message });
  }
});

// Get requests for user dashboard
app.post('/api/requests/my-queue', async (req, res) => {
  try {
    const { userId, userRole, userDivision, userEmail, tab = 'dashboard' } = req.body;
    
    console.log(`📋 ${userRole} ${userEmail} loading ${tab}...`);
    
    let query = {};
    
    if (userRole === 'requester') {
      const user = await User.findOne({ email: userEmail });
      if (!user) {
        return res.json({ success: false, message: 'User not found', data: [] });
      }
      
      query.requesterId = user._id;
      query.visibleToRequester = true;
      
      // Filter by tab
      if (tab === 'pending') {
        query.status = 'pending';
      } else if (tab === 'in-review') {
        query.status = { $regex: `^under-` };
      } else if (tab === 'forwarded') {
        query.status = { $regex: '^forwarded-' };
      } else if (tab === 'completed') {
        query.status = 'completed';
      } else if (tab === 'rejected') {
        query.status = 'rejected';
      } else if (tab === 'returned') {
        query.status = 'returned';
      }
      
    } else if (userRole === 'approver') {
      if (tab === 'pending-approval' || tab === 'dashboard') {
        query = {
          $or: [
            {
              requesterDivision: userDivision,
              $or: [
                { status: 'pending' },
                { status: { $regex: `^under-${userDivision.toLowerCase()}-review$` } }
              ]
            },
            {
              currentDivision: userDivision,
              status: `forwarded-to-${userDivision.toLowerCase()}`,
              visibleToApprover: true
            }
          ]
        };
      }
    }
    
    const requests = await Request.find(query)
      .sort({ createdAt: -1, priority: -1 })
      .limit(100);
    
    res.json({
      success: true,
      data: requests,
      count: requests.length
    });
    
  } catch (error) {
    console.error('❌ Error fetching queue:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// Get all requests for a requester
app.get('/api/requests/requester/:email', async (req, res) => {
  try {
    const { email } = req.params;
    
    const user = await User.findOne({ email: email });
    if (!user) {
      return res.json({ success: false, message: 'User not found', data: [] });
    }
    
    const requests = await Request.find({ 
      requesterId: user._id,
      visibleToRequester: true 
    })
    .sort({ createdAt: -1 })
    .limit(200);
    
    // Categorize requests
    const categorized = {
      pending: requests.filter(r => r.status === 'pending'),
      inReview: requests.filter(r => r.status.includes('under-')),
      forwarded: requests.filter(r => r.status.includes('forwarded-')),
      completed: requests.filter(r => r.status === 'completed'),
      rejected: requests.filter(r => r.status === 'rejected'),
      returned: requests.filter(r => r.status === 'returned'),
      all: requests
    };
    
    res.json({
      success: true,
      data: requests,
      categorized: categorized,
      count: requests.length,
      stats: {
        pending: categorized.pending.length,
        inReview: categorized.inReview.length,
        forwarded: categorized.forwarded.length,
        completed: categorized.completed.length,
        rejected: categorized.rejected.length,
        returned: categorized.returned.length,
        total: requests.length
      }
    });
  } catch (error) {
    console.error('❌ Error fetching requester requests:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// Get single request
app.get('/api/requests/:id', async (req, res) => {
  try {
    const request = await Request.findById(req.params.id);
    if (!request) {
      return res.status(404).json({ success: false, message: 'Request not found' });
    }
    res.json({ success: true, data: request });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Get all requests (admin)
app.get('/api/requests', async (req, res) => {
  try {
    const { status, requesterId, division } = req.query;
    let query = {};
    
    if (status && status !== 'all') query.status = status;
    if (requesterId) query.requesterId = requesterId;
    if (division) query.requesterDivision = division;
    
    const requests = await Request.find(query).sort({ createdAt: -1 });
    res.json({ success: true, data: requests, count: requests.length });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Activate request for approver
app.post('/api/requests/:id/activate', async (req, res) => {
  try {
    const { id } = req.params;
    const { approver } = req.body;
    
    const request = await Request.findById(id);
    if (!request) {
      return res.status(404).json({ success: false, message: 'Request not found' });
    }
    
    const canActivate = 
      request.requesterDivision === approver.division ||
      (request.currentDivision === approver.division && request.status === `forwarded-to-${approver.division.toLowerCase()}`);
    
    if (!canActivate) {
      return res.status(403).json({ 
        success: false, 
        message: `Cannot activate request. This request is from ${request.requesterDivision} division, currently in ${request.currentDivision}, but you are ${approver.division} approver.` 
      });
    }
    
    const reviewStatus = `under-${approver.division.toLowerCase()}-review`;
    
    const approvalEntry = {
      division: approver.division,
      action: 'activated',
      comment: 'Request activated for division review',
      decidedBy: {
        id: String(approver.id || 'unknown'),
        name: approver.name,
        role: approver.role,
        division: approver.division
      },
      timestamp: new Date()
    };
    
    // Notify requester
    await notifyRequesterOnStatusChange(request, 'activated', approver);
    
    // Update request
    request.status = reviewStatus;
    request.currentDivision = approver.division;
    request.visibleToApprover = true;
    request.dashboardCategory = 'in-review';
    request.approvalHistory.push(approvalEntry);
    request.updatedAt = new Date();
    
    await request.save({ validateBeforeSave: false });
    
    res.json({
      success: true,
      message: `Request activated for ${approver.division} review`,
      data: request
    });
    
  } catch (error) {
    console.error('❌ Error activating request:', error.message);
    res.status(500).json({ 
      success: false, 
      message: `Activation failed: ${error.message}`
    });
  }
});

// Request decision endpoint
app.post('/api/requests/:id/decide', async (req, res) => {
  try {
    const { id } = req.params;
    const { action, comment, decidedBy, targetDivision } = req.body;
    
    const request = await Request.findById(id);
    if (!request) {
      return res.status(404).json({ success: false, message: 'Request not found' });
    }
    
    const approvalData = {
      division: decidedBy.division,
      action: action,
      comment: comment || '',
      decidedBy: {
        id: String(decidedBy.id),
        name: decidedBy.name,
        role: decidedBy.role,
        division: decidedBy.division
      },
      targetDivision: targetDivision || null,
      timestamp: new Date()
    };
    
    request.approvalHistory.push(approvalData);
    
    if (action === 'reject' || action === 'cancel') {
      const status = action === 'cancel' ? 'cancelled' : 'rejected';
      request.status = status;
      request.currentDivision = null;
      request.forwardedToDivision = null;
      request.assignedToDivision = null;
      request.visibleToApprover = false;
      request.dashboardCategory = status;
      
      await notifyRequesterOnStatusChange(request, 'rejected', decidedBy);
      
    } else if (action === 'return') {
      request.status = 'returned';
      request.currentDivision = request.requesterDivision;
      request.forwardedToDivision = null;
      request.assignedToDivision = null;
      request.visibleToApprover = false;
      request.dashboardCategory = 'returned';
      
      await notifyRequesterOnStatusChange(request, 'returned', decidedBy);
      
    } else if (action === 'forward') {
      if (targetDivision) {
        const forwardStatus = `forwarded-to-${targetDivision.toLowerCase()}`;
        
        request.status = forwardStatus;
        request.currentDivision = targetDivision;
        request.forwardedToDivision = targetDivision;
        request.assignedToDivision = targetDivision;
        request.visibleToApprover = true;
        request.dashboardCategory = 'forwarded';
        
        await notifyRequesterOnStatusChange(request, 'forwarded', decidedBy);
        await notifyTargetDivisionOnForward(request, targetDivision, decidedBy);
        
      } else {
        return res.json({ 
          success: false, 
          message: 'Target division required for forwarding' 
        });
      }
    } else if (action === 'complete' || action === 'approve') {
      request.status = 'completed';
      request.currentDivision = null;
      request.forwardedToDivision = null;
      request.assignedToDivision = null;
      request.visibleToApprover = false;
      request.dashboardCategory = 'completed';
      
      await notifyRequesterOnStatusChange(request, 'completed', decidedBy);
    }
    
    request.updatedAt = new Date();
    await request.save({ validateBeforeSave: false });
    
    let message = '';
    if (action === 'reject') {
      message = `Request rejected successfully`;
    } else if (action === 'cancel') {
      message = `Request cancelled successfully`;
    } else if (action === 'return') {
      message = `Request returned to requester for modifications`;
    } else if (action === 'forward') {
      message = `Request forwarded to ${targetDivision} division`;
    } else if (action === 'complete') {
      message = `Request completed by ${decidedBy.division} division`;
    } else if (action === 'approve') {
      message = `Request approved by ${decidedBy.division} division`;
    }
    
    res.json({
      success: true,
      message: message,
      data: request
    });
    
  } catch (error) {
    console.error('Error deciding:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// Dashboard statistics
app.post('/api/stats/dashboard', async (req, res) => {
  try {
    const { userEmail } = req.body;
    
    const user = await User.findOne({ email: userEmail });
    if (!user) {
      return res.json({ success: false, message: 'User not found' });
    }
    
    const allRequests = await Request.find({ 
      requesterId: user._id,
      visibleToRequester: true 
    });
    
    const unreadNotificationCount = await Notification.countDocuments({ 
      userId: user._id, 
      status: 'unread' 
    });
    
    const stats = {
      total: allRequests.length,
      pending: allRequests.filter(r => r.status === 'pending').length,
      inReview: allRequests.filter(r => r.status.includes('under-')).length,
      forwarded: allRequests.filter(r => r.status.includes('forwarded-')).length,
      completed: allRequests.filter(r => r.status === 'completed').length,
      rejected: allRequests.filter(r => r.status === 'rejected').length,
      returned: allRequests.filter(r => r.status === 'returned').length,
      recentCount: Math.min(10, allRequests.length),
      unreadNotifications: unreadNotificationCount
    };
    
    const recentRequests = await Request.find({ 
      requesterId: user._id,
      visibleToRequester: true 
    })
    .sort({ createdAt: -1 })
    .limit(10);
    
    res.json({
      success: true,
      data: {
        stats,
        recentRequests,
        user: {
          name: user.name,
          division: user.division,
          department: user.department,
          role: user.role
        }
      }
    });
    
  } catch (error) {
    console.error('Error fetching stats:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// ============ ADDITIONAL ENDPOINTS ============

// Get departments structure
app.get('/api/departments', (req, res) => {
  const departmentStructure = {
    'IAS': ['HEAD', 'CGD', 'AEAD', 'CACD', 'CAC', 'GPSEC'],
    'DG': ['HEAD', 'CAD', 'PLDC', 'BDPDC', 'OSC', 'OTSC', 'CEC'],
    'IWIS': ['HEAD', 'CDD', 'CIC'],
    'ISS': ['HEAD', 'CSD'],
    'DPIS': ['HEAD', 'PRD', 'NPD', 'IC', 'AS']
  };
  
  res.json({
    success: true,
    data: departmentStructure
  });
});

// Get available divisions
app.get('/api/divisions', async (req, res) => {
  try {
    const divisions = await User.distinct('division');
    res.json({
      success: true,
      data: divisions.filter(div => div) // Remove null/undefined
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Get approvers
app.get('/api/users/approvers', async (req, res) => {
  try {
    const approvers = await User.find({ role: 'approver' }).select('-password');
    res.json({ success: true, data: approvers });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Search users
app.get('/api/users/search/:query', async (req, res) => {
  try {
    const { query } = req.params;
    
    const users = await User.find({
      $or: [
        { name: { $regex: query, $options: 'i' } },
        { email: { $regex: query, $options: 'i' } },
        { employeeId: { $regex: query, $options: 'i' } },
        { department: { $regex: query, $options: 'i' } },
        { division: { $regex: query, $options: 'i' } }
      ]
    }).select('-password').limit(50);
    
    res.json({
      success: true,
      data: users
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ============ START SERVER ============
const PORT = 5001;
app.listen(PORT, () => {
  console.log(`\n🚀 Server running on http://localhost:${PORT}`);
  console.log(`\n🏢 UPDATED DEPARTMENT STRUCTURE:`);
  console.log('   • IAS: CGD, AEAD, CACD, CAC, GPSEC');
  console.log('   • DG: CAD, PLDC, BDPDC, OSC, OTSC, CEC');
  console.log('   • IWIS: CDD, CIC');
  console.log('   • ISS: CSD');
  console.log('   • DPIS: PRD, NPD, IC, AS');
  
  console.log(`\n🔔 NOTIFICATION SYSTEM:`);
  console.log('   • Real-time notifications for all status changes');
  console.log('   • Email notifications for request updates');
  
  console.log(`\n🔑 DEFAULT ADMIN CREDENTIALS:`);
  console.log('   • Email: admin@insa.gov.et');
  console.log('   • Password: Admin1234');
  console.log('   • Employee ID: AD001');
  
  console.log(`\n📊 ENHANCED USER MANAGEMENT:`);
  console.log('   • POST /api/users → Create new user with validation');
  console.log('   • GET /api/users → Get all users');
  console.log('   • PUT /api/users/:id → Update user');
  console.log('   • DELETE /api/users/:id → Delete user with validation');
  console.log('   • GET /api/users/department/:dept → Get users by department');
  console.log('   • GET /api/users/department-heads → Get all department heads');
  console.log('   • GET /api/users/stats/overview → User statistics');
  console.log('   • GET /api/users/check-head/:dept/:subdept → Check if head exists');
  
  console.log(`\n📝 REQUEST MANAGEMENT:`);
  console.log('   • POST /api/requests → Submit new request');
  console.log('   • GET /api/requests → Get all requests (admin)');
  console.log('   • POST /api/requests/my-queue → Get user requests');
});