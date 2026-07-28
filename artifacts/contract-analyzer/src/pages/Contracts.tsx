import React, { useState } from "react";
import { Link } from "wouter";
import { format } from "date-fns";
import { ar } from "date-fns/locale";
import { MoreVertical, Search, Trash2, Eye, RefreshCw } from "lucide-react";

import { useListContracts, useDeleteContract, getListContractsQueryKey, getGetDashboardStatsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
import { getContractStatus } from "@/lib/contractStatus";

export default function Contracts() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState("");
  const [page, setPage] = useState(1);
  const itemsPerPage = 15;

  const [contractToDelete, setContractToDelete] = useState<number | null>(null);

  const { data: contracts, isLoading } = useListContracts();

  const { mutate: deleteContract } = useDeleteContract({
    mutation: {
      onSuccess: () => {
        toast({ title: "تم حذف العقد بنجاح" });
        queryClient.invalidateQueries({ queryKey: getListContractsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetDashboardStatsQueryKey() });
        setContractToDelete(null);
      },
      onError: () => {
        toast({ title: "فشل حذف العقد", variant: "destructive" });
        setContractToDelete(null);
      },
    },
  });

  const filteredContracts = contracts?.filter((c) =>
    (c.contractTitle || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
    (c.fileName || "").toLowerCase().includes(searchTerm.toLowerCase())
  ) || [];

  const totalPages = Math.ceil(filteredContracts.length / itemsPerPage);
  const paginatedContracts = filteredContracts.slice((page - 1) * itemsPerPage, page * itemsPerPage);

  const handleDeleteConfirm = () => {
    if (contractToDelete) {
      deleteContract({ id: contractToDelete });
    }
  };

  return (
    <div className="max-w-[1200px] mx-auto p-4 md:p-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">سجل العقود</h1>
        <p className="text-muted-foreground mt-1 text-sm">قاعدة بيانات العقود والتحليلات السابقة</p>
      </div>

      <div className="bg-white rounded-lg border border-border shadow-sm flex flex-col">
        {/* Toolbar */}
        <div className="p-4 border-b border-border flex items-center justify-between gap-4 bg-muted/20">
          <div className="relative w-full max-w-sm">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="البحث في العقود..."
              value={searchTerm}
              onChange={(e) => { setSearchTerm(e.target.value); setPage(1); }}
              className="pl-3 pr-9 h-9 bg-white border-border focus-visible:ring-1 focus-visible:ring-primary/30 shadow-none text-sm"
            />
          </div>
          <div className="flex items-center gap-4 text-sm font-medium text-muted-foreground">
            {filteredContracts.length} عقد
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50 border-border">
                <TableHead className="font-semibold text-foreground whitespace-nowrap">اسم العقد</TableHead>
                <TableHead className="font-semibold text-foreground whitespace-nowrap">تاريخ الإضافة</TableHead>
                <TableHead className="font-semibold text-foreground whitespace-nowrap">حالة العقد</TableHead>
                <TableHead className="font-semibold text-foreground whitespace-nowrap">درجة الامتثال</TableHead>
                <TableHead className="font-semibold text-foreground whitespace-nowrap">مستوى المخاطر</TableHead>
                <TableHead className="font-semibold text-foreground w-[80px] text-center">الإجراءات</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell><Skeleton className="h-5 w-40" /></TableCell>
                    <TableCell><Skeleton className="h-5 w-24" /></TableCell>
                    <TableCell><Skeleton className="h-5 w-20" /></TableCell>
                    <TableCell><Skeleton className="h-5 w-12" /></TableCell>
                    <TableCell><Skeleton className="h-5 w-20" /></TableCell>
                    <TableCell><Skeleton className="h-8 w-8 mx-auto" /></TableCell>
                  </TableRow>
                ))
              ) : paginatedContracts.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-32 text-center text-muted-foreground">
                    لا توجد بيانات مطابقة
                  </TableCell>
                </TableRow>
              ) : (
                paginatedContracts.map((contract) => {
                  const status = getContractStatus(contract);
                  const complianceColor = contract.scoreColor === "green" ? "#059669" : contract.scoreColor === "red" ? "#b91c1c" : "#d97706";
                  
                  return (
                    <TableRow key={contract.id} className="border-border hover:bg-muted/30">
                      <TableCell className="font-medium text-foreground py-3">
                        <div className="flex flex-col">
                          <span className="truncate max-w-[300px]" title={contract.contractTitle || contract.fileName || "عقد غير مسمى"}>
                            {contract.contractTitle || contract.fileName || "عقد غير مسمى"}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="text-muted-foreground text-sm">
                        {format(new Date(contract.analyzedAt), "dd MMM yyyy", { locale: ar })}
                      </TableCell>
                      <TableCell>
                        <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold ${status.bg} ${status.text}`}>
                          {status.label}
                        </span>
                      </TableCell>
                      <TableCell>
                        <span className="font-bold text-sm" style={{ color: complianceColor }}>
                          {contract.score}%
                        </span>
                      </TableCell>
                      <TableCell>
                        {contract.highCount > 0 ? (
                          <span className="text-red-700 font-semibold text-sm">عالي ({contract.highCount})</span>
                        ) : contract.mediumCount > 0 ? (
                          <span className="text-amber-700 font-semibold text-sm">متوسط</span>
                        ) : (
                          <span className="text-emerald-700 font-semibold text-sm">منخفض</span>
                        )}
                      </TableCell>
                      <TableCell className="text-center">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-foreground">
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-40">
                            <DropdownMenuItem asChild className="cursor-pointer">
                              <Link href={`/contracts/${contract.id}`} className="flex items-center w-full">
                                <Eye className="h-4 w-4 ml-2" /> عرض العقد
                              </Link>
                            </DropdownMenuItem>
                            <DropdownMenuItem className="cursor-pointer">
                              <RefreshCw className="h-4 w-4 ml-2" /> إعادة التحليل
                            </DropdownMenuItem>
                            <DropdownMenuItem 
                              className="text-destructive focus:text-destructive focus:bg-destructive/10 cursor-pointer"
                              onClick={() => setContractToDelete(contract.id)}
                            >
                              <Trash2 className="h-4 w-4 ml-2" /> حذف العقد
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="p-4 border-t border-border flex items-center justify-between bg-muted/10 text-sm text-muted-foreground">
            <span>
              صفحة {page} من {totalPages}
            </span>
            <div className="flex gap-1">
              <Button
                variant="outline"
                size="sm"
                className="h-8 border-border shadow-none"
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
              >
                السابق
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="h-8 border-border shadow-none"
                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
              >
                التالي
              </Button>
            </div>
          </div>
        )}
      </div>

      <AlertDialog open={contractToDelete !== null} onOpenChange={(open) => !open && setContractToDelete(null)}>
        <AlertDialogContent dir="rtl">
          <AlertDialogHeader>
            <AlertDialogTitle>حذف العقد</AlertDialogTitle>
            <AlertDialogDescription>
              هل أنت متأكد من رغبتك في حذف هذا العقد نهائياً؟ هذا الإجراء لا يمكن التراجع عنه.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-row-reverse sm:space-x-reverse space-x-2 gap-2 mt-4">
            <AlertDialogAction onClick={handleDeleteConfirm} className="bg-destructive hover:bg-destructive/90">
              تأكيد الحذف
            </AlertDialogAction>
            <AlertDialogCancel>إلغاء</AlertDialogCancel>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
