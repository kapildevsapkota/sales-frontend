"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Pencil,
  RefreshCw,
  Trash2,
  UserPlus,
  Users,
} from "lucide-react";
import { Role } from "@/contexts/AuthContext";
import { api } from "@/lib/api";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface User {
  id: number;
  first_name: string;
  last_name: string;
  email?: string;
  phone_number: string;
  role: Role;
  franchise_name?: string | null;
  is_active?: boolean;
}

export default function TreatmentStaffListPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get("/api/account/users/");
      const data = Array.isArray(response.data)
        ? response.data
        : Array.isArray(response.data?.results)
          ? response.data.results
          : [];
      setUsers(data.filter((user: User) => user.role === Role.TreatmentStaff));
    } catch (requestError) {
      const responseError = requestError as {
        message?: string;
        response?: { data?: { detail?: string } };
      };
      const message =
        responseError.response?.data?.detail ||
        responseError.message ||
        "Failed to fetch treatment staff";
      setError(message);
      toast({ title: "Error", description: message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    void fetchUsers();
  }, [fetchUsers]);

  const deleteUser = async () => {
    if (!selectedUser) return;

    setDeleting(true);
    try {
      await api.delete(
        `/api/account/users/${encodeURIComponent(selectedUser.phone_number)}/`
      );
      setUsers((currentUsers) =>
        currentUsers.filter((user) => user.id !== selectedUser.id)
      );
      toast({
        title: "Success",
        description: "Treatment staff account deleted successfully.",
      });
    } catch (requestError) {
      const responseError = requestError as {
        message?: string;
        response?: { data?: { detail?: string } };
      };
      toast({
        title: "Error",
        description:
          responseError.response?.data?.detail ||
          responseError.message ||
          "Failed to delete treatment staff account",
        variant: "destructive",
      });
    } finally {
      setDeleting(false);
      setSelectedUser(null);
    }
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <Card className="shadow-md">
        <CardHeader className="border-b bg-slate-50 p-4 md:p-6">
          <div className="flex flex-col items-start justify-between gap-4 md:flex-row md:items-center">
            <div>
              <CardTitle className="flex items-center gap-2 text-xl font-semibold md:text-2xl">
                <Users className="h-5 w-5 text-primary md:h-6 md:w-6" />
                Treatment Staff
              </CardTitle>
              <CardDescription className="mt-1 md:mt-2">
                View treatment staff accounts
              </CardDescription>
            </div>
            <div className="flex w-full flex-wrap gap-2 md:w-auto">
              <Button
                onClick={() => void fetchUsers()}
                variant="outline"
                disabled={loading}
                className="w-full md:w-auto"
              >
                <RefreshCw className="mr-2 h-4 w-4" />
                {loading ? "Loading..." : "Refresh"}
              </Button>
              <Button
                onClick={() => router.push("/treatment-admin/users/create")}
                className="w-full gap-2 md:w-auto"
              >
                <UserPlus className="h-4 w-4" />
                Add Treatment Staff
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-4 md:p-6">
          {error && (
            <Alert variant="destructive" className="mb-4">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {loading && users.length === 0 ? (
            <div className="flex h-48 items-center justify-center">
              Loading treatment staff...
            </div>
          ) : users.length === 0 ? (
            <div className="py-8 text-center text-muted-foreground">
              No treatment staff found
            </div>
          ) : (
            <div className="overflow-x-auto rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Phone Number</TableHead>
                    <TableHead>Franchise</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {users.map((user) => (
                    <TableRow key={user.id}>
                      <TableCell className="font-medium">
                        {user.first_name} {user.last_name}
                      </TableCell>
                      <TableCell>{user.email || "-"}</TableCell>
                      <TableCell>{user.phone_number}</TableCell>
                      <TableCell>{user.franchise_name || "-"}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{user.role}</Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              router.push(
                                `/treatment-admin/users/${encodeURIComponent(user.phone_number)}/edit`
                              )
                            }
                          >
                            <Pencil className="mr-1 h-4 w-4" /> Edit
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => setSelectedUser(user)}
                          >
                            <Trash2 className="mr-1 h-4 w-4" /> Delete
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <AlertDialog
        open={selectedUser !== null}
        onOpenChange={(open) => {
          if (!open && !deleting) setSelectedUser(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete treatment staff account?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete{" "}
              <strong>
                {selectedUser?.first_name} {selectedUser?.last_name}
              </strong>
              {" "}({selectedUser?.phone_number}).
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={(event) => {
                event.preventDefault();
                void deleteUser();
              }}
              disabled={deleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleting ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
