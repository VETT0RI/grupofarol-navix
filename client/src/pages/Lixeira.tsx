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
import { toast } from "sonner";
import {
  Mail,
  User,
  Calendar,
  Search,
  Trash2,
  RotateCcw,
  AlertTriangle,
  Clock,
} from "lucide-react";

type DeletedEmail = {
  id: number;
  influencerId: number;
  senderEmail: string;
  senderName: string | null;
  subject: string | null;
  bodyText: string | null;
  bodyHtml: string | null;
  classification: string | null;
  aiSummary: string | null;
  notProposalReason: string | null;
  receivedAt: Date;
  deletedAt: Date | null;
  influencerName: string;
};

export default function Lixeira() {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedEmail, setSelectedEmail] = useState<DeletedEmail | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [emailToDelete, setEmailToDelete] = useState<number | null>(null);

  const { data: emails, isLoading, refetch } = trpc.proposal.listDeleted.useQuery();

  const restoreEmailMutation = trpc.proposal.restoreEmail.useMutation({
    onSuccess: () => {
      toast.success("Email restaurado com sucesso!");
      refetch();
      setIsDetailOpen(false);
    },
    onError: (error: { message: string }) => {
      toast.error(`Erro ao restaurar: ${error.message}`);
    },
  });

  const getClassificationLabel = (classification: string) => {
    const labels: Record<string, string> = {
      fa: "Fã",
      spam: "Spam",
      teste: "Teste",
      outros: "Outros",
      parceria: "Parceria",
      proposta_comercial: "Proposta comercial",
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
      proposta_comercial: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
    };
    return colors[classification] || "bg-gray-100 text-gray-800";
  };

  const formatDate = (date: Date) => {
    return new Date(date).toLocaleDateString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getDaysUntilDeletion = (deletedAt: Date | null) => {
    if (!deletedAt) return 60;
    const deletedDate = new Date(deletedAt);
    const expirationDate = new Date(deletedDate);
    expirationDate.setDate(expirationDate.getDate() + 60);
    const now = new Date();
    const diffTime = expirationDate.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return Math.max(0, diffDays);
  };

  const filteredEmails = emails?.filter((email) => {
    const matchesSearch =
      searchTerm === "" ||
      email.senderEmail.toLowerCase().includes(searchTerm.toLowerCase()) ||
      email.subject?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      email.senderName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      email.influencerName.toLowerCase().includes(searchTerm.toLowerCase());

    return matchesSearch;
  });

  const handleOpenDetail = (email: DeletedEmail) => {
    setSelectedEmail(email);
    setIsDetailOpen(true);
  };

  const handleRestore = (emailId: number, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    restoreEmailMutation.mutate({ proposalId: emailId });
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <Trash2 className="h-6 w-6" />
            Lixeira
          </h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1">
            Emails excluídos que podem ser restaurados
          </p>
        </div>

        {/* Warning Banner */}
        <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg p-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-amber-500 mt-0.5" />
            <div>
              <h3 className="font-medium text-amber-800 dark:text-amber-200">
                Emails são excluídos permanentemente após 60 dias
              </h3>
              <p className="text-sm text-amber-700 dark:text-amber-300 mt-1">
                Restaure os emails que deseja manter antes que sejam removidos automaticamente.
              </p>
            </div>
          </div>
        </div>

        {/* Search */}
        <div className="flex gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              placeholder="Buscar por remetente, assunto ou influenciador..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>

        {/* Email List */}
        {isLoading ? (
          <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <Card key={i} className="animate-pulse">
                <CardContent className="p-4">
                  <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-3/4 mb-2" />
                  <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-1/2" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : filteredEmails && filteredEmails.length > 0 ? (
          <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
            {filteredEmails.map((email) => {
              const daysLeft = getDaysUntilDeletion(email.deletedAt);
              return (
                <Card
                  key={email.id}
                  className="cursor-pointer hover:shadow-md transition-shadow border-l-4 border-l-red-400"
                  onClick={() => handleOpenDetail(email)}
                >
                  <CardContent className="p-4">
                    <div className="flex justify-between items-start mb-2">
                      <div className="flex-1 min-w-0">
                        <h3 className="font-medium text-gray-900 dark:text-white truncate">
                          {email.subject || "(Sem assunto)"}
                        </h3>
                        <p className="text-sm text-gray-500 dark:text-gray-400 truncate">
                          {email.senderName || email.senderEmail}
                        </p>
                      </div>
                      {email.classification && (
                        <Badge
                          variant="secondary"
                          className={`ml-2 ${getClassificationColor(email.classification)}`}
                        >
                          {getClassificationLabel(email.classification)}
                        </Badge>
                      )}
                    </div>

                    {email.aiSummary && (
                      <p className="text-sm text-gray-600 dark:text-gray-300 line-clamp-2 mb-3">
                        {email.aiSummary}
                      </p>
                    )}

                    <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400 mb-3">
                      <div className="flex items-center gap-1">
                        <User className="h-3 w-3" />
                        <span>{email.influencerName}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        <span>{formatDate(email.receivedAt)}</span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1 text-xs">
                        <Clock className="h-3 w-3 text-amber-500" />
                        <span className={daysLeft <= 7 ? "text-red-500 font-medium" : "text-amber-600"}>
                          {daysLeft} dias restantes
                        </span>
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        className="text-green-600 hover:text-green-700 hover:bg-green-50 dark:hover:bg-green-900/20"
                        onClick={(e) => handleRestore(email.id, e)}
                        disabled={restoreEmailMutation.isPending}
                      >
                        <RotateCcw className="h-4 w-4 mr-1" />
                        Restaurar
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        ) : (
          <Card>
            <CardContent className="p-12 text-center">
              <Trash2 className="h-12 w-12 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                Lixeira vazia
              </h3>
              <p className="text-gray-500 dark:text-gray-400">
                Não há emails excluídos no momento.
              </p>
            </CardContent>
          </Card>
        )}

        {/* Detail Modal */}
        <Dialog open={isDetailOpen} onOpenChange={setIsDetailOpen}>
          <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Mail className="h-5 w-5" />
                Detalhes do email excluído
              </DialogTitle>
              <DialogDescription>
                Este email está na lixeira e será excluído permanentemente em breve.
              </DialogDescription>
            </DialogHeader>

            {selectedEmail && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-gray-500">Remetente</label>
                    <p className="text-gray-900 dark:text-white">
                      {selectedEmail.senderName || selectedEmail.senderEmail}
                    </p>
                    {selectedEmail.senderName && (
                      <p className="text-sm text-gray-500">{selectedEmail.senderEmail}</p>
                    )}
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-500">Influenciador</label>
                    <p className="text-gray-900 dark:text-white">{selectedEmail.influencerName}</p>
                  </div>
                </div>

                <div>
                  <label className="text-sm font-medium text-gray-500">Assunto</label>
                  <p className="text-gray-900 dark:text-white">
                    {selectedEmail.subject || "(Sem assunto)"}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-gray-500">Recebido em</label>
                    <p className="text-gray-900 dark:text-white">
                      {formatDate(selectedEmail.receivedAt)}
                    </p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-500">Excluído em</label>
                    <p className="text-gray-900 dark:text-white">
                      {selectedEmail.deletedAt ? formatDate(selectedEmail.deletedAt) : "-"}
                    </p>
                  </div>
                </div>

                <div className="bg-amber-50 dark:bg-amber-900/20 p-3 rounded-lg">
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-amber-500" />
                    <span className="text-sm font-medium text-amber-700 dark:text-amber-300">
                      {getDaysUntilDeletion(selectedEmail.deletedAt)} dias até exclusão permanente
                    </span>
                  </div>
                </div>

                {selectedEmail.aiSummary && (
                  <div className="bg-blue-50 dark:bg-blue-900/20 p-3 rounded-lg">
                    <label className="text-sm font-medium text-blue-700 dark:text-blue-300 block mb-1">
                      Resumo da IA
                    </label>
                    <p className="text-blue-800 dark:text-blue-200">{selectedEmail.aiSummary}</p>
                  </div>
                )}

                {selectedEmail.notProposalReason && (
                  <div className="bg-orange-50 dark:bg-orange-900/20 p-3 rounded-lg">
                    <label className="text-sm font-medium text-orange-700 dark:text-orange-300 block mb-1">
                      Motivo da classificação
                    </label>
                    <p className="text-orange-800 dark:text-orange-200">
                      {selectedEmail.notProposalReason}
                    </p>
                  </div>
                )}

                <div>
                  <label className="text-sm font-medium text-gray-500">Conteúdo do email</label>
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

                <div className="flex justify-end gap-2 pt-4 border-t">
                  <Button variant="outline" onClick={() => setIsDetailOpen(false)}>
                    Fechar
                  </Button>
                  <Button
                    onClick={() => handleRestore(selectedEmail.id)}
                    disabled={restoreEmailMutation.isPending}
                    className="bg-green-600 hover:bg-green-700 text-white"
                  >
                    <RotateCcw className="h-4 w-4 mr-2" />
                    Restaurar email
                  </Button>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
