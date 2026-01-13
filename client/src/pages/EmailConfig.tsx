import DashboardLayout from "@/components/DashboardLayout";
import { useAuth } from "@/_core/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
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
  Shield,
  AlertTriangle
} from "lucide-react";
import { toast } from "sonner";
import { useLocation } from "wouter";

export default function EmailConfig() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  
  // Redirect if not admin or diretor
  if (user && user.role !== 'admin' && user.role !== 'diretor') {
    setLocation('/');
    return null;
  }

  // Get the current domain for webhook URL
  const currentDomain = typeof window !== 'undefined' ? window.location.origin : '';
  const fullWebhookUrl = `${currentDomain}/api/webhook/inbound-email`;

  const copyToClipboard = (text: string, label?: string) => {
    navigator.clipboard.writeText(text);
    toast.success(label ? `${label} copiado!` : "Copiado para a área de transferência");
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Configurações de email</h1>
          <p className="text-muted-foreground text-sm mt-1">
            Configure a integração de recebimento de emails via Mailgun
          </p>
        </div>

        <Alert>
          <Mail className="h-4 w-4" />
          <AlertTitle>Como funciona</AlertTitle>
          <AlertDescription>
            Quando um email é enviado para o endereço de um influenciador (ex: propostas.influenciador@recriarepossivel.com.br), 
            o Mailgun redireciona automaticamente para esta plataforma, onde a IA classifica e organiza as propostas.
          </AlertDescription>
        </Alert>

        <Tabs defaultValue="mailgun" className="space-y-6">
          <TabsList>
            <TabsTrigger value="mailgun">Mailgun</TabsTrigger>
            <TabsTrigger value="dns">Configuração DNS</TabsTrigger>
            <TabsTrigger value="test">Testar integração</TabsTrigger>
          </TabsList>

          <TabsContent value="mailgun" className="space-y-6">
            {/* Step 1: Create Account */}
            <Card>
              <CardHeader>
                <div className="flex items-center gap-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-primary-foreground text-sm font-medium">
                    1
                  </div>
                  <div>
                    <CardTitle className="text-lg">Criar conta no Mailgun</CardTitle>
                    <CardDescription>Cadastre-se gratuitamente no Mailgun</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm text-muted-foreground">
                  O Mailgun oferece 5.000 emails gratuitos por mês nos primeiros 3 meses. 
                  Após isso, o plano Flex cobra apenas pelo uso.
                </p>
                <Button variant="outline" asChild>
                  <a href="https://signup.mailgun.com/new/signup" target="_blank" rel="noopener noreferrer">
                    <ExternalLink className="mr-2 h-4 w-4" />
                    Criar conta no Mailgun
                  </a>
                </Button>
              </CardContent>
            </Card>

            {/* Step 2: Add Domain */}
            <Card>
              <CardHeader>
                <div className="flex items-center gap-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-primary-foreground text-sm font-medium">
                    2
                  </div>
                  <div>
                    <CardTitle className="text-lg">Adicionar domínio</CardTitle>
                    <CardDescription>Configure seu domínio no Mailgun</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <ol className="list-decimal list-inside space-y-2 text-sm text-muted-foreground">
                  <li>No painel do Mailgun, vá em <strong>Sending → Domains</strong></li>
                  <li>Clique em <strong>Add New Domain</strong></li>
                  <li>Digite seu domínio: <code className="bg-muted px-1 py-0.5 rounded">recriarepossivel.com.br</code></li>
                  <li>Selecione a região (recomendado: US)</li>
                  <li>Clique em <strong>Add Domain</strong></li>
                </ol>
                
                <Alert variant="default" className="bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800">
                  <AlertTriangle className="h-4 w-4 text-amber-600" />
                  <AlertDescription className="text-amber-800 dark:text-amber-200">
                    <strong>Importante:</strong> Para receber emails sem interferir com emails existentes, você pode usar um subdomínio como 
                    <code className="bg-amber-100 dark:bg-amber-900 px-1 py-0.5 rounded mx-1">mg.recriarepossivel.com.br</code>
                  </AlertDescription>
                </Alert>
              </CardContent>
            </Card>

            {/* Step 3: Configure Inbound Routes */}
            <Card>
              <CardHeader>
                <div className="flex items-center gap-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-primary-foreground text-sm font-medium">
                    3
                  </div>
                  <div>
                    <CardTitle className="text-lg">Configurar Inbound Routes</CardTitle>
                    <CardDescription>Redirecione emails recebidos para esta plataforma</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <ol className="list-decimal list-inside space-y-2 text-sm text-muted-foreground">
                  <li>No painel do Mailgun, vá em <strong>Receiving → Create Route</strong></li>
                  <li>Em <strong>Expression Type</strong>, selecione <strong>Match Recipient</strong></li>
                  <li>Em <strong>Recipient</strong>, digite: <code className="bg-muted px-1 py-0.5 rounded">.*@recriarepossivel.com.br</code></li>
                  <li>Em <strong>Actions</strong>, marque <strong>Forward</strong> e cole a URL do webhook abaixo</li>
                  <li>Clique em <strong>Create Route</strong></li>
                </ol>

                <Separator />

                <div className="space-y-2">
                  <Label className="text-sm font-medium">URL do Webhook</Label>
                  <div className="flex gap-2">
                    <Input
                      value={fullWebhookUrl}
                      readOnly
                      className="font-mono text-sm"
                    />
                    <Button 
                      variant="outline" 
                      size="icon"
                      onClick={() => copyToClipboard(fullWebhookUrl, 'URL do webhook')}
                    >
                      <Copy className="h-4 w-4" />
                    </Button>
                  </div>
                </div>

                <Alert variant="default" className="bg-green-50 dark:bg-green-950/30 border-green-200 dark:border-green-800">
                  <Shield className="h-4 w-4 text-green-600" />
                  <AlertDescription className="text-green-800 dark:text-green-200">
                    <strong>Dica:</strong> Para maior segurança, você pode configurar a verificação de assinatura do Mailgun. 
                    Os campos <code>timestamp</code>, <code>token</code> e <code>signature</code> são enviados em cada requisição.
                  </AlertDescription>
                </Alert>
              </CardContent>
            </Card>

            {/* Documentation Link */}
            <Card>
              <CardContent className="pt-6">
                <Button variant="outline" asChild>
                  <a 
                    href="https://documentation.mailgun.com/en/latest/user_manual.html#receiving-forwarding-and-storing-messages" 
                    target="_blank" 
                    rel="noopener noreferrer"
                  >
                    <ExternalLink className="h-4 w-4 mr-2" />
                    Ver documentação completa do Mailgun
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
                  <div className="rounded-lg border p-4 space-y-3">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline">MX</Badge>
                      <span className="text-sm font-medium">Registros MX (para receber emails)</span>
                    </div>
                    <div className="bg-muted rounded p-3 font-mono text-xs space-y-1">
                      <div className="flex justify-between items-center">
                        <div>
                          <p><strong>Tipo:</strong> MX</p>
                          <p><strong>Nome:</strong> @ (ou seu subdomínio, ex: mg)</p>
                          <p><strong>Valor:</strong> mxa.mailgun.org</p>
                          <p><strong>Prioridade:</strong> 10</p>
                        </div>
                        <Button variant="ghost" size="sm" onClick={() => copyToClipboard("mxa.mailgun.org")}>
                          <Copy className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                    <div className="bg-muted rounded p-3 font-mono text-xs space-y-1">
                      <div className="flex justify-between items-center">
                        <div>
                          <p><strong>Tipo:</strong> MX</p>
                          <p><strong>Nome:</strong> @ (ou seu subdomínio, ex: mg)</p>
                          <p><strong>Valor:</strong> mxb.mailgun.org</p>
                          <p><strong>Prioridade:</strong> 10</p>
                        </div>
                        <Button variant="ghost" size="sm" onClick={() => copyToClipboard("mxb.mailgun.org")}>
                          <Copy className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-lg border p-4 space-y-3">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline">TXT</Badge>
                      <span className="text-sm font-medium">Registros TXT (SPF e verificação)</span>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      O Mailgun fornecerá os valores exatos no painel após adicionar o domínio. Copie-os de lá.
                    </p>
                  </div>
                </div>

                <Alert variant="default">
                  <Info className="h-4 w-4" />
                  <AlertTitle>Propagação DNS</AlertTitle>
                  <AlertDescription>
                    As alterações de DNS podem levar até 48 horas para propagar completamente, 
                    mas geralmente ficam ativas em algumas horas. O Mailgun verificará automaticamente.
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
                    <code className="text-sm">joao@mg.recriarepossivel.com.br</code>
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
                        O endpoint do webhook está ativo e pronto para receber emails do Mailgun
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

                <Separator />

                <div className="space-y-4">
                  <h4 className="font-medium">Como testar</h4>
                  <ol className="list-decimal list-inside space-y-2 text-sm text-muted-foreground">
                    <li>Cadastre um influenciador na plataforma com um email de recebimento (ex: teste@recriarepossivel.com.br)</li>
                    <li>Envie um email de teste para esse endereço</li>
                    <li>Aguarde alguns segundos e verifique se a proposta aparece no painel Kanban</li>
                  </ol>

                  <div className="flex items-center gap-2 p-4 rounded-lg bg-muted">
                    <CheckCircle2 className="h-5 w-5 text-green-600 shrink-0" />
                    <span className="text-sm">
                      Quando configurado corretamente, os emails serão processados automaticamente pela IA e aparecerão como cards no Kanban.
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Troubleshooting */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Solução de problemas</CardTitle>
                <CardDescription>Problemas comuns e como resolvê-los</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <h4 className="font-medium text-sm">Emails não estão chegando</h4>
                    <ul className="list-disc list-inside text-sm text-muted-foreground space-y-1">
                      <li>Verifique se os registros MX estão configurados corretamente</li>
                      <li>Aguarde a propagação DNS (pode levar até 48h)</li>
                      <li>Confira se o domínio está verificado no Mailgun</li>
                      <li>Verifique os logs em <strong>Logs</strong> no painel do Mailgun</li>
                    </ul>
                  </div>

                  <Separator />

                  <div className="space-y-2">
                    <h4 className="font-medium text-sm">Emails chegam mas não aparecem na plataforma</h4>
                    <ul className="list-disc list-inside text-sm text-muted-foreground space-y-1">
                      <li>Verifique se a rota (Route) está configurada corretamente</li>
                      <li>Confirme se a URL do webhook está acessível publicamente</li>
                      <li>Verifique se o influenciador está cadastrado com o email correto</li>
                      <li>Confira os logs de erro no Mailgun</li>
                    </ul>
                  </div>

                  <Separator />

                  <div className="space-y-2">
                    <h4 className="font-medium text-sm">Precisa de ajuda?</h4>
                    <p className="text-sm text-muted-foreground">
                      Consulte a documentação oficial do Mailgun para mais detalhes sobre Inbound Routes.
                    </p>
                    <Button variant="outline" size="sm" asChild>
                      <a href="https://documentation.mailgun.com/en/latest/user_manual.html#receiving-forwarding-and-storing-messages" target="_blank" rel="noopener noreferrer">
                        <ExternalLink className="mr-2 h-4 w-4" />
                        Documentação do Mailgun
                      </a>
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
}
