import type { AnalysisResult } from "../../lib/types";

export function ModelMetadata({ result }: { result: AnalysisResult }) {
  return (
    <div className="space-y-2 text-xs leading-5 text-muted">
      {result.warnings.map((w) => (
        <p key={w}>{w}</p>
      ))}
      <details className="surface-card p-5">
        <summary className="cursor-pointer text-sm font-medium text-ink">
          How this estimate works
        </summary>
        <p className="mt-3">
          RepLens estimates repetitions in reserve (RIR), the number of complete
          reps that may remain, from video-derived wrist movement. It does not
          measure physiological fatigue or confirm muscle failure.
        </p>
        <p className="mt-2">
          The model does not take weight lifted, training experience, rest, or
          intended pace as inputs. Its estimates can be wrong.
        </p>
        {result.model && (
          <p className="mt-2">
            {result.model.display_name ?? result.model.family.toUpperCase()} ·{" "}
            {result.model.version} · Experimental model. Held-out participant
            average error: {result.model.participant_mae_reps.toFixed(2)} reps
            {result.model.evaluation_examples &&
            result.model.evaluation_participants
              ? ` on ${result.model.evaluation_examples} quality-filtered examples from ${result.model.evaluation_participants} people`
              : ""}
            . This is not an individual confidence estimate.
            {result.model.evaluated_refit === false &&
              " The app uses a refit on all accepted training examples; that refit has not been independently evaluated."}
          </p>
        )}
      </details>
    </div>
  );
}
