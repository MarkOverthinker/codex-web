import { useEffect, useState } from "react";

export function useGitFlyout(rightPaneOccupied: boolean) {
  const [flyoutOpen, setFlyoutOpen] = useState(false);
  useEffect(() => {
    if (rightPaneOccupied) setFlyoutOpen(false);
  }, [rightPaneOccupied]);
  return [flyoutOpen, setFlyoutOpen] as const;
}
