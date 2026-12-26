"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "./ui/dialog";
import { Button } from "./ui/button";
import { useQueryWithStatus } from "./use-convex-hooks";
import { api } from "../../convex/_generated/api";
import { capture } from "@/lib/analytics";

function LoadingCourses() {
  return <p role="status" className="p-5 text-muted-foreground">Loading courses…</p>;
}

const loadSearch = () => import("./course-search");
const CourseSearch = dynamic(loadSearch, { loading: LoadingCourses });

export function SwapRequestModal() {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const courses = useQueryWithStatus(api.tasks.getCourses, open ? {} : "skip");

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        // Download search code alongside the catalogue.
        if (nextOpen) void loadSearch();
        setOpen(nextOpen);
      }}
    >
      <DialogTrigger render={<Button className="h-11 rounded-xl px-4 shadow-sm" />}>
        <Plus className="size-4" /> New Swap
      </DialogTrigger>
      <DialogContent className="gap-2 p-2 sm:max-w-lg">
        <DialogTitle className="px-3 pt-2">Choose a course</DialogTitle>
        {courses.status === "error" ? (
          <p role="alert" className="p-4">Couldn’t load courses. Close and reopen to try again.</p>
        ) : courses.status === "pending" ? (
          <LoadingCourses />
        ) : (
          <CourseSearch
            courses={courses.data}
            onChange={(course) => {
              setOpen(false);
              capture("swap-request", { course_code: course.code, source: "modal" });
              router.push(`/swap/${course.code}/edit`);
            }}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
