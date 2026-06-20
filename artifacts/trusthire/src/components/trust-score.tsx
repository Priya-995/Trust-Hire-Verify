import { cn } from "@/lib/utils";

interface TrustScoreProps {
  score: number;
  className?: string;
  size?: "sm" | "md" | "lg" | "xl";
}

export function getScoreColorClass(score: number) {
  if (score >= 70) return "text-green-500 border-green-500 bg-green-500/10";
  if (score >= 40) return "text-amber-500 border-amber-500 bg-amber-500/10";
  return "text-red-500 border-red-500 bg-red-500/10";
}

export function TrustScore({ score, className, size = "md" }: TrustScoreProps) {
  const colorClass = getScoreColorClass(score);

  const sizeClasses = {
    sm: "w-10 h-10 text-sm border-2",
    md: "w-16 h-16 text-xl border-[3px]",
    lg: "w-24 h-24 text-4xl border-[4px]",
    xl: "w-32 h-32 text-5xl border-[6px]",
  };

  return (
    <div
      className={cn(
        "rounded-full flex items-center justify-center font-heading font-bold shadow-lg",
        colorClass,
        sizeClasses[size],
        className
      )}
      data-testid={`trust-score-${score}`}
    >
      {score}
    </div>
  );
}
