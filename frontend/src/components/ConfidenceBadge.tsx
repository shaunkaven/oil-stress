import type { Confidence } from "../api/types";

interface ConfidenceBadgeProps {
  confidence: Confidence | string;
}

export function ConfidenceBadge({ confidence }: ConfidenceBadgeProps) {
  return (
    <span className="confidence-badge" data-confidence={confidence} title={`Source confidence: ${confidence}`}>
      {confidence}
    </span>
  );
}
