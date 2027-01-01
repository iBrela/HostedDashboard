import { useCallback, useEffect, useRef, useState } from "react";
import { get, onLive } from "./api";

/**
 * Loads `path` and loads it again when `params` change or a live event of one of the `live` types arrives.
 * Pass null as the path to load nothing. Old data stays visible while new data loads.
 */
export default function useApi(path, params, live) {
  const [state, setState] = useState({ key: null, data: null, error: null, loading: true });
  const latest = useRef(0);
  const query = JSON.stringify(params || {});
  const key = `${path}${query}`;
  const liveTypes = (live || []).join(",");

  const reload = useCallback(async () => {
    const id = ++latest.current;
    if (!path) {
      setState({ key, data: null, error: null, loading: false });
      return;
    }
    setState((old) => ({ ...old, loading: true }));
    try {
      const data = await get(path, JSON.parse(query));
      if (id === latest.current) setState({ key: path, data, error: null, loading: false });
    } catch (error) {
      if (id === latest.current) setState((old) => ({ ...old, error, loading: false }));
    }
  }, [key, path, query]);

  useEffect(() => {
    reload();
    return () => { latest.current += 1; };
  }, [reload]);

  useEffect(() => {
    if (!liveTypes) return undefined;
    const types = liveTypes.split(",");
    let timer = null;
    let started = false;
    const stop = onLive((event) => {
      const reconnected = event.type === "ready" && started;
      if (event.type === "ready") started = true;
      if (!reconnected && !types.includes(event.type)) return;
      clearTimeout(timer);
      timer = setTimeout(reload, 300); // several changes at once cause one reload
    });
    return () => {
      clearTimeout(timer);
      stop();
    };
  }, [liveTypes, reload]);

  // Never show one person's or job's details under another's name.
  const data = state.key === path ? state.data : null;
  return { ...state, data, reload };
}
