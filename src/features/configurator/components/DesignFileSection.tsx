"use client";

import { downloadBlob } from "@/shared/utils/download";
import { FileDown, FileJson, FileUp } from "lucide-react";
import { useRef, useState, type ChangeEvent } from "react";
import { Accordion } from "@/shared/ui/Accordion";
import { Button } from "@/shared/ui/Button";
import { VIEWS } from "../config/catalog";
import type { LabConfig } from "../config/product.schema";
import { parseLabConfigDetailed } from "../config/serialize";

import { selectLabConfig, useConfiguratorStore } from "../state/configuratorStore";

/** A design file is the config plus, at most, one embedded logo (≤ 512K chars): 1 MB is ample. */
const MAX_FILE_BYTES = 1024 * 1024;

function slug(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "design";
}

type Pending = { config: LabConfig; fileName: string };

/**
 * Save and load the whole design as JSON: the schema version, both
 * products, the tablet, and the logo embedded as its stored (validated,
 * size-capped) data URL, so a file restores everything on its own.
 * Imports are validated with the same schema as saved sessions, and
 * replace the current design only after confirmation.
 */
export function DesignFileSection() {
  const loadConfig = useConfiguratorStore((s) => s.loadConfig);
  const input = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<Pending | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [status, setStatus] = useState<string | null>(null);

  const exportJson = () => {
    const config = selectLabConfig(useConfiguratorStore.getState());
    const json = `${JSON.stringify(config, null, 2)}\n`;
    const name = config[config.activeProduct].text.productName;
    downloadBlob(new Blob([json], { type: "application/json" }), `bask-lab-design-${slug(name)}.json`);
    setErrors([]);
    setStatus(config.logo ? "Design saved, logo included." : "Design saved.");
  };

  const onFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setPending(null);
    setStatus(null);
    if (file.size > MAX_FILE_BYTES) {
      setErrors([`That file is ${Math.round(file.size / 1024)} KB; design files are at most 1 MB.`]);
      return;
    }
    let data: unknown;
    try {
      data = JSON.parse(await file.text());
    } catch {
      setErrors(["That file isn't valid JSON."]);
      return;
    }
    const result = parseLabConfigDetailed(data);
    if (!result.ok) {
      setErrors(["That file isn't a valid BASK Product Lab design. Nothing was changed.", ...result.errors.slice(0, 4)]);
      return;
    }
    setErrors([]);
    setPending({ config: result.config, fileName: file.name });
  };

  const replace = () => {
    if (!pending) return;
    loadConfig(pending.config);
    setStatus(`Loaded ${pending.fileName}.`);
    setPending(null);
  };

  return (
    <Accordion title="Design File" icon={<FileJson className="size-4" />} summary="Save or load this design as JSON">
      <input
        ref={input}
        type="file"
        accept=".json,application/json"
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={onFile}
      />
      <div className="grid grid-cols-2 gap-2">
        <Button variant="outline" size="sm" onClick={exportJson}>
          <FileDown aria-hidden className="size-4" />
          Export JSON
        </Button>
        <Button variant="outline" size="sm" onClick={() => input.current?.click()}>
          <FileUp aria-hidden className="size-4" />
          Import JSON
        </Button>
      </div>

      {pending && (
        <div role="alertdialog" aria-label="Replace current design?" className="space-y-3 rounded-xl border border-accent/30 bg-accent-soft/50 p-3">
          <p className="text-sm text-ink">
            Replace your current design with <span className="font-medium">{pending.fileName}</span>?{" "}
            <span className="text-muted">
              ({VIEWS[pending.config.activeProduct].label}, “{pending.config[pending.config.activeProduct].text.productName}”
              {pending.config.logo ? ", with logo" : ""})
            </span>
          </p>
          <div className="grid grid-cols-2 gap-2">
            <Button variant="outline" size="sm" onClick={() => setPending(null)}>
              Keep current
            </Button>
            <Button variant="primary" size="sm" onClick={replace}>
              Replace design
            </Button>
          </div>
        </div>
      )}

      {errors.length > 0 && (
        <div role="alert" className="space-y-1 text-xs text-red-700">
          {errors.map((error, i) => (
            <p key={i} className={i === 0 ? "font-medium" : "break-words"}>
              {error}
            </p>
          ))}
        </div>
      )}
      {status && !pending && errors.length === 0 && (
        <p role="status" className="text-xs text-muted">
          {status}
        </p>
      )}
      <p className="text-xs text-muted">
        The file holds every setting and embeds the logo (as the processed image), so it restores the design on its own.
      </p>
    </Accordion>
  );
}
