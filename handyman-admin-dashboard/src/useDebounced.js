import { useEffect, useState } from "react";

/** The value once it has stopped changing, so typing doesn't send a request per letter. */
export default function useDebounced(value, delay = 300) {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return settled;
}
