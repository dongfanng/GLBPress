import * as Primitive from '@radix-ui/react-switch';
import * as React from 'react';
import { cn } from '@/lib/utils';

export function Switch({
  className,
  ...props
}: React.ComponentProps<typeof Primitive.Root>) {
  return (
    <Primitive.Root className={cn('ui-switch', className)} {...props}>
      <Primitive.Thumb className="ui-switch-thumb" />
    </Primitive.Root>
  );
}
