"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "./ui/dialog";
import { Button } from "./ui/button";
import { Skeleton } from "./ui/skeleton";
import { useQueryWithStatus } from "./use-convex-hooks";
import { api } from "../../convex/_generated/api";
import { capture } from "@/lib/analytics";

function LoadingCourses() {
  return (
    <div role="status" className="flex flex-col gap-2 p-2">
      <span className="sr-only">Loading courses…</span>
      <Skeleton className="h-8 rounded-lg" />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <Skeleton key={i} className="h-9 rounded-lg" />
      ))}
    </div>
  );
}

const loadSearch = () => import("./course-search");
const CourseSearch = dynamic(loadSearch, { loading: LoadingCourses });

// Queries from inside the dialog so the list stays rendered through the close
// animation, instead of falling back to the loading state as soon as it closes.
function CoursePicker({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const courses = useQueryWithStatus(api.tasks.getCourses, {});

  if (courses.status === "error") {
    return <p role="alert" className="p-4">Couldn’t load courses. Close and reopen to try again.</p>;
  }
  if (courses.status === "pending") return <LoadingCourses />;
  return (
    <CourseSearch
      courses={courses.data}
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

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        // Download search code alongside the catalogue.
        if (nextOpen) void loadSearch();
        setOpen(nextOpen);
      }}
    >
      <DialogTrigger
        render={
          <Button className="h-11 rounded-xl px-4 shadow-sm max-lg:fixed max-lg:right-8 max-lg:bottom-[calc(5rem+var(--safe-bottom))] max-lg:z-10 max-lg:shadow-lg" />
        }
      >
        <Plus className="size-4" /> New Swap
      </DialogTrigger>
      {/* Fixed height: the dialog is vertically centred, so sizing to content
          makes it jump when courses load and on every search keystroke. */}
      <DialogContent className="h-96 max-h-[calc(100dvh-2rem)] grid-rows-[auto_minmax(0,1fr)] gap-2 overflow-hidden p-2 sm:max-w-lg">
        <DialogTitle className="px-3 pt-2">Choose a course</DialogTitle>
        <CoursePicker onClose={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}
