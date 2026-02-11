import jwt from 'jsonwebtoken';
import Session from '../models/Session.js';
import User from '../models/User.js';

const jwtSecret = process.env.JWT_SECRET || "your_fallback_secret_key";

/**
 * Helper Function to extract token from request headers.
 * Checks for 'x-auth-token' and 'Authorization: Bearer' headers.
 * @param {Object} req - The Express request object.
 * @returns {string|null} The extracted token or null if not found.
 */
const getTokenFromHeaders = (req) => {
    let token = req.header('x-auth-token');
    if (!token) {
        const authHeader = req.header('Authorization');
        if (authHeader && authHeader.startsWith('Bearer ')) {
            token = authHeader.slice(7); // Remove 'Bearer ' prefix
        }
    }
    return token;
};

/**
 * Main Authentication Middleware.
 * Ensures a user is authenticated with a valid token and active session.
 * Populates req.user with id, username, email, roles, and permissions.
 * Throws a 401 error if authentication fails.
 */
const auth = async (req, res, next) => {
    const token = getTokenFromHeaders(req);
    
    if (!token) {
        return res.status(401).json({ message: 'No token, authorization denied.' });
    }

    try {
        const session = await Session.findOne({ token });
        if (!session) {
            return res.status(401).json({ message: 'Session expired or invalid. Please log in again.' });
        }

        const decoded = jwt.verify(token, jwtSecret);
        const user = await User.findById(decoded.user.id).populate({
            path: 'roles',
            select: 'name permissions'
        });
        
        if (!user || user.account_status !== 'active') {
            return res.status(401).json({ message: 'User not found or account is not active.' });
        }

        const permissions = user.roles?.flatMap(role => role.permissions || []) || [];
        
        req.user = {
            id: user._id,
            username: user.username,
            email: user.email,
            roles: user.roles?.map(role => role.name) || [],
            permissions: [...new Set(permissions)]
        };
        req.token = token;
        
        // Update session's last active time in the background
        session.updateOne({ lastActiveAt: new Date() }).catch(err => console.error("Failed to update session lastActiveAt:", err));
        
        next();

    } catch (err) {
        // Handle specific JWT errors for better client-side feedback
        if (err.name === 'TokenExpiredError') {
            return res.status(401).json({ message: 'Token has expired. Please log in again.' });
        }
        res.status(401).json({ message: 'Token is not valid.' });
    }
};

/**
 * Optional Authentication Middleware.
 * Attaches user information to the request if a valid token is provided,
 * but does NOT block the request if no token is present or if the token is invalid.
 * This is crucial for public routes that can have enhanced functionality for logged-in users (e.g., creating a transaction).
 */
auth.optional = async (req, res, next) => {
    const token = getTokenFromHeaders(req);

    if (token) {
        try {
            const session = await Session.findOne({ token });
            if (session) {
                const decoded = jwt.verify(token, jwtSecret);
                const user = await User.findById(decoded.user.id).populate({
                    path: 'roles',
                    select: 'name permissions'
                });
                
                if (user && user.account_status === 'active') {
                    const permissions = user.roles?.flatMap(role => role.permissions || []) || [];
                    req.user = {
                        id: user._id,
                        username: user.username,
                        email: user.email,
                        roles: user.roles?.map(role => role.name) || [],
                        permissions: [...new Set(permissions)]
                    };
                    req.token = token;
                    session.updateOne({ lastActiveAt: new Date() }).catch(err => console.error("Failed to update session lastActiveAt:", err));
                }
            }
        } catch (err) {
            // If token is present but invalid, we ignore it and proceed as a guest.
            // This prevents the site from breaking for users with old/bad tokens.
            console.warn('Optional auth: Invalid token provided. Proceeding as guest.');
        }
    }

    next();
};

export default auth;