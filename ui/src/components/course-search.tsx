"use client";

import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";
import { useDebounce } from "use-debounce";
import Fuse from "fuse.js";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItemBase,
  CommandList,
} from "./ui/command";
import { Skeleton } from "./ui/skeleton";
import { Id } from "../../convex/_generated/dataModel";

type Course = {
  id: Id<"courses">;
  code: string;
  name: string;
};

function stripZeros(code: string): string {
  return code.replace(/^([A-Z]+)0+(\d+)$/, "$1$2");
}

export default function SelectCourseCommand({
  onChange,
  courses,
  inputRef,
}: {
  onChange: (value: Course) => void;
  courses: Course[] | undefined;
  inputRef: RefObject<HTMLInputElement | null>;
}) {
  const parentRef = useRef<HTMLDivElement>(null);

  const [search, setSearch] = useState("");
  const [debouncedSearch] = useDebounce(search, 120);

  const fuse = useMemo(() => {
    return new Fuse(courses ?? [], {
      keys: [
        {
          name: "name",
          weight: 1,
        },
        {
          name: "code",
          weight: 5,
          getFn: (course) => {
            const s = [course.code, stripZeros(course.code)];
            return Array.from(new Set(s));
          },
        },
      ],
    });
  }, [courses]);

  const filteredOptions = useMemo(() => {
    if (!courses) return [];
    const query = debouncedSearch.trim().toUpperCase();
    if (!query) return courses;
    const exact = courses.find(course => course.code === query);
    if (exact) return [exact];
    return fuse.search(query).map((r) => r.item);
  }, [fuse, debouncedSearch, courses]);

  useEffect(() => {
    parentRef.current?.scrollTo({ top: 0, behavior: "instant" });
  }, [debouncedSearch]);

  const virtualizer = useVirtualizer({
    count: filteredOptions.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 44,
  });

  const virtualOptions = virtualizer.getVirtualItems();

  return (
    <Command shouldFilter={false}>
      <CommandInput
        ref={inputRef}
        placeholder="Search by course code or name"
        className="h-10 text-base"
        onValueChange={setSearch}
        autoFocus
      />
      <CommandList
        ref={parentRef}
        className="max-h-none min-h-0 flex-1"
        style={{
          width: "100%",
          overflow: "auto",
        }}
      >
        {courses ? (
          <CommandEmpty>No course found.</CommandEmpty>
        ) : (
          <div role="status" className="flex flex-col gap-2 p-1 pt-2">
            <span className="sr-only">Loading courses…</span>
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <Skeleton key={i} className="h-9 rounded-lg bg-foreground/10" />
            ))}
          </div>
        )}
        <CommandGroup
          style={{
            height: `${virtualizer.getTotalSize()}px`,
            width: "100%",
            position: "relative",
          }}
          className="p-0"
        >
          {virtualOptions.map((virtualItem) => {
            const course = filteredOptions[virtualItem.index];
            return (
              <CommandItemBase
                key={course.id}
                value={course.id.toString()}
                onSelect={() => {
                  onChange(course);
                }}
                style={{
                  height: `${virtualItem.size}px`,
                  transform: `translateY(${virtualItem.start}px)`,
                }}
                className="py-0 absolute top-0 left-0 right-0"
              >
                <div className="py-1.5 px-2 w-full truncate">
                  {course.code} {course.name}
                </div>
              </CommandItemBase>
            );
          })}
        </CommandGroup>
      </CommandList>
    </Command>
  );
}
