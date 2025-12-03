import React, { useEffect, useState } from "react";
import { getCurrentUser } from "@/services/authService";
import { db } from "@/firebase";
import { collection, getDocs, updateDoc, doc, serverTimestamp } from "firebase/firestore";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Users, Search, Shield, User as UserIcon } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/components/ui/use-toast";

const ROLE_OPTIONS = [
  { value: "admin", label: "Admin" },
  { value: "imam", label: "Imam" },
  { value: "staff", label: "Male Staff" },
  { value: "fstaff", label: "Female Staff" },
  { value: "user", label: "Member" },
];

export default function AdminUsers() {
  const [currentUser, setCurrentUser] = useState(null);
  const [language, setLanguage] = useState("en");
  const [searchQuery, setSearchQuery] = useState("");
  const [filterRole, setFilterRole] = useState("all");
  const queryClient = useQueryClient();
  const { toast } = useToast();

  useEffect(() => {
    const fetchUser = async () => {
      const u = await getCurrentUser();
      setCurrentUser(u);
      setLanguage(u?.preferred_language || "en");
    };
    fetchUser();
  }, []);

  const t = (en, ar) => (language === "en" ? en : ar);

  const { data: users = [], isLoading } = useQuery({
    queryKey: ["allUsers"],
    queryFn: async () => {
      const snapshot = await getDocs(collection(db, "users"));
      return snapshot.docs.map((docSnap) => ({ id: docSnap.id, ...docSnap.data() }));
    },
  });

  const updateUserMutation = useMutation({
    mutationFn: async ({ id, role }) => {
      const ref = doc(db, "users", id);
      await updateDoc(ref, { role, updatedAt: serverTimestamp() });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["allUsers"] });
      toast({
        title: t("User updated successfully!", "تم تحديث المستخدم بنجاح!"),
        duration: 2500,
      });
    },
    onError: (error) => {
      console.error("Update user role error", error);
      toast({
        title: t("Could not update user", "تعذر تحديث المستخدم"),
        variant: "destructive",
        duration: 3500,
      });
    }
  });

  if (!currentUser) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600" />
      </div>
    );
  }

  const filteredUsers = users.filter((u) => {
    const matchesSearch =
      searchQuery === "" ||
      (u.full_name || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
      (u.email || "").toLowerCase().includes(searchQuery.toLowerCase());
    const matchesRole = filterRole === "all" || (u.role || "user") === filterRole;
    return matchesSearch && matchesRole;
  });

  return (
    <div className="min-h-screen p-4 md:p-8 bg-gradient-to-br from-emerald-50 to-white dark:from-gray-900 dark:to-gray-950">
      <div className="max-w-7xl mx-auto space-y-6">
        <Card className="dark:bg-gray-800 dark:border-gray-700">
          <CardHeader>
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
              <CardTitle className="text-2xl font-bold flex items-center gap-2">
                <Users className="w-6 h-6" />
                {t("User Management", "إدارة المستخدمين")}
              </CardTitle>
              <div className="flex flex-wrap gap-2">
                <div className="flex items-center gap-2">
                  <Search className="w-4 h-4 text-gray-500" />
                  <Input
                    placeholder={t("Search by name or email", "البحث بالاسم أو البريد")}
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-64"
                  />
                </div>
                <Select value={filterRole} onValueChange={setFilterRole}>
                  <SelectTrigger className="w-48">
                    <SelectValue placeholder={t("Filter by role", "تصفية حسب الدور")} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">{t("All Roles", "كل الأدوار")}</SelectItem>
                    {ROLE_OPTIONS.map((r) => (
                      <SelectItem key={r.value} value={r.value}>
                        {t(r.label, r.label)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="text-center text-gray-500">{t("Loading users...", "جاري تحميل المستخدمين...")}</div>
            ) : filteredUsers.length === 0 ? (
              <div className="text-center text-gray-500">{t("No users found", "لا يوجد مستخدمون")}</div>
            ) : (
              <div className="space-y-3">
                {filteredUsers.map((u) => (
                  <Card key={u.id} className="dark:bg-gray-900 dark:border-gray-700">
                    <CardContent className="p-4">
                      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-emerald-600 text-white rounded-full flex items-center justify-center font-bold">
                            {(u.full_name || u.email || "U").slice(0, 1).toUpperCase()}
                          </div>
                          <div>
                            <p className="font-semibold text-gray-900 dark:text-white">
                              {u.full_name || t("No name", "بدون اسم")}
                            </p>
                            <p className="text-sm text-gray-600 dark:text-gray-400">{u.email}</p>
                            <div className="flex gap-2 mt-1 flex-wrap">
                              <Badge variant="outline">{u.role || "user"}</Badge>
                              {u.gender && <Badge variant="outline">{u.gender}</Badge>}
                              {u.emailVerified && (
                                <Badge className="bg-green-100 text-green-700">{t("Verified", "موثق")}</Badge>
                              )}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <Select
                            value={u.role || "user"}
                            onValueChange={(val) =>
                              updateUserMutation.mutate({ id: u.id, role: val })
                            }
                          >
                            <SelectTrigger className="w-44">
                              <SelectValue placeholder={t("Role", "الدور")} />
                            </SelectTrigger>
                            <SelectContent>
                              {ROLE_OPTIONS.map((r) => (
                                <SelectItem key={r.value} value={r.value}>
                                  {t(r.label, r.label)}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => updateUserMutation.mutate({ id: u.id, role: "user" })}
                          >
                            {t("Reset to Member", "إعادة التعيين لعضو")}
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
