import { useEffect, useState } from "react";
import { Check, Copy, RefreshCw, RotateCcw, Settings2 } from "lucide-react";
import {
  buildShareablePlaygroundUrl,
  getBackendUrl,
  hasCustomBackendUrl,
  resetRuntimeBackendUrl,
  setRuntimeBackendUrl,
} from "../utils/backendConfig";

interface StatusBadgeProps {
  online: boolean;
  checking?: boolean;
  device?: string | null;
  onRefresh?: () => void;
}

export default function StatusBadge({
  online,
  checking = false,
  device = null,
  onRefresh,
}: StatusBadgeProps) {
  const [open, setOpen] = useState(false);
  const [urlInput, setUrlInput] = useState(() => getBackendUrl());
  const [formError, setFormError] = useState("");
  const [copied, setCopied] = useState(false);
  const [isCustom, setIsCustom] = useState(() => hasCustomBackendUrl());

  useEffect(() => {
    setUrlInput(getBackendUrl());
    setIsCustom(hasCustomBackendUrl());
  }, [open, online]);

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setFormError("");
    try {
      const saved = setRuntimeBackendUrl(urlInput);
      setUrlInput(saved);
      setIsCustom(true);
      setOpen(false);
      onRefresh?.();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Invalid backend URL.");
    }
  }

  function handleReset() {
    setFormError("");
    const fallback = resetRuntimeBackendUrl();
    setUrlInput(fallback);
    setIsCustom(false);
    setOpen(false);
    onRefresh?.();
  }

  async function handleCopyShareLink() {
    try {
      const shareUrl = buildShareablePlaygroundUrl(getBackendUrl());
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setFormError("Could not copy link automatically. You can share the URL with ?backend=...");
    }
  }

  const label = checking
    ? "Checking backend..."
    : online
      ? `Backend connected${device ? ` (${device.toUpperCase()})` : ""}`
      : "Backend offline";

  return (
    <div className="status-wrapper">
      <div className="status-controls">
        <span
          className={`status-badge ${checking ? "checking" : online ? "online" : "offline"}`}
          title={`Active backend: ${getBackendUrl()}`}
        >
          <span className="status-dot" />
          {label}
        </span>

        <button
          type="button"
          className="backend-config-trigger"
          onClick={() => setOpen((prev) => !prev)}
          aria-expanded={open}
          aria-label="Configure backend URL"
        >
          <Settings2 size={13} />
          <span>Backend URL</span>
        </button>

        {onRefresh && (
          <button
            type="button"
            className="backend-refresh-btn"
            onClick={onRefresh}
            aria-label="Recheck backend connection"
            title="Recheck backend connection"
          >
            <RefreshCw size={13} className={checking ? "spin" : ""} />
          </button>
        )}
      </div>

      {open && (
        <form className="backend-popover" onSubmit={handleSave}>
          <div className="backend-popover-header">
            <strong>Colab / Backend URL</strong>
            <span>Change runtime endpoint without rebuilding</span>
          </div>
          <div className="backend-popover-row">
            <input
              type="url"
              aria-label="Backend API URL"
              value={urlInput}
              onChange={(e) => {
                setUrlInput(e.target.value);
                if (formError) setFormError("");
              }}
              placeholder="https://your-tunnel.trycloudflare.com"
            />
            <button type="submit" className="primary-button compact-btn">
              Connect
            </button>
          </div>
          {formError && <p className="backend-popover-error">{formError}</p>}
          <div className="backend-popover-footer">
            <button type="button" className="details-toggle-btn" onClick={() => { void handleCopyShareLink(); }}>
              {copied ? <Check size={12} /> : <Copy size={12} />}
              {copied ? "Share link copied!" : "Copy shareable link"}
            </button>
            {isCustom && (
              <button type="button" className="details-toggle-btn" onClick={handleReset}>
                <RotateCcw size={12} /> Reset to default
              </button>
            )}
          </div>
        </form>
      )}
    </div>
  );
}
