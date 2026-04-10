import { useState } from "react";

function useSaveState(initialTimestamp = null) {
  const [saveState, setSaveState] = useState("idle");
  const [lastSavedAt, setLastSavedAt] = useState(initialTimestamp);

  const markSaving = () => setSaveState("saving");
  const markSaved = (timestamp) => {
    setSaveState("saved");
    setLastSavedAt(timestamp || new Date().toISOString());
  };

  return {
    saveState,
    lastSavedAt,
    markSaving,
    markSaved,
  };
}

export default useSaveState;
