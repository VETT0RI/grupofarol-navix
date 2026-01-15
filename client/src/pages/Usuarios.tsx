import DashboardLayout from "@/components/DashboardLayout";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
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
  RefreshCw,
  Plus,
  Eye,
  EyeOff,
  KeyRound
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
  
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    role: "colaborador" as "admin" | "diretor" | "colaborador",
  });
  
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

  const createUser = trpc.user.create.useMutation({
    onSuccess: () => {
      toast.success("Usuário criado com sucesso", {
        description: "O usuário receberá uma solicitação para trocar a senha no primeiro acesso.",
      });
      setIsCreateOpen(false);
      resetForm();
      refetch();
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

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

  const resetPasswordMutation = trpc.user.resetPassword.useMutation({
    onSuccess: (data) => {
      toast.success("Senha resetada com sucesso", {
        description: `Nova senha temporária: ${data.temporaryPassword}`,
        duration: 10000,
      });
      refetch();
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const resetForm = () => {
    setFormData({
      name: "",
      email: "",
      password: "",
      role: "colaborador",
    });
    setShowPassword(false);
  };

  const generatePassword = () => {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";
    let password = "";
    for (let i = 0; i < 8; i++) {
      password += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setFormData({ ...formData, password });
    setShowPassword(true);
  };

  const handleCreate = () => {
    if (!formData.name.trim()) {
      toast.error("Nome é obrigatório");
      return;
    }
    if (!formData.email.trim()) {
      toast.error("Email é obrigatório");
      return;
    }
    if (!formData.password.trim()) {
      toast.error("Senha é obrigatória");
      return;
    }
    if (formData.password.length < 6) {
      toast.error("A senha deve ter pelo menos 6 caracteres");
      return;
    }
    
    createUser.mutate(formData);
  };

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

  const handleResetPassword = (userId: number, userName: string) => {
    if (!isAdmin) {
      toast.error("Apenas administradores podem resetar senhas");
      return;
    }
    
    if (confirm(`Tem certeza que deseja resetar a senha de ${userName}?`)) {
      resetPasswordMutation.mutate({ userId });
    }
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
          <div className="flex gap-2">
            <Button variant="outline" size="icon" onClick={() => refetch()}>
              <RefreshCw className="h-4 w-4" />
            </Button>
            {isAdmin && (
              <Button onClick={() => setIsCreateOpen(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Novo usuário
              </Button>
            )}
          </div>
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
              <User className="h-4 w-4 text-gray-500" />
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
                ? "Gerencie permissões, status e senhas dos usuários"
                : "Visualize os usuários do sistema"
              }
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-4">
                {[1, 2, 3, 4, 5].map(i => (
                  <Skeleton key={i} className="h-16 w-full" />
                ))}
              </div>
            ) : (
              <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="min-w-[200px]">Usuário</TableHead>
                    <TableHead className="min-w-[160px]">Permissão</TableHead>
                    <TableHead className="min-w-[100px] hidden sm:table-cell">Status</TableHead>
                    <TableHead className="min-w-[120px] hidden md:table-cell">Último acesso</TableHead>
                    {isAdmin && <TableHead className="text-right min-w-[100px]">Ações</TableHead>}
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
                      const roleConfig = ROLE_CONFIG[u.role as keyof typeof ROLE_CONFIG] || ROLE_CONFIG.colaborador;
                      const RoleIcon = roleConfig.icon;
                      const isCurrentUser = u.id === user?.id;
                      
                      return (
                        <TableRow key={u.id} className={!u.isActive ? "opacity-50" : ""}>
                          <TableCell>
                            <div className="flex items-center gap-3">
                              <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                                <span className="text-sm font-medium">
                                  {(u.name || u.email || "?").charAt(0).toUpperCase()}
                                </span>
                              </div>
                              <div>
                                <p className="font-medium">{u.name || "Sem nome"}</p>
                                <p className="text-sm text-muted-foreground flex items-center gap-1">
                                  <Mail className="h-3 w-3" />
                                  {u.email}
                                </p>
                                {u.mustChangePassword && (
                                  <Badge variant="outline" className="text-xs mt-1 text-amber-600 border-amber-600">
                                    Aguardando troca de senha
                                  </Badge>
                                )}
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            {isAdmin && !isCurrentUser ? (
                              <Select
                                value={u.role}
                                onValueChange={(value) => handleRoleChange(u.id, value, u.name || u.email || "Usuário")}
                              >
                                <SelectTrigger className="w-[160px]">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="admin">Administrador</SelectItem>
                                  <SelectItem value="diretor">Diretor</SelectItem>
                                  <SelectItem value="colaborador">Colaborador</SelectItem>
                                </SelectContent>
                              </Select>
                            ) : (
                              <Badge className={roleConfig.color}>
                                <RoleIcon className="h-3 w-3 mr-1" />
                                {roleConfig.label}
                              </Badge>
                            )}
                          </TableCell>
                          <TableCell className="hidden sm:table-cell">
                            {isAdmin && !isCurrentUser ? (
                              <div className="flex items-center gap-2">
                                <Switch
                                  checked={u.isActive}
                                  onCheckedChange={(checked) => handleStatusChange(u.id, checked, u.name || u.email || "Usuário")}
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
                          <TableCell className="hidden md:table-cell">
                            {u.lastSignedIn ? (
                              <div className="flex items-center gap-1 text-sm text-muted-foreground">
                                <Calendar className="h-3 w-3" />
                                {formatDistanceToNow(new Date(u.lastSignedIn), { 
                                  addSuffix: true, 
                                  locale: ptBR 
                                })}
                              </div>
                            ) : (
                              <span className="text-sm text-muted-foreground">Nunca</span>
                            )}
                          </TableCell>
                          {isAdmin && (
                            <TableCell className="text-right">
                              {!isCurrentUser && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleResetPassword(u.id, u.name || u.email || "Usuário")}
                                  disabled={resetPasswordMutation.isPending}
                                >
                                  <KeyRound className="h-4 w-4 mr-1" />
                                  Resetar senha
                                </Button>
                              )}
                            </TableCell>
                          )}
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Create User Dialog */}
        <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Novo usuário</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="name">Nome *</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Nome completo"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">Email *</Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="email@exemplo.com"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Senha temporária *</Label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      value={formData.password}
                      onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                      placeholder="Mínimo 6 caracteres"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="absolute right-0 top-0 h-full px-3"
                      onClick={() => setShowPassword(!showPassword)}
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </Button>
                  </div>
                  <Button type="button" variant="outline" onClick={generatePassword}>
                    Gerar
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">
                  O usuário será solicitado a criar uma nova senha no primeiro acesso.
                </p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="role">Permissão</Label>
                <Select
                  value={formData.role}
                  onValueChange={(value: "admin" | "diretor" | "colaborador") => setFormData({ ...formData, role: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="colaborador">Colaborador</SelectItem>
                    <SelectItem value="diretor">Diretor</SelectItem>
                    <SelectItem value="admin">Administrador</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => { setIsCreateOpen(false); resetForm(); }}>
                Cancelar
              </Button>
              <Button onClick={handleCreate} disabled={createUser.isPending}>
                Criar usuário
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Confirm Dialog */}
        <AlertDialog open={confirmDialog?.open} onOpenChange={(open) => !open && setConfirmDialog(null)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Confirmar alteração</AlertDialogTitle>
              <AlertDialogDescription>
                {confirmDialog?.action === 'role' 
                  ? `Tem certeza que deseja alterar a permissão de ${confirmDialog?.userName} para ${ROLE_CONFIG[confirmDialog?.newValue as keyof typeof ROLE_CONFIG]?.label || confirmDialog?.newValue}?`
                  : `Tem certeza que deseja ${confirmDialog?.newValue ? 'ativar' : 'desativar'} o usuário ${confirmDialog?.userName}?`
                }
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancelar</AlertDialogCancel>
              <AlertDialogAction onClick={confirmAction}>Confirmar</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </DashboardLayout>
  );
}
