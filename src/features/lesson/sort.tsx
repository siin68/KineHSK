"use client";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  closestCenter,
} from "@dnd-kit/core";
import {
  SortableContext,
  useSortable,
  arrayMove,
  sortableKeyboardCoordinates,
  rectSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical } from "lucide-react";
type Token = { id: string; label: string };
function Part({ token, onRemove }: { token: Token; onRemove: () => void }) {
  const { attributes, listeners, setNodeRef, transform, transition } =
    useSortable({ id: token.id });
  return (
    <span
      className="row rounded-xl bg-muted"
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
    >
      <button
        className="icon touch-none"
        {...attributes}
        {...listeners}
        aria-label={"Di chuyển " + token.label}
      >
        <GripVertical />
      </button>
      <button
        type="button"
        className="pr-4 min-h-11"
        onClick={onRemove}
        aria-label={"Bỏ " + token.label}
      >
        {token.label}
      </button>
    </span>
  );
}
export function Ordering({
  options,
  value,
  change,
}: {
  options: Token[];
  value: string[];
  change: (v: string[]) => void;
}) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );
  return (
    <div className="stack">
      <small>
        Chọn các cụm theo thứ tự. Nhấn vào cụm đã chọn để bỏ hoặc dùng tay nắm
        để đổi vị trí bằng cách kéo hay nhấn Space và phím mũi tên.
      </small>
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={({ active, over }) => {
          if (over && active.id !== over.id)
            change(
              arrayMove(
                value,
                value.indexOf(String(active.id)),
                value.indexOf(String(over.id)),
              ),
            );
        }}
      >
        <SortableContext items={value} strategy={rectSortingStrategy}>
          <div className="panel row min-h-24">
            {value.map((id) => (
              <Part
                key={id}
                token={options.find((o) => o.id === id)!}
                onRemove={() => change(value.filter((x) => x !== id))}
              />
            ))}
          </div>
        </SortableContext>
      </DndContext>
      <div className="rail">
        {options.map((o) => (
          <button
            key={o.id}
            disabled={value.includes(o.id)}
            onClick={() => change([...value, o.id])}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}
