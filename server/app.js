 

const express = require('express');
const cors = require('cors');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { Pool } = require('pg');
const nodemailer = require('nodemailer');
require('dotenv').config();
// const puppeteer = require('puppeteer');
// const htmlPdf = require('html-pdf-node');
const PDFDocument = require('pdfkit');
const cron = require('node-cron');
const moment = require('moment');
// const { pdf } = require('@react-pdf/renderer');

// const fs = require('fs');
// const path = require('path');
const app = express();
const port = process.env.PORT || 5006;

// CORS Configuration - Fixed to allow multiple origins
const allowedOrigins = [ 
  'http://localhost:3007','https://25770bzk-3007.inc1.devtunnels.ms',
  'http://localhost:3007','https://25770bzk-5006.inc1.devtunnels.ms',
  'http://localhost:3000',
  'http://localhost:3006', // Add any other ports you might use
  process.env.FRONTEND_URL // For production
].filter(Boolean); // Remove undefined values

app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
  credentials: true,
  optionsSuccessStatus: 200
}));

// Middleware
app.use(express.json());

// Database connection
const pool = new Pool({
  user: process.env.DB_USER || 'postgres',
  host: process.env.DB_HOST || 'localhost',
  database: process.env.DB_NAME || 'postgres',
  password: process.env.DB_PASSWORD || 'VMSserver@123#',
  port: process.env.DB_PORT || 5432,
});

// Email configuration
const transporter = nodemailer.createTransport({
    host: 'mail.ifit.co.in',
  port: 587,
  secure: false,
  auth: {
    user: 'manojbabu.varadharajan@ifit.co.in',
    pass: 'Manoj@65765'
  },
  tls: {
    rejectUnauthorized: false
  }
});

// JWT Secret
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';

// Middleware to verify JWT token
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'Invalid or expired token' });
    }
    req.user = user;
    next();
  });
};

// Role-based access control middleware
const requireRole = (roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Insufficient permissions' });
    }
    next();
  };
};

// Helper function to add record tracking
// const addRecordTracking = async (tableName, recordId, method, userId, userName, changedFields = {}) => {
//   const trackingEntry = {
//     id: Date.now(),
//     module: tableName,
//     method,
//     userId,
//     userName,
//     modifiedAt: new Date().toISOString(),
//     changedFields
//   };

//   const columnName = 'emp_rec_tracking';
  
//   await pool.query(
//     `UPDATE panel.${tableName} 
//      SET ${columnName} = ${columnName} || $1::jsonb 
//      WHERE ${tableName === 'employees' ? 'employee_id' : tableName === 'users' ? 'user_id' : tableName === 'projects' ? 'project_id' : tableName === 'timesheets' ? 'timesheet_id' : 'customer_id'} = $2`,
//     [JSON.stringify(trackingEntry), recordId]
//   );
// };

// Email notification helper
const sendEmail = async (to, subject, html) => {
  try {
    await transporter.sendMail({
      from: process.env.EMAIL_USER,
      to,
      subject,
      html
    });
  } catch (error) {
    console.error('Email sending failed:', error);
  }
};

