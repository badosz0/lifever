import { useEffect, useId, useState } from "react";

import { Button } from "@/components/ui/button";
import { ColorPicker } from "@/components/ui/color-picker";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { kanbanColorPresets } from "@/features/kanban/lib/properties";
import { useKanban } from "@/features/kanban/model/kanban-provider";

type NewKanbanProjectDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function NewKanbanProjectDialog({
  open,
  onOpenChange,
}: NewKanbanProjectDialogProps) {
  const { addProject } = useKanban();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [color, setColor] = useState("#3b82f6");
  const formId = useId();

  useEffect(() => {
    if (!open) return;
    setName("");
    setDescription("");
    setColor("#3b82f6");
  }, [open]);

  const createProject = () => {
    if (!name.trim()) return;
    addProject({ name, description, color });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[calc(100dvh-2rem)] max-w-[400px] flex-col p-0">
        <DialogHeader>
          <DialogTitle>New project</DialogTitle>
          <DialogDescription className="mt-0.5">
            Start with three statuses. Customize them anytime.
          </DialogDescription>
        </DialogHeader>

        <form
          id={formId}
          className="min-h-0 space-y-3 overflow-y-auto overscroll-contain px-5 py-4"
          onSubmit={(event) => {
            event.preventDefault();
            createProject();
          }}
        >
          <div>
            <label
              htmlFor="kanban-project-name"
              className="mb-1.5 block text-xs font-medium text-muted-foreground"
            >
              Name
            </label>
            <div className="flex gap-2">
              <ColorPicker
                value={color}
                onValueChange={setColor}
                presets={kanbanColorPresets}
                ariaLabel="Choose project color"
              />
              <Input
                id="kanban-project-name"
                autoFocus
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Website redesign"
              />
            </div>
          </div>
          <div>
            <label
              htmlFor="kanban-project-description"
              className="mb-1.5 block text-xs font-medium text-muted-foreground"
            >
              Description
            </label>
            <Textarea
              id="kanban-project-description"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="What are you hoping to move forward?"
              className="min-h-16"
            />
          </div>
        </form>
        <DialogFooter>
          <Button
            size="sm"
            type="button"
            variant="ghost"
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button type="submit" form={formId} size="sm" disabled={!name.trim()}>
            Create project
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
