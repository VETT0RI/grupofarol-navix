import { useState } from "react";
import { trpc } from "@/lib/trpc";
import DashboardLayout from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import {
  Mail,
  User,
  Calendar,
  Search,
  ArrowRight,
  AlertCircle,
  MessageSquare,
  Sparkles,
  Filter,
  Trash2,
  Clock,
} from "lucide-react";

type ProposalEmail = {
  id: number;
  influencerId: number;
  senderEmail: string;
  senderName: string | null;
  subject: string | null;
  bodyText: string | null;
  bodyHtml: string | null;
  classification: string | null;
  aiSummary: string | null;
  aiConfidence: number | null;
  notProposalReason: string | null;
  receivedAt: Date;
};

export default function OutrosEmails() {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedClassification, setSelectedClassification] = useState<string>("all");
  const [selectedEmail, setSelectedEmail] = useState<ProposalEmail | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [emailToDelete, setEmailToDelete] = useState<number | null>(null);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);

  // Buscar emails que não são propostas (arquivados com classificação não comercial)
  const { data: emails, isLoading, refetch } = trpc.proposal.listOtherEmails.useQuery();
  const { data: influencers } = trpc.influencer.list.useQuery();

  const convertToProposalMutation = trpc.proposal.convertToProposal.useMutation({
    onSuccess: () => {
      toast.success("Email convertido em proposta com sucesso!");
      refetch();
      setIsDetailOpen(false);
    },
    onError: (error: { message: string }) => {
      toast.error(`Erro ao converter: ${error.message}`);
    },
  });

  const restoreEmailMutation = trpc.proposal.restoreEmail.useMutation({
    onSuccess: () => {
      toast.success("Email restaurado com sucesso!");
      refetch();
    },
    onError: (error: { message: string }) => {
      toast.error(`Erro ao restaurar: ${error.message}`);
    },
  });

  const deleteEmailMutation = trpc.proposal.deleteEmail.useMutation({
    onSuccess: (_, variables) => {
      refetch();
      setIsDetailOpen(false);
      
      // Toast com opção de desfazer
      toast.success("Email excluído", {
        description: "O email foi movido para a lixeira",
        action: {
          label: "Desfazer",
          onClick: () => {
            restoreEmailMutation.mutate({ proposalId: variables.proposalId });
          },
        },
        duration: 8000, // 8 segundos para desfazer
      });
    },
    onError: (error: { message: string }) => {
      toast.error(`Erro ao excluir: ${error.message}`);
    },
  });

  const handleDeleteEmail = (emailId: number, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setEmailToDelete(emailId);
    setIsDeleteDialogOpen(true);
  };

  const confirmDelete = () => {
    if (emailToDelete) {
      deleteEmailMutation.mutate({ proposalId: emailToDelete });
      setIsDeleteDialogOpen(false);
      setEmailToDelete(null);
    }
  };

  const getClassificationLabel = (classification: string) => {
    const labels: Record<string, string> = {
      fa: "Fã",
      spam: "Spam",
      teste: "Teste",
      outros: "Outros",
      parceria: "Parceria",
      proposta_comercial: "Proposta Comercial",
    };
    return labels[classification] || classification;
  };

  const getClassificationColor = (classification: string) => {
    const colors: Record<string, string> = {
      fa: "bg-pink-100 text-pink-800 dark:bg-pink-900 dark:text-pink-200",
      spam: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
      teste: "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200",
      outros: "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200",
      parceria: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
    };
    return colors[classification] || "bg-gray-100 text-gray-800";
  };

  const getInfluencerName = (influencerId: number) => {
    const influencer = influencers?.find((i) => i.id === influencerId);
    return influencer?.name || "Desconhecido";
  };

  const filteredEmails = emails?.filter((email) => {
    const matchesSearch =
      email.senderEmail?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      email.senderName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      email.subject?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      email.aiSummary?.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesClassification =
      selectedClassification === "all" || email.classification === selectedClassification;

    return matchesSearch && matchesClassification;
  });

  const handleConvertToProposal = (emailId: number) => {
    convertToProposalMutation.mutate({ proposalId: emailId });
  };

  const formatDate = (date: Date | string) => {
    return new Date(date).toLocaleDateString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
              Outros Emails
            </h1>
            <p className="text-gray-500 dark:text-gray-400 mt-1">
              Emails que não foram classificados como propostas comerciais
            </p>
            <div className="flex items-center gap-2 mt-2 text-sm text-amber-600 dark:text-amber-400">
              <Clock className="h-4 w-4" />
              <span>Emails nesta lista são excluídos automaticamente após 60 dias</span>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              placeholder="Buscar por remetente, assunto..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-gray-400 hidden sm:block" />
            <Select value={selectedClassification} onValueChange={setSelectedClassification}>
              <SelectTrigger className="w-full sm:w-[180px]">
                <SelectValue placeholder="Filtrar por tipo" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                <SelectItem value="fa">Fãs</SelectItem>
                <SelectItem value="spam">Spam</SelectItem>
                <SelectItem value="teste">Teste</SelectItem>
                <SelectItem value="outros">Outros</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Email List */}
        {isLoading ? (
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        ) : filteredEmails?.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <Mail className="h-12 w-12 text-gray-400 mb-4" />
              <h3 className="text-lg font-medium text-gray-900 dark:text-white">
                Nenhum email encontrado
              </h3>
              <p className="text-gray-500 dark:text-gray-400 mt-1">
                {searchTerm || selectedClassification !== "all"
                  ? "Tente ajustar os filtros de busca"
                  : "Todos os emails foram classificados como propostas"}
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4">
            {filteredEmails?.map((email) => (
              <Card
                key={email.id}
                className="hover:shadow-md transition-shadow cursor-pointer"
                onClick={() => {
                  setSelectedEmail(email);
                  setIsDetailOpen(true);
                }}
              >
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-2">
                        <Badge className={getClassificationColor(email.classification || "outros")}>
                          {getClassificationLabel(email.classification || "outros")}
                        </Badge>
                        <span className="text-sm text-gray-500">
                          Para: {getInfluencerName(email.influencerId)}
                        </span>
                      </div>
                      <h3 className="font-medium text-gray-900 dark:text-white truncate">
                        {email.subject || "(Sem assunto)"}
                      </h3>
                      <div className="flex items-center gap-2 mt-1 text-sm text-gray-500">
                        <User className="h-3 w-3" />
                        <span>{email.senderName || email.senderEmail}</span>
                        <span className="text-gray-300">•</span>
                        <Calendar className="h-3 w-3" />
                        <span>{formatDate(email.receivedAt)}</span>
                      </div>
                      {email.aiSummary && (
                        <div className="mt-2 flex items-start gap-2">
                          <Sparkles className="h-4 w-4 text-amber-500 mt-0.5 flex-shrink-0" />
                          <p className="text-sm text-gray-600 dark:text-gray-300 line-clamp-2">
                            {email.aiSummary}
                          </p>
                        </div>
                      )}
                      {email.notProposalReason && (
                        <div className="mt-2 flex items-start gap-2">
                          <AlertCircle className="h-4 w-4 text-orange-500 mt-0.5 flex-shrink-0" />
                          <p className="text-sm text-orange-600 dark:text-orange-400">
                            {email.notProposalReason}
                          </p>
                        </div>
                      )}
                    </div>
                    <div className="flex flex-col gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleConvertToProposal(email.id);
                        }}
                        disabled={convertToProposalMutation.isPending}
                      >
                        <ArrowRight className="h-4 w-4 mr-1" />
                        É proposta
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-red-500 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-900/20"
                        onClick={(e) => handleDeleteEmail(email.id, e)}
                        disabled={deleteEmailMutation.isPending}
                      >
                        <Trash2 className="h-4 w-4 mr-1" />
                        Excluir
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Detail Modal */}
        <Dialog open={isDetailOpen} onOpenChange={setIsDetailOpen}>
          <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <MessageSquare className="h-5 w-5" />
                Detalhes do Email
              </DialogTitle>
            </DialogHeader>
            {selectedEmail && (
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <Badge className={getClassificationColor(selectedEmail.classification || "outros")}>
                    {getClassificationLabel(selectedEmail.classification || "outros")}
                  </Badge>
                  <span className="text-sm text-gray-500">
                    Confiança: {selectedEmail.aiConfidence}%
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-gray-500">De</label>
                    <p className="text-gray-900 dark:text-white">
                      {selectedEmail.senderName || selectedEmail.senderEmail}
                    </p>
                    <p className="text-sm text-gray-500">{selectedEmail.senderEmail}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-500">Para</label>
                    <p className="text-gray-900 dark:text-white">
                      {getInfluencerName(selectedEmail.influencerId)}
                    </p>
                  </div>
                </div>

                <div>
                  <label className="text-sm font-medium text-gray-500">Assunto</label>
                  <p className="text-gray-900 dark:text-white">
                    {selectedEmail.subject || "(Sem assunto)"}
                  </p>
                </div>

                <div>
                  <label className="text-sm font-medium text-gray-500">Data de Recebimento</label>
                  <p className="text-gray-900 dark:text-white">
                    {formatDate(selectedEmail.receivedAt)}
                  </p>
                </div>

                {selectedEmail.aiSummary && (
                  <div className="bg-amber-50 dark:bg-amber-900/20 p-3 rounded-lg">
                    <div className="flex items-center gap-2 mb-1">
                      <Sparkles className="h-4 w-4 text-amber-500" />
                      <label className="text-sm font-medium text-amber-700 dark:text-amber-300">
                        Resumo da IA
                      </label>
                    </div>
                    <p className="text-amber-800 dark:text-amber-200">{selectedEmail.aiSummary}</p>
                  </div>
                )}

                {selectedEmail.notProposalReason && (
                  <div className="bg-orange-50 dark:bg-orange-900/20 p-3 rounded-lg">
                    <div className="flex items-center gap-2 mb-1">
                      <AlertCircle className="h-4 w-4 text-orange-500" />
                      <label className="text-sm font-medium text-orange-700 dark:text-orange-300">
                        Por que não é proposta
                      </label>
                    </div>
                    <p className="text-orange-800 dark:text-orange-200">
                      {selectedEmail.notProposalReason}
                    </p>
                  </div>
                )}

                <div>
                  <label className="text-sm font-medium text-gray-500">Conteúdo do Email</label>
                  <div className="mt-2 p-4 bg-gray-50 dark:bg-gray-800 rounded-lg max-h-64 overflow-y-auto">
                    {selectedEmail.bodyHtml ? (
                      <div
                        dangerouslySetInnerHTML={{ __html: selectedEmail.bodyHtml }}
                        className="prose prose-sm dark:prose-invert max-w-none"
                      />
                    ) : (
                      <p className="whitespace-pre-wrap text-gray-700 dark:text-gray-300">
                        {selectedEmail.bodyText || "(Sem conteúdo)"}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex justify-between gap-2 pt-4 border-t">
                  <Button
                    variant="ghost"
                    className="text-red-500 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-900/20"
                    onClick={() => handleDeleteEmail(selectedEmail.id)}
                    disabled={deleteEmailMutation.isPending}
                  >
                    <Trash2 className="h-4 w-4 mr-2" />
                    Excluir email
                  </Button>
                  <div className="flex gap-2">
                    <Button variant="outline" onClick={() => setIsDetailOpen(false)}>
                      Fechar
                    </Button>
                    <Button
                      onClick={() => handleConvertToProposal(selectedEmail.id)}
                      disabled={convertToProposalMutation.isPending}
                    >
                      <ArrowRight className="h-4 w-4 mr-2" />
                      Converter em proposta
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>

        {/* Modal de confirmação de exclusão */}
        <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Excluir email</AlertDialogTitle>
              <AlertDialogDescription>
                Tem certeza que deseja excluir este email? Esta ação não pode ser desfeita.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel onClick={() => setEmailToDelete(null)}>
                Cancelar
              </AlertDialogCancel>
              <AlertDialogAction
                onClick={confirmDelete}
                className="bg-red-500 hover:bg-red-600 text-white"
              >
                Excluir
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </DashboardLayout>
  );
}
