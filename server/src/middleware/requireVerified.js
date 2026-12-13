// Middleware to require that the user is verified before allowing access to certain routes.
export function requireVerified(req, res, next) {
  if (!req.user.isVerified) {
    return res.status(403).json({ message: "Verify your email" });
  }
  next();
}