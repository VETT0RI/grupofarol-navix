import DashboardLayout from "@/components/DashboardLayout";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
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
  Plus, 
  FileText,
  Edit,
  Trash2,
  Copy,
  Eye,
  Variable
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

const AVAILABLE_VARIABLES = [
  { key: "nome_marca", description: "Nome da marca/empresa" },
  { key: "nome_influenciador", description: "Nome do influenciador" },
  { key: "valor", description: "Valor proposto" },
  { key: "data", description: "Data atual" },
  { key: "tipo_campanha", description: "Tipo de campanha" },
];

export default function Templates() {
  const { user } = useAuth();
  const isAdminOrDiretor = user?.role === 'admin' || user?.role === 'diretor';
  
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState<number | null>(null);
  
  const [formData, setFormData] = useState({
    name: "",
    subject: "",
    bodyHtml: "",
    bodyText: "",
    category: "",
    variables: [] as string[],
  });

  const [previewVariables, setPreviewVariables] = useState<Record<string, string>>({});

  const { data: templates, isLoading, refetch } = trpc.template.list.useQuery();
  const { data: templateDetails } = trpc.template.getById.useQuery(
    { id: selectedTemplate! },
    { enabled: !!selectedTemplate }
  );

  const createTemplate = trpc.template.create.useMutation({
    onSuccess: () => {
      toast.success("Template criado com sucesso");
      setIsCreateOpen(false);
      resetForm();
      refetch();
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const updateTemplate = trpc.template.update.useMutation({
    onSuccess: () => {
      toast.success("Template atualizado com sucesso");
      setIsEditOpen(false);
      resetForm();
      refetch();
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const deleteTemplate = trpc.template.delete.useMutation({
    onSuccess: () => {
      toast.success("Template excluído com sucesso");
      setIsDeleteOpen(false);
      setSelectedTemplate(null);
      refetch();
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const resetForm = () => {
    setFormData({
      name: "",
      subject: "",
      bodyHtml: "",
      bodyText: "",
      category: "",
      variables: [],
    });
  };

  const handleCreate = () => {
    // Extract variables from content
    const variableRegex = /\{\{(\w+)\}\}/g;
    const foundVariables = new Set<string>();
    let match;
    
    while ((match = variableRegex.exec(formData.bodyHtml)) !== null) {
      foundVariables.add(match[1]);
    }
    while ((match = variableRegex.exec(formData.subject)) !== null) {
      foundVariables.add(match[1]);
    }

    createTemplate.mutate({
      ...formData,
      variables: Array.from(foundVariables),
    });
  };

  const handleUpdate = () => {
    if (!selectedTemplate) return;
    
    const variableRegex = /\{\{(\w+)\}\}/g;
    const foundVariables = new Set<string>();
    let match;
    
    while ((match = variableRegex.exec(formData.bodyHtml)) !== null) {
      foundVariables.add(match[1]);
    }
    while ((match = variableRegex.exec(formData.subject)) !== null) {
      foundVariables.add(match[1]);
    }

    updateTemplate.mutate({
      id: selectedTemplate,
      ...formData,
      variables: Array.from(foundVariables),
    });
  };

  const handleEdit = (template: any) => {
    setSelectedTemplate(template.id);
    setFormData({
      name: template.name,
      subject: template.subject,
      bodyHtml: template.bodyHtml,
      bodyText: template.bodyText || "",
      category: template.category || "",
      variables: template.variables || [],
    });
    setIsEditOpen(true);
  };

  const handlePreview = (template: any) => {
    setSelectedTemplate(template.id);
    setPreviewVariables({
      nome_marca: "Empresa Exemplo",
      nome_influenciador: "João Silva",
      valor: "R$ 5.000,00",
      data: new Date().toLocaleDateString('pt-BR'),
      tipo_campanha: "Post no Instagram",
    });
    setIsPreviewOpen(true);
  };

  const handleDelete = () => {
    if (!selectedTemplate) return;
    deleteTemplate.mutate({ id: selectedTemplate });
  };

  const insertVariable = (variable: string) => {
    const textarea = document.getElementById('bodyHtml') as HTMLTextAreaElement;
    if (textarea) {
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      const text = formData.bodyHtml;
      const before = text.substring(0, start);
      const after = text.substring(end);
      const newText = `${before}{{${variable}}}${after}`;
      setFormData({ ...formData, bodyHtml: newText });
    } else {
      setFormData({ ...formData, bodyHtml: formData.bodyHtml + `{{${variable}}}` });
    }
  };

  const renderPreview = (content: string) => {
    let result = content;
    for (const [key, value] of Object.entries(previewVariables)) {
      result = result.replace(new RegExp(`\\{\\{${key}\\}\\}`, 'g'), value);
    }
    return result;
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success("Copiado para a área de transferência");
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Templates de resposta</h1>
            <p className="text-muted-foreground text-sm mt-1">
              Crie e gerencie templates para respostas padronizadas
            </p>
          </div>
          {isAdminOrDiretor && (
            <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
              <DialogTrigger asChild>
                <Button onClick={resetForm}>
                  <Plus className="h-4 w-4 mr-2" />
                  Novo template
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Novo template</DialogTitle>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="name">Nome do template *</Label>
                      <Input
                        id="name"
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        placeholder="Ex: Resposta inicial"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="category">Categoria</Label>
                      <Input
                        id="category"
                        value={formData.category}
                        onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                        placeholder="Ex: Agradecimento, Recusa"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="subject">Assunto do email *</Label>
                    <Input
                      id="subject"
                      value={formData.subject}
                      onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                      placeholder="Ex: Re: Proposta de parceria - {{nome_marca}}"
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="bodyHtml">Conteúdo do email *</Label>
                      <div className="flex items-center gap-1">
                        <Variable className="h-4 w-4 text-muted-foreground" />
                        <span className="text-xs text-muted-foreground">Variáveis:</span>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1 mb-2">
                      {AVAILABLE_VARIABLES.map(v => (
                        <Button
                          key={v.key}
                          variant="outline"
                          size="sm"
                          className="text-xs h-7"
                          onClick={() => insertVariable(v.key)}
                          title={v.description}
                        >
                          {`{{${v.key}}}`}
                        </Button>
                      ))}
                    </div>
                    <Textarea
                      id="bodyHtml"
                      value={formData.bodyHtml}
                      onChange={(e) => setFormData({ ...formData, bodyHtml: e.target.value })}
                      placeholder="Olá {{nome_marca}},&#10;&#10;Obrigado pelo interesse em trabalhar com {{nome_influenciador}}..."
                      rows={10}
                      className="font-mono text-sm"
                    />
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setIsCreateOpen(false)}>
                    Cancelar
                  </Button>
                  <Button onClick={handleCreate} disabled={createTemplate.isPending}>
                    Criar template
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          )}
        </div>

        {/* Templates Grid */}
        {isLoading ? (
          <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map(i => (
              <Skeleton key={i} className="h-48" />
            ))}
          </div>
        ) : templates?.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <FileText className="h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium">Nenhum template criado</h3>
              <p className="text-sm text-muted-foreground mt-1">
                Crie seu primeiro template para agilizar as respostas
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
            {templates?.map(template => (
              <Card key={template.id} className="flex flex-col">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <CardTitle className="text-base">{template.name}</CardTitle>
                      {template.category && (
                        <Badge variant="outline" className="mt-2">
                          {template.category}
                        </Badge>
                      )}
                    </div>
                  </div>
                  <CardDescription className="line-clamp-1 mt-2">
                    {template.subject}
                  </CardDescription>
                </CardHeader>
                <CardContent className="flex-1">
                  <p className="text-sm text-muted-foreground line-clamp-3">
                    {template.bodyHtml.replace(/<[^>]*>/g, '').substring(0, 150)}...
                  </p>
                  {template.variables && template.variables.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-3">
                      {(template.variables as string[]).slice(0, 3).map(v => (
                        <Badge key={v} variant="secondary" className="text-xs">
                          {v}
                        </Badge>
                      ))}
                      {(template.variables as string[]).length > 3 && (
                        <Badge variant="secondary" className="text-xs">
                          +{(template.variables as string[]).length - 3}
                        </Badge>
                      )}
                    </div>
                  )}
                </CardContent>
                <div className="p-4 pt-0 flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1"
                    onClick={() => handlePreview(template)}
                  >
                    <Eye className="h-4 w-4 mr-1" />
                    Visualizar
                  </Button>
                  {isAdminOrDiretor && (
                    <>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleEdit(template)}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setSelectedTemplate(template.id);
                          setIsDeleteOpen(true);
                        }}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </>
                  )}
                </div>
              </Card>
            ))}
          </div>
        )}

        {/* Edit Dialog */}
        <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Editar template</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-name">Nome do template *</Label>
                  <Input
                    id="edit-name"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-category">Categoria</Label>
                  <Input
                    id="edit-category"
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-subject">Assunto do email *</Label>
                <Input
                  id="edit-subject"
                  value={formData.subject}
                  onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="edit-bodyHtml">Conteúdo do email *</Label>
                  <div className="flex items-center gap-1">
                    <Variable className="h-4 w-4 text-muted-foreground" />
                    <span className="text-xs text-muted-foreground">Variáveis:</span>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1 mb-2">
                  {AVAILABLE_VARIABLES.map(v => (
                    <Button
                      key={v.key}
                      variant="outline"
                      size="sm"
                      className="text-xs h-7"
                      onClick={() => insertVariable(v.key)}
                      title={v.description}
                    >
                      {`{{${v.key}}}`}
                    </Button>
                  ))}
                </div>
                <Textarea
                  id="edit-bodyHtml"
                  value={formData.bodyHtml}
                  onChange={(e) => setFormData({ ...formData, bodyHtml: e.target.value })}
                  rows={10}
                  className="font-mono text-sm"
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsEditOpen(false)}>
                Cancelar
              </Button>
              <Button onClick={handleUpdate} disabled={updateTemplate.isPending}>
                Salvar alterações
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Preview Dialog */}
        <Dialog open={isPreviewOpen} onOpenChange={setIsPreviewOpen}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Pré-visualização do template</DialogTitle>
            </DialogHeader>
            {templateDetails && (
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label>Variáveis de exemplo</Label>
                  <div className="grid grid-cols-2 gap-2">
                    {AVAILABLE_VARIABLES.map(v => (
                      <div key={v.key} className="flex items-center gap-2">
                        <Label className="text-xs w-32">{v.key}:</Label>
                        <Input
                          value={previewVariables[v.key] || ""}
                          onChange={(e) => setPreviewVariables({
                            ...previewVariables,
                            [v.key]: e.target.value
                          })}
                          className="h-8 text-sm"
                        />
                      </div>
                    ))}
                  </div>
                </div>
                
                <div className="border rounded-lg p-4 space-y-4 bg-muted/30">
                  <div>
                    <Label className="text-xs text-muted-foreground">Assunto:</Label>
                    <p className="font-medium">{renderPreview(templateDetails.subject)}</p>
                  </div>
                  <div>
                    <Label className="text-xs text-muted-foreground">Conteúdo:</Label>
                    <div className="mt-2 prose prose-sm max-w-none dark:prose-invert whitespace-pre-wrap">
                      {renderPreview(templateDetails.bodyHtml)}
                    </div>
                  </div>
                </div>

                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() => copyToClipboard(renderPreview(templateDetails.bodyHtml))}
                >
                  <Copy className="h-4 w-4 mr-2" />
                  Copiar conteúdo
                </Button>
              </div>
            )}
          </DialogContent>
        </Dialog>

        {/* Delete Confirmation */}
        <AlertDialog open={isDeleteOpen} onOpenChange={setIsDeleteOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Excluir template?</AlertDialogTitle>
              <AlertDialogDescription>
                Esta ação não pode ser desfeita. O template será removido permanentemente.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancelar</AlertDialogCancel>
              <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground">
                Excluir
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </DashboardLayout>
  );
}
