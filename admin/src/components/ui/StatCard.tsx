import { TrendingUp, TrendingDown } from 'lucide-react';
import { ReactNode } from 'react';

interface StatCardProps {
  title: string;
  value: string;
  change?: number;
  icon?: ReactNode;
  loading?: boolean;
}

export default function StatCard({ title, value, change, icon, loading }: StatCardProps) {
  if (loading) return (
    <div className="bg-surface border border-border rounded-lg p-5 animate-pulse">
      <div className="h-4 w-24 bg-border rounded mb-3" />
      <div className="h-7 w-32 bg-border rounded" />
    </div>
  );

  return (
    <div className="bg-surface border border-border rounded-lg p-5">
      <div className="flex items-center justify-between mb-3">
        <p className="text-xs font-medium text-text-secondary uppercase tracking-wide">{title}</p>
        {icon && <div className="text-accent">{icon}</div>}
      </div>
      <p className="text-2xl font-semibold text-text-primary font-mono">{value}</p>
      {change !== undefined && (
        <div className={`flex items-center gap-1 mt-2 text-xs font-medium ${change >= 0 ? 'text-success' : 'text-danger'}`}>
          {change >= 0 ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
          {Math.abs(change).toFixed(1)}% vs yesterday
        </div>
      )}
    </div>
  );
}
