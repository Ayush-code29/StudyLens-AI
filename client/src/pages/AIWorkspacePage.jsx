import { useEffect, useState } from "react";
import { Navigate, useLocation } from "react-router-dom";
import AIWorkspace from "../components/ai/AIWorkspace";
import { restoreSession } from "../lib/api";

export default function AIWorkspacePage() {
  const location = useLocation();
  const [status, setStatus] = useState("loading");

  useEffect(() => {
    restoreSession().then(() => setStatus("ready"), () => setStatus("guest"));
  }, []);

  if (status === "loading") return null;
  if (status === "guest") {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  }
  return <AIWorkspace />;
}