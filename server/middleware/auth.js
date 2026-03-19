const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Company = require('../models/Company');
const Department = require('../models/Department');

const verifyAndCreateUser = async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'No token provided' });
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.decode(token);
    if (!decoded) return res.status(401).json({ error: 'Invalid token from headers' });

    req.user = decoded;
    req.userId = decoded.user_id;

    const requiredFields = {
      user_id: req.userId,
      name: decoded.name,
      email: decoded.email,
      org_id: decoded.org_id,
      company_id: decoded.company_id,
      department_id: decoded.department_id,
    };

    for (const [field, value] of Object.entries(requiredFields)) {
      if (
        value === undefined ||
        value === null ||
        (typeof value === "string" && value.trim() === "")
      ) {
        return res.status(400).json({
          error: `Token missing ${field}`
        });
      }
    }

    // Load names from DB
    const [companyDoc, departmentDoc] = await Promise.all([
      decoded.company_id
        ? Company.findOne({ company_id: decoded.company_id })
        : null,
      decoded.department_id
        ? Department.findOne({ department_id: decoded.department_id })
        : null
    ]);

    const companyName = companyDoc ? companyDoc.company_name : null;
    const departmentName = departmentDoc ? departmentDoc.department_name : null;

    // Validate department / company existence (before saving user)
    if (!departmentName) {
      return res.status(400).json({
        error: 'Invalid department_id',
        message: `Department with id ${decoded.department_id} does not exist. Create department first before assigning user.`
      });
    }

    if (!companyName) {
      return res.status(400).json({
        error: 'Invalid company_id',
        message: `Company with id ${decoded.company_id} does not exist. Create company first before assigning user.`
      });
    }

    // Find existing user
    let user = await User.findOne({ user_id: req.userId });

    if (!user) {
      user = new User({
        user_id: req.userId,
        username: decoded.name,
        email: decoded.email,
        name: decoded.name,
        org_id: decoded.org_id || 0,

        company_id: decoded.company_id || 0,
        company_name: companyName || "",

        department_id: decoded.department_id || 0,
        department_name: departmentName || "",

        role: decoded.app_permission || 'user'
      });

      await user.save();
    } else {
      let updated = false;

      // Only update if values differ
      function updateIfChanged(doc, field, newValue) {
        if (
          newValue !== undefined &&
          newValue !== null &&
          doc[field] !== newValue
        ) {
          doc[field] = newValue;
          updated = true;
        }
      }

      updateIfChanged(user, "username", decoded.name);
      updateIfChanged(user, "email", decoded.email);
      updateIfChanged(user, "name", decoded.name);

      updateIfChanged(user, "org_id", decoded.org_id || 0);
      updateIfChanged(user, "company_id", decoded.company_id || 0);
      updateIfChanged(user, "company_name", companyName);

      updateIfChanged(user, "department_id", decoded.department_id || 0);
      updateIfChanged(user, "department_name", departmentName);

      updateIfChanged(user, "role", decoded.app_permission || "user");

      if (updated) {
        await user.save();
      }
    }

    req.dbUser = user;
    next();

  } catch (err) {
    console.error('Error decoding token:', err);
    res.status(401).json({ error: err.message });
  }
};

module.exports = verifyAndCreateUser;
