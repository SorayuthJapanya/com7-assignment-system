"use client";

import React, { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "../ui/dialog";
import { Button } from "../ui/button";
import { Label } from "../ui/label";
import { Input } from "../ui/input";
import { useBulkUpdateAssignments } from "@/hooks/use-assignment";
import { useAuthUser } from "@/hooks/use-current-user";
import { useLocalPresets } from "@/hooks/use-local-presets";
import { ComboboxInput } from "@/components/ui/combobox-input";
import { BulkUpdateAssignmentRequest, IAssignment } from "@/types/assignment";
import Swal from "sweetalert2";
import { CalendarIcon } from "lucide-react";
import { format } from "date-fns";
import { Calendar } from "../ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "../ui/popover";
import { cn } from "@/lib/utils";

interface BulkEditAssignmentProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  ids: string[];
  /** ข้อมูลของรายการที่เลือก (ใช้เติมค่าเดิมลงฟอร์ม) */
  assignments: IAssignment[];
  /** เรียกหลังบันทึกสำเร็จ (เช่น ล้างรายการที่เลือก) */
  onDone: () => void;
}

// แก้ไขหลาย assignment พร้อมกัน: ช่องที่เว้นว่างไว้ = ไม่เปลี่ยนค่าเดิมของแต่ละรายการ
export default function BulkEditAssignment({
  open,
  onOpenChange,
  ids,
  assignments,
  onDone,
}: BulkEditAssignmentProps) {
  const { mutateAsync: bulkUpdate, isPending } = useBulkUpdateAssignments();
  const authUser = useAuthUser();
  const titlePresets = useLocalPresets("title", authUser?.id);
  const descriptionPresets = useLocalPresets("description", authUser?.id);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [reward, setReward] = useState("");
  const [deadline, setDeadline] = useState<Date | undefined>(undefined);
  const [dateOpen, setDateOpen] = useState(false);

  // ค่าเดิม: ถ้าทุกรายการที่เลือกมีค่าเหมือนกัน → ใช้ค่านั้น, ถ้าต่างกัน → null (แสดงว่า "หลายค่า")
  const sharedValue = (pick: (a: IAssignment) => string) => {
    if (assignments.length === 0) return null;
    const first = pick(assignments[0]);
    return assignments.every((a) => pick(a) === first) ? first : null;
  };
  const originalTitle = sharedValue((a) => a.title);
  const originalDescription = sharedValue((a) => a.description || "");
  const originalReward = sharedValue((a) => String(a.reward ?? 0));
  // เทียบ deadline ละเอียดถึง "นาที" (ฟอร์มเลือกได้แค่ระดับนาที วินาที/มิลลิวินาทีไม่นับ)
  const toMinute = (d: Date | string) =>
    Math.floor(new Date(d).getTime() / 60000) * 60000;
  const originalDeadlineMs = sharedValue((a) => String(toMinute(a.deadline)));
  const originalDeadline =
    originalDeadlineMs === null ? undefined : new Date(Number(originalDeadlineMs));

  // กรณี deadline ไม่ตรงกัน: สรุปให้เห็นว่าต่างกันตรงไหน
  const existingDeadlines = assignments.map((a) => new Date(a.deadline));
  const distinctDays = [
    ...new Set(existingDeadlines.map((d) => format(d, "d MMM yyyy"))),
  ];
  const distinctTimes = [
    ...new Set(existingDeadlines.map((d) => format(d, "HH:mm"))),
  ].sort();
  const sameDay = distinctDays.length === 1;
  const multipleDeadlineLabel = sameDay
    ? `${distinctDays[0]} · multiple times`
    : "Multiple dates";
  const multipleDeadlineHint = sameDay
    ? `Times differ: ${distinctTimes.join(", ")}`
    : `Dates differ: ${distinctDays.slice(0, 3).join(", ")}${
        distinctDays.length > 3 ? ` +${distinctDays.length - 3} more` : ""
      }`;
  // เวลาที่ใช้บ่อยที่สุด → ใช้เป็นเวลาเริ่มต้นเมื่อเลือกวันใหม่
  const mostCommonTime = (() => {
    const counts = new Map<string, number>();
    existingDeadlines.forEach((d) => {
      const t = format(d, "HH:mm");
      counts.set(t, (counts.get(t) ?? 0) + 1);
    });
    return [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "23:59";
  })();

  // เติมค่าเดิมครั้งแรกที่เปิด dialog (ไม่เติมซ้ำตอนเปิดกลับมาหลังกด Cancel ใน Swal ยืนยัน)
  const [initialized, setInitialized] = useState(false);
  if (open && !initialized) {
    setInitialized(true);
    setTitle(originalTitle ?? "");
    setDescription(originalDescription ?? "");
    setReward(originalReward ?? "");
    setDeadline(originalDeadline);
  }

  const resetForm = () => {
    setInitialized(false);
    setTitle("");
    setDescription("");
    setReward("");
    setDeadline(undefined);
  };

  // ผู้ใช้ปิดเอง (Cancel / คลิกนอก dialog) → ล้างฟอร์ม
  // (ตอนปิดชั่วคราวเพื่อโชว์ Swal ยืนยัน จะไม่ล้าง เพื่อให้กด Cancel แล้วกลับมาแก้ต่อได้)
  const closeAndReset = () => {
    resetForm();
    onOpenChange(false);
  };

  // ส่งเฉพาะช่องที่ไม่ว่าง และต่างจากค่าเดิม
  const titleChanged = !!title.trim() && title.trim() !== originalTitle;
  const descriptionChanged =
    !!description.trim() && description !== originalDescription;
  const data: BulkUpdateAssignmentRequest = {
    ...(titleChanged && { title: title.trim() }),
    ...(descriptionChanged && { description }),
    ...(reward !== "" && reward !== originalReward && { reward: Number(reward) }),
    ...(deadline &&
      deadline.getTime() !== originalDeadline?.getTime() && { deadline }),
  };
  const hasChanges = Object.keys(data).length > 0;

  const handleSubmit = async () => {
    if (!hasChanges) return;
    onOpenChange(false);

    const changed = [
      data.title !== undefined && `Title → "${data.title}"`,
      data.description !== undefined && "Description",
      data.reward !== undefined && `Reward → ${data.reward}`,
      data.deadline && `Deadline → ${format(data.deadline, "d MMM yyyy HH:mm")}`,
    ].filter(Boolean);

    const result = await Swal.fire({
      title: `Update ${ids.length} assignments?`,
      html: `The following will be changed on every selected assignment:<br/><b>${changed
        .map((c) => String(c).replace(/[<>&"]/g, (ch) => `&#${ch.charCodeAt(0)};`))
        .join("<br/>")}</b>`,
      icon: "question",
      showCancelButton: true,
      confirmButtonText: "Yes, update all",
      cancelButtonText: "Cancel",
    });

    if (!result.isConfirmed) {
      onOpenChange(true);
      return;
    }

    try {
      await bulkUpdate({ ids, data });
      resetForm();
      onDone();
    } catch {
      // error popup แสดงจาก hook แล้ว → เปิด dialog กลับมาให้แก้ต่อ
      onOpenChange(true);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => (next ? onOpenChange(true) : closeAndReset())}
    >
      <DialogContent className="sm:max-w-xl rounded-2xl p-6 gap-5 max-h-[95vh] overflow-y-auto border border-gray-100 shadow-xl">
        <DialogHeader className="space-y-0.5">
          <DialogTitle className="text-xl font-bold text-gray-900">
            Edit {ids.length} Assignments
          </DialogTitle>
          <DialogDescription className="text-sm text-gray-400">
            Only fields you change are updated. Fields marked &quot;multiple
            values&quot; differ between the selected assignments. Leave them
            empty to keep each one&apos;s own value.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-1">
          <div className="space-y-1.5">
            <Label className="text-sm font-semibold text-gray-800">Title</Label>
            <ComboboxInput
              value={title}
              onChange={setTitle}
              placeholder={
                originalTitle === null
                  ? "Multiple values (leave empty to keep)"
                  : "Keep current title"
              }
              presets={titlePresets.presets}
              onAddPreset={titlePresets.addPreset}
              onUpdatePreset={titlePresets.updatePreset}
              onRemovePreset={titlePresets.removePreset}
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-sm font-semibold text-gray-800">
              Description
            </Label>
            <ComboboxInput
              value={description}
              onChange={setDescription}
              placeholder={
                originalDescription === null
                  ? "Multiple values (leave empty to keep)"
                  : "Keep current description"
              }
              presets={descriptionPresets.presets}
              onAddPreset={descriptionPresets.addPreset}
              onUpdatePreset={descriptionPresets.updatePreset}
              onRemovePreset={descriptionPresets.removePreset}
              multiline
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label
                htmlFor="bulk-reward"
                className="text-sm font-semibold text-gray-800"
              >
                Reward
              </Label>
              <Input
                id="bulk-reward"
                type="number"
                min="0"
                value={reward}
                onChange={(e) => setReward(e.target.value)}
                placeholder={
                  originalReward === null
                    ? "Multiple values (leave empty to keep)"
                    : "Keep current reward"
                }
                className="h-12 rounded-xl bg-white border-gray-200 px-4"
              />
            </div>

            <div className="space-y-1.5 flex flex-col">
              <Label className="text-sm font-semibold text-gray-800">
                Deadline
              </Label>
              <Popover open={dateOpen} onOpenChange={setDateOpen}>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      "w-full h-12 justify-start text-left font-normal rounded-xl bg-white border-gray-200 hover:bg-gray-50/50 px-4",
                      !deadline && "text-muted-foreground",
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4 shrink-0 opacity-50" />
                    <span className="truncate">
                      {deadline
                        ? format(deadline, "MMMM do, yyyy 'at' HH:mm")
                        : originalDeadline
                          ? "Keep current deadline"
                          : multipleDeadlineLabel}
                    </span>
                  </Button>
                </PopoverTrigger>
                <PopoverContent
                  align="end"
                  className="w-auto p-0 rounded-xl shadow-lg border border-gray-100"
                >
                  <div className="divide-y overflow-hidden bg-background">
                    <Calendar
                      mode="single"
                      selected={deadline}
                      onSelect={(date) => {
                        if (date) {
                          const [h, m] = mostCommonTime.split(":").map(Number);
                          const newDate = deadline
                            ? new Date(deadline)
                            : new Date(new Date().setHours(h, m, 0, 0));
                          newDate.setFullYear(
                            date.getFullYear(),
                            date.getMonth(),
                            date.getDate(),
                          );
                          setDeadline(newDate);
                        }
                      }}
                      captionLayout="dropdown"
                      defaultMonth={deadline || existingDeadlines[0] || new Date()}
                    />
                    <div className="space-y-1.5 p-4 bg-gray-50/30">
                      <Label
                        htmlFor="bulk-time"
                        className="text-xs font-semibold text-gray-400 uppercase tracking-wider"
                      >
                        Time
                      </Label>
                      <Input
                        id="bulk-time"
                        type="time"
                        disabled={!deadline}
                        className="w-full h-10 rounded-lg border-gray-200 bg-white"
                        value={deadline ? format(deadline, "HH:mm") : ""}
                        onChange={(e) => {
                          if (!deadline) return;
                          const [h, m] = e.target.value.split(":");
                          const newDate = new Date(deadline);
                          newDate.setHours(
                            parseInt(h || "0", 10),
                            parseInt(m || "0", 10),
                            0,
                          );
                          setDeadline(newDate);
                        }}
                      />
                    </div>
                    {deadline?.getTime() !== originalDeadline?.getTime() && (
                      <div className="p-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="w-full text-muted-foreground"
                          onClick={() => setDeadline(originalDeadline)}
                        >
                          Reset to current deadline
                        </Button>
                      </div>
                    )}
                  </div>
                </PopoverContent>
              </Popover>
              {!originalDeadline && assignments.length > 0 && (
                <p className="text-xs text-muted-foreground">
                  {multipleDeadlineHint}. Leave empty to keep each one, or
                  pick a date to set the same deadline for all.
                </p>
              )}
            </div>
          </div>
        </div>

        <DialogFooter className="flex flex-row items-center justify-end gap-2 pt-3 border-t border-gray-50 max-sm:space-x-0">
          <Button
            variant="outline"
            onClick={closeAndReset}
            className="px-5 h-11 border-gray-200 text-gray-700 font-medium hover:bg-gray-50 rounded-lg"
            disabled={isPending}
          >
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            className="px-5 h-11 bg-[#70ad47] hover:bg-[#62983e] text-white font-semibold rounded-lg transition-colors shadow-sm"
            disabled={isPending || !hasChanges}
          >
            Update {ids.length} assignments
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
