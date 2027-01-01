import { Button } from "@mui/material";
import { lazy, Suspense, useState } from "react";

import type { PowerProfile } from "../../types/PowerProfile";

const FeedbackDialog = lazy(() =>
  import("./FeedbackDialog").then((module) => ({ default: module.FeedbackDialog })),
);

type Props = { profile: PowerProfile; variant?: string };

export const ProfileFeedback = (props: Props) => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="outlined" aria-haspopup="dialog" onClick={() => setOpen(true)}>
        Report a profile issue
      </Button>
      {open && (
        <Suspense fallback={<span role="status">Loading feedback form…</span>}>
          <FeedbackDialog {...props} onClose={() => setOpen(false)} />
        </Suspense>
      )}
    </>
  );
};
