import { ShieldCheck, TrendingDown, TrendingUp } from 'lucide-react';
import { Card, CardContent } from '../ui/card';
import { cn } from '../../lib/design';

interface StatCardProps {
  label: string;
  value: string | number;
  delta?: string;
  trend?: 'up' | 'down' | 'neutral';
}

export function StatCard({ label, value, delta, trend = 'neutral' }: StatCardProps) {
  const TrendIcon =
    trend === 'up' ? TrendingUp : trend === 'down' ? TrendingDown : ShieldCheck;

  const dotColor = trend === 'down' ? 'bg-[#f43f5e]' : 'bg-accent';

  return (
    <Card>
      <CardContent className="p-5">
        <div className="flex items-center justify-between font-mono text-[9px] tracking-[0.07em] text-subtle uppercase">
          <span>{label}</span>
          <TrendIcon className="h-4 w-4 text-accent" />
        </div>
        <div className="mt-5 font-mono text-[26px] font-semibold tracking-tight text-ink tabular-nums">
          {value}
        </div>
        {delta && (
          <div className="mt-3 flex items-center gap-2 text-[10px] text-dim">
            <span className={cn('inline-block h-1.5 w-1.5 rounded-full', dotColor)} />
            <span>{delta}</span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
