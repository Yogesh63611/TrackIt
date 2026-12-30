import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * Runs an async loader and tracks { data, loading, error }.
 * `deps` re-run it; `reload()` re-runs it manually. Stale responses are ignored,
 * so fast typing in the search box can't show results from an older request.
 */
export default function useFetch(loader, deps = []) {
  const [state, setState] = useState({ data: null, loading: true, error: null })
  const requestId = useRef(0)

  const run = useCallback(() => {
    const id = ++requestId.current
    setState((s) => ({ ...s, loading: true, error: null }))
    loader()
      .then((data) => { if (id === requestId.current) setState({ data, loading: false, error: null }) })
      .catch((error) => { if (id === requestId.current) setState({ data: null, loading: false, error }) })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)

  useEffect(() => { run() }, [run])

  return { ...state, reload: run }
}
