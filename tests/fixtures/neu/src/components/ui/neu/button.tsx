import { Slot } from "radix-ui";

export function Button({ asChild, ...props }: React.ComponentProps<"button"> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : "button";
  return <Comp data-slot="button" className="neu neu-active-sink" {...props} />;
}
