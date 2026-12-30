"use client";

import { useState } from "react";
import { format } from "date-fns";
import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/contexts/auth-context";
import { useResetAllScores, useScoreCycleInfo } from "@/hooks/use-score";

const CONFIRM_WORD = "RESET";

export default function ResetAllScores() {
  const { isSuperAdmin } = useAuth();
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");

  const { data: info, isError: infoFailed } = useScoreCycleInfo(isSuperAdmin);
  const { mutate: resetAll, isPending, error, reset: clearError } = useResetAllScores();

  if (!isSuperAdmin) return null;

  const lastReset = infoFailed
    ? "โหลดข้อมูลการรีเซ็ตล่าสุดไม่สำเร็จ"
    : !info
      ? "กำลังโหลด..."
      : info.cycleStart
        ? `รีเซ็ตล่าสุด ${format(new Date(info.cycleStart), "dd/MM/yyyy HH:mm")} น.${info.resetBy ? ` โดย ${info.resetBy}` : ""}`
        : "ยังไม่เคยรีเซ็ตประจำปี";

  const handleOpenChange = (next: boolean) => {
    if (isPending) return;
    setOpen(next);
    setTyped("");
    clearError();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (typed !== CONFIRM_WORD || isPending) return;
    resetAll({ confirm: typed }, { onSuccess: () => setOpen(false) });
  };

  return (
    <>
      <Button
        variant="outline"
        className="cursor-pointer"
        title="รีเซ็ตคะแนนประจำปี"
        onClick={() => handleOpenChange(true)}
      >
        <RotateCcw /> Reset Scores
      </Button>

      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <DialogHeader>
              <DialogTitle>รีเซ็ตคะแนนของทุกคน?</DialogTitle>
              <DialogDescription>
                ทุกคนจะเริ่มนับคะแนนใหม่หลังจากกดยืนยัน
              </DialogDescription>
              <p className="text-xs text-muted-foreground">{lastReset}</p>
            </DialogHeader>

            <div className="space-y-3 text-sm text-pretty">
              <p className="text-muted-foreground">
                คะแนนรวม, Level, Negative Points, เวลาส่งช้าสะสม และตาราง Early Bird จะ
                <strong className="block font-semibold text-foreground">กลับไปเป็น 0</strong>
              </p>
              <p className="text-muted-foreground">
                งานทั้งหมดรวมถึงงานค้าง, ประวัติคะแนน และ Leaderboard ของเดือนเก่า จะ
                <strong className="block font-semibold text-foreground">ยังอยู่เหมือนเดิม</strong>
              </p>
              <p className="rounded-md bg-amber-50 px-3 py-2 text-amber-900">
                งานที่อนุมัติหลังจากนี้จะได้คะแนนในรอบใหม่
                <span className="block">ควรตรวจงานที่ส่งมาแล้วให้หมดก่อน</span>
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="reset-confirm">พิมพ์ {CONFIRM_WORD} เพื่อยืนยัน</Label>
              <Input
                id="reset-confirm"
                value={typed}
                onChange={(e) => setTyped(e.target.value)}
                autoComplete="off"
                disabled={isPending}
              />
              {error && (
                <p role="alert" className="text-sm text-destructive">
                  {error.response?.data?.error || "รีเซ็ตไม่สำเร็จ กรุณาลองใหม่"}
                </p>
              )}
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => handleOpenChange(false)}
                disabled={isPending}
              >
                ยกเลิก
              </Button>
              <Button
                type="submit"
                variant="destructive"
                disabled={typed !== CONFIRM_WORD || isPending}
              >
                {isPending ? "กำลังรีเซ็ต..." : "ยืนยันรีเซ็ต"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
