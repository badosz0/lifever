import type { LucideIcon } from "lucide-react";
import { type ReactNode, useId, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { useOnOpen } from "@/hooks/use-on-open";
import { cn } from "@/lib/cn";

export type SettingsDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

type SettingsPage = {
  id: string;
  label: string;
  icon: LucideIcon;
  description: string;
  content: ReactNode;
};

type SettingsModalProps = SettingsDialogProps & {
  title: string;
  description: string;
  icon: LucideIcon;
  iconClassName?: string;
  pages: [SettingsPage, ...SettingsPage[]];
  footer?: ReactNode;
};

export function SettingsModal({
  open,
  onOpenChange,
  title,
  description,
  icon: Icon,
  iconClassName,
  pages,
  footer = "Changes are saved automatically.",
}: SettingsModalProps) {
  const [activePage, setActivePage] = useState(pages[0].id);
  const contentRef = useRef<HTMLDivElement>(null);
  const headingId = useId();
  useOnOpen(open, () => setActivePage(pages[0].id));
  const page = pages.find((item) => item.id === activePage) ?? pages[0];

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (
          !nextOpen &&
          document.activeElement instanceof HTMLElement &&
          contentRef.current?.contains(document.activeElement)
        )
          document.activeElement.blur();
        onOpenChange(nextOpen);
      }}
    >
      <DialogContent
        ref={contentRef}
        onEscapeKeyDown={(event) => {
          if (
            event.target instanceof HTMLElement &&
            event.target.dataset.settingsDraft === "true"
          )
            event.preventDefault();
        }}
        className={cn(
          "flex max-h-[calc(100dvh-1.5rem)] w-[calc(100%-1.5rem)] flex-col gap-0 overflow-visible rounded-xl p-0 sm:max-h-[calc(100dvh-3rem)] sm:w-[calc(100%-3rem)] [&>button:last-child]:top-3 [&>button:last-child]:right-3",
          pages.length > 1 ? "h-[600px] max-w-[820px]" : "max-w-[640px]",
        )}
      >
        <header className="flex shrink-0 items-center gap-2.5 rounded-t-xl border-b border-border/60 px-4 py-3.5 pr-14 sm:px-5 sm:pr-14">
          <div
            className={cn(
              "flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary",
              iconClassName,
            )}
          >
            <Icon className="size-4" strokeWidth={1.8} />
          </div>
          <div className="min-w-0">
            <DialogTitle className="text-sm tracking-[-0.01em]">
              {title}
            </DialogTitle>
            <DialogDescription className="mt-0.5 text-xs leading-4 [overflow-wrap:anywhere]">
              {description}
            </DialogDescription>
          </div>
        </header>

        <div className="flex min-h-0 flex-1 flex-col overflow-hidden md:flex-row">
          {pages.length > 1 ? (
            <nav
              aria-label={`${title} sections`}
              className="flex shrink-0 gap-0.5 overflow-x-auto border-b border-border/60 bg-muted/20 p-2 md:w-[184px] md:flex-col md:overflow-x-hidden md:overflow-y-auto md:border-r md:border-b-0 md:py-3"
            >
              {pages.map((item) => {
                const PageIcon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-current={page.id === item.id ? "page" : undefined}
                    onClick={() => setActivePage(item.id)}
                    className={cn(
                      "flex min-h-8 shrink-0 items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-xs font-medium whitespace-nowrap outline-none transition-[background-color,color,transform] duration-150 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring active:scale-[.98] motion-reduce:transition-none motion-reduce:active:scale-100",
                      page.id === item.id
                        ? "bg-accent text-foreground"
                        : "text-muted-foreground hover:bg-accent/60 hover:text-foreground",
                    )}
                  >
                    <PageIcon className="size-3.5 shrink-0" strokeWidth={1.8} />
                    {item.label}
                  </button>
                );
              })}
            </nav>
          ) : null}

          <section
            key={page.id}
            aria-labelledby={headingId}
            className="min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-contain px-4 py-5 sm:px-6 sm:py-6"
          >
            <div className="mx-auto w-full max-w-[720px]">
              <div className="mb-5">
                <h2
                  id={headingId}
                  className="text-base leading-6 font-semibold tracking-[-0.02em]"
                >
                  {page.label}
                </h2>
                <p className="mt-1 max-w-xl text-xs leading-5 text-muted-foreground">
                  {page.description}
                </p>
              </div>
              <div className="space-y-5">{page.content}</div>
            </div>
          </section>
        </div>

        <footer className="flex shrink-0 items-center justify-between gap-3 rounded-b-xl border-t border-border/60 px-4 py-2.5 sm:px-5">
          <div className="text-[11px] leading-4 text-muted-foreground">
            {footer}
          </div>
          <DialogClose asChild>
            <Button size="sm" variant="secondary" className="min-w-16">Done</Button>
          </DialogClose>
        </footer>
      </DialogContent>
    </Dialog>
  );
}

export function SettingsSection({
  title,
  description,
  action,
  children,
  destructive = false,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
  destructive?: boolean;
}) {
  const id = useId();
  return (
    <section aria-labelledby={id} className="space-y-2">
      <div className="flex flex-col items-stretch justify-between gap-3 sm:flex-row sm:items-center">
        <div className="min-w-0 flex-1">
          <h3
            id={id}
            className={cn(
              "text-xs font-semibold",
              destructive && "text-destructive",
            )}
          >
            {title}
          </h3>
          {description ? (
            <p className="mt-1 text-xs leading-5 text-muted-foreground">
              {description}
            </p>
          ) : null}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

export function SettingsGroup({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "divide-y divide-border/60 border-y border-border/60",
        className,
      )}
    >
      {children}
    </div>
  );
}

export function SettingsRow({
  title,
  description,
  children,
  controlId,
  inline = false,
}: {
  title: string;
  description?: ReactNode;
  children: ReactNode;
  controlId?: string;
  inline?: boolean;
}) {
  return (
    <div
      className={cn(
        "flex gap-x-4 gap-y-2 py-3",
        inline ? "items-center" : "flex-col sm:flex-row sm:items-center",
      )}
    >
      <div className="min-w-0 flex-1">
        {controlId ? (
          <label
            htmlFor={controlId}
            className="block text-[13px] leading-5 font-medium"
          >
            {title}
          </label>
        ) : (
          <p className="text-[13px] leading-5 font-medium">{title}</p>
        )}
        {description ? (
          <p className="mt-0.5 text-xs leading-5 text-muted-foreground">
            {description}
          </p>
        ) : null}
      </div>
      <div
        className={cn(
          "min-w-0 shrink-0 [&_[role=combobox]>span:first-child]:truncate",
          !inline && "w-full sm:w-[176px]",
        )}
      >
        {children}
      </div>
    </div>
  );
}

export function SettingsToggle({
  title,
  description,
  checked,
  onCheckedChange,
  disabled,
}: {
  title: string;
  description?: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  disabled?: boolean;
}) {
  const id = useId();
  return (
    <SettingsRow title={title} description={description} controlId={id} inline>
      <Switch
        id={id}
        aria-label={title}
        checked={checked}
        onCheckedChange={onCheckedChange}
        disabled={disabled}
      />
    </SettingsRow>
  );
}
