import DashboardLayout from "@/components/DashboardLayout";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
import { 
  Users as UsersIcon,
  Shield,
  ShieldCheck,
  User,
  Mail,
  Calendar,
  RefreshCw
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";
import { useLocation } from "wouter";

const ROLE_CONFIG = {
  admin: { label: "Administrador", icon: ShieldCheck, color: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300" },
  diretor: { label: "Diretor", icon: Shield, color: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300" },
  colaborador: { label: "Colaborador", icon: User, color: "bg-gray-100 text-gray-800 dark:bg-gray-800/50 dark:text-gray-300" },
};

export default function Usuarios() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const isAdmin = user?.role === 'admin';
  
  const [confirmDialog, setConfirmDialog] = useState<{
    open: boolean;
    userId: number;
    action: 'role' | 'status';
    newValue: string | boolean;
    userName: string;
  } | null>(null);

  // Redirect if not admin or diretor
  if (user && user.role !== 'admin' && user.role !== 'diretor') {
    setLocation('/');
    return null;
  }

  const { data: users, isLoading, refetch } = trpc.user.list.useQuery();

  const updateRole = trpc.user.updateRole.useMutation({
    onSuccess: () => {
      toast.success("Permissão atualizada com sucesso");
      refetch();
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const updateStatus = trpc.user.updateStatus.useMutation({
    onSuccess: () => {
      toast.success("Status atualizado com sucesso");
      refetch();
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const handleRoleChange = (userId: number, newRole: string, userName: string) => {
    if (!isAdmin) {
      toast.error("Apenas administradores podem alterar permissões");
      return;
    }
    
    setConfirmDialog({
      open: true,
      userId,
      action: 'role',
      newValue: newRole,
      userName,
    });
  };

  const handleStatusChange = (userId: number, newStatus: boolean, userName: string) => {
    if (!isAdmin) {
      toast.error("Apenas administradores podem alterar status");
      return;
    }
    
    setConfirmDialog({
      open: true,
      userId,
      action: 'status',
      newValue: newStatus,
      userName,
    });
  };

  const confirmAction = () => {
    if (!confirmDialog) return;
    
    if (confirmDialog.action === 'role') {
      updateRole.mutate({
        userId: confirmDialog.userId,
        role: confirmDialog.newValue as "admin" | "diretor" | "colaborador",
      });
    } else {
      updateStatus.mutate({
        userId: confirmDialog.userId,
        isActive: confirmDialog.newValue as boolean,
      });
    }
    
    setConfirmDialog(null);
  };

  const stats = {
    total: users?.length || 0,
    admins: users?.filter(u => u.role === 'admin').length || 0,
    diretores: users?.filter(u => u.role === 'diretor').length || 0,
    colaboradores: users?.filter(u => u.role === 'colaborador').length || 0,
    ativos: users?.filter(u => u.isActive).length || 0,
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Usuários</h1>
            <p className="text-muted-foreground text-sm mt-1">
              Gerencie os usuários e suas permissões
            </p>
          </div>
          <Button variant="outline" size="icon" onClick={() => refetch()}>
            <RefreshCw className="h-4 w-4" />
          </Button>
        </div>

        {/* Stats Cards */}
        <div className="grid gap-4 md:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total de usuários</CardTitle>
              <UsersIcon className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.total}</div>
              <p className="text-xs text-muted-foreground">
                {stats.ativos} ativos
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Administradores</CardTitle>
              <ShieldCheck className="h-4 w-4 text-red-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.admins}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Diretores</CardTitle>
              <Shield className="h-4 w-4 text-blue-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.diretores}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Colaboradores</CardTitle>
              <User className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.colaboradores}</div>
            </CardContent>
          </Card>
        </div>

        {/* Users Table */}
        <Card>
          <CardHeader>
            <CardTitle>Lista de usuários</CardTitle>
            <CardDescription>
              {isAdmin 
                ? "Você pode alterar as permissões e status dos usuários" 
                : "Visualize os usuários da plataforma (apenas administradores podem editar)"}
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="p-6 space-y-4">
                {[1, 2, 3, 4, 5].map(i => (
                  <Skeleton key={i} className="h-16 w-full" />
                ))}
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Usuário</TableHead>
                    <TableHead>Permissão</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Último acesso</TableHead>
                    <TableHead>Cadastro</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {users?.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                        Nenhum usuário encontrado
                      </TableCell>
                    </TableRow>
                  ) : (
                    users?.map(u => {
                      const roleConfig = ROLE_CONFIG[u.role as keyof typeof ROLE_CONFIG];
                      const RoleIcon = roleConfig?.icon || User;
                      const isCurrentUser = u.id === user?.id;
                      
                      return (
                        <TableRow key={u.id} className={!u.isActive ? "opacity-50" : ""}>
                          <TableCell>
                            <div className="flex items-center gap-3">
                              <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                                <span className="text-sm font-medium text-primary">
                                  {u.name?.charAt(0).toUpperCase() || "?"}
                                </span>
                              </div>
                              <div>
                                <div className="flex items-center gap-2">
                                  <p className="font-medium">{u.name || "Sem nome"}</p>
                                  {isCurrentUser && (
                                    <Badge variant="outline" className="text-xs">Você</Badge>
                                  )}
                                </div>
                                <p className="text-sm text-muted-foreground flex items-center gap-1">
                                  <Mail className="h-3 w-3" />
                                  {u.email || "Sem email"}
                                </p>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            {isAdmin && !isCurrentUser ? (
                              <Select
                                value={u.role}
                                onValueChange={(value) => handleRoleChange(u.id, value, u.name || "Usuário")}
                              >
                                <SelectTrigger className="w-[160px]">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="admin">
                                    <div className="flex items-center gap-2">
                                      <ShieldCheck className="h-4 w-4" />
                                      Administrador
                                    </div>
                                  </SelectItem>
                                  <SelectItem value="diretor">
                                    <div className="flex items-center gap-2">
                                      <Shield className="h-4 w-4" />
                                      Diretor
                                    </div>
                                  </SelectItem>
                                  <SelectItem value="colaborador">
                                    <div className="flex items-center gap-2">
                                      <User className="h-4 w-4" />
                                      Colaborador
                                    </div>
                                  </SelectItem>
                                </SelectContent>
                              </Select>
                            ) : (
                              <Badge className={roleConfig?.color}>
                                <RoleIcon className="h-3 w-3 mr-1" />
                                {roleConfig?.label || u.role}
                              </Badge>
                            )}
                          </TableCell>
                          <TableCell>
                            {isAdmin && !isCurrentUser ? (
                              <div className="flex items-center gap-2">
                                <Switch
                                  checked={u.isActive}
                                  onCheckedChange={(checked) => handleStatusChange(u.id, checked, u.name || "Usuário")}
                                />
                                <span className="text-sm">
                                  {u.isActive ? "Ativo" : "Inativo"}
                                </span>
                              </div>
                            ) : (
                              <Badge variant={u.isActive ? "default" : "secondary"}>
                                {u.isActive ? "Ativo" : "Inativo"}
                              </Badge>
                            )}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1 text-sm text-muted-foreground">
                              <Calendar className="h-3 w-3" />
                              {formatDistanceToNow(new Date(u.lastSignedIn), { 
                                addSuffix: true,
                                locale: ptBR 
                              })}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="text-sm text-muted-foreground">
                              {formatDistanceToNow(new Date(u.createdAt), { 
                                addSuffix: true,
                                locale: ptBR 
                              })}
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        {/* Confirmation Dialog */}
        <AlertDialog open={!!confirmDialog?.open} onOpenChange={(open) => !open && setConfirmDialog(null)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Confirmar alteração</AlertDialogTitle>
              <AlertDialogDescription>
                {confirmDialog?.action === 'role' ? (
                  <>
                    Você está prestes a alterar a permissão de <strong>{confirmDialog.userName}</strong> para{" "}
                    <strong>{ROLE_CONFIG[confirmDialog.newValue as keyof typeof ROLE_CONFIG]?.label}</strong>.
                  </>
                ) : (
                  <>
                    Você está prestes a {confirmDialog?.newValue ? "ativar" : "desativar"} o usuário{" "}
                    <strong>{confirmDialog?.userName}</strong>.
                  </>
                )}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancelar</AlertDialogCancel>
              <AlertDialogAction onClick={confirmAction}>
                Confirmar
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </DashboardLayout>
  );
}
