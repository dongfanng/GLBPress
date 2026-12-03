import * as Primitive from '@radix-ui/react-progress';
import * as React from 'react';
import { cn } from '@/lib/utils';

export function Progress({
  className,
  value = 0,
  ...props
}: React.ComponentProps<typeof Primitive.Root>) {
  return (
    <Primitive.Root className={cn('ui-progress', className)} value={value} {...props}>
      <Primitive.Indicator
        className="ui-progress-indicator"
        style={{ transform: `translateX(-${100 - (value ?? 0)}%)` }}
      />
    </Primitive.Root>
  );
}
