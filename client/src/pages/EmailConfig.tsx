import DashboardLayout from "@/components/DashboardLayout";
import { useAuth } from "@/_core/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Mail,
  Settings,
  Copy,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  Info,
  Globe,
  Server,
  Key
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { useLocation } from "wouter";

export default function EmailConfig() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const [webhookUrl, setWebhookUrl] = useState("");
  
  // Redirect if not admin or diretor
  if (user && user.role !== 'admin' && user.role !== 'diretor') {
    setLocation('/');
    return null;
  }

  // Get the current domain for webhook URL
  const currentDomain = typeof window !== 'undefined' ? window.location.origin : '';
  const fullWebhookUrl = `${currentDomain}/api/webhook/email`;

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success("Copiado para a área de transferência");
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Configurações de email</h1>
          <p className="text-muted-foreground text-sm mt-1">
            Configure a integração de recebimento de emails via webhook
          </p>
        </div>

        <Tabs defaultValue="sendgrid" className="space-y-6">
          <TabsList>
            <TabsTrigger value="sendgrid">SendGrid</TabsTrigger>
            <TabsTrigger value="dns">Configuração DNS</TabsTrigger>
            <TabsTrigger value="test">Testar integração</TabsTrigger>
          </TabsList>

          <TabsContent value="sendgrid" className="space-y-6">
            {/* Webhook URL */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Server className="h-5 w-5" />
                  URL do Webhook
                </CardTitle>
                <CardDescription>
                  Use esta URL no painel do SendGrid para receber os emails
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-2">
                  <Input
                    value={fullWebhookUrl}
                    readOnly
                    className="font-mono text-sm"
                  />
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => copyToClipboard(fullWebhookUrl)}
                  >
                    <Copy className="h-4 w-4" />
                  </Button>
                </div>
                <Alert>
                  <Info className="h-4 w-4" />
                  <AlertTitle>Importante</AlertTitle>
                  <AlertDescription>
                    Esta URL deve ser configurada no SendGrid Inbound Parse para receber os emails automaticamente.
                  </AlertDescription>
                </Alert>
              </CardContent>
            </Card>

            {/* Setup Instructions */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Settings className="h-5 w-5" />
                  Passo a passo - SendGrid
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-4">
                  <div className="flex gap-4">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground text-sm font-medium">
                      1
                    </div>
                    <div className="space-y-1">
                      <p className="font-medium">Acesse o painel do SendGrid</p>
                      <p className="text-sm text-muted-foreground">
                        Faça login em{" "}
                        <a 
                          href="https://app.sendgrid.com" 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="text-primary hover:underline inline-flex items-center gap-1"
                        >
                          app.sendgrid.com
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      </p>
                    </div>
                  </div>

                  <div className="flex gap-4">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground text-sm font-medium">
                      2
                    </div>
                    <div className="space-y-1">
                      <p className="font-medium">Navegue até Inbound Parse</p>
                      <p className="text-sm text-muted-foreground">
                        Vá em <strong>Settings → Inbound Parse</strong> no menu lateral
                      </p>
                    </div>
                  </div>

                  <div className="flex gap-4">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground text-sm font-medium">
                      3
                    </div>
                    <div className="space-y-1">
                      <p className="font-medium">Adicione um novo host</p>
                      <p className="text-sm text-muted-foreground">
                        Clique em <strong>Add Host & URL</strong> e configure:
                      </p>
                      <ul className="text-sm text-muted-foreground list-disc list-inside mt-2 space-y-1">
                        <li>Receiving Domain: <code className="bg-muted px-1 rounded">recriarepossivel.com.br</code></li>
                        <li>Destination URL: <code className="bg-muted px-1 rounded">{fullWebhookUrl}</code></li>
                        <li>Marque <strong>"POST the raw, full MIME message"</strong></li>
                        <li>Marque <strong>"Check incoming emails for spam"</strong></li>
                      </ul>
                    </div>
                  </div>

                  <div className="flex gap-4">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground text-sm font-medium">
                      4
                    </div>
                    <div className="space-y-1">
                      <p className="font-medium">Salve as configurações</p>
                      <p className="text-sm text-muted-foreground">
                        Clique em <strong>Add</strong> para salvar a configuração
                      </p>
                    </div>
                  </div>
                </div>

                <Button variant="outline" asChild>
                  <a 
                    href="https://docs.sendgrid.com/for-developers/parsing-email/setting-up-the-inbound-parse-webhook" 
                    target="_blank" 
                    rel="noopener noreferrer"
                  >
                    <ExternalLink className="h-4 w-4 mr-2" />
                    Ver documentação completa
                  </a>
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="dns" className="space-y-6">
            {/* DNS Configuration */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Globe className="h-5 w-5" />
                  Configuração DNS
                </CardTitle>
                <CardDescription>
                  Configure os registros MX do seu domínio para receber emails
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <Alert>
                  <AlertCircle className="h-4 w-4" />
                  <AlertTitle>Atenção</AlertTitle>
                  <AlertDescription>
                    Estas configurações devem ser feitas no painel de DNS do seu domínio (ex: Registro.br, Cloudflare, etc.)
                  </AlertDescription>
                </Alert>

                <div className="space-y-4">
                  <div>
                    <Label className="text-sm font-medium">Registro MX</Label>
                    <p className="text-sm text-muted-foreground mb-2">
                      Adicione o seguinte registro MX ao seu domínio:
                    </p>
                    <div className="bg-muted p-4 rounded-lg font-mono text-sm space-y-2">
                      <div className="flex justify-between items-center">
                        <span><strong>Tipo:</strong> MX</span>
                        <Button variant="ghost" size="sm" onClick={() => copyToClipboard("MX")}>
                          <Copy className="h-3 w-3" />
                        </Button>
                      </div>
                      <div className="flex justify-between items-center">
                        <span><strong>Host:</strong> @ (ou deixe em branco)</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span><strong>Valor:</strong> mx.sendgrid.net</span>
                        <Button variant="ghost" size="sm" onClick={() => copyToClipboard("mx.sendgrid.net")}>
                          <Copy className="h-3 w-3" />
                        </Button>
                      </div>
                      <div className="flex justify-between items-center">
                        <span><strong>Prioridade:</strong> 10</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span><strong>TTL:</strong> 3600 (ou automático)</span>
                      </div>
                    </div>
                  </div>

                  <div>
                    <Label className="text-sm font-medium">Subdomínio para emails (opcional)</Label>
                    <p className="text-sm text-muted-foreground mb-2">
                      Se preferir usar um subdomínio (ex: propostas.recriarepossivel.com.br):
                    </p>
                    <div className="bg-muted p-4 rounded-lg font-mono text-sm space-y-2">
                      <div><strong>Tipo:</strong> MX</div>
                      <div><strong>Host:</strong> propostas</div>
                      <div><strong>Valor:</strong> mx.sendgrid.net</div>
                      <div><strong>Prioridade:</strong> 10</div>
                    </div>
                  </div>
                </div>

                <Alert variant="default">
                  <Info className="h-4 w-4" />
                  <AlertTitle>Propagação DNS</AlertTitle>
                  <AlertDescription>
                    As alterações de DNS podem levar até 48 horas para propagar completamente, 
                    mas geralmente ficam ativas em algumas horas.
                  </AlertDescription>
                </Alert>
              </CardContent>
            </Card>

            {/* Email Format */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Mail className="h-5 w-5" />
                  Formato dos endereços de email
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm text-muted-foreground">
                  Após configurar o DNS, você poderá criar endereços de email no formato:
                </p>
                <div className="space-y-2">
                  <div className="flex items-center gap-2 p-3 bg-muted rounded-lg">
                    <Badge variant="outline">Exemplo 1</Badge>
                    <code className="text-sm">influenciador.joao@recriarepossivel.com.br</code>
                  </div>
                  <div className="flex items-center gap-2 p-3 bg-muted rounded-lg">
                    <Badge variant="outline">Exemplo 2</Badge>
                    <code className="text-sm">propostas.maria@recriarepossivel.com.br</code>
                  </div>
                  <div className="flex items-center gap-2 p-3 bg-muted rounded-lg">
                    <Badge variant="outline">Com subdomínio</Badge>
                    <code className="text-sm">joao@propostas.recriarepossivel.com.br</code>
                  </div>
                </div>
                <p className="text-sm text-muted-foreground">
                  Esses endereços serão automaticamente vinculados aos influenciadores cadastrados na plataforma.
                </p>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="test" className="space-y-6">
            {/* Test Integration */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5" />
                  Testar integração
                </CardTitle>
                <CardDescription>
                  Verifique se a integração está funcionando corretamente
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-4">
                  <div className="flex items-start gap-4 p-4 border rounded-lg">
                    <div className="h-10 w-10 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
                      <CheckCircle2 className="h-5 w-5 text-green-600 dark:text-green-400" />
                    </div>
                    <div>
                      <p className="font-medium">Webhook configurado</p>
                      <p className="text-sm text-muted-foreground">
                        O endpoint do webhook está ativo e pronto para receber emails
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-4 p-4 border rounded-lg">
                    <div className="h-10 w-10 rounded-full bg-yellow-100 dark:bg-yellow-900/30 flex items-center justify-center">
                      <AlertCircle className="h-5 w-5 text-yellow-600 dark:text-yellow-400" />
                    </div>
                    <div>
                      <p className="font-medium">Aguardando configuração DNS</p>
                      <p className="text-sm text-muted-foreground">
                        Configure os registros MX do seu domínio conforme as instruções
                      </p>
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Enviar email de teste</Label>
                  <p className="text-sm text-muted-foreground">
                    Após configurar o DNS e o SendGrid, envie um email para qualquer endereço 
                    do seu domínio para testar a integração.
                  </p>
                  <div className="flex items-center gap-2 mt-2">
                    <Input
                      placeholder="teste@recriarepossivel.com.br"
                      className="max-w-sm"
                    />
                    <Button variant="outline">
                      <Mail className="h-4 w-4 mr-2" />
                      Verificar
                    </Button>
                  </div>
                </div>

                <Alert>
                  <Info className="h-4 w-4" />
                  <AlertTitle>Dica</AlertTitle>
                  <AlertDescription>
                    Você pode verificar os logs de recebimento de emails no painel do SendGrid 
                    em <strong>Activity → Inbound Parse</strong>.
                  </AlertDescription>
                </Alert>
              </CardContent>
            </Card>

            {/* Recent Emails */}
            <Card>
              <CardHeader>
                <CardTitle>Últimos emails recebidos</CardTitle>
                <CardDescription>
                  Emails processados pelo webhook nas últimas 24 horas
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-center py-8 text-muted-foreground">
                  <Mail className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>Nenhum email recebido ainda</p>
                  <p className="text-sm mt-1">
                    Os emails aparecerão aqui após a configuração ser concluída
                  </p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
}
