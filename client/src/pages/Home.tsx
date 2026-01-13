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
import { 
  Mail, 
  Building2, 
  Calendar, 
  ChevronRight,
  Sparkles,
  Filter,
  RefreshCw,
  MessageSquarePlus,
  Clock,
  User
} from "lucide-react";
import { useState, useMemo } from "react";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";

type ProposalStatus = "nova" | "em_analise" | "proposta_enviada" | "em_negociacao" | "fechada" | "recusada" | "arquivada";

const STATUS_CONFIG: Record<ProposalStatus, { label: string; color: string }> = {
  nova: { label: "Nova", color: "status-nova" },
  em_analise: { label: "Em análise", color: "status-em_analise" },
  proposta_enviada: { label: "Proposta enviada", color: "status-proposta_enviada" },
  em_negociacao: { label: "Em negociação", color: "status-em_negociacao" },
  fechada: { label: "Fechada", color: "status-fechada" },
  recusada: { label: "Recusada", color: "status-recusada" },
  arquivada: { label: "Arquivada", color: "status-arquivada" },
};

const CLASSIFICATION_LABELS: Record<string, string> = {
  proposta_comercial: "Proposta comercial",
  spam: "Spam",
  fa: "Fã",
  parceria: "Parceria",
  outros: "Outros",
};

const KANBAN_COLUMNS: ProposalStatus[] = [
  "nova",
  "em_analise",
  "proposta_enviada",
  "em_negociacao",
  "fechada",
  "recusada",
];

