"use client";

import { useEffect, useState } from "react";
import Loader from "../app/loader";

export default function StartupLoader() {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const timer = window.setTimeout(() => setVisible(false), 8000);
    return () => window.clearTimeout(timer);
  }, []);

  if (!visible) return null;

  return <Loader />;
}
