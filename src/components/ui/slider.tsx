import * as Primitive from '@radix-ui/react-slider';
import * as React from 'react';
import { cn } from '@/lib/utils';

export function Slider({
  className,
  ...props
}: React.ComponentProps<typeof Primitive.Root>) {
  return (
    <Primitive.Root className={cn('ui-slider', className)} {...props}>
      <Primitive.Track className="ui-slider-track">
        <Primitive.Range className="ui-slider-range" />
      </Primitive.Track>
      <Primitive.Thumb className="ui-slider-thumb" />
    </Primitive.Root>
  );
}
