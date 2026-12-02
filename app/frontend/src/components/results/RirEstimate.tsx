import { Activity, CircleAlert } from "lucide-react";
import type { Rep } from "../../lib/types";

export function RirEstimate({ rep }: { rep: Rep | undefined }) {
  if (!rep || rep.rir === null) {
    return (
      <section className="surface-card p-5" role="status">
        <h2 className="text-sm font-medium">Repetitions in reserve estimate</h2>
        <p className="mt-2 text-sm text-muted">
          {rep?.prediction_status === "building_history"
            ? "The first three reps build movement history. An estimate can appear after rep 4."
            : "An estimate is unavailable for this rep. Check the video quality guidance above."}
        </p>
      </section>
    );
  }

  const nearLimit = rep.rir <= 2;

  return (
    <section className="surface-card p-5" role="status">
      <div className="flex items-start gap-3">
        {nearLimit ? (
          <CircleAlert size={25} strokeWidth={1.7} className="shrink-0 text-accent" />
        ) : (
          <Activity size={25} strokeWidth={1.7} className="shrink-0 text-accent" />
        )}
        <div>
          <h2 className="text-sm font-medium">Repetitions in reserve estimate</h2>
          <p className="mt-1 text-xl font-bold tracking-[-.03em]">
            {nearLimit
              ? "Estimated 2 or fewer reps remaining"
              : "Reps remaining estimated"}
          </p>
          <p className="mt-2 text-xs leading-5 text-muted">
            Experimental estimate after rep {rep.rep}. It can be wrong and does
            not determine whether another rep is safe.
          </p>
        </div>
      </div>
    </section>
  );
}
