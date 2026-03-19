const jwt = require("jsonwebtoken");

const decodeValues = (req, res, next) => {
  let token = null;

  // Authorization header (normal requests)
  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith("Bearer ")
  ) {
    token = req.headers.authorization.split(" ")[1];
  }

  // Query token (EventSource / SSE)
  else if (req.query.token) {
    token = req.query.token; // raw JWT, no Bearer
  }

  if (!token) {
    return res.status(401).json({ error: "No token provided" });
  }

  try {
    const decoded = jwt.decode(token);

    if (!decoded) {
      return res.status(401).json({ error: "Invalid token" });
    }

    req.role = decoded.app_permission;
    next();
  } catch (err) {
    return res.status(401).json({ error: "Invalid token" });
  }
};

module.exports = decodeValues;
