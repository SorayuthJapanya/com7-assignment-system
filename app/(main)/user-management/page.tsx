"use client";

import Header from "@/components/header";
import { Button } from "@/components/ui/button";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group";
import { useGetUsers } from "@/hooks/use-auth";
import { Plus, Search } from "lucide-react";
import { useState } from "react";
import UserTable from "@/components/table/user-table";
import AddUserDialog from "@/components/dialog/add-user";
import ResetAllScores from "@/components/dialog/reset-all-scores";

export default function UserManagementPage() {
  const [search, setSearch] = useState<string>("");
  const [onAddUser, setOnAddUser] = useState<boolean>(false);

  const { data: queryData } = useGetUsers({ search, includeHidden: true }); 

  return (
    <div className="w-full max-w-7xl xl:max-w-360 mx-auto space-y-8">
      <div className="w-full flex flex-col sm:flex-row items-center justify-center sm:justify-between gap-2">
        <Header
          title={"Manage User"}
          subTitle={"Overview and manage all users"}
        />

        <div className="flex flex-wrap items-center justify-center sm:justify-end gap-2 lg:flex-nowrap">
          <InputGroup>
            <InputGroupInput
              placeholder="Search..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <InputGroupAddon>
              <Search />
            </InputGroupAddon>
            <InputGroupAddon align={"inline-end"}>
              <p className="text-xs font-normal text-muted-foreground">
                {queryData?.data.length ?? 0} user
                {(queryData?.data.length !== 1) ? "s" : ""}
              </p>
            </InputGroupAddon>
          </InputGroup>

          <ResetAllScores />

          <Button className="cursor-pointer" onClick={() => setOnAddUser(true)}>
            <Plus /> Add User
          </Button>
        </div>
      </div>

      <UserTable search={search} />

      <AddUserDialog open={onAddUser} onOpenChange={setOnAddUser} />
    </div>
  );
}