// Auth Routes
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    const result = await pool.query(
      `SELECT u.*, e.emp_name, e.emp_cemail 
       FROM panel.users u
       JOIN panel.employees e ON u.emp_id = e.employee_id
       WHERE e.emp_cemail = $1`,
      [email]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const user = result.rows[0];
    const validPassword = await bcrypt.compare(password, user.password_hash);

    if (!validPassword) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Update last login
    await pool.query(
      'UPDATE panel.users SET last_login = CURRENT_TIMESTAMP WHERE user_id = $1',
      [user.user_id]
    );

    const token = jwt.sign(
      { 
        userId: user.user_id, 
        role: user.user_role, 
        name: user.emp_name,
        email: user.emp_cemail 
      },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({
      token,
      user: {
        id: user.user_id,
        name: user.emp_name,
        email: user.emp_cemail,
        role: user.user_role
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Customer Routes
app.get('/api/customers', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM panel.customers ORDER BY cdt DESC'
    );
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching customers:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.post('/api/customers', authenticateToken, requireRole(['Admin']), async (req, res) => {
  try {
    const { cust_name, cust_address } = req.body;

    const result = await pool.query(
      `INSERT INTO panel.customers (cust_name, cust_address, cdt_by, udt_by)
       VALUES ($1, $2, $3, $3) RETURNING *`,
      [cust_name, cust_address, req.user.userId]
    );

    await addRecordTracking('customers', result.rows[0].customer_id, 'create', req.user.userId, req.user.name);

    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error('Error creating customer:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Employee Routes
// app.get('/api/employees', authenticateToken, async (req, res) => {
//   try {
//     const result = await pool.query(
//       'SELECT * FROM panel.employees ORDER BY cdt DESC'
//     );
//     res.json(result.rows);
//   } catch (error) {
//     console.error('Error fetching employees:', error);
//     res.status(500).json({ error: 'Internal server error' });
//   }
// });

// app.post('/api/employees', authenticateToken, requireRole(['Admin']), async (req, res) => {
//   try {
//     const {
//       emp_name, emp_pemail, emp_dob, emp_address, emp_designation,
//       emp_exp, emp_bgp, per_hours, emp_category, emp_pmob, emp_cemail, emp_cmob
//     } = req.body;

//     // Check if employee count exceeds 200
//     const countResult = await pool.query('SELECT COUNT(*) FROM panel.employees');
//     if (parseInt(countResult.rows[0].count) >= 200) {
//       // Send email to admin
//       await sendEmail(
//         process.env.ADMIN_EMAIL,
//         'Employee Limit Exceeded',
//         `<p>Cannot create new employee. Employee count has reached the limit of 200.</p>`
//       );
//       return res.status(400).json({ error: 'Employee limit of 200 exceeded' });
//     }

//     const result = await pool.query(
//       `INSERT INTO panel.employees (
//         emp_name, emp_pemail, emp_dob, emp_address, emp_designation,
//         emp_exp, emp_bgp, per_hours, emp_category, emp_pmob, emp_cemail, emp_cmob,
//         cdt_by, udt_by
//       ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $13) RETURNING *`,
//       [
//         emp_name, emp_pemail, emp_dob, emp_address, emp_designation,
//         emp_exp, emp_bgp, per_hours, emp_category, emp_pmob, emp_cemail, emp_cmob,
//         req.user.userId
//       ]
//     );

//     await addRecordTracking('employees', result.rows[0].employee_id, 'create', req.user.userId, req.user.name);

//     res.status(201).json(result.rows[0]);
//   } catch (error) {
//     console.error('Error creating employee:', error);
//     res.status(500).json({ error: 'Internal server error' });
//   }
// });

// app.put('/api/employees/:id', authenticateToken, async (req, res) => {
//   try {
//     const { id } = req.params;
//     const updateFields = req.body;

//     // Check permissions
//     if (req.user.role === 'Employee') {
//       // Employees can only update their own record
//       const empCheck = await pool.query(
//         'SELECT e.employee_id FROM panel.employees e JOIN panel.users u ON e.employee_id = u.emp_id WHERE u.user_id = $1 AND e.employee_id = $2',
//         [req.user.userId, id]
//       );
      
//       if (empCheck.rows.length === 0) {
//         return res.status(403).json({ error: 'Cannot update other employee records' });
//       }
//     }

//     // Get current record for tracking changes
//     const currentResult = await pool.query('SELECT * FROM panel.employees WHERE employee_id = $1', [id]);
//     const currentRecord = currentResult.rows[0];

//     const setClause = Object.keys(updateFields)
//       .map((key, index) => `${key} = $${index + 2}`)
//       .join(', ');

//     const values = [id, ...Object.values(updateFields), req.user.userId];

//     const result = await pool.query(
//       `UPDATE panel.employees SET ${setClause}, udt_by = $${values.length} WHERE employee_id = $1 RETURNING *`,
//       values
//     );

//     // Track changes
//     const changedFields = {};
//     Object.keys(updateFields).forEach(key => {
//       if (currentRecord[key] !== updateFields[key]) {
//         changedFields[key] = [currentRecord[key], updateFields[key]];
//       }
//     });

//     await addRecordTracking('employees', id, 'update', req.user.userId, req.user.name, changedFields);

//     res.json(result.rows[0]);
//   } catch (error) {
//     console.error('Error updating employee:', error);
//     res.status(500).json({ error: 'Internal server error' });
//   }
// });

// Enhanced Employee Routes with all fields

app.get('/api/employees', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM panel.employees ORDER BY cdt DESC'
    );
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching employees:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.post('/api/employees', authenticateToken, requireRole(['Admin']), async (req, res) => { 
  try {
    const {
      // Existing fields
      emp_name, emp_pemail, emp_dob, emp_address, emp_designation,
      emp_exp, emp_bgp, per_hours, emp_category, emp_pmob, emp_cemail, emp_cmob,
      
      // New fields
      employeeId, name, dateOfBirth, bloodGroup, gender, maritalStatus, parentName,
      primaryPhone, primaryEmail, altPhone, altEmail, address, city, state, country,
      postalCode, designation, department, skills, joinDate, salary, bankAccount,
      ifscCode, unique_identification_number, ssn_no, emergencyName, emergencyRelation,
      emergencyPhone
    } = req.body;

    // Check if employee count exceeds 200
    const countResult = await pool.query('SELECT COUNT(*) FROM panel.employees');
    if (parseInt(countResult.rows[0].count) >= 200) {
      // Send email to admin
      await sendEmail(
        process.env.ADMIN_EMAIL,
        'Employee Limit Exceeded',
        `<p>Cannot create new employee. Employee count has reached the limit of 200.</p>`
      );
      return res.status(400).json({ error: 'Employee limit of 200 exceeded' });
    }
 

// const result = await pool.query(
//   `INSERT INTO panel.employees (
//     emp_name, emp_pemail, emp_dob, emp_address, emp_designation,
//     emp_exp, emp_bgp, per_hours, emp_category, emp_pmob, emp_cemail, emp_cmob,
//     employeeId, name, dateOfBirth, bloodGroup, gender, maritalStatus, parentName,
//     primaryPhone, primaryEmail, altPhone, altEmail, address, city, state, country,
//     postalCode, designation, department, skills, joinDate, salary, bankAccount,
//     ifscCode, unique_identification_number, ssn_no, emergencyName, emergencyRelation,
//     emergencyPhone, cdt_by, udt_by
//   ) VALUES (
//     $1, $2, $3, $4, $5, $6, $7, $8, $9, $10,
//     $11, $12, $13, $14, $15, $16, $17, $18, $19, $20,
//     $21, $22, $23, $24, $25, $26, $27, $28, $29, $30,
//     $31, $32, $33, $34, $35, $36, $37, $38, $39, $40,
//     $41, $42, $43
//   ) RETURNING *`,
//   [
//     emp_name, emp_pemail, emp_dob, emp_address, emp_designation,
//     emp_exp, emp_bgp, per_hours, emp_category, emp_pmob, emp_cemail, emp_cmob,
//     employeeId, name, dateOfBirth, bloodGroup, gender, maritalStatus, parentName,
//     primaryPhone, primaryEmail, altPhone, altEmail, address, city, state, country,
//     postalCode, designation, department, Array.isArray(skills) ? JSON.stringify(skills) : '[]',
//     joinDate, salary, bankAccount, ifscCode, unique_identification_number, ssn_no,
//     emergencyName, emergencyRelation, emergencyPhone, req.user.userId, req.user.userId
//   ]
// );
const result = await pool.query(
  `INSERT INTO panel.employees (
    emp_name, emp_pemail, emp_dob, emp_address, emp_designation,
    emp_exp, emp_bgp, per_hours, emp_category, emp_pmob, emp_cemail, emp_cmob,
    employeeid, name, dateofbirth, bloodgroup, gender, maritalstatus, parentname,
    primaryphone, primaryemail, altphone, altemail, address, city, state, country,
    postalcode, designation, department, skills, joindate, salary, bankaccount,
    ifsccode, unique_identification_number, ssn_no, emergencyname, emergencyrelation,
    emergencyphone, cdt_by, udt_by
  ) VALUES (
    $1,  $2,  $3,  $4,  $5, 
    $6,  $7,  $8,  $9,  $10, $11, $12,
    $13, $14, $15, $16, $17, $18, $19,
    $20, $21, $22, $23, $24, $25, $26, $27,
    $28, $29, $30, $31, $32, $33, $34,
    $35, $36, $37, $38, $39, $40, $41, $42
  ) RETURNING *`,
  [
    emp_name, emp_pemail, emp_dob, emp_address, emp_designation,
    emp_exp, emp_bgp, per_hours, emp_category, emp_pmob, emp_cemail, emp_cmob,
    employeeId, name, dateOfBirth, bloodGroup, gender, maritalStatus, parentName,
    primaryPhone, primaryEmail, altPhone, altEmail, address, city, state, country,
    postalCode, designation, department,
    Array.isArray(skills) ? JSON.stringify(skills) : '[]',
    joinDate, salary, bankAccount, ifscCode,
    unique_identification_number, ssn_no,
    emergencyName, emergencyRelation, emergencyPhone,
    req.user.userId,   
    req.user.userId   // udt_by
  ]
);


    await addRecordTracking('employees', result.rows[0].employee_id, 'create', req.user.userId, req.user.name);

    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error('Error creating employee:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.put('/api/employees/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const updateFields = req.body;

    // Check permissions
    if (req.user.role === 'Employee') {
      // Employees can only update their own record
      const empCheck = await pool.query(
        'SELECT e.employee_id FROM panel.employees e JOIN panel.users u ON e.employee_id = u.emp_id WHERE u.user_id = $1 AND e.employee_id = $2',
        [req.user.userId, id]
      );
      
      if (empCheck.rows.length === 0) {
        return res.status(403).json({ error: 'Cannot update other employee records' });
      }
    }

    // Get current record for tracking changes
    const currentResult = await pool.query('SELECT * FROM panel.employees WHERE employee_id = $1', [id]);
    const currentRecord = currentResult.rows[0];

    // Handle skills array conversion
    if (updateFields.skills && Array.isArray(updateFields.skills)) {
      updateFields.skills = JSON.stringify(updateFields.skills);
    }

    const setClause = Object.keys(updateFields)
      .map((key, index) => `${key} = ${index + 2}`)
      .join(', ');

    const values = [id, ...Object.values(updateFields), req.user.userId];

    const result = await pool.query(
      `UPDATE panel.employees SET ${setClause}, udt_by = ${values.length} WHERE employee_id = $1 RETURNING *`,
      values
    );

    // Track changes
    const changedFields = {};
    Object.keys(updateFields).forEach(key => {
      if (currentRecord[key] !== updateFields[key]) {
        changedFields[key] = [currentRecord[key], updateFields[key]];
      }
    });

    await addRecordTracking('employees', id, 'update', req.user.userId, req.user.name, changedFields);

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error updating employee:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Additional route to get employee by ID with full details
app.get('/api/employees/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query(
      'SELECT * FROM panel.employees WHERE employee_id = $1',
      [id]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Employee not found' });
    }

    // Parse skills JSON if it exists
    const employee = result.rows[0];
    if (employee.skills) {
      try {
        employee.skills = JSON.parse(employee.skills);
      } catch (e) {
        employee.skills = [];
      }
    }

    res.json(employee);
  } catch (error) {
    console.error('Error fetching employee:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Route to delete employee
app.delete('/api/employees/:id', authenticateToken, requireRole(['Admin']), async (req, res) => {
  try {
    const { id } = req.params;
    
    // Get employee details before deletion for tracking
    const employeeResult = await pool.query(
      'SELECT * FROM panel.employees WHERE employee_id = $1',
      [id]
    );
    
    if (employeeResult.rows.length === 0) {
      return res.status(404).json({ error: 'Employee not found' });
    }

    // Delete the employee
    await pool.query('DELETE FROM panel.employees WHERE employee_id = $1', [id]);
    
    // Track the deletion
    await addRecordTracking('employees', id, 'delete', req.user.userId, req.user.name, employeeResult.rows[0]);

    res.json({ message: 'Employee deleted successfully' });
  } catch (error) {
    console.error('Error deleting employee:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Route to get employees with pagination and filtering
app.get('/api/employees/search', authenticateToken, async (req, res) => {
  try {
    const { 
      page = 1, 
      limit = 10, 
      search = '', 
      department = '', 
      designation = '',
      sortBy = 'cdt',
      sortOrder = 'DESC'
    } = req.query;

    const offset = (page - 1) * limit;
    let whereClause = '1=1';
    const queryParams = [];
    let paramIndex = 1;

    // Add search filter
    if (search) {
      whereClause += ` AND (emp_name ILIKE ${paramIndex} OR name ILIKE ${paramIndex} OR emp_cemail ILIKE ${paramIndex} OR primaryEmail ILIKE ${paramIndex})`;
      queryParams.push(`%${search}%`);
      paramIndex++;
    }

    // Add department filter
    if (department) {
      whereClause += ` AND (emp_category = ${paramIndex} OR department = ${paramIndex})`;
      queryParams.push(department);
      paramIndex++;
    }

    // Add designation filter
    if (designation) {
      whereClause += ` AND (emp_designation = ${paramIndex} OR designation = ${paramIndex})`;
      queryParams.push(designation);
      paramIndex++;
    }

    // Get total count
    const countResult = await pool.query(
      `SELECT COUNT(*) FROM panel.employees WHERE ${whereClause}`,
      queryParams
    );
    const totalCount = parseInt(countResult.rows[0].count);

    // Get paginated results
    const result = await pool.query(
      `SELECT * FROM panel.employees WHERE ${whereClause} ORDER BY ${sortBy} ${sortOrder} LIMIT ${paramIndex} OFFSET ${paramIndex + 1}`,
      [...queryParams, limit, offset]
    );

    // Parse skills for each employee
    const employees = result.rows.map(emp => ({
      ...emp,
      skills: emp.skills ? (typeof emp.skills === 'string' ? JSON.parse(emp.skills) : emp.skills) : []
    }));

    res.json({
      employees,
      totalCount,
      totalPages: Math.ceil(totalCount / limit),
      currentPage: parseInt(page),
      hasNextPage: offset + limit < totalCount,
      hasPrevPage: page > 1
    });
  } catch (error) {
    console.error('Error searching employees:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});
// User Routes
app.get('/api/users', authenticateToken, requireRole(['Admin']), async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT u.*, e.emp_name, e.emp_cemail 
       FROM panel.users u
       JOIN panel.employees e ON u.emp_id = e.employee_id
       ORDER BY u.cdt DESC`
    );
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching users:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.post('/api/users', authenticateToken, requireRole(['Admin']), async (req, res) => {
  try {
    const { user_name, emp_id, user_role, password } = req.body;

    const hashedPassword = await bcrypt.hash(password, 10);

    const result = await pool.query(
      `INSERT INTO panel.users (user_name, emp_id, user_role, password_hash, cdt_by, udt_by)
       VALUES ($1, $2, $3, $4, $5, $5) RETURNING *`,
      [user_name, emp_id, user_role, hashedPassword, req.user.userId]
    );

    // Get employee email for welcome email
    const empResult = await pool.query('SELECT emp_cemail FROM panel.employees WHERE employee_id = $1', [emp_id]);
    
    if (empResult.rows.length > 0) {
      await sendEmail(
        empResult.rows[0].emp_cemail,
        'Welcome to Employee Management System',
        `<h2>Welcome ${user_name}!</h2>
         <p>Your account has been created successfully.</p>
         <p><strong>Role:</strong> ${user_role}</p>
         <p>Please log in with your email and the password provided by your administrator.</p>`
      );
    }

    await addRecordTracking('users', result.rows[0].user_id, 'create', req.user.userId, req.user.name);

    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error('Error creating user:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Project Routes
// app.get('/api/projects', authenticateToken, async (req, res) => {
//   try {
//     let query = `
//       SELECT p.*, c.cust_name, c.cust_code
//       FROM panel.projects p
//       LEFT JOIN panel.customers c ON p.customer_id = c.customer_id
//     `;

//     // Filter based on role
//     if (req.user.role === 'Employee') {
//       query += ` WHERE p.p_assigned_emp @> $1::jsonb`;
//       const result = await pool.query(query + ' ORDER BY p.cdt DESC', 
//         [JSON.stringify([{ employeeId: req.user.userId }])]
//       );
//       res.json(result.rows);
//     } else {
//       const result = await pool.query(query + ' ORDER BY p.cdt DESC');
//       res.json(result.rows);
//     }
//   } catch (error) {
//     console.error('Error fetching projects:', error);
//     res.status(500).json({ error: 'Internal server error' });
//   }
// });

// app.post('/api/projects', authenticateToken, requireRole(['Admin']), async (req, res) => {
//   try {
//     const {
//       job_name, customer_id, p_manager_id, p_assigned_emp,
//       p_total_cost, p_total_hours
//     } = req.body;

//     const per_hour_cost = p_total_hours > 0 ? p_total_cost / p_total_hours : 0;

//     const result = await pool.query(
//       `INSERT INTO panel.projects (
//         job_name, customer_id, p_manager_id, p_assigned_emp,
//         p_total_cost, p_total_hours, per_hour_cost, cdt_by, udt_by
//       ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $8) RETURNING *`,
//       [
//         job_name, customer_id, p_manager_id, JSON.stringify(p_assigned_emp),
//         p_total_cost, p_total_hours, per_hour_cost, req.user.userId
//       ]
//     );

//     // Send notifications to assigned employees
//     for (const emp of p_assigned_emp) {
//       const empResult = await pool.query('SELECT emp_cemail FROM panel.employees WHERE employee_id = $1', [emp.employeeId]);
//       if (empResult.rows.length > 0) {
//         await sendEmail(
//           empResult.rows[0].emp_cemail,
//           'New Project Assignment',
//           `<h3>You have been assigned to a new project!</h3>
//            <p><strong>Project:</strong> ${job_name}</p>
//            <p><strong>Hours Allocated:</strong> ${emp.hours}</p>
//            <p>Please log in to view project details.</p>`
//         );
//       }
//     }

//     await addRecordTracking('projects', result.rows[0].project_id, 'create', req.user.userId, req.user.name);

//     res.status(201).json(result.rows[0]);
//   } catch (error) {
//     console.error('Error creating project:', error);
//     res.status(500).json({ error: 'Internal server error' });
//   }
// });

 

// Helper function to generate project code
// const generateProjectCode = async (customerId) => {
//   try {
//     // Get customer code
//     const customerResult = await pool.query(
//       'SELECT cust_code FROM panel.customers WHERE customer_id = $1',
//       [customerId]
//     );
    
//     if (customerResult.rows.length === 0) {
//       throw new Error('Customer not found');
//     }
    
//     const custCode = customerResult.rows[0].cust_code;
    
//     // Get the count of projects for this customer
//     const countResult = await pool.query(
//       'SELECT COUNT(*) as count FROM panel.projects WHERE customer_id = $1',
//       [customerId]
//     );
    
//     const projectCount = parseInt(countResult.rows[0].count) + 1;
//     const projectSequence = projectCount.toString().padStart(4, '0');
    
//     // Generate version (A, B, C, etc.)
//     const version = String.fromCharCode(65); // Start with 'A'
    
//     const code = `${custCode}.${projectSequence}${version}`;
//     const timestamp = new Date().toISOString();
    
//     return {
//       code,
//       custCode,
//       projectSequence,
//       version,
//       createdAt: timestamp,
//       updatedAt: timestamp,
//       history: [{
//         code,
//         version,
//         timestamp,
//         action: 'created'
//       }]
//     };
//   } catch (error) {
//     console.error('Error generating project code:', error);
//     throw error;
//   }
// };

// // Helper function to update project code version
// const updateProjectCode = async (currentProCode, reason = 'updated') => {
//   try {
//     const currentVersion = currentProCode.version;
//     const nextVersionChar = String.fromCharCode(currentVersion.charCodeAt(0) + 1);
//     const newCode = `${currentProCode.custCode}.${currentProCode.projectSequence}${nextVersionChar}`;
//     const timestamp = new Date().toISOString();
    
//     const updatedProCode = {
//       ...currentProCode,
//       code: newCode,
//       version: nextVersionChar,
//       updatedAt: timestamp,
//       history: [
//         ...currentProCode.history,
//         {
//           code: newCode,
//           version: nextVersionChar,
//           timestamp,
//           action: reason
//         }
//       ]
//     };
    
//     return updatedProCode;
//   } catch (error) {
//     console.error('Error updating project code:', error);
//     throw error;
//   }
// };
// utils/projectCode.js
async function generateProjectCode(customer_id) {
  const customer = await pool.query(`SELECT cust_code FROM panel.customers WHERE customer_id = $1`, [customer_id]);
  const custCode = customer.rows[0]?.cust_code || '0000';

  const result = await pool.query(
    `SELECT COUNT(*) FROM panel.projects WHERE customer_id = $1`,
    [customer_id]
  );
  const projectCount = parseInt(result.rows[0].count, 10) + 1;
  const sequence = String(projectCount).padStart(4, '0');

  return {
    code: `${custCode}.${sequence}`,
    version: ''
  };
}

async function updateProjectCode(proCodeObj, type = 'updated') {
  const { code } = proCodeObj;

  // Check if a version already exists
  const match = code.match(/^(.+?)([A-Z]?)$/);
  const base = match[1];
  const currentVer = match[2] || '';

  let nextVer = '';
  if (type === 'updated') {
    if (!currentVer) nextVer = 'A';
    else nextVer = String.fromCharCode(currentVer.charCodeAt(0) + 1);
  }

  return {
    code: `${base}${nextVer}`,
    version: nextVer
  };
}


// Helper function to add record tracking
const addRecordTracking = async (tableName, recordId, method, userId, userName, changedFields = {}) => {
  try {
    const trackingEntry = {
      id: Date.now(),
      module: tableName,
      method,
      userId,
      userName,
      modifiedAt: new Date().toISOString(),
      changedFields
    };

    // Update the record with new tracking entry
    const result = await pool.query(
      `UPDATE panel.${tableName} 
       SET emp_rec_tracking = 
         CASE 
           WHEN emp_rec_tracking IS NULL THEN $1::jsonb
           ELSE emp_rec_tracking || $1::jsonb
         END
       WHERE ${tableName === 'projects' ? 'project_id' : 'id'} = $2`,
      [JSON.stringify([trackingEntry]), recordId]
    );

    return result;
  } catch (error) {
    console.error('Error adding record tracking:', error);
    throw error;
  }
};

// GET /api/projects - Fetch all projects
app.get('/api/projects', authenticateToken, async (req, res) => {
  try { 
        let query = `
        SELECT 
            p.*,
            c.cust_name,
            c.cust_code
        FROM panel.projects p
        LEFT JOIN panel.customers c ON p.customer_id = c.customer_id
        LEFT JOIN panel.users u ON p.p_manager_id = u.user_id  `;
 
    if (req.user.role === 'Employee') { 
      const empResult = await pool.query(
        'SELECT employee_id FROM panel.employees e JOIN panel.users u ON e.employee_id = u.emp_id WHERE u.user_id = $1',
        [req.user.userId]
      );
      
      if (empResult.rows.length > 0) {
        const employeeId = empResult.rows[0].employee_id;
        query += ` WHERE p.p_assigned_emp @> $1::jsonb`;
        const result = await pool.query(query + ' ORDER BY p.cdt DESC', 
          [JSON.stringify([{ employeeId: employeeId }])]
        );
        res.json(result.rows);
      } else {
        res.json([]);
      }
    } else {
      // Admin and Principal can see all projects
      const result = await pool.query(query + ' ORDER BY p.cdt DESC');
      res.json(result.rows);
    }
  } catch (error) {
    console.error('Error fetching projects:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/projects/:id - Fetch single project
app.get('/api/projects/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    
    const query = `
      SELECT 
        p.*,
        c.cust_name,
        c.cust_code,
        
      FROM panel.projects p
      LEFT JOIN panel.customers c ON p.customer_id = c.customer_id
      LEFT JOIN panel.users u ON p.p_manager_id = u.user_id
      WHERE p.project_id = $1
    `;
    
    const result = await pool.query(query, [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Project not found' });
    }
    
    // Check if employee can access this project
    if (req.user.role === 'Employee') {
      const empResult = await pool.query(
        'SELECT employee_id FROM panel.employees e JOIN panel.users u ON e.employee_id = u.emp_id WHERE u.user_id = $1',
        [req.user.userId]
      );
      
      if (empResult.rows.length > 0) {
        const employeeId = empResult.rows[0].employee_id;
        const assignedEmployees = result.rows[0].p_assigned_emp || [];
        const isAssigned = assignedEmployees.some(emp => emp.employeeId === employeeId);
        
        if (!isAssigned) {
          return res.status(403).json({ error: 'Access denied' });
        }
      }
    }
    
    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error fetching project:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/projects - Create new project
// app.post('/api/projects', authenticateToken, requireRole(['Admin']), async (req, res) => {
//   const client = await pool.connect();
  
//   try {
//     await client.query('BEGIN');
    
//     const {
//       job_name,
//       customer_id,
//       p_manager_id,
//       p_assigned_emp,
//       p_total_cost,
//       p_total_hours,
//       status = 'Open'
//     } = req.body;

//     // Validate required fields
//     if (!job_name || !customer_id) {
//       return res.status(400).json({ error: 'Job name and customer are required' });
//     }

//     // Generate project code
//     const proCode = await generateProjectCode(customer_id);
    
//     // Calculate per hour cost
//     const per_hour_cost = p_total_hours > 0 ? p_total_cost / p_total_hours : 0;

//     // Create project
//     const projectResult = await client.query(
//       `INSERT INTO panel.projects (
//         job_name, pro_code, customer_id, p_manager_id, p_assigned_emp,
//         p_total_cost, p_total_hours, per_hour_cost, status, cdt_by, udt_by
//       ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $10) RETURNING *`,
//       [
//         job_name,
//         JSON.stringify(proCode),
//         customer_id,
//         p_manager_id || null,
//         JSON.stringify(p_assigned_emp || []),
//         p_total_cost || 0,
//         p_total_hours || 0,
//         per_hour_cost,
//         status,
//         req.user.userId
//       ]
//     );

//     const newProject = projectResult.rows[0];

//     // Send notifications to assigned employees
    // if (p_assigned_emp && p_assigned_emp.length > 0) {
    //   for (const emp of p_assigned_emp) {
    //     try {
    //       const empResult = await client.query(
    //         'SELECT emp_cemail, emp_name FROM panel.employees WHERE employee_id = $1',
    //         [emp.employeeId]
    //       );
          
    //       if (empResult.rows.length > 0) {
    //         const employee = empResult.rows[0];
    //         await sendEmail(
    //           employee.emp_cemail,
    //           'New Project Assignment',
    //           `<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
    //             <h2 style="color: #2c3e50;">New Project Assignment</h2>
    //             <p>Hello ${employee.emp_name},</p>
    //             <p>You have been assigned to a new project:</p>
    //             <div style="background: #f8f9fa; padding: 20px; border-radius: 8px; margin: 20px 0;">
    //               <h3 style="color: #3498db; margin-top: 0;">Project Details</h3>
    //               <p><strong>Project:</strong> ${job_name}</p>
    //               <p><strong>Project Code:</strong> ${proCode.code}</p>
    //               <p><strong>Hours Allocated:</strong> ${emp.hours} hours</p>
    //               <p><strong>Rate:</strong> ${emp.perHourCharge}/hour</p>
    //               <p><strong>Total Amount:</strong> ${emp.empAmount}</p>
    //             </div>
    //             <p>Please log in to the system to view complete project details and start tracking your time.</p>
    //             <p>Best regards,<br>Project Management Team</p>
    //           </div>`
    //         );
    //       }
    //     } catch (emailError) {
    //       console.error('Error sending email to employee:', emailError);
    //       // Don't fail the project creation if email fails
    //     }
    //   }
    // }

//     // Add record tracking
//     await addRecordTracking('projects', newProject.project_id, 'create', req.user.userId, req.user.name);

//     await client.query('COMMIT');
    
//     // Fetch the complete project data
//     const completeProjectResult = await pool.query(`
//       SELECT 
//         p.*,
//         c.cust_name,
//         c.cust_code,
        
//       FROM panel.projects p
//       LEFT JOIN panel.customers c ON p.customer_id = c.customer_id
//       LEFT JOIN panel.users u ON p.p_manager_id = u.user_id
//       WHERE p.project_id = $1
//     `, [newProject.project_id]);

//     res.status(201).json(completeProjectResult.rows[0]);
//   } catch (error) {
//     await client.query('ROLLBACK');
//     console.error('Error creating project:', error);
//     res.status(500).json({ error: 'Internal server error' });
//   } finally {
//     client.release();
//   }
// });
app.post('/api/projects', authenticateToken, requireRole(['Admin']), async (req, res) => {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const {
      job_name,
      customer_id,
      p_manager_id,
      p_assigned_emp,
      p_total_cost,
      p_total_hours,
      status = 'Open'
    } = req.body;

    // Validate required fields
    if (!job_name || !customer_id) {
      return res.status(400).json({ error: 'Job name and customer are required' });
    }

    // 🔒 Check for duplicate project name (case-insensitive)
    const duplicateCheck = await client.query(
      `SELECT project_id FROM panel.projects WHERE LOWER(job_name) = LOWER($1)`,
      [job_name.trim()]
    );

    if (duplicateCheck.rows.length > 0) {
      return res.status(409).json({ error: 'A project with this name already exists.' });
    }

    // Proceed to generate project code and insert
    const proCode = await generateProjectCode(customer_id);
    const per_hour_cost = p_total_hours > 0 ? p_total_cost / p_total_hours : 0;

    const projectResult = await client.query(
      `INSERT INTO panel.projects (
        job_name, pro_code, customer_id, p_manager_id, p_assigned_emp,
        p_total_cost, p_total_hours, per_hour_cost, status, cdt_by, udt_by
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $10) RETURNING *`,
      [
        job_name.trim(),
        JSON.stringify(proCode),
        customer_id,
        p_manager_id || null,
        JSON.stringify(p_assigned_emp || []),
        p_total_cost || 0,
        p_total_hours || 0,
        per_hour_cost,
        status,
        req.user.userId
      ]
    );

    const newProject = projectResult.rows[0];

    // Email notifications and tracking...
     if (p_assigned_emp && p_assigned_emp.length > 0) {
      for (const emp of p_assigned_emp) {
        try {
          const empResult = await client.query(
            'SELECT emp_cemail, emp_name FROM panel.employees WHERE employee_id = $1',
            [emp.employeeId]
          );
          
          if (empResult.rows.length > 0) {
            const employee = empResult.rows[0];
            await sendEmail(
              employee.emp_cemail,
              'New Project Assignment',
              `<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                <h2 style="color: #2c3e50;">New Project Assignment</h2>
                <p>Hello ${employee.emp_name},</p>
                <p>You have been assigned to a new project:</p>
                <div style="background: #f8f9fa; padding: 20px; border-radius: 8px; margin: 20px 0;">
                  <h3 style="color: #3498db; margin-top: 0;">Project Details</h3>
                  <p><strong>Project:</strong> ${job_name}</p>
                  <p><strong>Project Code:</strong> ${proCode.code}</p>
                  <p><strong>Hours Allocated:</strong> ${emp.hours} hours</p>
                  <p><strong>Rate:</strong> ${emp.perHourCharge}/hour</p>
                  <p><strong>Total Amount:</strong> ${emp.empAmount}</p>
                </div>
                <p>Please log in to the system to view complete project details and start tracking your time.</p>
                <p>Best regards,<br>Project Management Team</p>
              </div>`
            );
          }
        } catch (emailError) {
          console.error('Error sending email to employee:', emailError);
          // Don't fail the project creation if email fails
        }
      }
    }

    await addRecordTracking('projects', newProject.project_id, 'create', req.user.userId, req.user.name);

    await client.query('COMMIT');

    const completeProjectResult = await pool.query(`
      SELECT 
        p.*, c.cust_name, c.cust_code
      FROM panel.projects p
      LEFT JOIN panel.customers c ON p.customer_id = c.customer_id
      LEFT JOIN panel.users u ON p.p_manager_id = u.user_id
      WHERE p.project_id = $1
    `, [newProject.project_id]);

    res.status(201).json(completeProjectResult.rows[0]);

  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error creating project:', error);
    res.status(500).json({ error: 'Internal server error' });
  } finally {
    client.release();
  }
});


// app.post('/api/projects', authenticateToken, requireRole(['Admin']), async (req, res) => {
//   const client = await pool.connect();

//   try {
//     await client.query('BEGIN');

//     const {
//       job_name,
//       customer_id,
//       p_manager_id,
//       p_assigned_emp,
//       p_total_cost,
//       p_total_hours,
//       status = 'Open'
//     } = req.body;

//     // Validate required fields
//     if (!job_name || !customer_id) {
//       return res.status(400).json({ error: 'Job name and customer are required' });
//     }

//     // 🔒 Check for duplicate project name (case-insensitive)
//     const duplicateCheck = await client.query(
//       `SELECT project_id FROM panel.projects WHERE LOWER(job_name) = LOWER($1)`,
//       [job_name.trim()]
//     );

//     if (duplicateCheck.rows.length > 0) {
//       return res.status(409).json({ error: 'A project with this name already exists.' });
//     }

//     // Proceed to generate project code and insert
//     const proCode = await generateProjectCode(customer_id);
//     const per_hour_cost = p_total_hours > 0 ? p_total_cost / p_total_hours : 0;

//     const projectResult = await client.query(
//       `INSERT INTO panel.projects (
//         job_name, pro_code, customer_id, p_manager_id, p_assigned_emp,
//         p_total_cost, p_total_hours, per_hour_cost, status, cdt_by, udt_by
//       ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $10) RETURNING *`,
//       [
//         job_name.trim(),
//         JSON.stringify(proCode),
//         customer_id,
//         p_manager_id || null,
//         JSON.stringify(p_assigned_emp || []),
//         p_total_cost || 0,
//         p_total_hours || 0,
//         per_hour_cost,
//         status,
//         req.user.userId
//       ]
//     );

//     const newProject = projectResult.rows[0];

//     // Email notifications and tracking...
//     // [Keep the rest of your existing code here as-is]

//     await addRecordTracking('projects', newProject.project_id, 'create', req.user.userId, req.user.name);

//     await client.query('COMMIT');

//     const completeProjectResult = await pool.query(`
//       SELECT 
//         p.*, c.cust_name, c.cust_code
//       FROM panel.projects p
//       LEFT JOIN panel.customers c ON p.customer_id = c.customer_id
//       LEFT JOIN panel.users u ON p.p_manager_id = u.user_id
//       WHERE p.project_id = $1
//     `, [newProject.project_id]);

//     res.status(201).json(completeProjectResult.rows[0]);

//   } catch (error) {
//     await client.query('ROLLBACK');
//     console.error('Error creating project:', error);
//     res.status(500).json({ error: 'Internal server error' });
//   } finally {
//     client.release();
//   }
// });


// PUT /api/projects/:id - Update project
app.put('/api/projects/:id', authenticateToken, requireRole(['Admin', 'Principal']), async (req, res) => {
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN'); 
    const { id } = req.params;
    const {
      job_name,
      customer_id, 
       p_manager_id,
      p_assigned_emp,
      p_total_cost,
      p_total_hours,
      status
    } = req.body;

    // Get current project data
    const currentResult = await client.query(
      'SELECT * FROM panel.projects WHERE project_id = $1',
      [id]
    );
    
    if (currentResult.rows.length === 0) {
      return res.status(404).json({ error: 'Project not found' });
    }
    const cleanManagerId = req.body.p_manager_id?.trim() || null;
    const currentProject = currentResult.rows[0];
    let updatedProCode = currentProject.pro_code;
    
    // Check if significant changes were made that require code version update
    const significantChanges = 
      currentProject.job_name !== job_name ||
      currentProject.customer_id !== customer_id ||
      JSON.stringify(currentProject.p_assigned_emp) !== JSON.stringify(p_assigned_emp) ||
      currentProject.p_total_cost !== p_total_cost ||
      currentProject.p_total_hours !== p_total_hours;
    
    if (significantChanges && updatedProCode) {
      updatedProCode = await updateProjectCode(updatedProCode, 'updated');
    }

    // Calculate per hour cost
    const per_hour_cost = p_total_hours > 0 ? p_total_cost / p_total_hours : 0;

    // Update project
    // const updateResult = await client.query(
    //   `UPDATE panel.projects SET
    //     job_name = $1,
    //     pro_code = $2,
    //     customer_id = $3,
    //     p_manager_id = $4,
    //     p_assigned_emp = $5,
    //     p_total_cost = $6,
    //     p_total_hours = $7,
    //     per_hour_cost = $8,
    //     status = $9,
    //     udt = CURRENT_TIMESTAMP,
    //     udt_by = $10
    //   WHERE project_id = $11
    //   RETURNING *`,
    //   [
    //     job_name,
    //     JSON.stringify(updatedProCode),
    //     customer_id,
    //     p_manager_id,
    //     JSON.stringify(p_assigned_emp || []),
    //     p_total_cost || 0,
    //     p_total_hours || 0,
    //     per_hour_cost,
    //     status,
    //     req.user.userId,
    //     id
    //   ]
    // );
    const updateResult = await client.query(
  `UPDATE panel.projects SET
    job_name = $1,
    pro_code = $2,
    customer_id = $3,
    p_manager_id = $4,
    p_assigned_emp = $5,
    p_total_cost = $6,
    p_total_hours = $7,
    per_hour_cost = $8,
    status = $9,
    udt = CURRENT_TIMESTAMP,
    udt_by = $10
  WHERE project_id = $11
  RETURNING *`,
  [
    job_name,
    JSON.stringify(updatedProCode),
    customer_id,
    p_manager_id && p_manager_id !== '' ? cleanManagerId : null,  
    JSON.stringify(p_assigned_emp || []),
    p_total_cost || 0,
    p_total_hours || 0,
    per_hour_cost,
    status,
    req.user.userId,
    id
  ]
);


    // Find newly assigned employees for notifications
    const currentAssigned = currentProject.p_assigned_emp || [];
    const newAssigned = p_assigned_emp || [];
    
    const newlyAssignedEmployees = newAssigned.filter(newEmp =>
      !currentAssigned.some(currentEmp => currentEmp.employeeId === newEmp.employeeId)
    );

    // Send notifications to newly assigned employees
    if (newlyAssignedEmployees.length > 0) {
      for (const emp of newlyAssignedEmployees) {
        try {
          const empResult = await client.query(
            'SELECT emp_cemail, emp_name FROM panel.employees WHERE employee_id = $1',
            [emp.employeeId]
          );
          
          if (empResult.rows.length > 0) {
            const employee = empResult.rows[0];
            await sendEmail(
              employee.emp_cemail,
              'Project Assignment Update',
              `<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                <h2 style="color: #2c3e50;">Project Assignment Update</h2>
                <p>Hello ${employee.emp_name},</p>
                <p>You have been assigned to an updated project:</p>
                <div style="background: #f8f9fa; padding: 20px; border-radius: 8px; margin: 20px 0;">
                  <h3 style="color: #3498db; margin-top: 0;">Project Details</h3>
                  <p><strong>Project:</strong> ${job_name}</p>
                  <p><strong>Project Code:</strong> ${updatedProCode.code}</p>
                  <p><strong>Hours Allocated:</strong> ${emp.hours} hours</p>
                  <p><strong>Rate:</strong> ${emp.perHourCharge}/hour</p>
                  <p><strong>Total Amount:</strong> ${emp.empAmount}</p>
                </div>
                <p>Please log in to the system to view the updated project details.</p>
                <p>Best regards,<br>Project Management Team</p>
              </div>`
            );
          }
        } catch (emailError) {
          console.error('Error sending email to employee:', emailError);
        }
      }
    }

    // Remove access for employees no longer assigned (if project completed)
    if (status === 'Completed') {
      const removedEmployees = currentAssigned.filter(currentEmp =>
        !newAssigned.some(newEmp => newEmp.employeeId === currentEmp.employeeId)
      );
      
      // Here you would implement logic to remove project access for employees
      // This could involve updating user permissions, timesheet access, etc.
    }

    // Track changes
    const changedFields = {};
    if (currentProject.job_name !== job_name) changedFields.job_name = [currentProject.job_name, job_name];
    if (currentProject.p_total_cost !== p_total_cost) changedFields.p_total_cost = [currentProject.p_total_cost, p_total_cost];
    if (currentProject.p_total_hours !== p_total_hours) changedFields.p_total_hours = [currentProject.p_total_hours, p_total_hours];
    if (currentProject.status !== status) changedFields.status = [currentProject.status, status];

    await addRecordTracking('projects', id, 'update', req.user.userId, req.user.name, changedFields);

    await client.query('COMMIT');
    
    // Fetch the complete updated project data
    const completeProjectResult = await pool.query(`
      SELECT 
        p.*,
        c.cust_name,
        c.cust_code, 
      FROM panel.projects p
      LEFT JOIN panel.customers c ON p.customer_id = c.customer_id
      LEFT JOIN panel.users u ON p.p_manager_id = u.user_id
      WHERE p.project_id = $1
    `, [id]);

    res.json(completeProjectResult.rows[0]);
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error updating project:', error);
    res.status(500).json({ error: 'Internal server error' });
  } finally {
    client.release();
  }
});

// DELETE /api/projects/:id - Delete project
app.delete('/api/projects/:id', authenticateToken, requireRole(['Admin']), async (req, res) => {
  try {
    const { id } = req.params;
    
    // Check if project exists
    const projectResult = await pool.query(
      'SELECT * FROM panel.projects WHERE project_id = $1',
      [id]
    );
    
    if (projectResult.rows.length === 0) {
      return res.status(404).json({ error: 'Project not found' });
    }
    
    const project = projectResult.rows[0];
    
    // Check if project has associated timesheets
    const timesheetResult = await pool.query(
      'SELECT COUNT(*) as count FROM panel.timesheets WHERE project_id = $1',
      [id]
    );
    
    if (parseInt(timesheetResult.rows[0].count) > 0) {
      return res.status(400).json({ 
        error: 'Cannot delete project with associated timesheets. Please archive instead.' 
      });
    }
    
    // Delete project
    await pool.query('DELETE FROM panel.projects WHERE project_id = $1', [id]);
    
    // Log deletion
    await addRecordTracking('projects', id, 'delete', req.user.userId, req.user.name, {
      deleted_project: project.job_name
    });
    
    res.json({ message: 'Project deleted successfully' });
  } catch (error) {
    console.error('Error deleting project:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/projects/:id/history - Get project code history
app.get('/api/projects/:id/history', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    
    const result = await pool.query(
      'SELECT pro_code, emp_rec_tracking FROM panel.projects WHERE project_id = $1',
      [id]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Project not found' });
    }
    
    const project = result.rows[0];
    const codeHistory = project.pro_code?.history || [];
    const recordTracking = project.emp_rec_tracking || [];
    
    res.json({
      codeHistory,
      recordTracking
    });
  } catch (error) {
    console.error('Error fetching project history:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});


// Timesheet Routes
app.get('/api/timesheets', authenticateToken, async (req, res) => {
  try {
    let query = `
      SELECT t.*, p.job_name, e.emp_name
      FROM panel.timesheets t
      LEFT JOIN panel.projects p ON t.project_id = p.project_id
      LEFT JOIN panel.employees e ON t.emp_id = e.employee_id
    `;

    if (req.user.role === 'Employee') {
      // Employees can only see their own timesheets for current week
      const empResult = await pool.query('SELECT employee_id FROM panel.employees e JOIN panel.users u ON e.employee_id = u.emp_id WHERE u.user_id = $1', [req.user.userId]);
      
      if (empResult.rows.length > 0) {
        query += ` WHERE t.emp_id = $1 AND t.t_week_start >= date_trunc('week', CURRENT_DATE)`;
        const result = await pool.query(query + ' ORDER BY t.t_date DESC', [empResult.rows[0].employee_id]);
        res.json(result.rows);
      } else {
        res.json([]);
      }
    } else {
      const result = await pool.query(query + ' ORDER BY t.t_date DESC');
      res.json(result.rows);
    }
  } catch (error) {
    console.error('Error fetching timesheets:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.post('/api/timesheets', authenticateToken, async (req, res) => {
  try {
    const { project_id, t_date, t_hour } = req.body;

    // Get employee ID for current user
    const empResult = await pool.query(
      'SELECT employee_id FROM panel.employees e JOIN panel.users u ON e.employee_id = u.emp_id WHERE u.user_id = $1',
      [req.user.userId]
    );

    if (empResult.rows.length === 0) {
      return res.status(400).json({ error: 'Employee not found' });
    }

    const emp_id = empResult.rows[0].employee_id;

    // Get project details
    const projectResult = await pool.query(
      'SELECT job_name, pro_code FROM panel.projects WHERE project_id = $1',
      [project_id]
    );

    const project = projectResult.rows[0];
    const t_week_start = new Date(t_date);
    t_week_start.setDate(t_week_start.getDate() - t_week_start.getDay());

    const result = await pool.query(
      `INSERT INTO panel.timesheets (
        project_id, project_name, project_code, emp_id, t_date, t_hour, t_week_start, cdt_by, udt_by
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $8) RETURNING *`,
      [
        project_id, project.job_name, project.pro_code?.code || '',
        emp_id, t_date, t_hour, t_week_start.toISOString().split('T')[0], req.user.userId
      ]
    );

    await addRecordTracking('timesheets', result.rows[0].timesheet_id, 'create', req.user.userId, req.user.name);

    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error('Error creating timesheet:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.put('/api/timesheets/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { status, t_hour } = req.body;

    // Check permissions
    if (req.user.role === 'Employee') {
      // Employees can only update their own timesheets for current week
      const empResult = await pool.query('SELECT employee_id FROM panel.employees e JOIN panel.users u ON e.employee_id = u.emp_id WHERE u.user_id = $1', [req.user.userId]);
      const timesheetCheck = await pool.query(
        'SELECT * FROM panel.timesheets WHERE timesheet_id = $1 AND emp_id = $2 AND t_week_start >= date_trunc(\'week\', CURRENT_DATE)',
        [id, empResult.rows[0]?.employee_id]
      );
      
      if (timesheetCheck.rows.length === 0) {
        return res.status(403).json({ error: 'Cannot update this timesheet' });
      }
    }

    const updateData = {};
    if (status !== undefined) updateData.status = status;
    if (t_hour !== undefined) updateData.t_hour = t_hour;

    const setClause = Object.keys(updateData)
      .map((key, index) => `${key} = $${index + 2}`)
      .join(', ');

    const values = [id, ...Object.values(updateData), req.user.userId];

    const result = await pool.query(
      `UPDATE panel.timesheets SET ${setClause}, udt_by = $${values.length} WHERE timesheet_id = $1 RETURNING *`,
      values
    );

    // Send notifications for status changes
    if (status === 'Submitted') {
      // Notify principal/manager
      const principalResult = await pool.query(
        `SELECT e.emp_cemail FROM panel.projects p 
         JOIN panel.users u ON p.p_manager_id = u.user_id 
         JOIN panel.employees e ON u.emp_id = e.employee_id 
         WHERE p.project_id = (SELECT project_id FROM panel.timesheets WHERE timesheet_id = $1)`,
        [id]
      );
      
      if (principalResult.rows.length > 0) {
        await sendEmail(
          principalResult.rows[0].emp_cemail,
          'Timesheet Submitted for Review',
          `<p>A timesheet has been submitted for your review.</p>
           <p>Please log in to approve or reject the timesheet.</p>`
        );
      }
    } else if (['Approved', 'Rejected'].includes(status)) {
      // Notify employee
      const empResult = await pool.query(
        `SELECT e.emp_cemail FROM panel.timesheets t 
         JOIN panel.employees e ON t.emp_id = e.employee_id 
         WHERE t.timesheet_id = $1`,
        [id]
      );
      
      if (empResult.rows.length > 0) {
        await sendEmail(
          empResult.rows[0].emp_cemail,
          `Timesheet ${status}`,
          `<p>Your timesheet has been ${status.toLowerCase()}.</p>`
        );
      }
    }

    await addRecordTracking('timesheets', id, 'update', req.user.userId, req.user.name, updateData);

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error updating timesheet:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Dashboard Routes
app.get('/api/dashboard', authenticateToken, async (req, res) => {
  try {
    const summaryResult = await pool.query('SELECT * FROM panel.dashboard_summary');
    const summary = summaryResult.rows[0];

    // Get top projects
    const topProjectsResult = await pool.query(
      `SELECT p.job_name, p.p_total_cost, p.p_total_hours, c.cust_name
       FROM panel.projects p
       LEFT JOIN panel.customers c ON p.customer_id = c.customer_id
       ORDER BY p.p_total_cost DESC
       LIMIT 5`
    );

    // Get recent activities
    const recentActivitiesResult = await pool.query(
      `SELECT 'employee' as module, emp_name as name, cdt as timestamp FROM panel.employees
       UNION ALL
       SELECT 'project' as module, job_name as name, cdt as timestamp FROM panel.projects
       UNION ALL
       SELECT 'timesheet' as module, 'Timesheet Entry' as name, cdt as timestamp FROM panel.timesheets
       ORDER BY timestamp DESC
       LIMIT 10`
    );

    const dashboardData = {
      overview: {
        totalEmployees: parseInt(summary.total_employees),
        totalProjects: parseInt(summary.total_projects),
        timesheetsThisWeek: parseInt(summary.timesheets_this_week)
      },
      byStatus: {
        projects: {
          open: parseInt(summary.open_projects),
          inProgress: parseInt(summary.inprogress_projects),
          done: parseInt(summary.completed_projects)
        },
        timesheets: {
          submitted: parseInt(summary.submitted_timesheets),
          approved: parseInt(summary.approved_timesheets),
          rejected: parseInt(summary.rejected_timesheets)
        }
      },
      topProjects: topProjectsResult.rows,
      recentActivities: recentActivitiesResult.rows
    };

    res.json(dashboardData);
  } catch (error) {
    console.error('Error fetching dashboard data:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Reports Routes
app.get('/api/reports/by-employee', authenticateToken, requireRole(['Admin', 'Principal']), async (req, res) => {
  try {
    const { employeeIds } = req.query;
    let whereClause = '';
    let params = [];

    if (employeeIds && employeeIds.length > 0) {
      const ids = Array.isArray(employeeIds) ? employeeIds : [employeeIds];
      whereClause = `WHERE e.employee_id = ANY($1)`;
      params = [ids];
    }

    const result = await pool.query(
      `SELECT * FROM panel.employee_project_summary e ${whereClause} ORDER BY e.emp_name`,
      params
    );

    res.json(result.rows);
  } catch (error) {
    console.error('Error generating employee report:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.get('/api/reports/by-project', authenticateToken, requireRole(['Admin', 'Principal']), async (req, res) => {
  try {
    const { projectIds } = req.query;
    let whereClause = '';
    let params = [];

    if (projectIds && projectIds.length > 0) {
      const ids = Array.isArray(projectIds) ? projectIds : [projectIds];
      whereClause = `WHERE p.project_id = ANY($1)`;
      params = [ids];
    }

    const result = await pool.query(
      `SELECT * FROM panel.project_summary p ${whereClause} ORDER BY p.job_name`,
      params
    );

    res.json(result.rows);
  } catch (error) {
    console.error('Error generating project report:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});
const sendEmailWithAttachment = async (to, subject, html, attachments = []) => {
  try {
    const transporter = createTransporter();
    
    const mailOptions = {
      from: {
        name: 'Timesheet Management Platform',
        address: process.env.EMAIL_USER
      },
      to: to,
      subject: subject,
      html: html,
      attachments: attachments
    };

    const result = await transporter.sendMail(mailOptions);
    console.log('Email sent successfully:', result.messageId);
    return result;
  } catch (error) {
    console.error('Error sending email:', error);
    throw error;
  }
};

// Test email function
const sendTestEmail = async () => {
  try {
    await sendEmailWithAttachment(
      'manojbabuv315@gmail.com',
      'Test Email - Timesheet Platform',
      '<h1>Test Email</h1><p>This is a test email from the timesheet platform.</p>',
      []
    );
    console.log('Test email sent successfully');
  } catch (error) {
    console.error('Test email failed:', error);
  }
};

module.exports = {
  sendEmailWithAttachment,
  sendTestEmail
};
// app.post('/api/reports/send-email', authenticateToken, requireRole(['Admin']), async (req, res) => {
//   try {
//     const { reportType, filters, email } = req.body;

//     let reportData;
//     if (reportType === 'employee') {
//       const result = await pool.query('SELECT * FROM panel.employee_project_summary ORDER BY emp_name');
//       reportData = result.rows;
//     } else {
//       const result = await pool.query('SELECT * FROM panel.project_summary ORDER BY job_name');
//       reportData = result.rows;
//     }

//     const htmlReport = `
//       <h2>${reportType.charAt(0).toUpperCase() + reportType.slice(1)} Report</h2>
//       <table border="1" style="border-collapse: collapse; width: 100%;">
//         <thead>
//           <tr>
//             ${Object.keys(reportData[0] || {}).map(key => `<th>${key}</th>`).join('')}
//           </tr>
//         </thead>
//         <tbody>
//           ${reportData.map(row => 
//             `<tr>${Object.values(row).map(val => `<td>${val}</td>`).join('')}</tr>`
//           ).join('')}
//         </tbody>
//       </table>
//     `;

//     await sendEmail(
//       email || process.env.ADMIN_EMAIL,
//       `${reportType.charAt(0).toUpperCase() + reportType.slice(1)} Report - ${new Date().toLocaleDateString()}`,
//       htmlReport
//     );

//     res.json({ message: 'Report sent successfully' });
//   } catch (error) {
//     console.error('Error sending report email:', error);
//     res.status(500).json({ error: 'Internal server error' });
//   }
// });

// Add a test route to check CORS
// app.post('/api/reports/send-email', authenticateToken, requireRole(['Admin']), async (req, res) => {
//   try {
//     const { reportType, filters, email } = req.body;
//     let reportData;
//     let htmlReport;
    
//     if (reportType === 'dashboard') {
//       // Get dashboard data for PDF report
//       const projectsResult = await pool.query('SELECT * FROM panel.project_summary ORDER BY job_name');
//       const employeesResult = await pool.query('SELECT * FROM panel.employee_project_summary ORDER BY emp_name');
//       const dashboardResult = await pool.query(`
//         SELECT 
//           COUNT(DISTINCT p.project_id) as total_projects,
//           COUNT(DISTINCT e.emp_id) as total_employees,
//           COALESCE(SUM(pa.allocated_hours), 0) as total_allocated_hours,
//           COALESCE(SUM(ts.hours), 0) as total_utilized_hours,
//           COALESCE(SUM(pa.allocated_hours) - SUM(ts.hours), 0) as balance_hours
//         FROM panel.projects p
//         LEFT JOIN panel.employees e ON 1=1
//         LEFT JOIN panel.panel.project_allocations pa ON p.project_id = pa.project_id
//          LEFT JOIN panel.timesheets ts ON pa.allocation_id = ts.allocation_id
//       `);
      
//       const stats = dashboardResult.rows[0];
      
//       htmlReport = `
//         <!DOCTYPE html>
//         <html>
//         <head>
//           <style>
//             body { font-family: Arial, sans-serif; margin: 20px; }
//             .header { text-align: center; margin-bottom: 30px; }
//             .stats-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; margin-bottom: 30px; }
//             .stat-card { border: 1px solid #ddd; padding: 15px; border-radius: 8px; text-align: center; }
//             .stat-value { font-size: 24px; font-weight: bold; color: #2196F3; }
//             .stat-label { font-size: 12px; color: #666; margin-top: 5px; }
//             table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
//             th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
//             th { background-color: #f5f5f5; font-weight: bold; }
//             .section-title { font-size: 18px; font-weight: bold; margin: 20px 0 10px 0; color: #333; }
//             .timestamp { text-align: right; font-size: 12px; color: #666; margin-top: 20px; }
//           </style>
//         </head>
//         <body>
//           <div class="header">
//             <h1>Dashboard Report</h1>
//             <p>Generated on ${new Date().toLocaleDateString()} at ${new Date().toLocaleTimeString()}</p>
//           </div>
          
//           <div class="stats-grid">
//             <div class="stat-card">
//               <div class="stat-value">${stats.total_projects}</div>
//               <div class="stat-label">TOTAL PROJECTS</div>
//             </div>
//             <div class="stat-card">
//               <div class="stat-value">${stats.total_employees}</div>
//               <div class="stat-label">TOTAL EMPLOYEES</div>
//             </div>
//             <div class="stat-card">
//               <div class="stat-value">${stats.total_allocated_hours || 0}</div>
//               <div class="stat-label">ALLOCATED HOURS</div>
//             </div>
//             <div class="stat-card">
//               <div class="stat-value">${stats.total_utilized_hours || 0}</div>
//               <div class="stat-label">UTILIZED HOURS</div>
//             </div>
//             <div class="stat-card">
//               <div class="stat-value">${stats.balance_hours || 0}</div>
//               <div class="stat-label">BALANCE HOURS</div>
//             </div>
//             <div class="stat-card">
//               <div class="stat-value">${stats.total_allocated_hours > 0 ? Math.round((stats.total_utilized_hours / stats.total_allocated_hours) * 100) : 0}%</div>
//               <div class="stat-label">UTILIZATION %</div>
//             </div>
//           </div>

//           <div class="section-title">Project Summary</div>
//           <table>
//             <thead>
//               <tr>
//                 ${Object.keys(projectsResult.rows[0] || {}).map(key => `<th>${key.replace(/_/g, ' ').toUpperCase()}</th>`).join('')}
//               </tr>
//             </thead>
//             <tbody>
//               ${projectsResult.rows.map(row => 
//                 `<tr>${Object.values(row).map(val => `<td>${val || 'N/A'}</td>`).join('')}</tr>`
//               ).join('')}
//             </tbody>
//           </table>

//           <div class="section-title">Employee Summary</div>
//           <table>
//             <thead>
//               <tr>
//                 ${Object.keys(employeesResult.rows[0] || {}).map(key => `<th>${key.replace(/_/g, ' ').toUpperCase()}</th>`).join('')}
//               </tr>
//             </thead>
//             <tbody>
//               ${employeesResult.rows.map(row => 
//                 `<tr>${Object.values(row).map(val => `<td>${val || 'N/A'}</td>`).join('')}</tr>`
//               ).join('')}
//             </tbody>
//           </table>

//           <div class="timestamp">
//             Report generated from Timesheet Management Platform<br>
//             For any queries, please contact the system administrator.
//           </div>
//         </body>
//         </html>
//       `;
      
//       reportData = { projects: projectsResult.rows, employees: employeesResult.rows, stats };
      
//     } else if (reportType === 'employee') {
//       const result = await pool.query('SELECT * FROM panel.employee_project_summary ORDER BY emp_name');
//       reportData = result.rows;
//       htmlReport = `
//         <!DOCTYPE html>
//         <html>
//         <head>
//           <style>
//             body { font-family: Arial, sans-serif; margin: 20px; }
//             .header { text-align: center; margin-bottom: 30px; }
//             table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
//             th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
//             th { background-color: #f5f5f5; font-weight: bold; }
//             .timestamp { text-align: right; font-size: 12px; color: #666; margin-top: 20px; }
//           </style>
//         </head>
//         <body>
//           <div class="header">
//             <h1>Employee Report</h1>
//             <p>Generated on ${new Date().toLocaleDateString()} at ${new Date().toLocaleTimeString()}</p>
//           </div>
//           <table>
//             <thead>
//               <tr>
//                 ${Object.keys(reportData[0] || {}).map(key => `<th>${key.replace(/_/g, ' ').toUpperCase()}</th>`).join('')}
//               </tr>
//             </thead>
//             <tbody>
//               ${reportData.map(row => 
//                 `<tr>${Object.values(row).map(val => `<td>${val || 'N/A'}</td>`).join('')}</tr>`
//               ).join('')}
//             </tbody>
//           </table>
//           <div class="timestamp">
//             Report generated from Timesheet Management Platform<br>
//             For any queries, please contact the system administrator.
//           </div>
//         </body>
//         </html>
//       `;
//     } else {
//       const result = await pool.query('SELECT * FROM panel.project_summary ORDER BY job_name');
//       reportData = result.rows;
//       htmlReport = `
//         <!DOCTYPE html>
//         <html>
//         <head>
//           <style>
//             body { font-family: Arial, sans-serif; margin: 20px; }
//             .header { text-align: center; margin-bottom: 30px; }
//             table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
//             th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
//             th { background-color: #f5f5f5; font-weight: bold; }
//             .timestamp { text-align: right; font-size: 12px; color: #666; margin-top: 20px; }
//           </style>
//         </head>
//         <body>
//           <div class="header">
//             <h1>Project Report</h1>
//             <p>Generated on ${new Date().toLocaleDateString()} at ${new Date().toLocaleTimeString()}</p>
//           </div>
//           <table>
//             <thead>
//               <tr>
//                 ${Object.keys(reportData[0] || {}).map(key => `<th>${key.replace(/_/g, ' ').toUpperCase()}</th>`).join('')}
//               </tr>
//             </thead>
//             <tbody>
//               ${reportData.map(row => 
//                 `<tr>${Object.values(row).map(val => `<td>${val || 'N/A'}</td>`).join('')}</tr>`
//               ).join('')}
//             </tbody>
//           </table>
//           <div class="timestamp">
//             Report generated from Timesheet Management Platform<br>
//             For any queries, please contact the system administrator.
//           </div>
//         </body>
//         </html>
//       `;
//     }

//     // Generate PDF from HTML
//     const options = { 
//       format: 'A4',
//       margin: { top: 20, bottom: 20, left: 20, right: 20 },
//       printBackground: true
//     };
    
//     const file = { content: htmlReport };
//     const pdfBuffer = await htmlPdf.generatePdf(file, options);

//     // Email content with professional message
//     const emailSubject = `${reportType.charAt(0).toUpperCase() + reportType.slice(1)} Report - ${new Date().toLocaleDateString()}`;
//     const emailBody = `
//       <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
//         <h2 style="color: #2196F3;">Timesheet Management Platform - Report</h2>
        
//         <p>Dear Principal,</p>
        
//         <p>I hope this email finds you well. Please find attached the <strong>${reportType.charAt(0).toUpperCase() + reportType.slice(1)} Report</strong> generated from our Timesheet Management Platform.</p>
        
//         <p>This report contains comprehensive information about:</p>
//         <ul>
//           <li>Project status and progress</li>
//           <li>Employee work allocation and utilization</li>
//           <li>Time tracking and productivity metrics</li>
//           <li>Overall platform performance indicators</li>
//         </ul>
        
//         <p>You can monitor our timesheet platform activities and track the progress of all ongoing projects through this detailed report. The data is current as of <strong>${new Date().toLocaleDateString()} at ${new Date().toLocaleTimeString()}</strong>.</p>
        
//         <p>Key highlights from this report:</p>
//         <ul>
//           <li><strong>Total Projects:</strong> ${reportType === 'dashboard' ? reportData.stats?.total_projects || 'N/A' : reportData.length}</li>
//           <li><strong>Report Type:</strong> ${reportType.charAt(0).toUpperCase() + reportType.slice(1)}</li>
//           <li><strong>Generated:</strong> ${new Date().toLocaleDateString()}</li>
//         </ul>
        
//         <p>If you have any questions about the data presented in this report or need additional information, please don't hesitate to reach out to our administrative team.</p>
        
//         <p>Thank you for your continued support in monitoring our timesheet platform.</p>
        
//         <p>Best regards,<br>
//         <strong>Timesheet Management System</strong><br>
//         Administrative Team</p>
        
//         <hr style="margin: 20px 0; border: none; border-top: 1px solid #ddd;">
//         <p style="font-size: 12px; color: #666;">
//           This is an automated report generated by the Timesheet Management Platform.<br>
//           For technical support, please contact your system administrator.
//         </p>
//       </div>
//     `;

//     // Send email with PDF attachment
//     await sendEmailWithAttachment(
//       email || process.env.ADMIN_EMAIL,
//       emailSubject,
//       emailBody,
//       [{
//         filename: `${reportType}_report_${new Date().toISOString().split('T')[0]}.pdf`,
//         content: pdfBuffer,
//         contentType: 'application/pdf'
//       }]
//     );

//     res.json({ 
//       message: 'Report sent successfully as PDF attachment',
//       reportType,
//       generatedAt: new Date().toISOString(),
//       sentTo: email || process.env.ADMIN_EMAIL
//     });
    
//   } catch (error) {
//     console.error('Error sending report email:', error);
//     res.status(500).json({ error: 'Internal server error', details: error.message });
//   }
// });

// First, install the required package:
// npm install @react-pdf/renderer

 

 

 
 // First, install the required package:
// npm install @react-pdf/renderer

const React = require('react');
const { Document, Page, Text, View, StyleSheet, pdf } = require('@react-pdf/renderer');
const fs = require('fs');
const path = require('path');

// Define PDF styles
const styles = StyleSheet.create({
  page: {
    flexDirection: 'column',
    backgroundColor: '#ffffff',
    padding: 30,
    fontFamily: 'Helvetica',
  },
  header: {
    backgroundColor: '#667eea',
    color: 'white',
    padding: 20,
    marginBottom: 30,
    borderRadius: 8,
    textAlign: 'center',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 12,
    opacity: 0.9,
  },
  section: {
    marginBottom: 25,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 15,
    color: '#2c3e50',
    borderBottomWidth: 2,
    borderBottomColor: '#667eea',
    paddingBottom: 5,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 20,
  },
  statCard: {
    width: '30%',
    margin: '1.5%',
    padding: 15,
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    textAlign: 'center',
    border: '1 solid #e1e5e9',
  },
  statValue: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 5,
  },
  statLabel: {
    fontSize: 10,
    color: '#6c757d',
    textTransform: 'uppercase',
  },
  table: {
    display: 'table',
    width: 'auto',
    borderStyle: 'solid',
    borderWidth: 1,
    borderRightWidth: 0,
    borderBottomWidth: 0,
    borderColor: '#e1e5e9',
    marginBottom: 20,
  },
  tableRow: {
    margin: 'auto',
    flexDirection: 'row',
  },
  tableColHeader: {
    width: '12.5%',
    borderStyle: 'solid',
    borderWidth: 1,
    borderLeftWidth: 0,
    borderTopWidth: 0,
    backgroundColor: '#667eea',
    borderColor: '#e1e5e9',
  },
  tableCol: {
    width: '12.5%',
    borderStyle: 'solid',
    borderWidth: 1,
    borderLeftWidth: 0,
    borderTopWidth: 0,
    borderColor: '#e1e5e9',
  },
  tableCellHeader: {
    margin: 'auto',
    margin: 5,
    fontSize: 10,
    fontWeight: 'bold',
    color: 'white',
  },
  tableCell: {
    margin: 'auto',
    margin: 5,
    fontSize: 9,
  },
  metricHighlight: {
    backgroundColor: '#667eea',
    color: 'white',
    padding: 15,
    borderRadius: 8,
    marginBottom: 20,
  },
  metricTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  metricGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  metricItem: {
    width: '48%',
    margin: '1%',
    fontSize: 10,
  },
  footer: {
    position: 'absolute',
    bottom: 30,
    left: 30,
    right: 30,
    textAlign: 'center',
    fontSize: 10,
    color: '#6c757d',
    borderTopWidth: 1,
    borderTopColor: '#e1e5e9',
    paddingTop: 15,
  },
});

// Dashboard PDF Component using React.createElement
const createDashboardPDF = (stats, timesheetStats, projects, employees) => {
  return React.createElement(Document, null,
    React.createElement(Page, { size: "A4", style: styles.page },
      // Header
      React.createElement(View, { style: styles.header },
        React.createElement(Text, { style: styles.title }, "📊 Comprehensive Dashboard Report"),
        React.createElement(Text, { style: styles.subtitle },
          `Generated on ${new Date().toLocaleDateString('en-US', { 
            weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' 
          })} at ${new Date().toLocaleTimeString()}`
        )
      ),

      // Key Performance Indicators
      React.createElement(View, { style: styles.section },
        React.createElement(Text, { style: styles.sectionTitle }, "📈 Key Performance Indicators"),
        React.createElement(View, { style: styles.statsGrid },
          React.createElement(View, { style: styles.statCard },
            React.createElement(Text, { style: [styles.statValue, { color: '#2196f3' }] }, stats.total_projects || 0),
            React.createElement(Text, { style: styles.statLabel }, "Total Projects")
          ),
          React.createElement(View, { style: styles.statCard },
            React.createElement(Text, { style: [styles.statValue, { color: '#4caf50' }] }, stats.total_employees || 0),
            React.createElement(Text, { style: styles.statLabel }, "Total Employees")
          ),
          React.createElement(View, { style: styles.statCard },
            React.createElement(Text, { style: [styles.statValue, { color: '#ff9800' }] }, timesheetStats.total_timesheets || 0),
            React.createElement(Text, { style: styles.statLabel }, "Total Timesheets")
          ),
          React.createElement(View, { style: styles.statCard },
            React.createElement(Text, { style: [styles.statValue, { color: '#9c27b0' }] }, Math.round(timesheetStats.total_hours_logged) || 0),
            React.createElement(Text, { style: styles.statLabel }, "Hours Logged")
          ),
          React.createElement(View, { style: styles.statCard },
            React.createElement(Text, { style: [styles.statValue, { color: '#f44336' }] }, stats.timesheets_this_week || 0),
            React.createElement(Text, { style: styles.statLabel }, "Timesheets This Week")
          ),
          React.createElement(View, { style: styles.statCard },
            React.createElement(Text, { style: [styles.statValue, { color: '#00bcd4' }] }, Math.round(timesheetStats.avg_hours_per_entry * 10) / 10 || 0),
            React.createElement(Text, { style: styles.statLabel }, "Avg Hours/Entry")
          )
        )
      ),

      // Project Status Overview
      React.createElement(View, { style: styles.section },
        React.createElement(Text, { style: styles.sectionTitle }, "🎯 Project Status Overview"),
        React.createElement(View, { style: styles.statsGrid },
          React.createElement(View, { style: styles.statCard },
            React.createElement(Text, { style: [styles.statValue, { color: '#2196f3' }] }, stats.open_projects || 0),
            React.createElement(Text, { style: styles.statLabel }, "Open Projects")
          ),
          React.createElement(View, { style: styles.statCard },
            React.createElement(Text, { style: [styles.statValue, { color: '#ff9800' }] }, stats.inprogress_projects || 0),
            React.createElement(Text, { style: styles.statLabel }, "In Progress")
          ),
          React.createElement(View, { style: styles.statCard },
            React.createElement(Text, { style: [styles.statValue, { color: '#4caf50' }] }, stats.completed_projects || 0),
            React.createElement(Text, { style: styles.statLabel }, "Completed")
          )
        )
      ),

      // Platform Performance Metrics
      React.createElement(View, { style: styles.metricHighlight },
        React.createElement(Text, { style: styles.metricTitle }, "📊 Platform Performance Metrics"),
        React.createElement(View, { style: styles.metricGrid },
          React.createElement(View, { style: styles.metricItem },
            React.createElement(Text, null, `Active Employees This Week: ${stats.active_employees_this_week || 0}`)
          ),
          React.createElement(View, { style: styles.metricItem },
            React.createElement(Text, null, `Hours This Week: ${Math.round(stats.hours_this_week) || 0}`)
          ),
          React.createElement(View, { style: styles.metricItem },
            React.createElement(Text, null, `Hours This Month: ${Math.round(stats.hours_this_month) || 0}`)
          ),
          React.createElement(View, { style: styles.metricItem },
            React.createElement(Text, null, `Approval Rate: ${timesheetStats.total_timesheets > 0 ? Math.round((timesheetStats.approved_count / timesheetStats.total_timesheets) * 100) : 0}%`)
          )
        )
      ),

      // Footer
      React.createElement(View, { style: styles.footer },
        React.createElement(Text, null, "📋 Timesheet Management Platform - Comprehensive Dashboard Report"),
        React.createElement(Text, null, "This automated report provides real-time insights into project progress, employee productivity, and timesheet management."),
        React.createElement(Text, null, `Report includes: ${projects.length} projects, ${employees.length} employees, and ${timesheetStats.total_timesheets} timesheet entries.`),
        React.createElement(Text, null, `Generated at ${new Date().toISOString()} | For support, contact your system administrator.`)
      )
    ),

    // Second page for detailed tables
    React.createElement(Page, { size: "A4", style: styles.page },
      React.createElement(View, { style: styles.section },
        React.createElement(Text, { style: styles.sectionTitle }, "📋 Detailed Project Summary"),
        React.createElement(View, { style: styles.table },
          // Table header
          React.createElement(View, { style: styles.tableRow },
            React.createElement(View, { style: styles.tableColHeader },
              React.createElement(Text, { style: styles.tableCellHeader }, "Project Name")
            ),
            React.createElement(View, { style: styles.tableColHeader },
              React.createElement(Text, { style: styles.tableCellHeader }, "Code")
            ),
            React.createElement(View, { style: styles.tableColHeader },
              React.createElement(Text, { style: styles.tableCellHeader }, "Customer")
            ),
            React.createElement(View, { style: styles.tableColHeader },
              React.createElement(Text, { style: styles.tableCellHeader }, "Status")
            ),
            React.createElement(View, { style: styles.tableColHeader },
              React.createElement(Text, { style: styles.tableCellHeader }, "Total Hours")
            ),
            React.createElement(View, { style: styles.tableColHeader },
              React.createElement(Text, { style: styles.tableCellHeader }, "Logged")
            ),
            React.createElement(View, { style: styles.tableColHeader },
              React.createElement(Text, { style: styles.tableCellHeader }, "Approved")
            ),
            React.createElement(View, { style: styles.tableColHeader },
              React.createElement(Text, { style: styles.tableCellHeader }, "Completion %")
            )
          ),
          // Table rows
          ...projects.slice(0, 15).map((project, index) =>
            React.createElement(View, { style: styles.tableRow, key: index },
              React.createElement(View, { style: styles.tableCol },
                React.createElement(Text, { style: styles.tableCell }, project.job_name || 'N/A')
              ),
              React.createElement(View, { style: styles.tableCol },
                React.createElement(Text, { style: styles.tableCell }, project.project_code || 'N/A')
              ),
              React.createElement(View, { style: styles.tableCol },
                React.createElement(Text, { style: styles.tableCell }, project.cust_name || 'N/A')
              ),
              React.createElement(View, { style: styles.tableCol },
                React.createElement(Text, { style: styles.tableCell }, project.status || 'Open')
              ),
              React.createElement(View, { style: styles.tableCol },
                React.createElement(Text, { style: styles.tableCell }, `${project.p_total_hours || 0}h`)
              ),
              React.createElement(View, { style: styles.tableCol },
                React.createElement(Text, { style: styles.tableCell }, `${Math.round(project.total_logged_hours) || 0}h`)
              ),
              React.createElement(View, { style: styles.tableCol },
                React.createElement(Text, { style: styles.tableCell }, `${Math.round(project.approved_hours) || 0}h`)
              ),
              React.createElement(View, { style: styles.tableCol },
                React.createElement(Text, { style: styles.tableCell }, `${project.hour_completion_percentage || 0}%`)
              )
            )
          )
        )
      )
    )
  );
};

// Employee PDF Component
const createEmployeePDF = (employees) => {
  return React.createElement(Document, null,
    React.createElement(Page, { size: "A4", style: styles.page },
      React.createElement(View, { style: styles.header },
        React.createElement(Text, { style: styles.title }, "👥 Employee Performance Report"),
        React.createElement(Text, { style: styles.subtitle },
          `Generated on ${new Date().toLocaleDateString()} at ${new Date().toLocaleTimeString()}`
        )
      ),

      React.createElement(View, { style: styles.section },
        React.createElement(View, { style: styles.table },
          React.createElement(View, { style: styles.tableRow },
            React.createElement(View, { style: styles.tableColHeader },
              React.createElement(Text, { style: styles.tableCellHeader }, "Employee Name")
            ),
            React.createElement(View, { style: styles.tableColHeader },
              React.createElement(Text, { style: styles.tableCellHeader }, "Projects")
            ),
            React.createElement(View, { style: styles.tableColHeader },
              React.createElement(Text, { style: styles.tableCellHeader }, "Completed")
            ),
            React.createElement(View, { style: styles.tableColHeader },
              React.createElement(Text, { style: styles.tableCellHeader }, "In Progress")
            ),
            React.createElement(View, { style: styles.tableColHeader },
              React.createElement(Text, { style: styles.tableCellHeader }, "Total Hours")
            ),
            React.createElement(View, { style: styles.tableColHeader },
              React.createElement(Text, { style: styles.tableCellHeader }, "Approved")
            ),
            React.createElement(View, { style: styles.tableColHeader },
              React.createElement(Text, { style: styles.tableCellHeader }, "This Week")
            ),
            React.createElement(View, { style: styles.tableColHeader },
              React.createElement(Text, { style: styles.tableCellHeader }, "This Month")
            )
          ),
          ...employees.slice(0, 20).map((employee, index) =>
            React.createElement(View, { style: styles.tableRow, key: index },
              React.createElement(View, { style: styles.tableCol },
                React.createElement(Text, { style: styles.tableCell }, employee.emp_name || 'N/A')
              ),
              React.createElement(View, { style: styles.tableCol },
                React.createElement(Text, { style: styles.tableCell }, employee.total_projects || 0)
              ),
              React.createElement(View, { style: styles.tableCol },
                React.createElement(Text, { style: styles.tableCell }, employee.completed_projects || 0)
              ),
              React.createElement(View, { style: styles.tableCol },
                React.createElement(Text, { style: styles.tableCell }, employee.inprogress_projects || 0)
              ),
              React.createElement(View, { style: styles.tableCol },
                React.createElement(Text, { style: styles.tableCell }, `${Math.round(employee.total_logged_hours) || 0}h`)
              ),
              React.createElement(View, { style: styles.tableCol },
                React.createElement(Text, { style: styles.tableCell }, `${Math.round(employee.approved_hours) || 0}h`)
              ),
              React.createElement(View, { style: styles.tableCol },
                React.createElement(Text, { style: styles.tableCell }, `${Math.round(employee.hours_this_week) || 0}h`)
              ),
              React.createElement(View, { style: styles.tableCol },
                React.createElement(Text, { style: styles.tableCell }, `${Math.round(employee.hours_this_month) || 0}h`)
              )
            )
          )
        )
      ),

      React.createElement(View, { style: styles.footer },
        React.createElement(Text, null, "Report generated from Timesheet Management Platform"),
        React.createElement(Text, null, "For any queries, please contact the system administrator.")
      )
    )
  );
};

// Project PDF Component
const createProjectPDF = (projects) => {
  const headers = Object.keys(projects[0] || {}).slice(0, 8);
  
  return React.createElement(Document, null,
    React.createElement(Page, { size: "A4", style: styles.page },
      React.createElement(View, { style: styles.header },
        React.createElement(Text, { style: styles.title }, "📋 Project Performance Report"),
        React.createElement(Text, { style: styles.subtitle },
          `Generated on ${new Date().toLocaleDateString()} at ${new Date().toLocaleTimeString()}`
        )
      ),

      React.createElement(View, { style: styles.section },
        React.createElement(View, { style: styles.table },
          React.createElement(View, { style: styles.tableRow },
            ...headers.map((key, index) =>
              React.createElement(View, { style: styles.tableColHeader, key: index },
                React.createElement(Text, { style: styles.tableCellHeader }, key.replace(/_/g, ' ').toUpperCase())
              )
            )
          ),
          ...projects.slice(0, 20).map((project, index) =>
            React.createElement(View, { style: styles.tableRow, key: index },
              ...Object.values(project).slice(0, 8).map((value, colIndex) =>
                React.createElement(View, { style: styles.tableCol, key: colIndex },
                  React.createElement(Text, { style: styles.tableCell }, value || 'N/A')
                )
              )
            )
          )
        )
      ),

      React.createElement(View, { style: styles.footer },
        React.createElement(Text, null, "Report generated from Timesheet Management Platform"),
        React.createElement(Text, null, "For any queries, please contact the system administrator.")
      )
    )
  );
};

// Updated API endpoint
app.post('/api/reports/send-email', authenticateToken, requireRole(['Admin']), async (req, res) => {
  try {
    const { reportType, filters, email } = req.body;
    let reportData;
    let pdfDoc;
    let fileName;
    
    if (reportType === 'dashboard') {
      // Get comprehensive dashboard data including timesheet metrics
      const dashboardResult = await pool.query('SELECT * FROM panel.dashboard_summary');
      const projectsResult = await pool.query('SELECT * FROM panel.project_summary ORDER BY job_name');
      const employeesResult = await pool.query('SELECT * FROM panel.employee_project_summary ORDER BY emp_name');
      const timesheetResult = await pool.query(`
        SELECT 
          COUNT(*) as total_timesheets,
          COALESCE(SUM(t_hour), 0) as total_hours_logged,
          COUNT(DISTINCT emp_id) as employees_with_timesheets,
          COUNT(DISTINCT project_id) as projects_with_timesheets,
          COALESCE(AVG(t_hour), 0) as avg_hours_per_entry,
          COUNT(CASE WHEN status = 'Approved' THEN 1 END) as approved_count,
          COUNT(CASE WHEN status = 'Submitted' THEN 1 END) as submitted_count,
          COUNT(CASE WHEN status = 'Rejected' THEN 1 END) as rejected_count,
          COUNT(CASE WHEN status = 'Open' THEN 1 END) as open_count
        FROM panel.timesheets
      `);
      
      const stats = dashboardResult.rows[0];
      const timesheetStats = timesheetResult.rows[0];
      
      pdfDoc = createDashboardPDF(stats, timesheetStats, projectsResult.rows, employeesResult.rows);
      
      reportData = { 
        projects: projectsResult.rows, 
        employees: employeesResult.rows, 
        stats,
        timesheetStats 
      };
      fileName = `dashboard_report_${new Date().toISOString().split('T')[0]}.pdf`;
      
    } else if (reportType === 'employee') {
      const result = await pool.query(`
        SELECT 
          eps.*,
          ts.total_timesheet_entries,
          ts.avg_daily_hours,
          ts.hours_this_week,
          ts.hours_this_month
        FROM panel.employee_project_summary eps
        LEFT JOIN (
          SELECT 
            emp_id,
            COUNT(*) as total_timesheet_entries,
            ROUND(AVG(t_hour), 2) as avg_daily_hours,
            SUM(CASE WHEN t_date >= CURRENT_DATE - INTERVAL '7 days' THEN t_hour ELSE 0 END) as hours_this_week,
            SUM(CASE WHEN t_date >= date_trunc('month', CURRENT_DATE) THEN t_hour ELSE 0 END) as hours_this_month
          FROM panel.timesheets
          GROUP BY emp_id
        ) ts ON eps.employee_id = ts.emp_id
        ORDER BY eps.emp_name
      `);
      
      reportData = result.rows;
      pdfDoc = createEmployeePDF(reportData);
      fileName = `employee_report_${new Date().toISOString().split('T')[0]}.pdf`;
      
    } else {
      // Project report with timesheet data
      const result = await pool.query('SELECT * FROM panel.project_summary ORDER BY job_name');
      reportData = result.rows;
      pdfDoc = createProjectPDF(reportData);
      fileName = `project_report_${new Date().toISOString().split('T')[0]}.pdf`;
    }

    // Generate PDF buffer
    const pdfBuffer = await pdf(pdfDoc).toBuffer();
    
    // Create temp file path
    const tempFilePath = path.join(__dirname, 'temp', fileName);
    
    // Ensure temp directory exists
    if (!fs.existsSync(path.dirname(tempFilePath))) {
      fs.mkdirSync(path.dirname(tempFilePath), { recursive: true });
    }
    
    // Write PDF to temp file
    fs.writeFileSync(tempFilePath, pdfBuffer);

    // Send email with the PDF report
    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: process.env.ADMIN_EMAIL,
      subject: `Timesheet Report: ${reportType === 'dashboard' ? 'Comprehensive Dashboard' : reportType === 'employee' ? 'Employee Performance' : 'Project Performance'}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #667eea;">📊 Timesheet Management Report</h2>
          <p>Dear Administrator,</p>
          <p>Please find attached the <strong>${reportType.charAt(0).toUpperCase() + reportType.slice(1)} Report</strong> generated on ${new Date().toLocaleDateString()}.</p>
          
          <div style="background: #f8f9fa; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <h3 style="margin: 0 0 10px 0; color: #2c3e50;">Report Summary:</h3>
            <ul style="margin: 0; padding-left: 20px;">
              <li>Report Type: ${reportType.charAt(0).toUpperCase() + reportType.slice(1)}</li>
              <li>Generated: ${new Date().toLocaleString()}</li>
              <li>Format: PDF Document</li>
              <li>Data Source: Timesheet Management Platform</li>
            </ul>
          </div>
          
          <p>The PDF attachment contains comprehensive data analysis and performance metrics for your review.</p>
          
          <p style="margin-top: 30px;">
            Best regards,<br>
            <strong>Timesheet Management System</strong>
          </p>
          
          <hr style="border: none; border-top: 1px solid #e1e5e9; margin: 30px 0;">
          <p style="font-size: 12px; color: #6c757d; text-align: center;">
            This is an automated email. For support, contact your system administrator.
          </p>
        </div>
      `,
      attachments: [
        {
          filename: fileName,
          path: tempFilePath,
          contentType: 'application/pdf'
        },
        {
          filename: `${reportType}_data_${new Date().toISOString().split('T')[0]}.json`,
          content: JSON.stringify(reportData, null, 2),
          contentType: 'application/json'
        }
      ]
    };

    await transporter.sendMail(mailOptions);
    
    // Clean up temp file
    fs.unlinkSync(tempFilePath);
    
    res.status(200).json({ 
      success: true, 
      message: 'PDF report email sent successfully',
      reportType,
      recipient: process.env.ADMIN_EMAIL,
      fileName,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('Error generating PDF report:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to generate and send PDF report',
      error: error.message 
    });
  }
});

 
// app.post('/api/reports/send-email', authenticateToken, requireRole(['Admin']), async (req, res) => {
//   try {
//     const { reportType, filters, email } = req.body;
//     let reportData;
//     let htmlReport;
    
//     if (reportType === 'dashboard') {
//       // Get comprehensive dashboard data including timesheet metrics
//       const dashboardResult = await pool.query('SELECT * FROM panel.dashboard_summary');
//       const projectsResult = await pool.query('SELECT * FROM panel.project_summary ORDER BY job_name');
//       const employeesResult = await pool.query('SELECT * FROM panel.employee_project_summary ORDER BY emp_name');
//       const timesheetResult = await pool.query(`
//         SELECT 
//           COUNT(*) as total_timesheets,
//           COALESCE(SUM(t_hour), 0) as total_hours_logged,
//           COUNT(DISTINCT emp_id) as employees_with_timesheets,
//           COUNT(DISTINCT project_id) as projects_with_timesheets,
//           COALESCE(AVG(t_hour), 0) as avg_hours_per_entry,
//           COUNT(CASE WHEN status = 'Approved' THEN 1 END) as approved_count,
//           COUNT(CASE WHEN status = 'Submitted' THEN 1 END) as submitted_count,
//           COUNT(CASE WHEN status = 'Rejected' THEN 1 END) as rejected_count,
//           COUNT(CASE WHEN status = 'Open' THEN 1 END) as open_count
//         FROM panel.timesheets
//       `);
      
//       const stats = dashboardResult.rows[0];
//       const timesheetStats = timesheetResult.rows[0];
      
//       htmlReport = `
//         <!DOCTYPE html>
//         <html>
//         <head>
//           <style>
//             body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; margin: 20px; background-color: #f8f9fa; }
//             .container { max-width: 1200px; margin: 0 auto; background: white; padding: 30px; border-radius: 10px; box-shadow: 0 4px 6px rgba(0,0,0,0.1); }
//             .header { text-align: center; margin-bottom: 40px; padding: 20px; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; border-radius: 10px; }
//             .header h1 { margin: 0; font-size: 32px; font-weight: 300; }
//             .header p { margin: 10px 0 0 0; opacity: 0.9; }
            
//             .stats-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 20px; margin-bottom: 40px; }
//             .stat-card { border: 1px solid #e1e5e9; padding: 20px; border-radius: 10px; text-align: center; background: #fff; transition: transform 0.2s; }
//             .stat-card:hover { transform: translateY(-2px); box-shadow: 0 4px 12px rgba(0,0,0,0.1); }
//             .stat-value { font-size: 28px; font-weight: bold; margin-bottom: 5px; }
//             .stat-label { font-size: 12px; color: #6c757d; text-transform: uppercase; letter-spacing: 1px; }
            
//             .section { margin-bottom: 40px; }
//             .section-title { font-size: 24px; font-weight: 600; margin-bottom: 20px; color: #2c3e50; border-bottom: 3px solid #667eea; padding-bottom: 10px; }
            
//             table { width: 100%; border-collapse: collapse; margin-bottom: 30px; background: white; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
//             th { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 15px 10px; text-align: left; font-weight: 600; font-size: 14px; }
//             td { border-bottom: 1px solid #e1e5e9; padding: 12px 10px; font-size: 13px; }
//             tr:last-child td { border-bottom: none; }
//             tr:hover { background-color: #f8f9fa; }
            
//             .status-badge { padding: 4px 8px; border-radius: 12px; font-size: 11px; font-weight: 600; text-transform: uppercase; }
//             .status-open { background: #e3f2fd; color: #1976d2; }
//             .status-progress { background: #fff3e0; color: #f57c00; }
//             .status-completed { background: #e8f5e8; color: #388e3c; }
//             .status-submitted { background: #e3f2fd; color: #1976d2; }
//             .status-approved { background: #e8f5e8; color: #388e3c; }
//             .status-rejected { background: #ffebee; color: #d32f2f; }
            
//             .metric-highlight { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 20px; border-radius: 10px; margin: 20px 0; }
//             .footer { text-align: center; margin-top: 40px; padding: 20px; border-top: 2px solid #e1e5e9; color: #6c757d; font-size: 12px; }
            
//             .progress-bar { width: 100%; height: 8px; background: #e1e5e9; border-radius: 4px; overflow: hidden; }
//             .progress-fill { height: 100%; background: linear-gradient(90deg, #667eea, #764ba2); transition: width 0.3s; }
//           </style>
//         </head>
//         <body>
//           <div class="container">
//             <div class="header">
//               <h1>📊 Comprehensive Dashboard Report</h1>
//               <p>Generated on ${new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })} at ${new Date().toLocaleTimeString()}</p>
//             </div>
            
//             <!-- Key Performance Indicators -->
//             <div class="section">
//               <div class="section-title">📈 Key Performance Indicators</div>
//               <div class="stats-grid">
//                 <div class="stat-card">
//                   <div class="stat-value" style="color: #2196f3;">${stats.total_projects || 0}</div>
//                   <div class="stat-label">Total Projects</div>
//                 </div>
//                 <div class="stat-card">
//                   <div class="stat-value" style="color: #4caf50;">${stats.total_employees || 0}</div>
//                   <div class="stat-label">Total Employees</div>
//                 </div>
//                 <div class="stat-card">
//                   <div class="stat-value" style="color: #ff9800;">${timesheetStats.total_timesheets || 0}</div>
//                   <div class="stat-label">Total Timesheets</div>
//                 </div>
//                 <div class="stat-card">
//                   <div class="stat-value" style="color: #9c27b0;">${Math.round(timesheetStats.total_hours_logged) || 0}</div>
//                   <div class="stat-label">Hours Logged</div>
//                 </div>
//                 <div class="stat-card">
//                   <div class="stat-value" style="color: #f44336;">${stats.timesheets_this_week || 0}</div>
//                   <div class="stat-label">Timesheets This Week</div>
//                 </div>
//                 <div class="stat-card">
//                   <div class="stat-value" style="color: #00bcd4;">${Math.round(timesheetStats.avg_hours_per_entry * 10) / 10 || 0}</div>
//                   <div class="stat-label">Avg Hours/Entry</div>
//                 </div>
//               </div>
//             </div>
            
//             <!-- Project Status Overview -->
//             <div class="section">
//               <div class="section-title">🎯 Project Status Overview</div>
//               <div class="stats-grid">
//                 <div class="stat-card">
//                   <div class="stat-value" style="color: #2196f3;">${stats.open_projects || 0}</div>
//                   <div class="stat-label">Open Projects</div>
//                 </div>
//                 <div class="stat-card">
//                   <div class="stat-value" style="color: #ff9800;">${stats.inprogress_projects || 0}</div>
//                   <div class="stat-label">In Progress</div>
//                 </div>
//                 <div class="stat-card">
//                   <div class="stat-value" style="color: #4caf50;">${stats.completed_projects || 0}</div>
//                   <div class="stat-label">Completed</div>
//                 </div>
//               </div>
//             </div>
            
//             <!-- Timesheet Status Overview -->
//             <div class="section">
//               <div class="section-title">⏱️ Timesheet Status Overview</div>
//               <div class="stats-grid">
//                 <div class="stat-card">
//                   <div class="stat-value" style="color: #9e9e9e;">${timesheetStats.open_count || 0}</div>
//                   <div class="stat-label">Open Timesheets</div>
//                 </div>
//                 <div class="stat-card">
//                   <div class="stat-value" style="color: #2196f3;">${stats.submitted_timesheets || 0}</div>
//                   <div class="stat-label">Submitted</div>
//                 </div>
//                 <div class="stat-card">
//                   <div class="stat-value" style="color: #4caf50;">${stats.approved_timesheets || 0}</div>
//                   <div class="stat-label">Approved</div>
//                 </div>
//                 <div class="stat-card">
//                   <div class="stat-value" style="color: #f44336;">${stats.rejected_timesheets || 0}</div>
//                   <div class="stat-label">Rejected</div>
//                 </div>
//               </div>
//             </div>
            
//             <!-- Project Performance Metrics -->
//             <div class="metric-highlight">
//               <h3 style="margin: 0 0 15px 0;">📊 Platform Performance Metrics</h3>
//               <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 20px;">
//                 <div>
//                   <strong>Active Employees This Week:</strong><br>
//                   ${stats.active_employees_this_week || 0} employees
//                 </div>
//                 <div>
//                   <strong>Hours This Week:</strong><br>
//                   ${Math.round(stats.hours_this_week) || 0} hours
//                 </div>
//                 <div>
//                   <strong>Hours This Month:</strong><br>
//                   ${Math.round(stats.hours_this_month) || 0} hours
//                 </div>
//                 <div>
//                   <strong>Approval Rate:</strong><br>
//                   ${timesheetStats.total_timesheets > 0 ? Math.round((timesheetStats.approved_count / timesheetStats.total_timesheets) * 100) : 0}%
//                 </div>
//               </div>
//             </div>

//             <!-- Detailed Project Summary -->
//             <div class="section">
//               <div class="section-title">📋 Detailed Project Summary</div>
//               <table>
//                 <thead>
//                   <tr>
//                     <th>Project Name</th>
//                     <th>Project Code</th>
//                     <th>Customer</th>
//                     <th>Status</th>
//                     <th>Total Hours</th>
//                     <th>Logged Hours</th>
//                     <th>Approved Hours</th>
//                     <th>Completion %</th>
//                     <th>Employees</th>
//                   </tr>
//                 </thead>
//                 <tbody>
//                   ${projectsResult.rows.map(project => `
//                     <tr>
//                       <td><strong>${project.job_name || 'N/A'}</strong></td>
//                       <td>${project.project_code || 'N/A'}</td>
//                       <td>${project.cust_name || 'N/A'}</td>
//                       <td><span class="status-badge status-${project.status?.toLowerCase().replace('-', '') || 'open'}">${project.status || 'Open'}</span></td>
//                       <td>${project.p_total_hours || 0}h</td>
//                       <td>${Math.round(project.total_logged_hours) || 0}h</td>
//                       <td>${Math.round(project.approved_hours) || 0}h</td>
//                       <td>
//                         <div style="display: flex; align-items: center; gap: 8px;">
//                           <span>${project.hour_completion_percentage || 0}%</span>
//                           <div class="progress-bar" style="width: 60px;">
//                             <div class="progress-fill" style="width: ${Math.min(project.hour_completion_percentage || 0, 100)}%"></div>
//                           </div>
//                         </div>
//                       </td>
//                       <td>${project.employees_logged_time || 0}</td>
//                     </tr>
//                   `).join('')}
//                 </tbody>
//               </table>
//             </div>

//             <!-- Employee Performance Summary -->
//             <div class="section">
//               <div class="section-title">👥 Employee Performance Summary</div>
//               <table>
//                 <thead>
//                   <tr>
//                     <th>Employee Name</th>
//                     <th>Total Projects</th>
//                     <th>Completed</th>
//                     <th>In Progress</th>
//                     <th>Total Hours</th>
//                     <th>Approved Hours</th>
//                     <th>This Week</th>
//                     <th>This Month</th>
//                     <th>Avg Daily Hours</th>
//                   </tr>
//                 </thead>
//                 <tbody>
//                   ${employeesResult.rows.map(employee => `
//                     <tr>
//                       <td><strong>${employee.emp_name || 'N/A'}</strong></td>
//                       <td>${employee.total_projects || 0}</td>
//                       <td><span class="status-badge status-completed">${employee.completed_projects || 0}</span></td>
//                       <td><span class="status-badge status-progress">${employee.inprogress_projects || 0}</span></td>
//                       <td>${Math.round(employee.total_logged_hours) || 0}h</td>
//                       <td>${Math.round(employee.approved_hours) || 0}h</td>
//                       <td>${Math.round(employee.hours_this_week) || 0}h</td>
//                       <td>${Math.round(employee.hours_this_month) || 0}h</td>
//                       <td>${employee.avg_daily_hours || 0}h</td>
//                     </tr>
//                   `).join('')}
//                 </tbody>
//               </table>
//             </div>

//             <div class="footer">
//               <strong>📋 Timesheet Management Platform - Comprehensive Dashboard Report</strong><br>
//               This automated report provides real-time insights into project progress, employee productivity, and timesheet management.<br>
//               Report includes: ${projectsResult.rows.length} projects, ${employeesResult.rows.length} employees, and ${timesheetStats.total_timesheets} timesheet entries.<br>
//               Generated at ${new Date().toISOString()} | For support, contact your system administrator.
//             </div>
//           </div>
//         </body>
//         </html>
//       `;
      
//       reportData = { 
//         projects: projectsResult.rows, 
//         employees: employeesResult.rows, 
//         stats,
//         timesheetStats 
//       };
      
//     } else if (reportType === 'employee') {
//       const result = await pool.query(`
//         SELECT 
//           eps.*,
//           ts.total_timesheet_entries,
//           ts.avg_daily_hours,
//           ts.hours_this_week,
//           ts.hours_this_month
//         FROM panel.employee_project_summary eps
//         LEFT JOIN (
//           SELECT 
//             emp_id,
//             COUNT(*) as total_timesheet_entries,
//             ROUND(AVG(t_hour), 2) as avg_daily_hours,
//             SUM(CASE WHEN t_date >= CURRENT_DATE - INTERVAL '7 days' THEN t_hour ELSE 0 END) as hours_this_week,
//             SUM(CASE WHEN t_date >= date_trunc('month', CURRENT_DATE) THEN t_hour ELSE 0 END) as hours_this_month
//           FROM panel.timesheets
//           GROUP BY emp_id
//         ) ts ON eps.employee_id = ts.emp_id
//         ORDER BY eps.emp_name
//       `);
      
//       reportData = result.rows;
//       htmlReport = `
//         <!DOCTYPE html>
//         <html>
//         <head>
//           <style>
//             body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; margin: 20px; background-color: #f8f9fa; }
//             .container { max-width: 1200px; margin: 0 auto; background: white; padding: 30px; border-radius: 10px; box-shadow: 0 4px 6px rgba(0,0,0,0.1); }
//             .header { text-align: center; margin-bottom: 40px; padding: 20px; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; border-radius: 10px; }
//             table { width: 100%; border-collapse: collapse; margin-bottom: 20px; background: white; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
//             th { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 15px 10px; text-align: left; font-weight: 600; }
//             td { border-bottom: 1px solid #e1e5e9; padding: 12px 10px; }
//             tr:hover { background-color: #f8f9fa; }
//             .footer { text-align: center; margin-top: 40px; padding: 20px; border-top: 2px solid #e1e5e9; color: #6c757d; font-size: 12px; }
//           </style>
//         </head>
//         <body>
//           <div class="container">
//             <div class="header">
//               <h1>👥 Employee Performance Report</h1>
//               <p>Generated on ${new Date().toLocaleDateString()} at ${new Date().toLocaleTimeString()}</p>
//             </div>
//             <table>
//               <thead>
//                 <tr>
//                   ${Object.keys(reportData[0] || {}).map(key => `<th>${key.replace(/_/g, ' ').toUpperCase()}</th>`).join('')}
//                 </tr>
//               </thead>
//               <tbody>
//                 ${reportData.map(row => 
//                   `<tr>${Object.values(row).map(val => `<td>${val || 'N/A'}</td>`).join('')}</tr>`
//                 ).join('')}
//               </tbody>
//             </table>
//             <div class="footer">
//               Report generated from Timesheet Management Platform<br>
//               For any queries, please contact the system administrator.
//             </div>
//           </div>
//         </body>
//         </html>
//       `;
//     } else {
//       // Project report with timesheet data
//       const result = await pool.query('SELECT * FROM panel.project_summary ORDER BY job_name');
//       reportData = result.rows;
//       htmlReport = `
//         <!DOCTYPE html>
//         <html>
//         <head>
//           <style>
//             body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; margin: 20px; background-color: #f8f9fa; }
//             .container { max-width: 1200px; margin: 0 auto; background: white; padding: 30px; border-radius: 10px; box-shadow: 0 4px 6px rgba(0,0,0,0.1); }
//             .header { text-align: center; margin-bottom: 40px; padding: 20px; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; border-radius: 10px; }
//             table { width: 100%; border-collapse: collapse; margin-bottom: 20px; background: white; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
//             th { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 15px 10px; text-align: left; font-weight: 600; }
//             td { border-bottom: 1px solid #e1e5e9; padding: 12px 10px; }
//             tr:hover { background-color: #f8f9fa; }
//             .footer { text-align: center; margin-top: 40px; padding: 20px; border-top: 2px solid #e1e5e9; color: #6c757d; font-size: 12px; }
//           </style>
//         </head>
//         <body>
//           <div class="container">
//             <div class="header">
//               <h1>📋 Project Performance Report</h1>
//               <p>Generated on ${new Date().toLocaleDateString()} at ${new Date().toLocaleTimeString()}</p>
//             </div>
//             <table>
//               <thead>
//                 <tr>
//                   ${Object.keys(reportData[0] || {}).map(key => `<th>${key.replace(/_/g, ' ').toUpperCase()}</th>`).join('')}
//                 </tr>
//               </thead>
//               <tbody>
//                 ${reportData.map(row => 
//                   `<tr>${Object.values(row).map(val => `<td>${val || 'N/A'}</td>`).join('')}</tr>`
//                 ).join('')}
//               </tbody>
//             </table> 
// <div class="footer">
//               Report generated from Timesheet Management Platform<br>
//               For any queries, please contact the system administrator.
//             </div>
//           </div>
//         </body>
//         </html>
//       `;
//     }

//     // Send email with the report
//     const mailOptions = {
//       from: process.env.EMAIL_USER,
//       to:  process.env.ADMIN_EMAIL,
//       subject: `Timesheet Report: ${reportType === 'dashboard' ? 'Comprehensive Dashboard' : reportType === 'employee' ? 'Employee Performance' : 'Project Performance'}`,
//       html: htmlReport,
//       attachments: [
//         {
//           filename: `${reportType}_report_${new Date().toISOString().split('T')[0]}.html`,
//           content: htmlReport
//         },
//         {
//           filename: `${reportType}_data_${new Date().toISOString().split('T')[0]}.json`,
//           content: JSON.stringify(reportData, null, 2)
//         }
//       ]
//     };

//     await transporter.sendMail(mailOptions);
    
//     res.status(200).json({ 
//       success: true, 
//       message: 'Report email sent successfully',
//       reportType,
//       recipient: process.env.ADMIN_EMAIL,
//       timestamp: new Date().toISOString()
//     });

//   } catch (error) {
//     console.error('Error generating report:', error);
//     res.status(500).json({ 
//       success: false, 
//       message: 'Failed to generate and send report',
//       error: error.message 
//     });
//   }
// });

app.get('/api/test', (req, res) => {
  res.json({ message: 'CORS is working!', origin: req.headers.origin });
});
app.get('/', async (req, res) => {
    try {
        const { employee_id, week_start, project_id, status } = req.query;
        
        let query = `
            SELECT 
                t.*,
                p.job_name,
                p.status as project_status,
                pc.code as job_code,
                e.emp_name,
                tk.task_name,
                tpa.has_access
            FROM emp_timesheet t
            LEFT JOIN projects p ON t.project_id = p.project_id
            LEFT JOIN project_codes pc ON p.project_id = pc.project_id AND pc.is_current = true
            LEFT JOIN employees e ON t.employee_id = e.employee_id
            LEFT JOIN tasks tk ON t.task_id = tk.task_id
            LEFT JOIN timesheet_project_access tpa ON t.employee_id = tpa.employee_id AND t.project_id = tpa.project_id
            WHERE 1=1
        `;
        
        const params = [];
        let paramCount = 1;
        
        if (employee_id) {
            query += ` AND t.employee_id = $${paramCount}`;
            params.push(employee_id);
            paramCount++;
        }
        
        if (week_start) {
            query += ` AND t.week_start_date = $${paramCount}`;
            params.push(week_start);
            paramCount++;
        }
        
        if (project_id) {
            query += ` AND t.project_id = $${paramCount}`;
            params.push(project_id);
            paramCount++;
        }
        
        if (status) {
            query += ` AND t.status = $${paramCount}`;
            params.push(status);
            paramCount++;
        }
        
        // Filter out completed projects for non-admin users
        if (req.user && req.user.role !== 'Admin') {
            query += ` AND (p.status != 'Completed' OR p.status IS NULL)`;
            query += ` AND (tpa.has_access IS NULL OR tpa.has_access = true)`;
        }
        
        query += ` ORDER BY t.week_start_date DESC, p.job_name`;
        
        const result = await pool.query(query, params);
        res.json(result.rows);
    } catch (error) {
        console.error('Error fetching timesheets:', error);
        res.status(500).json({ error: 'Failed to fetch timesheets' });
    }
});

// Get available projects for employee (based on access and status)
app.get('/available-projects/:employee_id', async (req, res) => {
    try {
        const { employee_id } = req.params;
        
        let query = `
            SELECT DISTINCT 
                p.project_id,
                p.job_name,
                p.status,
                pc.code as job_code,
                COALESCE(tpa.has_access, true) as has_access
            FROM projects p
            LEFT JOIN project_codes pc ON p.project_id = pc.project_id AND pc.is_current = true
            LEFT JOIN timesheet_project_access tpa ON p.project_id = tpa.project_id AND tpa.employee_id = $1
            WHERE p.status != 'Completed'
            AND (tpa.has_access IS NULL OR tpa.has_access = true)
            ORDER BY p.job_name
        `;
        
        // Admin can see all projects including completed ones
        if (req.user && req.user.role === 'Admin') {
            query = `
                SELECT DISTINCT 
                    p.project_id,
                    p.job_name,
                    p.status,
                    pc.code as job_code,
                    COALESCE(tpa.has_access, true) as has_access
                FROM projects p
                LEFT JOIN project_codes pc ON p.project_id = pc.project_id AND pc.is_current = true
                LEFT JOIN timesheet_project_access tpa ON p.project_id = tpa.project_id AND tpa.employee_id = $1
                ORDER BY p.job_name
            `;
        }
        
        const result = await pool.query(query, [employee_id]);
        res.json(result.rows);
    } catch (error) {
        console.error('Error fetching available projects:', error);
        res.status(500).json({ error: 'Failed to fetch available projects' });
    }
});

// Create or update timesheet entry
app.post('/', async (req, res) => {
    const client = await pool.connect();
    try {
        await client.query('BEGIN');
        
        const {
            employee_id,
            project_id,
            task_id,
            week_start_date,
            week_end_date,
            monday_hours = 0,
            tuesday_hours = 0,
            wednesday_hours = 0,
            thursday_hours = 0,
            friday_hours = 0,
            saturday_hours = 0,
            sunday_hours = 0
        } = req.body;
        
        // Check if employee has access to this project
        const accessCheck = await client.query(`
            SELECT has_access FROM timesheet_project_access 
            WHERE employee_id = $1 AND project_id = $2
        `, [employee_id, project_id]);
        
        if (accessCheck.rows.length > 0 && !accessCheck.rows[0].has_access) {
            await client.query('ROLLBACK');
            return res.status(403).json({ error: 'Access denied to this project' });
        }
        
        // Get job code from project
        const projectResult = await client.query(`
            SELECT pc.code as job_code 
            FROM projects p
            LEFT JOIN project_codes pc ON p.project_id = pc.project_id AND pc.is_current = true
            WHERE p.project_id = $1
        `, [project_id]);
        
        const job_code = projectResult.rows.length > 0 ? projectResult.rows[0].job_code : null;
        
        // Check if entry already exists
        const existingEntry = await client.query(`
            SELECT timesheet_id FROM emp_timesheet 
            WHERE employee_id = $1 AND project_id = $2 AND week_start_date = $3
        `, [employee_id, project_id, week_start_date]);
        
        let result;
        if (existingEntry.rows.length > 0) {
            // Update existing entry
            result = await client.query(`
                UPDATE emp_timesheet SET
                    task_id = $1,
                    job_code = $2,
                    week_end_date = $3,
                    monday_hours = $4,
                    tuesday_hours = $5,
                    wednesday_hours = $6,
                    thursday_hours = $7,
                    friday_hours = $8,
                    saturday_hours = $9,
                    sunday_hours = $10,
                    updated_by = $11,
                    status = 'draft'
                WHERE timesheet_id = $12
                RETURNING *
            `, [task_id, job_code, week_end_date, monday_hours, tuesday_hours, 
                wednesday_hours, thursday_hours, friday_hours, saturday_hours, 
                sunday_hours, req.user?.user_id, existingEntry.rows[0].timesheet_id]);
        } else {
            // Create new entry
            result = await client.query(`
                INSERT INTO emp_timesheet (
                    employee_id, project_id, task_id, job_code, week_start_date, week_end_date,
                    monday_hours, tuesday_hours, wednesday_hours, thursday_hours,
                    friday_hours, saturday_hours, sunday_hours, created_by
                ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
                RETURNING *
            `, [employee_id, project_id, task_id, job_code, week_start_date, week_end_date,
                monday_hours, tuesday_hours, wednesday_hours, thursday_hours,
                friday_hours, saturday_hours, sunday_hours, req.user?.user_id]);
        }
        
        await client.query('COMMIT');
        res.status(201).json(result.rows[0]);
    } catch (error) {
        await client.query('ROLLBACK');
        console.error('Error creating/updating timesheet:', error);
        res.status(500).json({ error: 'Failed to save timesheet' });
    } finally {
        client.release();
    }
});

// Submit timesheet for approval
app.post('/submit/:timesheet_id', async (req, res) => {
    try {
        const { timesheet_id } = req.params;
        
        const result = await pool.query(`
            UPDATE emp_timesheet SET
                status = 'submitted',
                submitted_at = CURRENT_TIMESTAMP,
                updated_by = $1
            WHERE timesheet_id = $2
            RETURNING *
        `, [req.user?.user_id, timesheet_id]);
        
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Timesheet not found' });
        }
        
        res.json({ message: 'Timesheet submitted successfully', timesheet: result.rows[0] });
    } catch (error) {
        console.error('Error submitting timesheet:', error);
        res.status(500).json({ error: 'Failed to submit timesheet' });
    }
});

// Approve timesheet (Admin/Manager only)
app.post('/approve/:timesheet_id', async (req, res) => {
    try {
        const { timesheet_id } = req.params;
        
        if (!req.user || (req.user.role !== 'Admin' && req.user.role !== 'Principal')) {
            return res.status(403).json({ error: 'Insufficient permissions' });
        }
        
        const result = await pool.query(`
            UPDATE emp_timesheet SET
                status = 'approved',
                approved_by = $1,
                approved_at = CURRENT_TIMESTAMP,
                updated_by = $1
            WHERE timesheet_id = $2
            RETURNING *
        `, [req.user.user_id, timesheet_id]);
        
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Timesheet not found' });
        }
        
        res.json({ message: 'Timesheet approved successfully', timesheet: result.rows[0] });
    } catch (error) {
        console.error('Error approving timesheet:', error);
        res.status(500).json({ error: 'Failed to approve timesheet' });
    }
});

// Reject timesheet (Admin/Manager only)
app.post('/reject/:timesheet_id', async (req, res) => {
    try {
        const { timesheet_id } = req.params;
        const { rejection_reason } = req.body;
        
        if (!req.user || (req.user.role !== 'Admin' && req.user.role !== 'Principal')) {
            return res.status(403).json({ error: 'Insufficient permissions' });
        }
        
        const client = await pool.connect();
        try {
            await client.query('BEGIN');
            
            // Reject the timesheet
            const result = await client.query(`
                UPDATE emp_timesheet SET
                    status = 'rejected',
                    rejection_reason = $1,
                    rejected_by = $2,
                    rejected_at = CURRENT_TIMESTAMP,
                    updated_by = $2
                WHERE timesheet_id = $3
                RETURNING *
            `, [rejection_reason, req.user.user_id, timesheet_id]);
            
            if (result.rows.length === 0) {
                await client.query('ROLLBACK');
                return res.status(404).json({ error: 'Timesheet not found' });
            }
            
            // Block employee access to this project
            const timesheet = result.rows[0];
            await client.query(`
                INSERT INTO timesheet_project_access (employee_id, project_id, has_access, blocked_reason, blocked_by, blocked_at)
                VALUES ($1, $2, false, $3, $4, CURRENT_TIMESTAMP)
                ON CONFLICT (employee_id, project_id) 
                DO UPDATE SET 
                    has_access = false,
                    blocked_reason = $3,
                    blocked_by = $4,
                    blocked_at = CURRENT_TIMESTAMP
            `, [timesheet.employee_id, timesheet.project_id, rejection_reason, req.user.user_id]);
            
            await client.query('COMMIT');
            res.json({ message: 'Timesheet rejected and access blocked', timesheet: result.rows[0] });
        } catch (error) {
            await client.query('ROLLBACK');
            throw error;
        } finally {
            client.release();
        }
    } catch (error) {
        console.error('Error rejecting timesheet:', error);
        res.status(500).json({ error: 'Failed to reject timesheet' });
    }
});

// Restore employee access to project (Admin only)
app.post('/restore-access', async (req, res) => {
    try {
        const { employee_id, project_id } = req.body;
        
        if (!req.user || req.user.role !== 'Admin') {
            return res.status(403).json({ error: 'Admin access required' });
        }
        
        await pool.query(`
            UPDATE timesheet_project_access SET
                has_access = true,
                blocked_reason = NULL,
                blocked_by = NULL,
                blocked_at = NULL
            WHERE employee_id = $1 AND project_id = $2
        `, [employee_id, project_id]);
        
        res.json({ message: 'Access restored successfully' });
    } catch (error) {
        console.error('Error restoring access:', error);
        res.status(500).json({ error: 'Failed to restore access' });
    }
});

// Get timesheet analytics
app.get('/analytics', async (req, res) => {
    try {
        const { start_date, end_date, project_id, employee_id } = req.query;
        
        let query = `
            SELECT 
                p.job_name,
                pc.code as job_code,
                e.emp_name,
                SUM(t.total_hours) as total_hours,
                COUNT(DISTINCT t.week_start_date) as weeks_worked,
                AVG(t.total_hours) as avg_weekly_hours
            FROM emp_timesheet t
            JOIN projects p ON t.project_id = p.project_id
            LEFT JOIN project_codes pc ON p.project_id = pc.project_id AND pc.is_current = true
            JOIN employees e ON t.employee_id = e.employee_id
            WHERE t.status = 'approved'
        `;
        
        const params = [];
        let paramCount = 1;
        
        if (start_date) {
            query += ` AND t.week_start_date >= $${paramCount}`;
            params.push(start_date);
            paramCount++;
        }
        
        if (end_date) {
            query += ` AND t.week_end_date <= $${paramCount}`;
            params.push(end_date);
            paramCount++;
        }
        
        if (project_id) {
            query += ` AND t.project_id = $${paramCount}`;
            params.push(project_id);
            paramCount++;
        }
        
        if (employee_id) {
            query += ` AND t.employee_id = $${paramCount}`;
            params.push(employee_id);
            paramCount++;
        }
        
        query += ` GROUP BY p.job_name, pc.code, e.emp_name ORDER BY total_hours DESC`;
        
        const result = await pool.query(query, params);
        res.json(result.rows);
    } catch (error) {
        console.error('Error fetching analytics:', error);
        res.status(500).json({ error: 'Failed to fetch analytics' });
    }
});

// Generate PDF report
function generatePDFReport(timesheetData, reportType, startDate, endDate) {
    return new Promise((resolve, reject) => {
        try {
            const doc = new PDFDocument();
            const fileName = `timesheet_${reportType}_${moment().format('YYYY-MM-DD')}.pdf`;
            const filePath = path.join(__dirname, '../temp', fileName);
            
            // Ensure temp directory exists
            if (!fs.existsSync(path.dirname(filePath))) {
                fs.mkdirSync(path.dirname(filePath), { recursive: true });
            }
            
            doc.pipe(fs.createWriteStream(filePath));
            
            // Header
            doc.fontSize(20).text('Timesheet Report', 50, 50);
            doc.fontSize(14).text(`Report Type: ${reportType.toUpperCase()}`, 50, 80);
            doc.text(`Period: ${moment(startDate).format('MMM DD, YYYY')} - ${moment(endDate).format('MMM DD, YYYY')}`, 50, 100);
            doc.text(`Generated: ${moment().format('MMM DD, YYYY HH:mm')}`, 50, 120);
            
            // Table headers
            let yPosition = 160;
            doc.fontSize(10)
               .text('Employee', 50, yPosition)
               .text('Project', 150, yPosition)
               .text('Job Code', 250, yPosition)
               .text('Week Start', 320, yPosition)
               .text('Total Hours', 400, yPosition)
               .text('Status', 480, yPosition);
            
            // Draw line under headers
            doc.moveTo(50, yPosition + 15).lineTo(550, yPosition + 15).stroke();
            yPosition += 25;
            
            // Data rows
            let grandTotal = 0;
            timesheetData.forEach((row, index) => {
                if (yPosition > 700) {
                    doc.addPage();
                    yPosition = 50;
                }
                
                doc.text(row.emp_name || 'N/A', 50, yPosition)
                   .text(row.job_name || 'N/A', 150, yPosition)
                   .text(row.job_code || 'N/A', 250, yPosition)
                   .text(moment(row.week_start_date).format('MM/DD/YY'), 320, yPosition)
                   .text(row.total_hours?.toString() || '0', 400, yPosition)
                   .text(row.status || 'N/A', 480, yPosition);
                
                grandTotal += parseFloat(row.total_hours) || 0;
                yPosition += 20;
            });
            
            // Total
            yPosition += 10;
            doc.moveTo(50, yPosition).lineTo(550, yPosition).stroke();
            yPosition += 15;
            doc.fontSize(12).text(`Grand Total Hours: ${grandTotal.toFixed(2)}`, 400, yPosition);
            
            doc.end();
            
            doc.on('end', () => {
                resolve(filePath);
            });
            
        } catch (error) {
            reject(error);
        }
    });
}

// Send weekly/monthly reports automatically
app.post('/send-auto-report', async (req, res) => {
    try {
        const { reportType } = req.body; // 'weekly' or 'monthly'
        
        let startDate, endDate;
        if (reportType === 'weekly') {
            startDate = moment().startOf('week');
            endDate = moment().endOf('week');
        } else {
            startDate = moment().startOf('month');
            endDate = moment().endOf('month');
        }
        
        // Get all approved timesheets for the period
        const result = await pool.query(`
            SELECT 
                t.*,
                p.job_name,
                pc.code as job_code,
                e.emp_name
            FROM emp_timesheet t
            JOIN projects p ON t.project_id = p.project_id
            LEFT JOIN project_codes pc ON p.project_id = pc.project_id AND pc.is_current = true
            JOIN employees e ON t.employee_id = e.employee_id
            WHERE t.status = 'approved'
            AND t.week_start_date >= $1
            AND t.week_end_date <= $2
            ORDER BY e.emp_name, p.job_name, t.week_start_date
        `, [startDate.format('YYYY-MM-DD'), endDate.format('YYYY-MM-DD')]);
        
        if (result.rows.length === 0) {
            return res.json({ message: 'No data found for the specified period' });
        }
        
        // Generate PDF
        const pdfPath = await generatePDFReport(
            result.rows, 
            reportType, 
            startDate.toDate(), 
            endDate.toDate()
        );
        
        // Send email to admin
        const adminEmail = process.env.ADMIN_EMAIL || 'admin@company.com';
        const mailOptions1 = {
            from: process.env.EMAIL_USER,
            to: adminEmail,
            subject: `${reportType.charAt(0).toUpperCase() + reportType.slice(1)} Timesheet Report - ${startDate.format('MMM DD, YYYY')}`,
            text: `Please find attached the ${reportType} timesheet report for the period ${startDate.format('MMM DD, YYYY')} to ${endDate.format('MMM DD, YYYY')}.`,
            attachments: [{
                filename: path.basename(pdfPath),
                path: pdfPath
            }]
        };
        
        await transporter.sendMail(mailOptions1);
        
        // Clean up temp file
        fs.unlinkSync(pdfPath);
        
        res.json({ message: `${reportType} report sent successfully to admin` });
    } catch (error) {
        console.error('Error sending auto report:', error);
        res.status(500).json({ error: 'Failed to send report' });
    }
});

// Send custom project report
app.post('/send-project-report', async (req, res) => {
    try {
        const { project_id, start_date, end_date, recipient_email, report_type } = req.body;
        
        // Get project details
        const projectResult = await pool.query(`
            SELECT p.*, pc.code as job_code, c.cust_name, c.email as client_email
            FROM projects p
            LEFT JOIN project_codes pc ON p.project_id = pc.project_id AND pc.is_current = true
            LEFT JOIN customers c ON p.customer_id = c.customer_id
            WHERE p.project_id = $1
        `, [project_id]);
        
        if (projectResult.rows.length === 0) {
            return res.status(404).json({ error: 'Project not found' });
        }
        
        const project = projectResult.rows[0];
        
        // Get timesheet data for the project
        const timesheetResult = await pool.query(`
            SELECT 
                t.*,
                e.emp_name,
                tk.task_name
            FROM emp_timesheet t
            JOIN employees e ON t.employee_id = e.employee_id
            LEFT JOIN tasks tk ON t.task_id = tk.task_id
            WHERE t.project_id = $1
            AND t.status = 'approved'
            AND t.week_start_date >= $2
            AND t.week_end_date <= $3
            ORDER BY t.week_start_date, e.emp_name
        `, [project_id, start_date, end_date]);
        
        if (timesheetResult.rows.length === 0) {
            return res.json({ message: 'No timesheet data found for the specified project and period' });
        }
        
        // Generate PDF
        const pdfPath = await generatePDFReport(
            timesheetResult.rows.map(row => ({
                ...row,
                job_name: project.job_name,
                job_code: project.job_code
            })),
            `${report_type} Project Report`,
            new Date(start_date),
            new Date(end_date)
        );
        
        // Prepare recipient list
        const recipients = [recipient_email];
        if (project.client_email && recipient_email !== project.client_email) {
            recipients.push(project.client_email);
        }
        
        // Send email
        const mailOptions1 = {
            from: process.env.EMAIL_USER,
            to: recipients.join(', '),
            subject: `${project.job_name} - ${report_type} Timesheet Report (${moment(start_date).format('MMM DD')} - ${moment(end_date).format('MMM DD, YYYY')})`,
            html: `
                <h3>Project Timesheet Report</h3>
                <p><strong>Project:</strong> ${project.job_name}</p>
                <p><strong>Job Code:</strong> ${project.job_code || 'N/A'}</p>
                <p><strong>Client:</strong> ${project.cust_name || 'N/A'}</p>
                <p><strong>Period:</strong> ${moment(start_date).format('MMM DD, YYYY')} - ${moment(end_date).format('MMM DD, YYYY')}</p>
                <p><strong>Total Hours:</strong> ${timesheetResult.rows.reduce((sum, row) => sum + parseFloat(row.total_hours || 0), 0).toFixed(2)}</p>
                <p>Please find the detailed timesheet report attached.</p>
                <p>Best regards,<br/>Project Management Team</p>
            `,
            attachments: [{
                filename: `${project.job_name.replace(/\s+/g, '_')}_timesheet_${moment().format('YYYY-MM-DD')}.pdf`,
                path: pdfPath
            }]
        };
        
        await transporter.sendMail(mailOptions1);
        
        // Clean up temp file
        fs.unlinkSync(pdfPath);
        
        res.json({ 
            message: `Project report sent successfully to ${recipients.join(', ')}`,
            total_hours: timesheetResult.rows.reduce((sum, row) => sum + parseFloat(row.total_hours || 0), 0)
        });
    } catch (error) {
        console.error('Error sending project report:', error);
        res.status(500).json({ error: 'Failed to send project report' });
    }
});

// Get tasks
app.get('/tasks', async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT * FROM tasks 
            WHERE is_active = true 
            ORDER BY task_name
        `);
        res.json(result.rows);
    } catch (error) {
        console.error('Error fetching tasks:', error);
        res.status(500).json({ error: 'Failed to fetch tasks' });
    }
});

// Delete timesheet entry
app.delete('/:timesheet_id', async (req, res) => {
    try {
        const { timesheet_id } = req.params;
        
        // Check if user has permission to delete
        const timesheetCheck = await pool.query(`
            SELECT employee_id, status FROM emp_timesheet WHERE timesheet_id = $1
        `, [timesheet_id]);
        
        if (timesheetCheck.rows.length === 0) {
            return res.status(404).json({ error: 'Timesheet not found' });
        }
        
        const timesheet = timesheetCheck.rows[0];
        
        // Only allow deletion of own draft timesheets or admin can delete any
        if (req.user.role !== 'Admin' && 
            (timesheet.employee_id !== req.user.employee_id || timesheet.status !== 'draft')) {
            return res.status(403).json({ error: 'Cannot delete this timesheet' });
        }
        
        await pool.query('DELETE FROM emp_timesheet WHERE timesheet_id = $1', [timesheet_id]);
        res.json({ message: 'Timesheet deleted successfully' });
    } catch (error) {
        console.error('Error deleting timesheet:', error);
        res.status(500).json({ error: 'Failed to delete timesheet' });
    }
});

// Bulk submit timesheets for a week
app.post('/bulk-submit', async (req, res) => {
    try {
        const { employee_id, week_start_date } = req.body;
        
        const result = await pool.query(`
            UPDATE emp_timesheet SET
                status = 'submitted',
                submitted_at = CURRENT_TIMESTAMP,
                updated_by = $1
            WHERE employee_id = $2 
            AND week_start_date = $3 
            AND status = 'draft'
            RETURNING *
        `, [req.user?.user_id, employee_id, week_start_date]);
        
        res.json({ 
            message: `${result.rows.length} timesheets submitted successfully`,
            timesheets: result.rows 
        });
    } catch (error) {
        console.error('Error bulk submitting timesheets:', error);
        res.status(500).json({ error: 'Failed to submit timesheets' });
    }
});

// Get employee timesheet summary
app.get('/summary/:employee_id', async (req, res) => {
    try {
        const { employee_id } = req.params;
        const { start_date, end_date } = req.query;
        
        let query = `
            SELECT 
                COUNT(*) as total_entries,
                SUM(total_hours) as total_hours,
                COUNT(CASE WHEN status = 'draft' THEN 1 END) as draft_count,
                COUNT(CASE WHEN status = 'submitted' THEN 1 END) as submitted_count,
                COUNT(CASE WHEN status = 'approved' THEN 1 END) as approved_count,
                COUNT(CASE WHEN status = 'rejected' THEN 1 END) as rejected_count
            FROM emp_timesheet 
            WHERE employee_id = $1
        `;
        
        const params = [employee_id];
        let paramCount = 2;
        
        if (start_date) {
            query += ` AND week_start_date >= ${paramCount}`;
            params.push(start_date);
            paramCount++;
        }
        
        if (end_date) {
            query += ` AND week_end_date <= ${paramCount}`;
            params.push(end_date);
            paramCount++;
        }
        
        const result = await pool.query(query, params);
        res.json(result.rows[0]);
    } catch (error) {
        console.error('Error fetching timesheet summary:', error);
        res.status(500).json({ error: 'Failed to fetch timesheet summary' });
    }
});

// Schedule automatic weekly reports (runs every Monday at 9 AM)
cron.schedule('0 9 * * 1', async () => {
    try {
        console.log('Sending weekly timesheet report...');
        
        const startDate = moment().subtract(1, 'week').startOf('week');
        const endDate = moment().subtract(1, 'week').endOf('week');
        
        const result = await pool.query(`
            SELECT 
                t.*,
                p.job_name,
                pc.code as job_code,
                e.emp_name
            FROM emp_timesheet t
            JOIN projects p ON t.project_id = p.project_id
            LEFT JOIN project_codes pc ON p.project_id = pc.project_id AND pc.is_current = true
            JOIN employees e ON t.employee_id = e.employee_id
            WHERE t.status = 'approved'
            AND t.week_start_date >= $1
            AND t.week_end_date <= $2
            ORDER BY e.emp_name, p.job_name, t.week_start_date
        `, [startDate.format('YYYY-MM-DD'), endDate.format('YYYY-MM-DD')]);
        
        if (result.rows.length > 0) {
            const pdfPath = await generatePDFReport(
                result.rows,
                'weekly',
                startDate.toDate(),
                endDate.toDate()
            );
            
            const adminEmail = process.env.ADMIN_EMAIL || 'admin@company.com';
            const mailOptions1 = {
                from: process.env.EMAIL_USER,
                to: adminEmail,
                subject: `Weekly Timesheet Report - ${startDate.format('MMM DD, YYYY')}`,
                text: `Please find attached the weekly timesheet report for ${startDate.format('MMM DD, YYYY')} to ${endDate.format('MMM DD, YYYY')}.`,
                attachments: [{
                    filename: `weekly_timesheet_${startDate.format('YYYY-MM-DD')}.pdf`,
                    path: pdfPath
                }]
            };
            
            await transporter.sendMail(mailOptions1);
            fs.unlinkSync(pdfPath);
            console.log('Weekly report sent successfully');
        }
    } catch (error) {
        console.error('Error sending weekly report:', error);
    }
});

// Schedule automatic monthly reports (runs on 1st of every month at 9 AM)
cron.schedule('0 9 1 * *', async () => {
    try {
        console.log('Sending monthly timesheet report...');
        
        const startDate = moment().subtract(1, 'month').startOf('month');
        const endDate = moment().subtract(1, 'month').endOf('month');
        
        const result = await pool.query(`
            SELECT 
                t.*,
                p.job_name,
                pc.code as job_code,
                e.emp_name
            FROM emp_timesheet t
            JOIN projects p ON t.project_id = p.project_id
            LEFT JOIN project_codes pc ON p.project_id = pc.project_id AND pc.is_current = true
            JOIN employees e ON t.employee_id = e.employee_id
            WHERE t.status = 'approved'
            AND t.week_start_date >= $1
            AND t.week_end_date <= $2
            ORDER BY e.emp_name, p.job_name, t.week_start_date
        `, [startDate.format('YYYY-MM-DD'), endDate.format('YYYY-MM-DD')]);
        
        if (result.rows.length > 0) {
            const pdfPath = await generatePDFReport(
                result.rows,
                'monthly',
                startDate.toDate(),
                endDate.toDate()
            );
            
            const adminEmail = process.env.ADMIN_EMAIL
            const mailOptions11 = {
                from: process.env.ADMIN_EMAIL,
                to: process.env.ADMIN_EMAIL,
                subject: `Monthly Timesheet Report - ${startDate.format('MMM YYYY')}`,
                text: `Please find attached the monthly timesheet report for ${startDate.format('MMM YYYY')}.`,
                attachments: [{
                    filename: `monthly_timesheet_${startDate.format('YYYY-MM')}.pdf`,
                    path: pdfPath
                }]
            };
            
            await transporter.sendMail(mailOptions1);
            fs.unlinkSync(pdfPath);
            console.log('Monthly report sent successfully');
        }
    } catch (error) {
        console.error('Error sending monthly report:', error);
    }
});

// Error handling middleware
app.use((error, req, res, next) => {
  console.error('Unhandled error:', error);
  res.status(500).json({ error: 'Internal server error' });
});
module.exports = {
  generateProjectCode,
  updateProjectCode,
  addRecordTracking
};
// Start server
app.listen(port, () => {
  console.log(`Server running on port ${port}`);
  console.log(`Allowed origins:`, allowedOrigins);
}); 