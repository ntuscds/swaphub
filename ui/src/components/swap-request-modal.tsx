"use client";

import { useRef, useState, type RefObject } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "./ui/dialog";
import { Button } from "./ui/button";
import CourseSearch from "./course-search";
import { useQueryWithStatus } from "./use-convex-hooks";
import { api } from "../../convex/_generated/api";
import { capture } from "@/lib/analytics";

// Queries from inside the dialog so the list stays rendered through the close
// animation, instead of falling back to the loading state as soon as it closes.
function CoursePicker({
  onClose,
  inputRef,
}: {
  onClose: () => void;
  inputRef: RefObject<HTMLInputElement | null>;
}) {
  const router = useRouter();
  const courses = useQueryWithStatus(api.tasks.getCourses, {});

  if (courses.status === "error") {
    return <p role="alert" className="p-4">Couldn’t load courses. Close and reopen to try again.</p>;
  }
  return (
    <CourseSearch
      courses={courses.data}
      inputRef={inputRef}
      onChange={(course) => {
        onClose();
        capture("swap-request", { course_code: course.code, source: "modal" });
        router.push(`/swap/${course.code}/edit`);
      }}
    />
  );
}

export function SwapRequestModal() {
  const [open, setOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button className="h-11 rounded-xl px-4 shadow-sm max-lg:fixed max-lg:right-8 max-lg:bottom-[calc(5rem+var(--safe-bottom))] max-lg:z-10 max-lg:shadow-lg" />
        }
      >
        <Plus className="size-4" /> New Swap
      </DialogTrigger>
      {/* Fixed height so it doesn't resize when courses load or on every search
          keystroke. Top-aligned on mobile to stay clear of the keyboard.
          initialFocus is explicit because touch skips the input by default. */}
      <DialogContent
        initialFocus={inputRef}
        className="h-96 max-h-[calc(100dvh-2rem)] grid-rows-[auto_minmax(0,1fr)] gap-2 overflow-hidden p-2 max-lg:top-[calc(1rem+var(--safe-top))] max-lg:translate-y-0 sm:max-w-lg"
      >
        <DialogTitle className="px-3 pt-2">Choose a course</DialogTitle>
        <CoursePicker inputRef={inputRef} onClose={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}
