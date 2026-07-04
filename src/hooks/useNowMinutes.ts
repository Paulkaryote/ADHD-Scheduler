import { useEffect, useState } from "react";

import { minutesNow } from "../store/scheduling";

/** Minutes from midnight, refreshed every 30 seconds. */
export function useNowMinutes(): number {
  const [now, setNow] = useState(minutesNow());
  useEffect(() => {
    const id = setInterval(() => setNow(minutesNow()), 30_000);
    return () => clearInterval(id);
  }, []);
  return now;
}
