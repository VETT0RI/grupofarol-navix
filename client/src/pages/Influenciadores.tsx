import DashboardLayout from "@/components/DashboardLayout";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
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
  Plus, 
  Instagram, 
  Youtube, 
  Users as UsersIcon,
  Mail,
  Edit,
  UserPlus,
  UserMinus,
  Search
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

export default function Influenciadores() {
  const { user } = useAuth();
  const isAdminOrDiretor = user?.role === 'admin' || user?.role === 'diretor';
  
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isAssignOpen, setIsAssignOpen] = useState(false);
  const [selectedInfluencer, setSelectedInfluencer] = useState<number | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    inboundEmail: "",
    instagramHandle: "",
    youtubeChannel: "",
    tiktokHandle: "",
    followers: 0,
    category: "",
    notes: "",
  });

  const { data: influencers, isLoading, refetch } = trpc.influencer.list.useQuery();
  const { data: users } = trpc.user.list.useQuery(undefined, {
    enabled: isAdminOrDiretor,
  });
  const { data: influencerDetails } = trpc.influencer.getById.useQuery(
    { id: selectedInfluencer! },
    { enabled: !!selectedInfluencer }
  );

  const createInfluencer = trpc.influencer.create.useMutation({
    onSuccess: () => {
      toast.success("Influenciador criado com sucesso");
      setIsCreateOpen(false);
      resetForm();
      refetch();
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const updateInfluencer = trpc.influencer.update.useMutation({
    onSuccess: () => {
      toast.success("Influenciador atualizado com sucesso");
      setIsEditOpen(false);
      resetForm();
      refetch();
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const assignInfluencer = trpc.influencer.assign.useMutation({
    onSuccess: () => {
      toast.success("Colaborador atribuído com sucesso");
      refetch();
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const unassignInfluencer = trpc.influencer.unassign.useMutation({
    onSuccess: () => {
      toast.success("Colaborador removido com sucesso");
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
      inboundEmail: "",
      instagramHandle: "",
      youtubeChannel: "",
      tiktokHandle: "",
      followers: 0,
      category: "",
      notes: "",
    });
  };

  const handleCreate = () => {
    createInfluencer.mutate(formData);
  };

  const handleUpdate = () => {
    if (!selectedInfluencer) return;
    updateInfluencer.mutate({ id: selectedInfluencer, ...formData });
  };

  const handleEdit = (influencer: any) => {
    setSelectedInfluencer(influencer.id);
    setFormData({
      name: influencer.name,
      email: influencer.email,
      inboundEmail: influencer.inboundEmail || "",
      instagramHandle: influencer.instagramHandle || "",
      youtubeChannel: influencer.youtubeChannel || "",
      tiktokHandle: influencer.tiktokHandle || "",
      followers: influencer.followers || 0,
      category: influencer.category || "",
      notes: influencer.notes || "",
    });
    setIsEditOpen(true);
  };

  const handleAssign = (userId: number) => {
    if (!selectedInfluencer) return;
    assignInfluencer.mutate({ influencerId: selectedInfluencer, userId });
  };

  const handleUnassign = (userId: number) => {
    if (!selectedInfluencer) return;
    unassignInfluencer.mutate({ influencerId: selectedInfluencer, userId });
  };

  const filteredInfluencers = influencers?.filter(inf => 
    inf.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    inf.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    inf.instagramHandle?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const formatFollowers = (count: number) => {
    if (count >= 1000000) return `${(count / 1000000).toFixed(1)}M`;
    if (count >= 1000) return `${(count / 1000).toFixed(1)}K`;
    return count.toString();
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Influenciadores</h1>
            <p className="text-muted-foreground text-sm mt-1">
              Gerencie os influenciadores da sua agência
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Buscar influenciador..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9 w-[250px]"
              />
            </div>
            {isAdminOrDiretor && (
              <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
                <DialogTrigger asChild>
                  <Button onClick={resetForm}>
                    <Plus className="h-4 w-4 mr-2" />
                    Novo influenciador
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-lg">
                  <DialogHeader>
                    <DialogTitle>Novo influenciador</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4 py-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="name">Nome *</Label>
                        <Input
                          id="name"
                          value={formData.name}
                          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                          placeholder="Nome do influenciador"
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
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="inboundEmail">Email para receber propostas *</Label>
                      <Input
                        id="inboundEmail"
                        type="email"
                        value={formData.inboundEmail}
                        onChange={(e) => setFormData({ ...formData, inboundEmail: e.target.value })}
                        placeholder="propostas.influenciador@seudominio.com.br"
                      />
                      <p className="text-xs text-muted-foreground">
                        Este é o email que será divulgado nas redes sociais do influenciador para receber propostas comerciais.
                      </p>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="instagram">Instagram</Label>
                        <Input
                          id="instagram"
                          value={formData.instagramHandle}
                          onChange={(e) => setFormData({ ...formData, instagramHandle: e.target.value })}
                          placeholder="@usuario"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="youtube">YouTube</Label>
                        <Input
                          id="youtube"
                          value={formData.youtubeChannel}
                          onChange={(e) => setFormData({ ...formData, youtubeChannel: e.target.value })}
                          placeholder="Canal do YouTube"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="tiktok">TikTok</Label>
                        <Input
                          id="tiktok"
                          value={formData.tiktokHandle}
                          onChange={(e) => setFormData({ ...formData, tiktokHandle: e.target.value })}
                          placeholder="@usuario"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="followers">Seguidores</Label>
                        <Input
                          id="followers"
                          type="number"
                          value={formData.followers}
                          onChange={(e) => setFormData({ ...formData, followers: parseInt(e.target.value) || 0 })}
                          placeholder="0"
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="category">Categoria</Label>
                      <Input
                        id="category"
                        value={formData.category}
                        onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                        placeholder="Ex: Lifestyle, Tech, Beauty"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="notes">Observações</Label>
                      <Textarea
                        id="notes"
                        value={formData.notes}
                        onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                        placeholder="Notas adicionais..."
                        rows={3}
                      />
                    </div>
                  </div>
                  <DialogFooter>
                    <Button variant="outline" onClick={() => setIsCreateOpen(false)}>
                      Cancelar
                    </Button>
                    <Button onClick={handleCreate} disabled={createInfluencer.isPending}>
                      Criar influenciador
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            )}
          </div>
        </div>

        {/* Table */}
        <Card>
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
                    <TableHead>Influenciador</TableHead>
                    <TableHead>Redes sociais</TableHead>
                    <TableHead>Seguidores</TableHead>
                    <TableHead>Categoria</TableHead>
                    {isAdminOrDiretor && <TableHead className="text-right">Ações</TableHead>}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredInfluencers?.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                        Nenhum influenciador encontrado
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredInfluencers?.map(influencer => (
                      <TableRow key={influencer.id}>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                              <span className="text-sm font-medium text-primary">
                                {influencer.name.charAt(0)}
                              </span>
                            </div>
                            <div>
                              <p className="font-medium">{influencer.name}</p>
                              <p className="text-sm text-muted-foreground">{influencer.email}</p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            {influencer.instagramHandle && (
                              <Badge variant="outline" className="gap-1">
                                <Instagram className="h-3 w-3" />
                                {influencer.instagramHandle}
                              </Badge>
                            )}
                            {influencer.youtubeChannel && (
                              <Badge variant="outline" className="gap-1">
                                <Youtube className="h-3 w-3" />
                                YT
                              </Badge>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          {influencer.followers ? (
                            <Badge variant="secondary">
                              <UsersIcon className="h-3 w-3 mr-1" />
                              {formatFollowers(influencer.followers)}
                            </Badge>
                          ) : (
                            <span className="text-muted-foreground">-</span>
                          )}
                        </TableCell>
                        <TableCell>
                          {influencer.category ? (
                            <Badge variant="outline">{influencer.category}</Badge>
                          ) : (
                            <span className="text-muted-foreground">-</span>
                          )}
                        </TableCell>
                        {isAdminOrDiretor && (
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-2">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleEdit(influencer)}
                              >
                                <Edit className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                  setSelectedInfluencer(influencer.id);
                                  setIsAssignOpen(true);
                                }}
                              >
                                <UserPlus className="h-4 w-4" />
                              </Button>
                            </div>
                          </TableCell>
                        )}
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        {/* Edit Dialog */}
        <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Editar influenciador</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-name">Nome *</Label>
                  <Input
                    id="edit-name"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-email">Email *</Label>
                  <Input
                    id="edit-email"
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-inboundEmail">Email para receber propostas *</Label>
                <Input
                  id="edit-inboundEmail"
                  type="email"
                  value={formData.inboundEmail}
                  onChange={(e) => setFormData({ ...formData, inboundEmail: e.target.value })}
                  placeholder="propostas.influenciador@seudominio.com.br"
                />
                <p className="text-xs text-muted-foreground">
                  Este é o email que será divulgado nas redes sociais do influenciador para receber propostas comerciais.
                </p>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-instagram">Instagram</Label>
                  <Input
                    id="edit-instagram"
                    value={formData.instagramHandle}
                    onChange={(e) => setFormData({ ...formData, instagramHandle: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-youtube">YouTube</Label>
                  <Input
                    id="edit-youtube"
                    value={formData.youtubeChannel}
                    onChange={(e) => setFormData({ ...formData, youtubeChannel: e.target.value })}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-tiktok">TikTok</Label>
                  <Input
                    id="edit-tiktok"
                    value={formData.tiktokHandle}
                    onChange={(e) => setFormData({ ...formData, tiktokHandle: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-followers">Seguidores</Label>
                  <Input
                    id="edit-followers"
                    type="number"
                    value={formData.followers}
                    onChange={(e) => setFormData({ ...formData, followers: parseInt(e.target.value) || 0 })}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-category">Categoria</Label>
                <Input
                  id="edit-category"
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-notes">Observações</Label>
                <Textarea
                  id="edit-notes"
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  rows={3}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsEditOpen(false)}>
                Cancelar
              </Button>
              <Button onClick={handleUpdate} disabled={updateInfluencer.isPending}>
                Salvar alterações
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Assign Dialog */}
        <Dialog open={isAssignOpen} onOpenChange={setIsAssignOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Atribuir colaboradores</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              {influencerDetails && (
                <div className="p-3 bg-muted rounded-lg">
                  <p className="font-medium">{influencerDetails.name}</p>
                  <p className="text-sm text-muted-foreground">{influencerDetails.email}</p>
                </div>
              )}
              
              <div className="space-y-2">
                <Label>Colaboradores atribuídos</Label>
                {influencerDetails?.assignments?.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Nenhum colaborador atribuído</p>
                ) : (
                  <div className="space-y-2">
                    {influencerDetails?.assignments?.map((assignment: any) => (
                      <div key={assignment.assignment.id} className="flex items-center justify-between p-2 border rounded-lg">
                        <div className="flex items-center gap-2">
                          <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center">
                            <span className="text-xs font-medium text-primary">
                              {assignment.user.name?.charAt(0) || "?"}
                            </span>
                          </div>
                          <div>
                            <p className="text-sm font-medium">{assignment.user.name}</p>
                            <p className="text-xs text-muted-foreground">{assignment.user.email}</p>
                          </div>
                          {assignment.assignment.isPrimary && (
                            <Badge variant="secondary" className="text-xs">Principal</Badge>
                          )}
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleUnassign(assignment.user.id)}
                        >
                          <UserMinus className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <Label>Adicionar colaborador</Label>
                <Select onValueChange={(value) => handleAssign(parseInt(value))}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione um colaborador" />
                  </SelectTrigger>
                  <SelectContent>
                    {users?.filter(u => 
                      !influencerDetails?.assignments?.some((a: any) => a.user.id === u.id)
                    ).map(u => (
                      <SelectItem key={u.id} value={u.id.toString()}>
                        {u.name} ({u.email})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
