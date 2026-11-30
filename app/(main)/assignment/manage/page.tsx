"use client";

import Header from "@/components/header";
import { Button } from "@/components/ui/button";
import { Plus, Pencil, Trash2, X } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { IFilteredAssignment, IAssignment } from "@/types/assignment";
import {
  useGetAssignments,
  useReviewAssignment,
  useDeleteAssignment,
  useBulkDeleteAssignments,
} from "@/hooks/use-assignment";
import AssignmentFilter from "@/components/table/assignment-filter";
import Pagination from "@/components/pagination";
import AssignmentTable from "@/components/assignment-table";
import EditAssignment from "@/components/dialog/edit-assignment";
import DuplicateAssignment from "@/components/dialog/duplicate-assignment"; // 👈 เพิ่ม import
import BulkEditAssignment from "@/components/dialog/bulk-edit-assignment";
import Swal from "sweetalert2";
import Link from "next/link";
import { useIsSuperAdmin } from "@/hooks/use-current-user";

export default function ManageAssignmentPage() {
  const { isSuperAdmin } = useIsSuperAdmin();

  // State สำหรับควบคุมตัว Pop-up แก้ไขข้อมูล
  const [selectedAssignment, setSelectedAssignment] = useState<IAssignment | null>(null);

  // 👇 State สำหรับควบคุม Pop-up Duplicate
  const [duplicateSource, setDuplicateSource] = useState<IAssignment | null>(null);

  const [filtered, setFiltered] = useState<IFilteredAssignment>({
    search: "",
    type: "all",
    status: "all",
    page: 1,
    limit: 15,
    myAssignments: false,
    username: "",
    deadlineMonth: "",
  });

  const { data: assignmentsData, isLoading } = useGetAssignments(filtered);
  const { mutateAsync: reviewAssignment } = useReviewAssignment();
  const { mutateAsync: deleteAssignment } = useDeleteAssignment();
  const { mutateAsync: bulkDeleteAssignments, isPending: isBulkDeleting } =
    useBulkDeleteAssignments();

  // เลือกหลายรายการ → แก้ไข/ลบพร้อมกัน (เก็บข้ามหน้าได้ ล้างเมื่อเปลี่ยน filter)
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkEditOpen, setBulkEditOpen] = useState(false);
  const clearSelection = () => setSelectedIds(new Set());

  // จำข้อมูล assignment ที่เคยแสดง (เลือกข้ามหน้าได้) เพื่อส่งค่าเดิมให้ dialog แก้ไขหลายรายการ
  const seenAssignments = useRef(new Map<string, IAssignment>());
  assignmentsData?.assignments.forEach((a) => seenAssignments.current.set(a.id, a));
  const selectedAssignments = useMemo(
    () =>
      [...selectedIds]
        .map((id) => seenAssignments.current.get(id))
        .filter((a): a is IAssignment => !!a),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [selectedIds, assignmentsData],
  );

  const handleBulkDelete = async () => {
    const ids = [...selectedIds];
    const result = await Swal.fire({
      title: `ลบ ${ids.length} Assignment?`,
      text: "รายการที่เลือกทั้งหมดจะถูกลบออกอย่างถาวร",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#ef4444",
      cancelButtonColor: "#6b7280",
      confirmButtonText: `ลบ ${ids.length} รายการ`,
      cancelButtonText: "ยกเลิก",
    });
    if (!result.isConfirmed) return;
    try {
      await bulkDeleteAssignments({ ids });
      clearSelection();
    } catch {
      // error popup แสดงจาก hook แล้ว
    }
  };

  const handleFiltered = (
    key: keyof IFilteredAssignment,
    value: string | number | boolean,
  ) => {
    if (key === "page") {
      setFiltered((prev) => ({ ...prev, page: value as number }));
    } else {
      setFiltered((prev) => ({ ...prev, [key]: value, page: 1 }));
      clearSelection();
    }
  };

  const handleClear = () => {
    clearSelection();
    setFiltered({
      search: "",
      type: "all",
      status: "all",
      page: 1,
      limit: filtered.limit,
      myAssignments: false,
      username: "",
      deadlineMonth: "",
    });
  };

  const handleStatusChange = async (id: string, status: string) => {
    await reviewAssignment({ id, data: { status, feedback: "", finalScore: 0 } });
  };

  const handleDelete = async (id: string) => {
    await deleteAssignment({ id });
    setSelectedIds((prev) => {
      if (!prev.has(id)) return prev;
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
  };

  const handleEdit = (id: string) => {
    const assignmentToEdit = assignmentsData?.assignments.find((item) => item.id === id);
    if (assignmentToEdit) {
      setSelectedAssignment(assignmentToEdit);
    }
  };

  // 👇 เรียกจาก AssignmentTable เมื่อกดปุ่ม Duplicate ใน Swal detail popup
  const handleDuplicate = (assignment: IAssignment) => {
    setDuplicateSource(assignment);
  };

  return (
    <div className="w-full max-w-7xl xl:max-w-360 mx-auto space-y-8">
      <div className="w-full flex flex-col sm:flex-row items-center justify-center sm:justify-between gap-2">
        <Header
          title={"Manage Assignment"}
          subTitle={"Overview and manage all assignments"}
        />

        <div className="flex flex-wrap items-center justify-center sm:justify-end gap-3 max-sm:mt-2">
          <AssignmentFilter
            filtered={filtered}
            handleFiltered={handleFiltered}
            onClear={handleClear}
            total={assignmentsData?.pagination?.total || 0}
            isSuperAdmin={isSuperAdmin}
          />
          <Link href="/assignment/add">
            <Button className="shrink-0 cursor-pointer">
              <Plus className="w-4 h-4" />
              New Assignment
            </Button>
          </Link>
        </div>
      </div>

      <div className="w-full">
        {isLoading ? (
          <p>Loading...</p>
        ) : assignmentsData?.assignments && assignmentsData.assignments.length > 0 ? (
          <>
            {selectedIds.size > 0 && (
              <div className="sticky top-2 z-10 mb-3 flex flex-wrap items-center gap-2 rounded-xl border border-primary/30 bg-background/95 px-4 py-2.5 shadow-sm backdrop-blur">
                <span className="text-sm font-medium">
                  {selectedIds.size} selected
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-muted-foreground"
                  onClick={clearSelection}
                >
                  <X className="w-3.5 h-3.5" />
                  Clear
                </Button>
                <div className="ml-auto flex items-center gap-2">
                  <Button size="sm" onClick={() => setBulkEditOpen(true)}>
                    <Pencil className="w-3.5 h-3.5" />
                    Edit selected
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="text-red-600 border-red-200 hover:bg-red-50 hover:text-red-700"
                    onClick={handleBulkDelete}
                    disabled={isBulkDeleting}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Delete selected
                  </Button>
                </div>
              </div>
            )}
            <AssignmentTable
              assignments={assignmentsData.assignments}
              onStatusChange={handleStatusChange}
              onDelete={handleDelete}
              onEdit={handleEdit}
              onDuplicate={handleDuplicate}
              selectedIds={selectedIds}
              onSelectedIdsChange={setSelectedIds}
            />
            {assignmentsData.pagination &&
              assignmentsData.pagination.totalPages > 1 && (
                <div className="mt-8">
                  <Pagination
                    pagination={assignmentsData.pagination}
                    onPageChange={(page) => handleFiltered("page", page)}
                  />
                </div>
              )}
          </>
        ) : (
          <p className="text-muted-foreground">No assignments found</p>
        )}
      </div>

      <EditAssignment
        selectedAssignment={selectedAssignment}
        setSelectedAssignment={setSelectedAssignment}
      />

      <BulkEditAssignment
        open={bulkEditOpen}
        onOpenChange={setBulkEditOpen}
        ids={[...selectedIds]}
        assignments={selectedAssignments}
        onDone={clearSelection}
      />

      {/* 👇 เพิ่ม Duplicate Dialog */}
      <DuplicateAssignment
        selectedAssignment={duplicateSource}
        setSelectedAssignment={setDuplicateSource}
      />
    </div>
  );
}