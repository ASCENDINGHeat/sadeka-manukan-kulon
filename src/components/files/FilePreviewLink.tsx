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
      className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-800 hover:border-blue-300 hover:bg-blue-50/50 transition-colors"
    >
      <FileText className="h-4 w-4 text-blue-600 shrink-0" />
      <span className="truncate max-w-xs font-medium">{fileName}</span>
      {sizeBytes !== undefined && (
        <span className="text-xs text-gray-500 shrink-0">
          ({(sizeBytes / 1024).toFixed(0)} KB)
        </span>
      )}
      <ExternalLink className="h-3.5 w-3.5 text-gray-400 shrink-0" />
    </a>
  );
}
