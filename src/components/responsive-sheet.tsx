import type { ReactNode } from "react";
import { useIsMobile } from "@/hooks/use-mobile";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";

/** A bottom sheet on phones and a centred dialog on larger screens. */
export function ResponsiveSheet({
  open, onOpenChange, title, description, children, footer,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: ReactNode;
  description?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const mobile = useIsMobile();
  if (mobile) {
    return (
      <Drawer open={open} onOpenChange={onOpenChange}>
        <DrawerContent>
          <DrawerHeader className="px-5 pb-3 pt-4 text-left">
            <DrawerTitle className="font-display text-2xl font-semibold tracking-tight">{title}</DrawerTitle>
            {description ? <DrawerDescription className="text-base">{description}</DrawerDescription> : <DrawerDescription className="sr-only">{title}</DrawerDescription>}
          </DrawerHeader>
          <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-4">{children}</div>
          {footer && <div className="bg-card px-5 pb-5 pt-3">{footer}</div>}
        </DrawerContent>
      </Drawer>
    );
  }
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[88vh] flex-col gap-0 p-0 sm:max-w-xl sm:rounded-[2.25rem]">
        <DialogHeader className="px-7 pb-2 pt-7">
          <DialogTitle className="font-display text-3xl font-semibold leading-tight tracking-tight">{title}</DialogTitle>
          {description ? <DialogDescription className="text-base">{description}</DialogDescription> : <DialogDescription className="sr-only">{title}</DialogDescription>}
        </DialogHeader>
        <div className="min-h-0 flex-1 overflow-y-auto px-7 py-4">{children}</div>
        {footer && <div className="px-7 pb-7 pt-4">{footer}</div>}
      </DialogContent>
    </Dialog>
  );
}
