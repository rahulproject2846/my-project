// src/components/RequireRole.js
import { useAuth } from '../hooks/useAuth';

const RequireRole = ({ allowedRoles, children }) => {
    const { hasRole } = useAuth();

    if (hasRole(allowedRoles)) {
        return children; // যদি অনুমতি থাকে, তাহলে চাইল্ড কম্পোনেন্ট দেখান
    }

    return null; // নাহলে কিছুই দেখাবেন না
};

export default RequireRole;