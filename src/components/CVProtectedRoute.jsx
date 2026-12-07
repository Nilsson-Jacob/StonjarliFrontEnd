import { Navigate } from "react-router-dom";
import { supabase } from "./CVsupabaseClient";
import { useEffect, useState } from "react";

export default function CVProtectedRoute({ children }) {
  const [loading, setLoading] = useState(true);
  const [session, setSession] = useState(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });
  }, []);

  if (loading) return null;

  if (!session) {
    return <Navigate to="/cvauth" replace />;
  }

  return children;
}
