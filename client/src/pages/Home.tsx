import DashboardLayout from "@/components/DashboardLayout";
import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { 
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Mail, 
  Building2, 
  Calendar, 
  Sparkles,
  Filter,
  RefreshCw,
  MessageSquarePlus,
  Clock,
  User,
  Send,
  ArrowDownLeft,
  ArrowUpRight,
  FileText,
  Pencil,
  Check,
  X,
  Search,
  Copy,
  Paperclip,
  Download,
  File,
  Image,
  FileVideo,
  FileAudio,
  Maximize2,
  Upload,
  Eye,
  ChevronDown,
  ChevronUp,
  AtSign,
  Trash2,
  RotateCw
} from "lucide-react";
import { Lightbox } from "@/components/Lightbox";
import { compressImage, isImage } from "@/lib/imageCompression";
import { useState, useMemo, useRef, useEffect } from "react";
import { format, formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";
import { toast } from "sonner";

type ProposalStatus = "nova" | "em_analise" | "aguardando_resposta" | "nova_resposta" | "fechada" | "recusada";
type SubStatus = "em_negociacao" | null;

const STATUS_CONFIG: Record<ProposalStatus, { label: string; color: string }> = {
  nova: { label: "Nova", color: "status-nova" },
  em_analise: { label: "Em análise", color: "status-em_analise" },
  aguardando_resposta: { label: "Aguardando resposta", color: "status-aguardando_resposta" },
  nova_resposta: { label: "Nova resposta", color: "status-nova_resposta" },
  fechada: { label: "Fechada", color: "status-fechada" },
  recusada: { label: "Recusada", color: "status-recusada" },
};

const SUB_STATUS_CONFIG: Record<string, { label: string; color: string }> = {
  em_negociacao: { label: "Em negociação", color: "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300" },
};

const CLASSIFICATION_LABELS: Record<string, string> = {
  proposta_comercial: "Proposta comercial",
  spam: "Spam",
  fa: "Fã",
  parceria: "Parceria",
  teste: "Teste",
  outros: "Outros",
};

const KANBAN_COLUMNS: ProposalStatus[] = [
  "nova",
  "nova_resposta",
  "em_analise",
  "aguardando_resposta",
  "fechada",
  "recusada",
];

export default function Home() {
  const [selectedProposal, setSelectedProposal] = useState<number | null>(null);
  const [filterInfluencer, setFilterInfluencer] = useState<string>("all");
  const [searchNumber, setSearchNumber] = useState<string>("");
  const [showArchived, setShowArchived] = useState(false);
  const [newNote, setNewNote] = useState("");
  const [replyBody, setReplyBody] = useState("");
  const [replyAttachments, setReplyAttachments] = useState<File[]>([]);
  const [isUploadingAttachments, setIsUploadingAttachments] = useState(false);
  const [activeTab, setActiveTab] = useState("overview");
  const [isEditingBrand, setIsEditingBrand] = useState(false);
  const [editBrandName, setEditBrandName] = useState("");
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);
  const [isDraggingFiles, setIsDraggingFiles] = useState(false);
  
  // Estados para envio com delay
  const [pendingEmailQueue, setPendingEmailQueue] = useState<{ queueId: number; secondsRemaining: number } | null>(null);
  const [countdownInterval, setCountdownInterval] = useState<NodeJS.Timeout | null>(null);
  
  // Estado para modal de anexos por email
  const [emailAttachmentsModal, setEmailAttachmentsModal] = useState<{ open: boolean; attachments: any[]; emailId: number | null }>({ open: false, attachments: [], emailId: null });
  
  // Estados para detalhes de email individual
  const [expandedEmailId, setExpandedEmailId] = useState<number | null>(null);
  const [emailNoteContent, setEmailNoteContent] = useState("");
  const [emailNoteEmailId, setEmailNoteEmailId] = useState<number | null>(null);
  
  // Estado para escolha de remetente (colaborador ou influenciador)
  const [sendAsInfluencer, setSendAsInfluencer] = useState(false);
  
  // Ref para scroll até a área de resposta
  const replyAreaRef = useRef<HTMLDivElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  // Estado para lista de usuários (para menções)
  const { data: allUsers } = trpc.user.list.useQuery();

  const { data: proposals, isLoading, refetch, isFetching } = trpc.proposal.list.useQuery(undefined, {
    refetchInterval: 10000, // Atualiza automaticamente a cada 10 segundos
  });
  const [isManualRefresh, setIsManualRefresh] = useState(false);
  const { data: influencers } = trpc.influencer.list.useQuery();
  const { data: proposalDetails, refetch: refetchDetails } = trpc.proposal.getById.useQuery(
    { id: selectedProposal! },
    { enabled: !!selectedProposal }
  );
  const { data: templates } = trpc.template.list.useQuery();

  const updateStatus = trpc.proposal.updateStatus.useMutation({
    onSuccess: () => {
      refetch();
      if (selectedProposal) refetchDetails();
    },
  });

  const addNote = trpc.proposal.addNote.useMutation({
    onSuccess: () => {
      setNewNote("");
      refetch();
      if (selectedProposal) refetchDetails();
      toast.success("Nota adicionada com sucesso");
    },
  });

  const sendReply = trpc.proposal.sendReply.useMutation({
    onSuccess: (result) => {
      setReplyBody("");
      refetch();
      if (selectedProposal) refetchDetails();
      toast.success(result.message);
    },
    onError: (error) => {
      toast.error(error.message);
    }
  });

  // Mutation para agendar email com delay
  const queueReply = trpc.proposal.queueReply.useMutation({
    onSuccess: (result) => {
      // Iniciar countdown
      setPendingEmailQueue({ queueId: result.queueId, secondsRemaining: 15 });
      
      // Iniciar intervalo de countdown
      const interval = setInterval(() => {
        setPendingEmailQueue(prev => {
          if (!prev || prev.secondsRemaining <= 1) {
            clearInterval(interval);
            setCountdownInterval(null);
            // Email foi enviado
            toast.success('Email enviado com sucesso!');
            setReplyBody("");
            setReplyAttachments([]);
            refetch();
            if (selectedProposal) refetchDetails();
            return null;
          }
          return { ...prev, secondsRemaining: prev.secondsRemaining - 1 };
        });
      }, 1000);
      
      setCountdownInterval(interval);
    },
    onError: (error) => {
      toast.error(error.message);
    }
  });

  // Mutation para cancelar email agendado
  const cancelQueuedEmail = trpc.proposal.cancelQueuedEmail.useMutation({
    onSuccess: (result) => {
      // Parar countdown
      if (countdownInterval) {
        clearInterval(countdownInterval);
        setCountdownInterval(null);
      }
      setPendingEmailQueue(null);
      toast.success(result.message);
    },
    onError: (error) => {
      toast.error(error.message);
    }
  });

  const updateBrandName = trpc.proposal.updateBrandName.useMutation({
    onSuccess: () => {
      setIsEditingBrand(false);
      setEditBrandName("");
      refetch();
      if (selectedProposal) refetchDetails();
      toast.success("Marca atualizada com sucesso");
    },
    onError: (error) => {
      toast.error(error.message);
    }
  });

  // Mutation para adicionar nota a um email
  const addEmailNote = trpc.proposal.addEmailNote.useMutation({
    onSuccess: () => {
      setEmailNoteContent("");
      setEmailNoteEmailId(null);
      if (selectedProposal) refetchDetails();
      toast.success("Nota adicionada com sucesso");
    },
    onError: (error) => {
      toast.error(error.message);
    }
  });

  // Mutation para regenerar resumo de IA
  const regenerateAiSummary = trpc.proposal.regenerateAiSummary.useMutation({
    onSuccess: () => {
      if (selectedProposal) refetchDetails();
      toast.success("Resumo atualizado com sucesso");
    },
    onError: (error) => {
      toast.error(error.message);
    }
  });

  const filteredProposals = useMemo(() => {
    if (!proposals) return [];
    
    return proposals.filter(p => {
      // Filtro por número de proposta
      if (searchNumber.trim()) {
        const searchNum = searchNumber.replace(/^#/, '').replace(/^0+/, '');
        const proposalNum = p.proposalNumber?.toString() || '';
        if (!proposalNum.includes(searchNum) && !proposalNum.endsWith(searchNum)) {
          return false;
        }
      }
      
      if (filterInfluencer !== "all" && p.influencerId !== parseInt(filterInfluencer)) {
        return false;
      }
      // Filtrar emails que não são propostas comerciais (vão para "Outros emails")
      if (p.status === "recusada" && p.classification !== "proposta_comercial" && p.classification !== "parceria") {
        return false;
      }
      return true;
    });
  }, [proposals, filterInfluencer, showArchived, searchNumber]);

  const proposalsByStatus = useMemo(() => {
    const grouped: Record<ProposalStatus, typeof filteredProposals> = {
      nova: [],
      nova_resposta: [],
      em_analise: [],
      aguardando_resposta: [],
      fechada: [],
      recusada: [],
    };

    filteredProposals.forEach(p => {
      const status = p.status as ProposalStatus;
      if (grouped[status]) {
        grouped[status].push(p);
      }
    });

    return grouped;
  }, [filteredProposals]);

  const handleStatusChange = (proposalId: number, newStatus: ProposalStatus) => {
    updateStatus.mutate({ id: proposalId, status: newStatus as any });
  };

  const handleAddNote = () => {
    if (!selectedProposal || !newNote.trim()) return;
    addNote.mutate({ id: selectedProposal, note: newNote });
  };

  const handleSendReply = async () => {
    if (!selectedProposal || !replyBody.trim()) return;
    
    // Usar o assunto original com Re: para manter a thread
    const originalSubject = proposalDetails?.subject || '';
    const threadSubject = originalSubject.startsWith('Re:') ? originalSubject : `Re: ${originalSubject}`;
    
    // Upload attachments first if any
    let attachmentUrls: Array<{ fileName: string; fileUrl: string; fileType: string; fileSize: number }> = [];
    
    if (replyAttachments.length > 0) {
      setIsUploadingAttachments(true);
      try {
        // Upload each file to S3 via API (with image compression)
        for (const file of replyAttachments) {
          // Comprimir imagens antes do upload
          let fileToUpload = file;
          if (isImage(file)) {
            try {
              fileToUpload = await compressImage(file, {
                maxWidth: 1920,
                maxHeight: 1920,
                quality: 0.8,
                maxSizeMB: 2
              });
              if (fileToUpload.size < file.size) {
                toast.info(`Imagem ${file.name} comprimida para ${(fileToUpload.size / 1024 / 1024).toFixed(1)}MB`);
              }
            } catch (compressError) {
              console.warn('Falha ao comprimir imagem, usando original:', compressError);
              fileToUpload = file;
            }
          }
          
          const formData = new FormData();
          formData.append('file', fileToUpload);
          
          const response = await fetch('/api/upload-attachment', {
            method: 'POST',
            body: formData
          });
          
          if (response.ok) {
            const result = await response.json();
            attachmentUrls.push({
              fileName: file.name,
              fileUrl: result.url,
              fileType: fileToUpload.type,
              fileSize: fileToUpload.size
            });
          } else {
            throw new Error(`Falha ao enviar ${file.name}`);
          }
        }
      } catch (error) {
        toast.error('Erro ao enviar anexos');
        setIsUploadingAttachments(false);
        return;
      }
      setIsUploadingAttachments(false);
    }
    
    // Usar queueReply para agendar com delay de 15 segundos
    queueReply.mutate({
      proposalId: selectedProposal,
      subject: threadSubject,
      bodyText: replyBody,
      attachments: attachmentUrls.length > 0 ? attachmentUrls : undefined,
      sendAsInfluencer: sendAsInfluencer
    });
    
    // Attachments serão limpos após o envio real (no onSuccess do countdown)
  };
  
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    
    const newFiles = Array.from(files);
    const maxSize = 25 * 1024 * 1024; // 25MB
    
    const validFiles = newFiles.filter(file => {
      if (file.size > maxSize) {
        toast.error(`${file.name} excede o limite de 25MB`);
        return false;
      }
      return true;
    });
    
    setReplyAttachments(prev => [...prev, ...validFiles]);
    e.target.value = ''; // Reset input
  };
  
  const removeAttachment = (index: number) => {
    setReplyAttachments(prev => prev.filter((_, i) => i !== index));
  };

  // Drag & Drop handlers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingFiles(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    // Verificar se realmente saiu da área (não apenas entrou em um filho)
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX;
    const y = e.clientY;
    if (x < rect.left || x > rect.right || y < rect.top || y > rect.bottom) {
      setIsDraggingFiles(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingFiles(false);
    
    const files = e.dataTransfer.files;
    if (!files || files.length === 0) return;
    
    const newFiles = Array.from(files);
    const maxSize = 25 * 1024 * 1024; // 25MB
    
    const validFiles = newFiles.filter(file => {
      if (file.size > maxSize) {
        toast.error(`${file.name} excede o limite de 25MB`);
        return false;
      }
      return true;
    });
    
    if (validFiles.length > 0) {
      setReplyAttachments(prev => [...prev, ...validFiles]);
      toast.success(`${validFiles.length} arquivo(s) adicionado(s)`);
    }
  };

  const handleUseTemplate = (template: any) => {
    if (!proposalDetails) return;
    
    // Função para substituir variáveis do template
    const replaceVariables = (text: string) => {
      if (!text) return '';
      
      // Buscar o influenciador associado à proposta
      const influencer = influencers?.find((i: any) => i.id === proposalDetails.influencerId);
      
      return text
        .replace(/\{\{nome_marca\}\}/gi, proposalDetails.brandName || 'a marca')
        .replace(/\{\{nome_influenciador\}\}/gi, influencer?.name || 'o influenciador')
        .replace(/\{\{valor\}\}/gi, proposalDetails.proposedValue || 'valor a definir')
        .replace(/\{\{tipo_campanha\}\}/gi, proposalDetails.campaignType || 'campanha')
        .replace(/\{\{data\}\}/gi, format(new Date(), "dd/MM/yyyy", { locale: ptBR }))
        .replace(/\{\{nome_remetente\}\}/gi, proposalDetails.senderName || proposalDetails.senderEmail.split('@')[0])
        .replace(/\{\{email_remetente\}\}/gi, proposalDetails.senderEmail);
    };
    
    // O assunto é fixo (Re: assunto original) para manter a thread, então só atualizamos o corpo
    setReplyBody(replaceVariables(template.bodyText || template.bodyHtml?.replace(/<[^>]*>/g, '') || ''));
  };

  const formatDateTime = (date: Date | string) => {
    const d = new Date(date);
    return format(d, "dd/MM/yyyy '|' HH:mm", { locale: ptBR });
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-semibold tracking-tight">Propostas</h1>
              <p className="text-muted-foreground text-sm mt-1 hidden sm:block">
                Gerencie as propostas comerciais dos seus influenciadores
              </p>
            </div>
            <Button 
              variant="outline" 
              size="icon" 
              onClick={async () => {
                setIsManualRefresh(true);
                await refetch();
                setTimeout(() => setIsManualRefresh(false), 500);
                toast.success("Propostas atualizadas!");
              }}
              disabled={isFetching}
              className="self-end sm:self-auto"
            >
              <RefreshCw className={`h-4 w-4 transition-transform ${isFetching || isManualRefresh ? 'animate-spin' : ''}`} />
            </Button>
          </div>
          {/* Filtros */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <div className="relative flex-1 sm:flex-initial">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Buscar por número (#000001)"
                value={searchNumber}
                onChange={(e) => setSearchNumber(e.target.value)}
                className="pl-9 w-full sm:w-[180px]"
              />
            </div>
            <Select value={filterInfluencer} onValueChange={setFilterInfluencer}>
              <SelectTrigger className="w-full sm:w-[200px]">
                <Filter className="h-4 w-4 mr-2" />
                <SelectValue placeholder="Filtrar por influenciador" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos os influenciadores</SelectItem>
                {influencers?.map(inf => (
                  <SelectItem key={inf.id} value={inf.id.toString()}>
                    {inf.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Kanban Board */}
        {isLoading ? (
          <div className="flex gap-4 overflow-x-auto pb-4">
            {KANBAN_COLUMNS.map(status => (
              <div key={status} className="space-y-3 min-w-[280px] sm:min-w-[300px]">
                <Skeleton className="h-8 w-full" />
                <Skeleton className="h-32 w-full" />
                <Skeleton className="h-32 w-full" />
              </div>
            ))}
          </div>
        ) : (
          <div className="relative">
            {/* Overlay de loading durante refresh */}
            {isManualRefresh && (
              <div className="absolute inset-0 bg-background/50 backdrop-blur-sm z-10 flex items-center justify-center rounded-lg">
                <div className="flex flex-col items-center gap-2">
                  <RefreshCw className="h-8 w-8 animate-spin text-primary" />
                  <span className="text-sm text-muted-foreground">Atualizando propostas...</span>
                </div>
              </div>
            )}
          <ScrollArea className="w-full">
            <div className="flex gap-4 pb-4 min-w-max">
              {KANBAN_COLUMNS.map(status => (
                <div 
                  key={status} 
                  className="w-[280px] sm:w-[300px] shrink-0"
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.currentTarget.classList.add('bg-muted/50');
                  }}
                  onDragLeave={(e) => {
                    e.currentTarget.classList.remove('bg-muted/50');
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    e.currentTarget.classList.remove('bg-muted/50');
                    const proposalId = parseInt(e.dataTransfer.getData('proposalId'));
                    if (proposalId) {
                      handleStatusChange(proposalId, status);
                    }
                  }}
                >
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <span className={`status-badge ${STATUS_CONFIG[status].color}`}>
                        {STATUS_CONFIG[status].label}
                      </span>
                      <Badge variant="secondary" className="text-xs">
                        {proposalsByStatus[status].length}
                      </Badge>
                    </div>
                  </div>
                  
                  <div className="kanban-column space-y-3 min-h-[200px] rounded-lg transition-colors">
                    {proposalsByStatus[status].length === 0 ? (
                      <div className="text-center py-8 text-muted-foreground text-sm">
                        Arraste propostas aqui
                      </div>
                    ) : (
                      proposalsByStatus[status].map(proposal => (
                        <Card 
                          key={proposal.id} 
                          className="kanban-card cursor-grab active:cursor-grabbing transition-all duration-300 ease-out hover:scale-[1.02] hover:shadow-lg hover:z-10"
                          draggable
                          onDragStart={(e) => {
                            e.dataTransfer.setData('proposalId', proposal.id.toString());
                            e.currentTarget.classList.add('opacity-50');
                          }}
                          onDragEnd={(e) => {
                            e.currentTarget.classList.remove('opacity-50');
                          }}
                          onClick={() => {
                            setSelectedProposal(proposal.id);
                            setActiveTab("details");
                          }}
                        >
                          <div className="space-y-3">
                            {/* Header */}
                            <div className="space-y-2">
                              {/* Número e Classificação */}
                              <div className="flex items-center justify-between gap-2">
                                {proposal.proposalNumber && (
                                  <button
                                    className="text-xs font-mono text-muted-foreground bg-muted px-1.5 py-0.5 rounded hover:bg-muted/80 transition-colors flex items-center gap-1 group shrink-0"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      const num = `#${String(proposal.proposalNumber).padStart(6, '0')}`;
                                      navigator.clipboard.writeText(num);
                                      toast.success(`Número ${num} copiado!`);
                                    }}
                                    title="Clique para copiar"
                                  >
                                    #{String(proposal.proposalNumber).padStart(6, '0')}
                                    <Copy className="h-3 w-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                                  </button>
                                )}
                                {proposal.classification && (
                                  <span className={`status-badge classification-${proposal.classification} shrink-0`}>
                                    {CLASSIFICATION_LABELS[proposal.classification]}
                                  </span>
                                )}
                                {proposal.subStatus && SUB_STATUS_CONFIG[proposal.subStatus] && (
                                  <span className={`text-xs px-2 py-0.5 rounded-full shrink-0 ${SUB_STATUS_CONFIG[proposal.subStatus].color}`}>
                                    {SUB_STATUS_CONFIG[proposal.subStatus].label}
                                  </span>
                                )}
                              </div>
                              
                              {/* Título e Remetente */}
                              <div>
                                <p className="font-medium text-sm line-clamp-2">
                                  {proposal.subject || "(Sem assunto)"}
                                </p>
                                <p className="text-xs text-muted-foreground truncate mt-0.5">
                                  {(proposal.senderName && proposal.senderName !== 'null') ? proposal.senderName : proposal.senderEmail}
                                </p>
                              </div>
                            </div>

                            {/* AI Summary */}
                            {proposal.aiSummary && (
                              <div className="flex items-start gap-2 p-2 bg-muted/50 rounded-md">
                                <Sparkles className="h-3.5 w-3.5 text-primary shrink-0 mt-0.5" />
                                <p className="text-xs text-muted-foreground line-clamp-2">
                                  {proposal.aiSummary}
                                </p>
                              </div>
                            )}

                            {/* Meta info */}
                            <div className="flex items-center gap-3 text-xs text-muted-foreground">
                              {proposal.brandName && proposal.brandName !== 'null' && (
                                <div className="flex items-center gap-1">
                                  <Building2 className="h-3 w-3" />
                                  <span className="truncate max-w-[80px]">{proposal.brandName}</span>
                                </div>
                              )}
                              <div className="flex items-center gap-1">
                                <Calendar className="h-3 w-3" />
                                <span>
                                  {formatDistanceToNow(new Date(proposal.receivedAt), { 
                                    addSuffix: true,
                                    locale: ptBR 
                                  })}
                                </span>
                              </div>
                            </div>

                            {/* Influencer */}
                            {proposal.influencer && (
                              <div className="flex items-center gap-2 pt-2 border-t">
                                <div className="h-6 w-6 rounded-full bg-primary/10 flex items-center justify-center">
                                  <span className="text-xs font-medium text-primary">
                                    {proposal.influencer.name.charAt(0)}
                                  </span>
                                </div>
                                <span className="text-xs font-medium truncate">
                                  {proposal.influencer.name}
                                </span>
                              </div>
                            )}
                          </div>
                        </Card>
                      ))
                    )}
                  </div>
                </div>
              ))}
            </div>
            <ScrollBar orientation="horizontal" />
          </ScrollArea>
          </div>
        )}

        {/* Proposal Detail Dialog */}
        <Dialog open={!!selectedProposal} onOpenChange={(open) => !open && setSelectedProposal(null)}>
          <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Mail className="h-5 w-5" />
                {proposalDetails?.proposalNumber && (
                  <button
                    className="text-sm font-mono text-muted-foreground bg-muted px-2 py-0.5 rounded hover:bg-muted/80 transition-colors flex items-center gap-1.5 group"
                    onClick={() => {
                      const num = `#${String(proposalDetails.proposalNumber).padStart(6, '0')}`;
                      navigator.clipboard.writeText(num);
                      toast.success(`Número ${num} copiado!`);
                    }}
                    title="Clique para copiar"
                  >
                    #{String(proposalDetails.proposalNumber).padStart(6, '0')}
                    <Copy className="h-3.5 w-3.5 opacity-50 group-hover:opacity-100 transition-opacity" />
                  </button>
                )}
                <span className="truncate">{proposalDetails?.subject || "Carregando..."}</span>
              </DialogTitle>
            </DialogHeader>
            {proposalDetails && (
              <>

                <div className="space-y-4 mt-4">
                  {/* Status and Classification */}
                  <div className="flex flex-wrap items-center gap-3">
                    <Select 
                      value={proposalDetails.status} 
                      onValueChange={(value) => handleStatusChange(proposalDetails.id, value as ProposalStatus)}
                    >
                      <SelectTrigger className="w-[180px]">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {Object.entries(STATUS_CONFIG).map(([key, config]) => (
                          <SelectItem key={key} value={key}>
                            {config.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    
                    {proposalDetails.classification && (
                      <span className={`status-badge classification-${proposalDetails.classification}`}>
                        {CLASSIFICATION_LABELS[proposalDetails.classification]}
                      </span>
                    )}
                    
                    {proposalDetails.aiConfidence && (
                      <Badge variant="outline" className="text-xs">
                        <Sparkles className="h-3 w-3 mr-1" />
                        {proposalDetails.aiConfidence}% confiança
                      </Badge>
                    )}
                  </div>

                  {/* Tabs */}
                  <Tabs value={activeTab} onValueChange={setActiveTab}>
                    <TabsList className="grid w-full grid-cols-3">
                      <TabsTrigger value="overview">Visão geral</TabsTrigger>
                      <TabsTrigger value="messages">Mensagens</TabsTrigger>
                      <TabsTrigger value="history">Histórico</TabsTrigger>
                    </TabsList>

                    {/* Overview Tab - Visão Geral */}
                    <TabsContent value="overview" className="space-y-4 mt-4">
                      {/* Sender Info */}
                      <Card>
                        <CardHeader className="pb-3">
                          <CardTitle className="text-sm font-medium">Remetente</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-2 text-sm">
                          <div className="flex items-center gap-2">
                            <Mail className="h-4 w-4 text-muted-foreground" />
                            <span>{proposalDetails.senderEmail}</span>
                          </div>
                          {proposalDetails.senderName && proposalDetails.senderName !== 'null' && (
                            <div className="flex items-center gap-2">
                              <User className="h-4 w-4 text-muted-foreground" />
                              <span>{proposalDetails.senderName}</span>
                            </div>
                          )}
                          <div className="flex items-center gap-2">
                            <Building2 className="h-4 w-4 text-muted-foreground" />
                            {isEditingBrand ? (
                              <div className="flex items-center gap-2 flex-1">
                                <Input
                                  value={editBrandName}
                                  onChange={(e) => setEditBrandName(e.target.value)}
                                  placeholder="Nome da marca"
                                  className="h-7 text-sm"
                                  autoFocus
                                />
                                <Button
                                  size="icon"
                                  variant="ghost"
                                  className="h-7 w-7"
                                  onClick={() => {
                                    if (editBrandName.trim() && proposalDetails) {
                                      updateBrandName.mutate({
                                        id: proposalDetails.id,
                                        brandName: editBrandName.trim()
                                      });
                                    }
                                  }}
                                  disabled={!editBrandName.trim() || updateBrandName.isPending}
                                >
                                  <Check className="h-4 w-4 text-green-600" />
                                </Button>
                                <Button
                                  size="icon"
                                  variant="ghost"
                                  className="h-7 w-7"
                                  onClick={() => {
                                    setIsEditingBrand(false);
                                    setEditBrandName("");
                                  }}
                                >
                                  <X className="h-4 w-4 text-red-600" />
                                </Button>
                              </div>
                            ) : (
                              <div className="flex items-center gap-2 flex-1">
                                <span className={proposalDetails.brandName && proposalDetails.brandName !== 'null' ? '' : 'text-muted-foreground italic'}>
                                  {proposalDetails.brandName && proposalDetails.brandName !== 'null' 
                                    ? proposalDetails.brandName 
                                    : 'Marca não identificada'}
                                </span>
                                <Button
                                  size="icon"
                                  variant="ghost"
                                  className="h-6 w-6"
                                  onClick={() => {
                                    setEditBrandName(proposalDetails.brandName && proposalDetails.brandName !== 'null' ? proposalDetails.brandName : '');
                                    setIsEditingBrand(true);
                                  }}
                                >
                                  <Pencil className="h-3 w-3" />
                                </Button>
                              </div>
                            )}
                          </div>
                        </CardContent>
                      </Card>

                      {/* AI Summary - Resumo evolutivo */}
                      <Card className="border-primary/20 bg-primary/5">
                        <CardHeader className="pb-3">
                          <CardTitle className="text-sm font-medium flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <Sparkles className="h-4 w-4 text-primary" />
                              Resumo da negociação
                            </div>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-7 text-xs gap-1"
                              onClick={() => regenerateAiSummary.mutate({ proposalId: proposalDetails.id })}
                              disabled={regenerateAiSummary.isPending}
                            >
                              <RotateCw className={`h-3 w-3 ${regenerateAiSummary.isPending ? 'animate-spin' : ''}`} />
                              {regenerateAiSummary.isPending ? 'Atualizando...' : 'Atualizar resumo'}
                            </Button>
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          <p className="text-sm">{proposalDetails.aiSummary || 'Nenhum resumo disponível. Clique em "Atualizar resumo" para gerar.'}</p>
                          <div className="flex flex-wrap gap-2 mt-3">
                            {proposalDetails.proposedValue && proposalDetails.proposedValue !== 'null' && (
                              <Badge variant="secondary">
                                Valor: {proposalDetails.proposedValue}
                              </Badge>
                            )}
                            {proposalDetails.campaignType && proposalDetails.campaignType !== 'null' && (
                              <Badge variant="secondary">
                                Tipo: {proposalDetails.campaignType}
                              </Badge>
                            )}
                          </div>
                        </CardContent>
                      </Card>

                      {/* Attachments */}
                      {proposalDetails.attachments && proposalDetails.attachments.length > 0 && (
                        <Card>
                          <CardHeader className="pb-3">
                            <CardTitle className="text-sm font-medium flex items-center gap-2">
                              <Paperclip className="h-4 w-4" />
                              Anexos ({proposalDetails.attachments.length})
                            </CardTitle>
                          </CardHeader>
                          <CardContent>
                            {/* Image previews */}
                            {proposalDetails.attachments.some((att: any) => att.fileType?.startsWith('image/')) && (
                              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mb-4">
                                {proposalDetails.attachments
                                  .filter((att: any) => att.fileType?.startsWith('image/'))
                                  .map((attachment: any, index: number) => (
                                    <button
                                      key={attachment.id}
                                      onClick={() => {
                                        setLightboxIndex(index);
                                        setLightboxOpen(true);
                                      }}
                                      className="relative aspect-square rounded-lg overflow-hidden border bg-muted/30 hover:ring-2 hover:ring-primary transition-all group text-left"
                                    >
                                      <img
                                        src={attachment.fileUrl}
                                        alt={attachment.fileName}
                                        className="w-full h-full object-cover"
                                        loading="lazy"
                                      />
                                      <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-colors flex items-center justify-center">
                                        <Maximize2 className="h-6 w-6 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                                      </div>
                                      <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/60 to-transparent p-2">
                                        <p className="text-xs text-white truncate">{attachment.fileName}</p>
                                      </div>
                                    </button>
                                  ))}
                              </div>
                            )}
                            
                            {/* Non-image files list */}
                            <div className="grid gap-2">
                              {proposalDetails.attachments
                                .filter((att: any) => !att.fileType?.startsWith('image/'))
                                .map((attachment: any) => {
                                const getFileIcon = (mimeType: string) => {
                                  if (mimeType?.startsWith('video/')) return <FileVideo className="h-4 w-4" />;
                                  if (mimeType?.startsWith('audio/')) return <FileAudio className="h-4 w-4" />;
                                  return <File className="h-4 w-4" />;
                                };
                                
                                const formatFileSize = (bytes: number) => {
                                  if (!bytes) return '';
                                  if (bytes < 1024) return `${bytes} B`;
                                  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
                                  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
                                };
                                
                                return (
                                  <a
                                    key={attachment.id}
                                    href={attachment.fileUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="flex items-center gap-3 p-3 rounded-lg border bg-muted/30 hover:bg-muted/50 transition-colors group"
                                  >
                                    <div className="p-2 rounded-md bg-background">
                                      {getFileIcon(attachment.fileType)}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                      <p className="text-sm font-medium truncate">{attachment.fileName}</p>
                                      <p className="text-xs text-muted-foreground">
                                        {formatFileSize(attachment.fileSize)}
                                        {attachment.fileType && ` • ${attachment.fileType.split('/')[1]?.toUpperCase()}`}
                                      </p>
                                    </div>
                                    <Download className="h-4 w-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                                  </a>
                                );
                              })}
                            </div>
                          </CardContent>
                        </Card>
                      )}

                      {/* Add Note */}
                      <Card>
                        <CardHeader className="pb-3">
                          <CardTitle className="text-sm font-medium flex items-center gap-2">
                            <MessageSquarePlus className="h-4 w-4" />
                            Adicionar nota
                          </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-3">
                          <Textarea
                            placeholder="Escreva uma nota sobre esta proposta..."
                            value={newNote}
                            onChange={(e) => setNewNote(e.target.value)}
                            rows={3}
                          />
                          <Button 
                            onClick={handleAddNote} 
                            disabled={!newNote.trim() || addNote.isPending}
                            size="sm"
                          >
                            Adicionar nota
                          </Button>
                        </CardContent>
                      </Card>
                    </TabsContent>

                    {/* Messages Tab - Email History with Details */}
                    <TabsContent value="messages" className="mt-4">
                      <Card>
                        <CardHeader className="pb-3">
                          <CardTitle className="text-sm font-medium flex items-center gap-2">
                            <Mail className="h-4 w-4" />
                            Histórico de emails
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          <div className="space-y-3">
                            {/* Renderizar todos os emails ordenados por data (mais recente primeiro) */}
                            {proposalDetails.emailHistory && proposalDetails.emailHistory.length > 0 ? (
                              [...proposalDetails.emailHistory]
                                .sort((a: any, b: any) => new Date(b.sentAt).getTime() - new Date(a.sentAt).getTime())
                                .map((email: any) => (
                                <div 
                                  key={email.id} 
                                  className={`rounded-lg border overflow-hidden ${
                                    email.direction === 'inbound' 
                                      ? 'border-l-4 border-l-blue-500' 
                                      : 'border-l-4 border-l-primary'
                                  }`}
                                >
                                  {/* Email Header - Always visible */}
                                  <div 
                                    className={`flex items-center gap-3 p-3 cursor-pointer hover:bg-muted/50 transition-colors ${
                                      email.direction === 'inbound' ? 'bg-muted/30' : 'bg-primary/5'
                                    }`}
                                    onClick={() => setExpandedEmailId(expandedEmailId === email.id ? null : email.id)}
                                  >
                                    {email.direction === 'inbound' ? (
                                      <ArrowDownLeft className="h-4 w-4 text-blue-500 shrink-0" />
                                    ) : (
                                      <ArrowUpRight className="h-4 w-4 text-primary shrink-0" />
                                    )}
                                    <div className="flex-1 min-w-0">
                                      <div className="flex items-center justify-between gap-2">
                                        <p className="text-sm font-medium truncate">
                                          {email.direction === 'inbound' 
                                            ? (email.fromName || email.fromEmail)
                                            : (email.sentByUser?.name || 'Equipe')
                                          }
                                        </p>
                                        <div className="flex items-center gap-2 text-xs text-muted-foreground shrink-0">
                                          <Calendar className="h-3 w-3" />
                                          <span>{formatDateTime(email.sentAt)}</span>
                                        </div>
                                      </div>
                                      <p className="text-xs text-muted-foreground truncate mt-0.5">
                                        {email.subject || '(Sem assunto)'}
                                      </p>
                                    </div>
                                    <div className="flex items-center gap-1 shrink-0">
                                      {email.attachments && email.attachments.length > 0 && (
                                        <Badge variant="outline" className="text-xs h-5">
                                          <Paperclip className="h-3 w-3 mr-1" />
                                          {email.attachments.length}
                                        </Badge>
                                      )}
                                      {expandedEmailId === email.id ? (
                                        <ChevronUp className="h-4 w-4 text-muted-foreground" />
                                      ) : (
                                        <ChevronDown className="h-4 w-4 text-muted-foreground" />
                                      )}
                                    </div>
                                  </div>

                                  {/* Email Details - Expandable */}
                                  {expandedEmailId === email.id && (
                                    <div className="border-t bg-background">
                                      {/* Email Content */}
                                      <div className="p-4 border-b">
                                        <div className="prose prose-sm max-w-none dark:prose-invert">
                                          {email.bodyHtml ? (
                                            <div dangerouslySetInnerHTML={{ __html: email.bodyHtml }} />
                                          ) : (
                                            <pre className="whitespace-pre-wrap text-sm font-sans">
                                              {email.bodyText || "(Sem conteúdo)"}
                                            </pre>
                                          )}
                                        </div>
                                      </div>

                                      {/* Attachments */}
                                      {email.attachments && email.attachments.length > 0 && (
                                        <div className="p-4 border-b bg-muted/20">
                                          <p className="text-xs font-medium text-muted-foreground mb-2 flex items-center gap-1">
                                            <Paperclip className="h-3 w-3" />
                                            Anexos ({email.attachments.length})
                                          </p>
                                          <div className="flex flex-wrap gap-2">
                                            {email.attachments.map((att: any) => (
                                              <a
                                                key={att.id}
                                                href={att.fileUrl}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="flex items-center gap-2 px-3 py-1.5 rounded-md bg-background border text-xs hover:bg-muted transition-colors"
                                              >
                                                {att.fileType?.startsWith('image/') ? (
                                                  <Image className="h-3 w-3" />
                                                ) : (
                                                  <File className="h-3 w-3" />
                                                )}
                                                <span className="truncate max-w-[150px]">{att.fileName}</span>
                                                <Download className="h-3 w-3 text-muted-foreground" />
                                              </a>
                                            ))}
                                          </div>
                                        </div>
                                      )}

                                      {/* Add Note Section */}
                                      <div className="p-4">
                                        <div className="flex items-center gap-2 mb-3">
                                          <MessageSquarePlus className="h-4 w-4 text-muted-foreground" />
                                          <span className="text-sm font-medium">Adicionar nota a este email</span>
                                        </div>
                                        <div className="space-y-2">
                                          <Textarea
                                            placeholder="Escreva uma nota sobre este email... Use @nome para mencionar colaboradores"
                                            value={emailNoteEmailId === email.id ? emailNoteContent : ''}
                                            onChange={(e) => {
                                              setEmailNoteEmailId(email.id);
                                              setEmailNoteContent(e.target.value);
                                            }}
                                            rows={2}
                                            className="text-sm"
                                          />
                                          <div className="flex items-center justify-between">
                                            <div className="flex items-center gap-1 text-xs text-muted-foreground">
                                              <AtSign className="h-3 w-3" />
                                              <span>Use @ para mencionar colaboradores</span>
                                            </div>
                                            <Button
                                              size="sm"
                                              className="h-7 text-xs"
                                              disabled={!emailNoteContent.trim() || emailNoteEmailId !== email.id || addEmailNote.isPending}
                                              onClick={() => {
                                                if (emailNoteContent.trim() && proposalDetails) {
                                                  // Extrair menções do texto (@nome)
                                                  const mentionMatches = emailNoteContent.match(/@(\w+)/g) || [];
                                                  const mentionedUserIds = mentionMatches
                                                    .map(m => m.slice(1).toLowerCase())
                                                    .map(name => allUsers?.find((u: any) => u.name?.toLowerCase().includes(name))?.id)
                                                    .filter(Boolean) as number[];
                                                  
                                                  addEmailNote.mutate({
                                                    emailMessageId: email.id,
                                                    proposalId: proposalDetails.id,
                                                    content: emailNoteContent,
                                                    mentions: mentionedUserIds
                                                  });
                                                }
                                              }}
                                            >
                                              {addEmailNote.isPending ? 'Salvando...' : 'Salvar nota'}
                                            </Button>
                                          </div>
                                        </div>
                                      </div>
                                    </div>
                                  )}
                                </div>
                              ))
                            ) : (
                              <p className="text-sm text-muted-foreground text-center py-4">
                                Nenhum email no histórico
                              </p>
                            )}
                            {/* Ref para scroll até o final */}
                            <div ref={messagesEndRef} />
                          </div>
                          
                          {/* Botão de scroll rápido para resposta */}
                          <div className="sticky bottom-0 pt-2 bg-gradient-to-t from-card to-transparent">
                            <Button
                              variant="outline"
                              size="sm"
                              className="w-full gap-2"
                              onClick={() => replyAreaRef.current?.scrollIntoView({ behavior: 'smooth' })}
                            >
                              <ChevronDown className="h-4 w-4" />
                              Ir para resposta
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                      
                      {/* Área de Resposta - Agora dentro da aba de mensagens */}
                      <Card ref={replyAreaRef} className="mt-4 border-primary/30">
                        <CardHeader className="pb-3">
                          <CardTitle className="text-sm font-medium flex items-center gap-2">
                            <Send className="h-4 w-4" />
                            Responder email
                          </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                          {/* Escolha de remetente */}
                          <div className="space-y-2">
                            <Label className="text-xs text-muted-foreground">Enviar como</Label>
                            <div className="flex gap-2">
                              <Button
                                variant={!sendAsInfluencer ? "default" : "outline"}
                                size="sm"
                                onClick={() => setSendAsInfluencer(false)}
                                className="flex-1 gap-2"
                              >
                                <User className="h-4 w-4" />
                                Colaborador (você)
                              </Button>
                              <Button
                                variant={sendAsInfluencer ? "default" : "outline"}
                                size="sm"
                                onClick={() => setSendAsInfluencer(true)}
                                className="flex-1 gap-2"
                              >
                                <AtSign className="h-4 w-4" />
                                Influenciador
                              </Button>
                            </div>
                            <p className="text-xs text-muted-foreground">
                              {sendAsInfluencer 
                                ? `O email será enviado em nome do influenciador (${proposalDetails?.influencer?.inboundEmail || proposalDetails?.influencer?.email || 'email do influenciador'})` 
                                : 'O email será enviado com seu email de colaborador'}
                            </p>
                          </div>
                          
                          {/* Templates */}
                          {templates && templates.length > 0 && (
                            <div className="space-y-2">
                              <Label className="text-xs text-muted-foreground">Usar template</Label>
                              <div className="flex flex-wrap gap-2">
                                {templates.map((template: any) => (
                                  <Button
                                    key={template.id}
                                    variant="outline"
                                    size="sm"
                                    onClick={() => handleUseTemplate(template)}
                                    className="text-xs"
                                  >
                                    <FileText className="h-3 w-3 mr-1" />
                                    {template.name}
                                  </Button>
                                ))}
                              </div>
                            </div>
                          )}

                          <div className="space-y-2">
                            <Label htmlFor="reply-to-inline">Para</Label>
                            <Input
                              id="reply-to-inline"
                              value={proposalDetails.senderEmail}
                              disabled
                              className="bg-muted"
                            />
                          </div>

                          <div className="space-y-2">
                            <Label htmlFor="reply-subject-inline">Assunto</Label>
                            <Input
                              id="reply-subject-inline"
                              value={proposalDetails.subject?.startsWith('Re:') ? proposalDetails.subject : `Re: ${proposalDetails.subject || ''}`}
                              disabled
                              className="bg-muted"
                            />
                            <p className="text-xs text-muted-foreground">O assunto é mantido para garantir que a resposta fique na mesma thread do email original.</p>
                          </div>

                          <div className="space-y-2">
                            <Label htmlFor="reply-body-inline">Mensagem</Label>
                            <Textarea
                              id="reply-body-inline"
                              value={replyBody}
                              onChange={(e) => setReplyBody(e.target.value)}
                              placeholder="Digite sua resposta..."
                              rows={6}
                            />
                          </div>
                          
                          {/* Attachments with Drag & Drop */}
                          <div className="space-y-2">
                            <Label>Anexos</Label>
                            
                            {/* Drop Zone */}
                            <div
                              onDragOver={handleDragOver}
                              onDragLeave={handleDragLeave}
                              onDrop={handleDrop}
                              className={`relative border-2 border-dashed rounded-lg p-4 transition-all ${
                                isDraggingFiles 
                                  ? 'border-primary bg-primary/5 scale-[1.02]' 
                                  : 'border-muted-foreground/25 hover:border-muted-foreground/50'
                              }`}
                            >
                              {/* Drag overlay */}
                              {isDraggingFiles && (
                                <div className="absolute inset-0 flex items-center justify-center bg-primary/10 rounded-lg z-10">
                                  <div className="text-center">
                                    <Upload className="h-8 w-8 mx-auto mb-2 text-primary animate-bounce" />
                                    <p className="text-sm font-medium text-primary">Solte os arquivos aqui</p>
                                  </div>
                                </div>
                              )}
                              
                              {/* Attached files list */}
                              {replyAttachments.length > 0 ? (
                                <div className="flex flex-wrap gap-2 mb-3">
                                  {replyAttachments.map((file, index) => (
                                    <div 
                                      key={index}
                                      className="flex items-center gap-2 px-3 py-1.5 bg-muted rounded-md text-sm"
                                    >
                                      <Paperclip className="h-3.5 w-3.5" />
                                      <span className="truncate max-w-[150px]">{file.name}</span>
                                      <span className="text-xs text-muted-foreground">
                                        ({(file.size / 1024).toFixed(0)} KB)
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() => removeAttachment(index)}
                                        className="text-muted-foreground hover:text-destructive transition-colors"
                                      >
                                        <X className="h-3.5 w-3.5" />
                                      </button>
                                    </div>
                                  ))}
                                </div>
                              ) : (
                                <div className="text-center py-2">
                                  <Upload className="h-6 w-6 mx-auto mb-2 text-muted-foreground" />
                                  <p className="text-sm text-muted-foreground">Arraste arquivos aqui</p>
                                </div>
                              )}
                              
                              {/* File input button */}
                              <div className="flex items-center justify-center gap-2 pt-2 border-t border-muted">
                                <input
                                  type="file"
                                  id="attachment-input-inline"
                                  multiple
                                  onChange={handleFileSelect}
                                  className="hidden"
                                />
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  onClick={() => document.getElementById('attachment-input-inline')?.click()}
                                >
                                  <Paperclip className="h-4 w-4 mr-2" />
                                  Selecionar arquivos
                                </Button>
                                <span className="text-xs text-muted-foreground">
                                  Máx. 25MB por arquivo
                                </span>
                              </div>
                            </div>
                          </div>

                          {/* Botão de enviar */}
                          <Button 
                            onClick={handleSendReply}
                            disabled={!replyBody.trim() || queueReply.isPending || isUploadingAttachments}
                            className="w-full"
                          >
                            <Send className="h-4 w-4 mr-2" />
                            {isUploadingAttachments ? "Enviando anexos..." : queueReply.isPending ? "Agendando..." : "Enviar resposta"}
                          </Button>

                          <p className="text-xs text-muted-foreground text-center">
                            Após clicar, você terá 15 segundos para cancelar o envio.
                          </p>
                        </CardContent>
                      </Card>
                    </TabsContent>

                    {/* History Tab */}
                    <TabsContent value="history" className="mt-4">
                      <Card>
                        <CardHeader className="pb-3">
                          <CardTitle className="text-sm font-medium flex items-center gap-2">
                            <Clock className="h-4 w-4" />
                            Histórico de ações
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          <div className="space-y-3">
                            {proposalDetails.interactions && proposalDetails.interactions.length > 0 ? (
                              proposalDetails.interactions.map((interaction: any) => (
                                <div 
                                  key={interaction.id} 
                                  className="flex items-start gap-3 text-sm border-l-2 border-muted pl-3 py-1"
                                >
                                  <div className="flex-1">
                                    <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
                                      <Calendar className="h-3 w-3" />
                                      <span>{formatDateTime(interaction.createdAt)}</span>
                                    </div>
                                    <p className="text-sm">
                                      {interaction.description}
                                    </p>
                                    <p className="text-xs text-muted-foreground mt-1">
                                      Por: {interaction.user?.name || "Sistema"}
                                    </p>
                                  </div>
                                </div>
                              ))
                            ) : (
                              <p className="text-sm text-muted-foreground text-center py-4">
                                Nenhuma ação registrada ainda
                              </p>
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    </TabsContent>
                  </Tabs>
                </div>
              </>
            )}
          </DialogContent>
        </Dialog>
      </div>

      {/* Lightbox para visualização de imagens */}
      {proposalDetails?.attachments && (
        <Lightbox
          images={proposalDetails.attachments
            .filter((att: any) => att.fileType?.startsWith('image/'))
            .map((att: any) => ({
              url: att.fileUrl,
              alt: att.fileName,
              fileName: att.fileName
            }))}
          initialIndex={lightboxIndex}
          isOpen={lightboxOpen}
          onClose={() => setLightboxOpen(false)}
        />
      )}

      {/* Modal de anexos por email */}
      <Dialog 
        open={emailAttachmentsModal.open} 
        onOpenChange={(open) => setEmailAttachmentsModal(prev => ({ ...prev, open }))}
      >
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Paperclip className="h-5 w-5" />
              Anexos do email
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3 max-h-[60vh] overflow-y-auto">
            {emailAttachmentsModal.attachments.map((att: any) => {
              const isImageFile = att.fileType?.startsWith('image/');
              const isVideoFile = att.fileType?.startsWith('video/');
              const isAudioFile = att.fileType?.startsWith('audio/');
              
              return (
                <div key={att.id} className="flex items-center gap-3 p-3 bg-muted/30 rounded-lg">
                  <div className="shrink-0">
                    {isImageFile ? (
                      <div className="w-16 h-16 rounded overflow-hidden bg-muted">
                        <img 
                          src={att.fileUrl} 
                          alt={att.fileName}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    ) : isVideoFile ? (
                      <div className="w-12 h-12 rounded bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center">
                        <FileVideo className="h-6 w-6 text-purple-600 dark:text-purple-400" />
                      </div>
                    ) : isAudioFile ? (
                      <div className="w-12 h-12 rounded bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
                        <FileAudio className="h-6 w-6 text-green-600 dark:text-green-400" />
                      </div>
                    ) : (
                      <div className="w-12 h-12 rounded bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
                        <File className="h-6 w-6 text-blue-600 dark:text-blue-400" />
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{att.fileName}</p>
                    <p className="text-xs text-muted-foreground">
                      {att.fileSize ? `${(att.fileSize / 1024).toFixed(1)} KB` : 'Tamanho desconhecido'}
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    className="shrink-0"
                    onClick={() => window.open(att.fileUrl, '_blank')}
                  >
                    <Download className="h-4 w-4" />
                  </Button>
                </div>
              );
            })}
            {emailAttachmentsModal.attachments.length === 0 && (
              <p className="text-sm text-muted-foreground text-center py-4">
                Nenhum anexo encontrado
              </p>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
}