export default function Home() {
  const [selectedProposal, setSelectedProposal] = useState<number | null>(null);
  const [filterInfluencer, setFilterInfluencer] = useState<string>("all");
  const [showArchived, setShowArchived] = useState(false);
  const [newNote, setNewNote] = useState("");

  const { data: proposals, isLoading, refetch } = trpc.proposal.list.useQuery();
  const { data: influencers } = trpc.influencer.list.useQuery();
  const { data: proposalDetails } = trpc.proposal.getById.useQuery(
    { id: selectedProposal! },
    { enabled: !!selectedProposal }
  );

  const updateStatus = trpc.proposal.updateStatus.useMutation({
    onSuccess: () => {
      refetch();
    },
  });

  const addNote = trpc.proposal.addNote.useMutation({
    onSuccess: () => {
      setNewNote("");
      refetch();
    },
  });

  const filteredProposals = useMemo(() => {
    if (!proposals) return [];
    
    return proposals.filter(p => {
      if (filterInfluencer !== "all" && p.influencerId !== parseInt(filterInfluencer)) {
        return false;
      }
      if (!showArchived && p.status === "arquivada") {
        return false;
      }
      return true;
    });
  }, [proposals, filterInfluencer, showArchived]);

  const proposalsByStatus = useMemo(() => {
    const grouped: Record<ProposalStatus, typeof filteredProposals> = {
      nova: [],
      em_analise: [],
      proposta_enviada: [],
      em_negociacao: [],
      fechada: [],
      recusada: [],
      arquivada: [],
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
    updateStatus.mutate({ id: proposalId, status: newStatus });
  };

  const handleAddNote = () => {
    if (!selectedProposal || !newNote.trim()) return;
    addNote.mutate({ id: selectedProposal, note: newNote });
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Propostas</h1>
            <p className="text-muted-foreground text-sm mt-1">
              Gerencie as propostas comerciais dos seus influenciadores
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Select value={filterInfluencer} onValueChange={setFilterInfluencer}>
              <SelectTrigger className="w-[200px]">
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
            <Button variant="outline" size="icon" onClick={() => refetch()}>
              <RefreshCw className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Kanban Board */}
        {isLoading ? (
          <div className="grid grid-cols-6 gap-4">
            {KANBAN_COLUMNS.map(status => (
              <div key={status} className="space-y-3">
                <Skeleton className="h-8 w-full" />
                <Skeleton className="h-32 w-full" />
                <Skeleton className="h-32 w-full" />
              </div>
            ))}
          </div>
        ) : (
          <ScrollArea className="w-full">
            <div className="flex gap-4 pb-4 min-w-max">
              {KANBAN_COLUMNS.map(status => (
                <div key={status} className="w-[300px] shrink-0">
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
                  
                  <div className="kanban-column space-y-3">
                    {proposalsByStatus[status].length === 0 ? (
                      <div className="text-center py-8 text-muted-foreground text-sm">
                        Nenhuma proposta
                      </div>
                    ) : (
                      proposalsByStatus[status].map(proposal => (
                        <Card 
                          key={proposal.id} 
                          className="kanban-card"
                          onClick={() => setSelectedProposal(proposal.id)}
                        >
                          <div className="space-y-3">
                            {/* Header */}
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0 flex-1">
                                <p className="font-medium text-sm truncate">
                                  {proposal.subject || "(Sem assunto)"}
                                </p>
                                <p className="text-xs text-muted-foreground truncate mt-0.5">
                                  {proposal.senderEmail}
                                </p>
                              </div>
                              {proposal.classification && (
                                <span className={`status-badge classification-${proposal.classification} shrink-0`}>
                                  {CLASSIFICATION_LABELS[proposal.classification]}
                                </span>
                              )}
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
                              {proposal.brandName && (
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
        )}

        {/* Proposal Detail Dialog */}
        <Dialog open={!!selectedProposal} onOpenChange={(open) => !open && setSelectedProposal(null)}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            {proposalDetails && (
              <>
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2">
                    <Mail className="h-5 w-5" />
                    {proposalDetails.subject || "(Sem assunto)"}
                  </DialogTitle>
                </DialogHeader>

                <div className="space-y-6 mt-4">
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
                      {proposalDetails.senderName && (
                        <div className="flex items-center gap-2">
                          <User className="h-4 w-4 text-muted-foreground" />
                          <span>{proposalDetails.senderName}</span>
                        </div>
                      )}
                      {proposalDetails.brandName && (
                        <div className="flex items-center gap-2">
                          <Building2 className="h-4 w-4 text-muted-foreground" />
                          <span>{proposalDetails.brandName}</span>
                        </div>
                      )}
                    </CardContent>
                  </Card>

                  {/* AI Summary */}
                  {proposalDetails.aiSummary && (
                    <Card className="border-primary/20 bg-primary/5">
                      <CardHeader className="pb-3">
                        <CardTitle className="text-sm font-medium flex items-center gap-2">
                          <Sparkles className="h-4 w-4 text-primary" />
                          Resumo da IA
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p className="text-sm">{proposalDetails.aiSummary}</p>
                        <div className="flex flex-wrap gap-2 mt-3">
                          {proposalDetails.proposedValue && (
                            <Badge variant="secondary">
                              Valor: {proposalDetails.proposedValue}
                            </Badge>
                          )}
                          {proposalDetails.campaignType && (
                            <Badge variant="secondary">
                              Tipo: {proposalDetails.campaignType}
                            </Badge>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  )}

                  {/* Email Content */}
                  <Card>
                    <CardHeader className="pb-3">
                      <CardTitle className="text-sm font-medium">Conteúdo do email</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="prose prose-sm max-w-none dark:prose-invert">
                        {proposalDetails.bodyHtml ? (
                          <div dangerouslySetInnerHTML={{ __html: proposalDetails.bodyHtml }} />
                        ) : (
                          <pre className="whitespace-pre-wrap text-sm font-sans">
                            {proposalDetails.bodyText || "Sem conteúdo"}
                          </pre>
                        )}
                      </div>
                    </CardContent>
                  </Card>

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

                  {/* Interaction History */}
                  {proposalDetails.interactions && proposalDetails.interactions.length > 0 && (
                    <Card>
                      <CardHeader className="pb-3">
                        <CardTitle className="text-sm font-medium flex items-center gap-2">
                          <Clock className="h-4 w-4" />
                          Histórico
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-3">
                          {proposalDetails.interactions.map((interaction: any) => (
                            <div 
                              key={interaction.id} 
                              className="flex items-start gap-3 text-sm border-l-2 border-muted pl-3 py-1"
                            >
                              <div className="flex-1">
                                <p className="text-muted-foreground">
                                  {interaction.description}
                                </p>
                                <p className="text-xs text-muted-foreground mt-1">
                                  {interaction.user?.name || "Sistema"} • {formatDistanceToNow(new Date(interaction.createdAt), { 
                                    addSuffix: true,
                                    locale: ptBR 
                                  })}
                                </p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                  )}
                </div>
              </>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
