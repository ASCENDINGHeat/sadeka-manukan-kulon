import React from "react";
import { ExternalLink, FileText } from "lucide-react";

interface FilePreviewLinkProps {
  documentId: number;
  fileName: string;
  sizeBytes?: number;
}

export function FilePreviewLink({
  documentId,
  fileName,
  sizeBytes,
}: FilePreviewLinkProps) {
  return (
    <a
      href={`/api/files/${documentId}`}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs text-[var(--text-primary)] shadow-2xs hover:border-[var(--border-strong)] hover:bg-[var(--bg-subtle)] transition-colors min-w-0"
    >
      <FileText className="h-3.5 w-3.5 text-[var(--text-secondary)] shrink-0" />
      <span className="truncate max-w-xs font-medium">{fileName}</span>
      {sizeBytes !== undefined && (
        <span className="text-[11px] text-[var(--text-muted)] shrink-0 tabular-nums">
          ({(sizeBytes / 1024).toFixed(0)} KB)
        </span>
      )}
      <ExternalLink className="h-3 w-3 text-[var(--text-muted)] shrink-0" />
    </a>
  );
}
