import * as Primitive from '@radix-ui/react-separator';
import * as React from 'react';
import { cn } from '@/lib/utils';

export function Separator({
  className,
  decorative = true,
  ...props
}: React.ComponentProps<typeof Primitive.Root>) {
  return (
    <Primitive.Root
      decorative={decorative}
      className={cn('ui-separator', className)}
      {...props}
    />
  );
}
