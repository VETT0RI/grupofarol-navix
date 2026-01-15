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
  Search,
  Trash2,
  Power,
  PowerOff
} from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useState, useEffect } from "react";
import { toast } from "sonner";

export default function Influenciadores() {
  const { user } = useAuth();
  const isAdminOrDiretor = user?.role === 'admin' || user?.role === 'diretor';
  
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isAssignOpen, setIsAssignOpen] = useState(false);
  const [selectedInfluencer, setSelectedInfluencer] = useState<number | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    inboundEmail: "",
    instagramHandle: "",
    youtubeChannel: "",
    tiktokHandle: "",
    followersInstagram: null as number | null,
    followersYoutube: null as number | null,
    followersTiktok: null as number | null,
    category: "",
    margensFarol: "",
    margensFarolCustom: "",
    notes: "",
    comercialResponsavelId: null as number | null,
    agenteResponsavelId: null as number | null,
  });

  // Estado para erros de validação dos campos
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [shakeFields, setShakeFields] = useState<Record<string, boolean>>({});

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
      // Verificar se é erro de email duplicado
      if (error.message.includes("Já existe um influenciador")) {
        setFieldErrors(prev => ({ ...prev, email: error.message }));
        triggerShake('email');
      } else if (error.message.includes("email")) {
        setFieldErrors(prev => ({ ...prev, email: error.message }));
        triggerShake('email');
      } else {
        // Erro genérico, mostrar toast
        toast.error(error.message);
      }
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

  const toggleStatus = trpc.influencer.toggleStatus.useMutation({
    onSuccess: (_, variables) => {
      toast.success(variables.isActive ? "Influenciador ativado com sucesso" : "Influenciador suspenso com sucesso");
      refetch();
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const deleteInfluencer = trpc.influencer.delete.useMutation({
    onSuccess: () => {
      toast.success("Influenciador excluído com sucesso");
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
      followersInstagram: null,
      followersYoutube: null,
      followersTiktok: null,
      category: "",
      margensFarol: "",
      margensFarolCustom: "",
      notes: "",
      comercialResponsavelId: null,
      agenteResponsavelId: null,
    });
    setFieldErrors({});
    setShakeFields({});
  };

  // Função para validar email
  const isValidEmail = (email: string) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  };

  // Função para disparar animação de shake
  const triggerShake = (field: string) => {
    setShakeFields(prev => ({ ...prev, [field]: true }));
    setTimeout(() => {
      setShakeFields(prev => ({ ...prev, [field]: false }));
    }, 500);
  };

  // Função para validar formulário antes de enviar
  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};
    
    if (!formData.name.trim()) {
      errors.name = "O nome é obrigatório";
    }
    
    if (!formData.email.trim()) {
      errors.email = "O email é obrigatório";
    } else if (!isValidEmail(formData.email)) {
      errors.email = "Digite um email válido";
    }
    
    // Validação do email de propostas: aceita apenas o nome (sem @ e sem domínio)
    // pois o domínio @i.grupofarol.com é adicionado automaticamente
    if (formData.inboundEmail) {
      // Verifica se contém caracteres inválidos para nome de email
      const invalidChars = /[\s@<>()\[\]:;,"'\\]/;
      if (invalidChars.test(formData.inboundEmail)) {
        errors.inboundEmail = "Digite apenas o nome do email (sem @ ou espaços)";
      } else if (formData.inboundEmail.length < 2) {
        errors.inboundEmail = "O nome do email deve ter pelo menos 2 caracteres";
      }
    }
    
    setFieldErrors(errors);
    
    // Disparar shake em todos os campos com erro
    Object.keys(errors).forEach(field => {
      triggerShake(field);
    });
    
    return Object.keys(errors).length === 0;
  };

  // Limpar erro do campo quando o usuário começar a digitar
  const clearFieldError = (field: string) => {
    if (fieldErrors[field]) {
      setFieldErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[field];
        return newErrors;
      });
    }
  };

  const handleCreate = () => {
    if (!validateForm()) return;
    // Concatenar domínio ao email de propostas se preenchido
    const dataToSubmit = {
      ...formData,
      inboundEmail: formData.inboundEmail ? `${formData.inboundEmail}@i.grupofarol.com` : ""
    };
    createInfluencer.mutate(dataToSubmit);
  };

  const handleUpdate = () => {
    if (!selectedInfluencer) return;
    if (!validateForm()) return;
    // Concatenar domínio ao email de propostas se preenchido
    const dataToSubmit = {
      ...formData,
      inboundEmail: formData.inboundEmail ? `${formData.inboundEmail}@i.grupofarol.com` : ""
    };
    updateInfluencer.mutate({ id: selectedInfluencer, ...dataToSubmit });
  };

  const handleEdit = (influencer: any) => {
    setSelectedInfluencer(influencer.id);
    // Extrair apenas a parte antes do @i.grupofarol.com para edição
    let inboundEmailPrefix = influencer.inboundEmail || "";
    if (inboundEmailPrefix.includes("@i.grupofarol.com")) {
      inboundEmailPrefix = inboundEmailPrefix.replace("@i.grupofarol.com", "");
    } else if (inboundEmailPrefix.includes("@")) {
      // Se for outro domínio, manter apenas a parte antes do @
      inboundEmailPrefix = inboundEmailPrefix.split("@")[0];
    }
    setFormData({
      name: influencer.name,
      email: influencer.email,
      inboundEmail: inboundEmailPrefix,
      instagramHandle: influencer.instagramHandle || "",
      youtubeChannel: influencer.youtubeChannel || "",
      tiktokHandle: influencer.tiktokHandle || "",
      followersInstagram: influencer.followersInstagram || null,
      followersYoutube: influencer.followersYoutube || null,
      followersTiktok: influencer.followersTiktok || null,
      category: influencer.category || "",
      margensFarol: influencer.margensFarol || "",
      margensFarolCustom: influencer.margensFarolCustom || "",
      notes: influencer.notes || "",
      comercialResponsavelId: influencer.comercialResponsavelId || null,
      agenteResponsavelId: influencer.agenteResponsavelId || null,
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

  const filteredInfluencers = influencers?.filter(inf => {
    const matchesSearch = inf.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      inf.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      inf.instagramHandle?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesCategory = categoryFilter === "all" || inf.category === categoryFilter;
    
    return matchesSearch && matchesCategory;
  });

  const formatFollowers = (count: number) => {
    if (count >= 1000000) return `${(count / 1000000).toFixed(1)}M`;
    if (count >= 1000) return `${(count / 1000).toFixed(1)}K`;
    return count.toString();
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-semibold tracking-tight">Influenciadores</h1>
              <p className="text-muted-foreground text-sm mt-1 hidden sm:block">
                Gerencie os influenciadores da sua agência
              </p>
            </div>
            {isAdminOrDiretor && (
              <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
                <DialogTrigger asChild>
                  <Button onClick={resetForm} className="w-full sm:w-auto">
                    <Plus className="h-4 w-4 mr-2" />
                    Novo influenciador
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle>Novo influenciador</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4 py-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="name" className={fieldErrors.name ? "text-red-500" : ""}>Nome *</Label>
                        <Input
                          id="name"
                          value={formData.name}
                          onChange={(e) => {
                            setFormData({ ...formData, name: e.target.value });
                            clearFieldError('name');
                          }}
                          placeholder="Nome do influenciador"
                          className={`${fieldErrors.name ? 'border-red-500 focus-visible:ring-red-500' : ''} ${shakeFields.name ? 'animate-shake' : ''}`}
                        />
                        {fieldErrors.name && <p className="text-red-500 text-xs">{fieldErrors.name}</p>}
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="email" className={fieldErrors.email ? "text-red-500" : ""}>Email pessoal *</Label>
                        <Input
                          id="email"
                          type="email"
                          value={formData.email}
                          onChange={(e) => {
                            setFormData({ ...formData, email: e.target.value });
                            clearFieldError('email');
                          }}
                          placeholder="email@exemplo.com"
                          className={`${fieldErrors.email ? 'border-red-500 focus-visible:ring-red-500' : ''} ${shakeFields.email ? 'animate-shake' : ''}`}
                        />
                        {fieldErrors.email && <p className="text-red-500 text-xs">{fieldErrors.email}</p>}
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="inboundEmail" className={fieldErrors.inboundEmail ? "text-red-500" : ""}>Email para receber propostas</Label>
                      <div className="flex w-full">
                        <Input
                          id="inboundEmail"
                          type="text"
                          value={formData.inboundEmail}
                          onChange={(e) => {
                            const value = e.target.value.replace(/@/g, '');
                            setFormData({ ...formData, inboundEmail: value });
                            clearFieldError('inboundEmail');
                          }}
                          placeholder="nome.influenciador"
                          className={`flex-1 rounded-r-none border-r-0 ${fieldErrors.inboundEmail ? 'border-red-500 focus-visible:ring-red-500' : ''} ${shakeFields.inboundEmail ? 'animate-shake' : ''}`}
                        />
                        <div className="flex items-center px-3 sm:px-4 bg-muted border border-l-0 border-input rounded-r-md text-xs sm:text-sm text-muted-foreground whitespace-nowrap shrink-0">
                          @i.grupofarol.com
                        </div>
                      </div>
                      {fieldErrors.inboundEmail && <p className="text-red-500 text-xs">{fieldErrors.inboundEmail}</p>}
                      <p className="text-xs text-muted-foreground">
                        Digite apenas o início do email (sem @). O domínio @i.grupofarol.com será adicionado automaticamente.
                      </p>
                    </div>
                    {/* Instagram */}
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="instagram" className="flex items-center gap-1">
                          <Instagram className="h-3 w-3" /> Instagram
                        </Label>
                        <Input
                          id="instagram"
                          value={formData.instagramHandle}
                          onChange={(e) => setFormData({ ...formData, instagramHandle: e.target.value })}
                          placeholder="@usuario"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="followersInstagram">Seguidores</Label>
                        <Input
                          id="followersInstagram"
                          type="text"
                          inputMode="numeric"
                          className="[appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                          value={formData.followersInstagram ?? ""}
                          onChange={(e) => {
                            const val = e.target.value;
                            if (val === "") {
                              setFormData({ ...formData, followersInstagram: null });
                            } else {
                              const num = parseInt(val);
                              if (!isNaN(num) && num >= 0) {
                                setFormData({ ...formData, followersInstagram: num });
                              }
                            }
                          }}
                          placeholder="0"
                        />
                      </div>
                    </div>
                    {/* TikTok */}
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="tiktok" className="flex items-center gap-1">
                          <svg className="h-3 w-3" viewBox="0 0 24 24" fill="currentColor"><path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z"/></svg> TikTok
                        </Label>
                        <Input
                          id="tiktok"
                          value={formData.tiktokHandle}
                          onChange={(e) => setFormData({ ...formData, tiktokHandle: e.target.value })}
                          placeholder="@usuario"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="followersTiktok">Seguidores</Label>
                        <Input
                          id="followersTiktok"
                          type="text"
                          inputMode="numeric"
                          className="[appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                          value={formData.followersTiktok ?? ""}
                          onChange={(e) => {
                            const val = e.target.value;
                            if (val === "") {
                              setFormData({ ...formData, followersTiktok: null });
                            } else {
                              const num = parseInt(val);
                              if (!isNaN(num) && num >= 0) {
                                setFormData({ ...formData, followersTiktok: num });
                              }
                            }
                          }}
                          placeholder="0"
                        />
                      </div>
                    </div>
                    {/* YouTube */}
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="youtube" className="flex items-center gap-1">
                          <Youtube className="h-3 w-3" /> YouTube
                        </Label>
                        <Input
                          id="youtube"
                          value={formData.youtubeChannel}
                          onChange={(e) => setFormData({ ...formData, youtubeChannel: e.target.value })}
                          placeholder="Canal do YouTube"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="followersYoutube">Inscritos</Label>
                        <Input
                          id="followersYoutube"
                          type="text"
                          inputMode="numeric"
                          className="[appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                          value={formData.followersYoutube ?? ""}
                          onChange={(e) => {
                            const val = e.target.value;
                            if (val === "") {
                              setFormData({ ...formData, followersYoutube: null });
                            } else {
                              const num = parseInt(val);
                              if (!isNaN(num) && num >= 0) {
                                setFormData({ ...formData, followersYoutube: num });
                              }
                            }
                          }}
                          placeholder="0"
                        />
                      </div>
                    </div>
                    {/* Categoria e Margens lado a lado */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="category">Categoria</Label>
                        <Select
                          value={formData.category || "none"}
                          onValueChange={(value) => setFormData({ ...formData, category: value === "none" ? "" : value })}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Selecione uma categoria" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="none">Selecione uma categoria</SelectItem>
                            <SelectItem value="Criatividade/Humor/Outros">Criatividade/Humor/Outros</SelectItem>
                            <SelectItem value="Esporte/Games">Esporte/Games</SelectItem>
                            <SelectItem value="Gastronomia">Gastronomia</SelectItem>
                            <SelectItem value="Moda/Beleza/Luxo/LifeStyle">Moda/Beleza/Luxo/LifeStyle</SelectItem>
                            <SelectItem value="Páginas/Comunidades">Páginas/Comunidades</SelectItem>
                            <SelectItem value="International">International</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="margensFarol">Margens Farol</Label>
                        <Select
                          value={formData.margensFarol || "none"}
                          onValueChange={(value) => setFormData({ ...formData, margensFarol: value === "none" ? "" : value })}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Selecione as margens" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="none">Selecione as margens</SelectItem>
                            <SelectItem value="80/20 Flat">80/20 Flat</SelectItem>
                            <SelectItem value="80/20 Net">80/20 Net</SelectItem>
                            <SelectItem value="70/30 Flat">70/30 Flat</SelectItem>
                            <SelectItem value="70/30 Net">70/30 Net</SelectItem>
                            <SelectItem value="Outro">Outro (especificar)</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    {formData.margensFarol === "Outro" && (
                      <div className="space-y-2">
                        <Label htmlFor="margensFarolCustom">Especificar margens</Label>
                        <Input
                          id="margensFarolCustom"
                          value={formData.margensFarolCustom}
                          onChange={(e) => setFormData({ ...formData, margensFarolCustom: e.target.value })}
                          placeholder="Ex: 60/40 Net"
                        />
                      </div>
                    )}
                    {/* Comercial e Agente Responsável lado a lado */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="comercialResponsavel">Comercial responsável</Label>
                        <Select
                          value={formData.comercialResponsavelId?.toString() || "none"}
                          onValueChange={(value) => setFormData({ ...formData, comercialResponsavelId: value === "none" ? null : parseInt(value) })}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Selecione (opcional)" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="none">Nenhum</SelectItem>
                            {users?.map((u) => (
                              <SelectItem key={u.id} value={u.id.toString()}>
                                {u.name || u.email}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="agenteResponsavel">Agente responsável</Label>
                        <Select
                          value={formData.agenteResponsavelId?.toString() || "none"}
                          onValueChange={(value) => setFormData({ ...formData, agenteResponsavelId: value === "none" ? null : parseInt(value) })}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Selecione (opcional)" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="none">Nenhum</SelectItem>
                            {users?.map((u) => (
                              <SelectItem key={u.id} value={u.id.toString()}>
                                {u.name || u.email}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    {/* Observações no final */}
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
                  <DialogFooter className="flex-col sm:flex-row gap-2">
                    <Button variant="outline" onClick={() => setIsCreateOpen(false)} className="w-full sm:w-auto">
                      Cancelar
                    </Button>
                    <Button onClick={handleCreate} disabled={createInfluencer.isPending} className="w-full sm:w-auto">
                      Criar influenciador
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            )}
          </div>
          {/* Filtros */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <div className="relative flex-1 sm:flex-initial">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Buscar influenciador..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9 w-full sm:w-[200px]"
              />
            </div>
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="w-full sm:w-[180px]">
                <SelectValue placeholder="Filtrar categoria" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas as categorias</SelectItem>
                <SelectItem value="Criatividade/Humor/Outros">Criatividade/Humor/Outros</SelectItem>
                <SelectItem value="Esporte/Games">Esporte/Games</SelectItem>
                <SelectItem value="Gastronomia">Gastronomia</SelectItem>
                <SelectItem value="Moda/Beleza/Luxo/LifeStyle">Moda/Beleza/Luxo/LifeStyle</SelectItem>
                <SelectItem value="Páginas/Comunidades">Páginas/Comunidades</SelectItem>
                <SelectItem value="International">International</SelectItem>
              </SelectContent>
            </Select>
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
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="min-w-[200px]">Influenciador</TableHead>
                      <TableHead className="min-w-[100px]">Status</TableHead>
                      <TableHead className="min-w-[150px] hidden md:table-cell">Redes sociais</TableHead>
                      <TableHead className="min-w-[120px] hidden lg:table-cell">Seguidores</TableHead>
                      <TableHead className="min-w-[120px] hidden lg:table-cell">Categoria</TableHead>
                      <TableHead className="min-w-[100px] hidden xl:table-cell">Margens</TableHead>
                      <TableHead className="min-w-[120px] hidden xl:table-cell">Comercial</TableHead>
                      <TableHead className="min-w-[120px] hidden xl:table-cell">Agente</TableHead>
                      {isAdminOrDiretor && <TableHead className="text-right min-w-[100px]">Ações</TableHead>}
                    </TableRow>
                  </TableHeader>
                <TableBody>
                  {filteredInfluencers?.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={9} className="text-center py-8 text-muted-foreground">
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
                              <p className="text-sm text-muted-foreground flex items-center gap-1">
                                <Mail className="h-3 w-3" />
                                {influencer.inboundEmail || influencer.email}
                              </p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          {influencer.isActive ? (
                            <Badge className="bg-green-500/20 text-green-600 border-green-500/30 hover:bg-green-500/30">
                              <Power className="h-3 w-3 mr-1" />
                              Ativo
                            </Badge>
                          ) : (
                            <Badge variant="secondary" className="bg-gray-500/20 text-gray-500 border-gray-500/30">
                              <PowerOff className="h-3 w-3 mr-1" />
                              Suspenso
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell className="hidden md:table-cell">
                          <div className="flex items-center gap-2 flex-wrap">
                            {/* Instagram */}
                            {influencer.instagramHandle && (
                              <a 
                                href={`https://instagram.com/${influencer.instagramHandle.replace('@', '')}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="no-underline"
                              >
                                <Badge 
                                  variant="outline" 
                                  className="gap-1 cursor-pointer transition-all hover:scale-105 bg-gradient-to-r from-purple-500 via-pink-500 to-orange-400 text-white border-0 hover:from-purple-600 hover:via-pink-600 hover:to-orange-500"
                                >
                                  <Instagram className="h-3 w-3" />
                                  {influencer.instagramHandle}
                                </Badge>
                              </a>
                            )}
                            {/* TikTok */}
                            {influencer.tiktokHandle && (
                              <a 
                                href={`https://tiktok.com/${influencer.tiktokHandle.startsWith('@') ? influencer.tiktokHandle : '@' + influencer.tiktokHandle}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="no-underline"
                              >
                                <Badge 
                                  variant="outline" 
                                  className="gap-1 cursor-pointer transition-all hover:scale-105 bg-black text-white border-0 hover:bg-gray-800 dark:bg-white dark:text-black dark:hover:bg-gray-200"
                                >
                                  <svg className="h-3 w-3" viewBox="0 0 24 24" fill="currentColor">
                                    <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z"/>
                                  </svg>
                                  {influencer.tiktokHandle}
                                </Badge>
                              </a>
                            )}
                            {/* YouTube */}
                            {influencer.youtubeChannel && (
                              <a 
                                href={`https://youtube.com/${influencer.youtubeChannel.startsWith('@') ? influencer.youtubeChannel : '@' + influencer.youtubeChannel}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="no-underline"
                              >
                                <Badge 
                                  variant="outline" 
                                  className="gap-1 cursor-pointer transition-all hover:scale-105 bg-red-600 text-white border-0 hover:bg-red-700"
                                >
                                  <Youtube className="h-3 w-3" />
                                  {influencer.youtubeChannel}
                                </Badge>
                              </a>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="hidden lg:table-cell">
                          <div className="flex flex-wrap gap-1">
                            {/* Instagram */}
                            {influencer.followersInstagram ? (
                              <Badge className="text-xs bg-gradient-to-r from-purple-500 via-pink-500 to-orange-400 text-white border-0">
                                <Instagram className="h-3 w-3 mr-1" />
                                {formatFollowers(influencer.followersInstagram)}
                              </Badge>
                            ) : null}
                            {/* TikTok */}
                            {influencer.followersTiktok ? (
                              <Badge className="text-xs bg-black text-white border-0 dark:bg-white dark:text-black">
                                <svg className="h-3 w-3 mr-1" viewBox="0 0 24 24" fill="currentColor"><path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z"/></svg>
                                {formatFollowers(influencer.followersTiktok)}
                              </Badge>
                            ) : null}
                            {/* YouTube */}
                            {influencer.followersYoutube ? (
                              <Badge className="text-xs bg-red-600 text-white border-0">
                                <Youtube className="h-3 w-3 mr-1" />
                                {formatFollowers(influencer.followersYoutube)}
                              </Badge>
                            ) : null}
                            {!influencer.followersInstagram && !influencer.followersYoutube && !influencer.followersTiktok && (
                              <span className="text-muted-foreground">-</span>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="hidden lg:table-cell">
                          {influencer.category ? (
                            <Badge variant="outline">{influencer.category}</Badge>
                          ) : (
                            <span className="text-muted-foreground">-</span>
                          )}
                        </TableCell>
                        <TableCell className="hidden xl:table-cell">
                          {influencer.margensFarol ? (
                            <Badge 
                              variant="outline" 
                              className="bg-blue-500/10 text-blue-600 border-blue-500/30"
                            >
                              {influencer.margensFarol === 'outra' && influencer.margensFarolCustom 
                                ? influencer.margensFarolCustom 
                                : influencer.margensFarol}
                            </Badge>
                          ) : (
                            <span className="text-muted-foreground">-</span>
                          )}
                        </TableCell>
                        <TableCell className="hidden xl:table-cell">
                          {influencer.comercialResponsavel ? (
                            <div className="flex items-center gap-2">
                              <div className="h-6 w-6 rounded-full bg-blue-500/20 flex items-center justify-center">
                                <span className="text-xs font-medium text-blue-600">
                                  {influencer.comercialResponsavel.name?.charAt(0) || 'C'}
                                </span>
                              </div>
                              <span className="text-sm">{influencer.comercialResponsavel.name}</span>
                            </div>
                          ) : (
                            <span className="text-muted-foreground">-</span>
                          )}
                        </TableCell>
                        <TableCell className="hidden xl:table-cell">
                          {influencer.agenteResponsavel ? (
                            <div className="flex items-center gap-2">
                              <div className="h-6 w-6 rounded-full bg-green-500/20 flex items-center justify-center">
                                <span className="text-xs font-medium text-green-600">
                                  {influencer.agenteResponsavel.name?.charAt(0) || 'A'}
                                </span>
                              </div>
                              <span className="text-sm">{influencer.agenteResponsavel.name}</span>
                            </div>
                          ) : (
                            <span className="text-muted-foreground">-</span>
                          )}
                        </TableCell>
                        {isAdminOrDiretor && (
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-1">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleEdit(influencer)}
                                title="Editar"
                              >
                                <Edit className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => toggleStatus.mutate({ id: influencer.id, isActive: !influencer.isActive })}
                                title={influencer.isActive ? "Suspender" : "Ativar"}
                                className={influencer.isActive ? "text-orange-500 hover:text-orange-600" : "text-green-500 hover:text-green-600"}
                              >
                                {influencer.isActive ? <PowerOff className="h-4 w-4" /> : <Power className="h-4 w-4" />}
                              </Button>
                              <AlertDialog>
                                <AlertDialogTrigger asChild>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    className="text-red-500 hover:text-red-600 hover:bg-red-500/10"
                                    title="Excluir"
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                  <AlertDialogHeader>
                                    <AlertDialogTitle>Excluir influenciador?</AlertDialogTitle>
                                    <AlertDialogDescription>
                                      Tem certeza que deseja excluir <strong>{influencer.name}</strong>? Esta ação não pode ser desfeita.
                                      {influencer.isActive && (
                                        <span className="block mt-2 text-orange-500">
                                          Dica: Considere suspender o influenciador em vez de excluir para manter o histórico.
                                        </span>
                                      )}
                                    </AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                    <AlertDialogAction
                                      onClick={() => deleteInfluencer.mutate({ id: influencer.id })}
                                      className="bg-red-500 hover:bg-red-600"
                                    >
                                      Excluir
                                    </AlertDialogAction>
                                  </AlertDialogFooter>
                                </AlertDialogContent>
                              </AlertDialog>
                            </div>
                          </TableCell>
                        )}
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Edit Dialog */}
        <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
          <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Editar influenciador</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-name" className={fieldErrors.name ? "text-red-500" : ""}>Nome *</Label>
                  <Input
                    id="edit-name"
                    value={formData.name}
                    onChange={(e) => {
                      setFormData({ ...formData, name: e.target.value });
                      clearFieldError('name');
                    }}
                    className={`${fieldErrors.name ? 'border-red-500 focus-visible:ring-red-500' : ''} ${shakeFields.name ? 'animate-shake' : ''}`}
                  />
                  {fieldErrors.name && <p className="text-red-500 text-xs">{fieldErrors.name}</p>}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-email" className={fieldErrors.email ? "text-red-500" : ""}>Email pessoal *</Label>
                  <Input
                    id="edit-email"
                    type="email"
                    value={formData.email}
                    onChange={(e) => {
                      setFormData({ ...formData, email: e.target.value });
                      clearFieldError('email');
                    }}
                    className={`${fieldErrors.email ? 'border-red-500 focus-visible:ring-red-500' : ''} ${shakeFields.email ? 'animate-shake' : ''}`}
                  />
                  {fieldErrors.email && <p className="text-red-500 text-xs">{fieldErrors.email}</p>}
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-inboundEmail" className={fieldErrors.inboundEmail ? "text-red-500" : ""}>Email para receber propostas</Label>
                <div className="flex w-full">
                  <Input
                    id="edit-inboundEmail"
                    type="text"
                    value={formData.inboundEmail}
                    onChange={(e) => {
                      // Remove @ se o usuário tentar digitar
                      const value = e.target.value.replace(/@/g, '');
                      setFormData({ ...formData, inboundEmail: value });
                      clearFieldError('inboundEmail');
                    }}
                    placeholder="nome.influenciador"
                    className={`flex-1 rounded-r-none border-r-0 ${fieldErrors.inboundEmail ? 'border-red-500 focus-visible:ring-red-500' : ''} ${shakeFields.inboundEmail ? 'animate-shake' : ''}`}
                  />
                  <div className="flex items-center px-3 sm:px-4 bg-muted border border-l-0 border-input rounded-r-md text-xs sm:text-sm text-muted-foreground whitespace-nowrap shrink-0">
                    @i.grupofarol.com
                  </div>
                </div>
                {fieldErrors.inboundEmail && <p className="text-red-500 text-xs">{fieldErrors.inboundEmail}</p>}
                <p className="text-xs text-muted-foreground">
                  Digite apenas o início do email (sem @). O domínio @i.grupofarol.com será adicionado automaticamente.
                </p>
              </div>
              {/* Instagram */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-instagram" className="flex items-center gap-1">
                    <Instagram className="h-3 w-3" /> Instagram
                  </Label>
                  <Input
                    id="edit-instagram"
                    value={formData.instagramHandle}
                    onChange={(e) => setFormData({ ...formData, instagramHandle: e.target.value })}
                    placeholder="@usuario"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-followersInstagram">Seguidores</Label>
                  <Input
                    id="edit-followersInstagram"
                    type="text"
                    inputMode="numeric"
                    className="[appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                    value={formData.followersInstagram ?? ""}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val === "") {
                        setFormData({ ...formData, followersInstagram: null });
                      } else {
                        const num = parseInt(val);
                        if (!isNaN(num) && num >= 0) {
                          setFormData({ ...formData, followersInstagram: num });
                        }
                      }
                    }}
                    placeholder="0"
                  />
                </div>
              </div>
              {/* TikTok */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-tiktok" className="flex items-center gap-1">
                    <svg className="h-3 w-3" viewBox="0 0 24 24" fill="currentColor"><path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z"/></svg> TikTok
                  </Label>
                  <Input
                    id="edit-tiktok"
                    value={formData.tiktokHandle}
                    onChange={(e) => setFormData({ ...formData, tiktokHandle: e.target.value })}
                    placeholder="@usuario"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-followersTiktok">Seguidores</Label>
                  <Input
                    id="edit-followersTiktok"
                    type="text"
                    inputMode="numeric"
                    className="[appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                    value={formData.followersTiktok ?? ""}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val === "") {
                        setFormData({ ...formData, followersTiktok: null });
                      } else {
                        const num = parseInt(val);
                        if (!isNaN(num) && num >= 0) {
                          setFormData({ ...formData, followersTiktok: num });
                        }
                      }
                    }}
                    placeholder="0"
                  />
                </div>
              </div>
              {/* YouTube */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-youtube" className="flex items-center gap-1">
                    <Youtube className="h-3 w-3" /> YouTube
                  </Label>
                  <Input
                    id="edit-youtube"
                    value={formData.youtubeChannel}
                    onChange={(e) => setFormData({ ...formData, youtubeChannel: e.target.value })}
                    placeholder="Canal do YouTube"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-followersYoutube">Inscritos</Label>
                  <Input
                    id="edit-followersYoutube"
                    type="text"
                    inputMode="numeric"
                    className="[appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                    value={formData.followersYoutube ?? ""}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val === "") {
                        setFormData({ ...formData, followersYoutube: null });
                      } else {
                        const num = parseInt(val);
                        if (!isNaN(num) && num >= 0) {
                          setFormData({ ...formData, followersYoutube: num });
                        }
                      }
                    }}
                    placeholder="0"
                  />
                </div>
              </div>
              {/* Categoria e Margens Farol lado a lado */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-category">Categoria</Label>
                  <Select
                    value={formData.category || "none"}
                    onValueChange={(value) => setFormData({ ...formData, category: value === "none" ? "" : value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione uma categoria" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Selecione uma categoria</SelectItem>
                      <SelectItem value="Criatividade/Humor/Outros">Criatividade/Humor/Outros</SelectItem>
                      <SelectItem value="Esporte/Games">Esporte/Games</SelectItem>
                      <SelectItem value="Gastronomia">Gastronomia</SelectItem>
                      <SelectItem value="Moda/Beleza/Luxo/LifeStyle">Moda/Beleza/Luxo/LifeStyle</SelectItem>
                      <SelectItem value="Páginas/Comunidades">Páginas/Comunidades</SelectItem>
                      <SelectItem value="International">International</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-margensFarol">Margens Farol</Label>
                  <Select
                    value={formData.margensFarol || "none"}
                    onValueChange={(value) => setFormData({ ...formData, margensFarol: value === "none" ? "" : value, margensFarolCustom: value !== "Outra" ? "" : formData.margensFarolCustom })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione as margens" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Selecione as margens</SelectItem>
                      <SelectItem value="80/20 Flat">80 / 20 Flat</SelectItem>
                      <SelectItem value="70/30 Flat">70 / 30 Flat</SelectItem>
                      <SelectItem value="80/20 Passivo + 70/30 Ativo">80 / 20 Passivo + 70 / 30 Ativo</SelectItem>
                      <SelectItem value="Outra">Outra</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              {formData.margensFarol === "Outra" && (
                <div className="space-y-2">
                  <Label htmlFor="edit-margensFarolCustom">Especifique as margens</Label>
                  <Input
                    id="edit-margensFarolCustom"
                    value={formData.margensFarolCustom}
                    onChange={(e) => setFormData({ ...formData, margensFarolCustom: e.target.value })}
                    placeholder="Descreva as margens personalizadas"
                  />
                </div>
              )}
              {/* Comercial e Agente Responsável lado a lado */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-comercialResponsavel">Comercial responsável</Label>
                  <Select
                    value={formData.comercialResponsavelId?.toString() || "none"}
                    onValueChange={(value) => setFormData({ ...formData, comercialResponsavelId: value === "none" ? null : parseInt(value) })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione (opcional)" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Nenhum</SelectItem>
                      {users?.map((u) => (
                        <SelectItem key={u.id} value={u.id.toString()}>
                          {u.name || u.email}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-agenteResponsavel">Agente responsável</Label>
                  <Select
                    value={formData.agenteResponsavelId?.toString() || "none"}
                    onValueChange={(value) => setFormData({ ...formData, agenteResponsavelId: value === "none" ? null : parseInt(value) })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione (opcional)" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Nenhum</SelectItem>
                      {users?.map((u) => (
                        <SelectItem key={u.id} value={u.id.toString()}>
                          {u.name || u.email}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              {/* Observações no final */}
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
            <DialogFooter className="flex-col sm:flex-row gap-2">
              <Button variant="outline" onClick={() => setIsEditOpen(false)} className="w-full sm:w-auto">
                Cancelar
              </Button>
              <Button onClick={handleUpdate} disabled={updateInfluencer.isPending} className="w-full sm:w-auto">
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
