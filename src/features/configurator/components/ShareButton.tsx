"use client";

import { Check, Link2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/shared/ui/Button";
import { buildShareUrl } from "../config/serialize";
import { selectLabConfig, useConfiguratorStore } from "../state/configuratorStore";

type Feedback = { kind: "copied"; omittedLogo: boolean } | { kind: "manual"; url: string; omittedLogo: boolean } | null;

const LOGO_NOTE = "The logo isn't included in links. Use Design File → Export JSON to share it.";

/**
 * "Share": copies a link that opens this exact design (see buildShareUrl).
 * If the clipboard isn't available, the link is shown selected so it can be
 * copied by hand.
 */
export function ShareButton() {
  const [feedback, setFeedback] = useState<Feedback>(null);
  const field = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (feedback?.kind !== "copied") return;
    const timer = setTimeout(() => setFeedback(null), feedback.omittedLogo ? 6000 : 2500);
    return () => clearTimeout(timer);
  }, [feedback]);

  useEffect(() => {
    if (feedback?.kind === "manual") field.current?.select();
  }, [feedback]);

  const share = async () => {
    const config = selectLabConfig(useConfiguratorStore.getState());
    const { url, omittedLogo } = buildShareUrl(config, window.location.origin + window.location.pathname);
    try {
      await navigator.clipboard.writeText(url);
      setFeedback({ kind: "copied", omittedLogo });
    } catch {
      setFeedback({ kind: "manual", url, omittedLogo });
    }
  };

  return (
    <div className="relative">
      {/* Icon-only, so the panel title keeps its line; the name and tooltip say what it does. */}
      <Button
        size="sm"
        variant="ghost"
        onClick={share}
        aria-label="Share link to this design"
        title="Share link to this design"
        aria-describedby={feedback ? "share-feedback" : undefined}
        className="w-9 px-0"
      >
        {feedback?.kind === "copied" ? <Check aria-hidden className="size-4" /> : <Link2 aria-hidden className="size-4" />}
      </Button>
      {feedback && (
        <div
          id="share-feedback"
          role="status"
          className="glass-card absolute top-full right-0 z-20 mt-2 w-72 space-y-2 p-3 text-xs text-ink"
        >
          {feedback.kind === "copied" ? (
            <p>Link copied. Anyone with it sees this design.</p>
          ) : (
            <>
              <p>Couldn&apos;t copy automatically. Copy this link:</p>
              <input
                ref={field}
                readOnly
                value={feedback.url}
                aria-label="Share link"
                onFocus={(event) => event.currentTarget.select()}
                className="w-full rounded-lg border border-line bg-white px-2 py-1.5 text-xs text-ink"
              />
              <button type="button" className="text-accent hover:underline" onClick={() => setFeedback(null)}>
                Close
              </button>
            </>
          )}
          {feedback.omittedLogo && <p className="text-muted">{LOGO_NOTE}</p>}
        </div>
      )}
    </div>
  );
}
