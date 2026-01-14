import { useState } from "react";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import { Eye, EyeOff, LogIn, KeyRound } from "lucide-react";

export default function Login() {
  const [, setLocation] = useLocation();

  const utils = trpc.useUtils();

  // Estados do formulário
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  // Estados para troca de senha no primeiro acesso
  const [mustChangePassword, setMustChangePassword] = useState(false);
  const [temporaryPassword, setTemporaryPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);

  // Mutations
  const loginMutation = trpc.auth.login.useMutation({
    onSuccess: (data) => {
      if (data.user.mustChangePassword) {
        // Usuário precisa trocar a senha
        setMustChangePassword(true);
        setTemporaryPassword(password);
        toast.info("Primeiro acesso", {
          description: "Por favor, crie uma nova senha para continuar.",
        });
      } else {
        // Login bem sucedido
        utils.auth.me.invalidate();
        toast.success("Login realizado", {
          description: `Bem-vindo, ${data.user.name}!`,
        });
        setLocation("/");
      }
    },
    onError: (error) => {
      toast.error("Erro no login", {
        description: error.message,
      });
    },
  });

  const changePasswordMutation = trpc.auth.changePasswordFirstAccess.useMutation({
    onSuccess: () => {
      utils.auth.me.invalidate();
      toast.success("Senha alterada", {
        description: "Sua nova senha foi configurada com sucesso!",
      });
      setLocation("/");
    },
    onError: (error) => {
      toast.error("Erro ao alterar senha", {
        description: error.message,
      });
    },
  });

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    loginMutation.mutate({ email, password });
  };

  const handleChangePassword = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (newPassword !== confirmPassword) {
      toast.error("As senhas não coincidem.");
      return;
    }

    if (newPassword.length < 6) {
      toast.error("A nova senha deve ter pelo menos 6 caracteres.");
      return;
    }

    changePasswordMutation.mutate({
      email,
      temporaryPassword,
      newPassword,
    });
  };

  // Tela de troca de senha no primeiro acesso
  if (mustChangePassword) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-black p-4">
        <Card className="w-full max-w-md bg-zinc-900 border-zinc-800">
          <CardHeader className="text-center">
            {/* Logo animada */}
            <div className="mx-auto mb-6">
              <img 
                src="/logo.svg" 
                alt="Grupo Farol" 
                className="h-20 w-auto mx-auto animate-pulse hover:scale-110 transition-transform duration-300"
              />
            </div>
            <div className="mx-auto mb-4 w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center">
              <KeyRound className="w-8 h-8 text-primary" />
            </div>
            <CardTitle className="text-2xl text-white">Criar nova senha</CardTitle>
            <CardDescription className="text-zinc-400">
              Este é seu primeiro acesso. Por favor, crie uma nova senha para continuar.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleChangePassword} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="newPassword" className="text-zinc-300">Nova senha</Label>
                <div className="relative">
                  <Input
                    id="newPassword"
                    type={showNewPassword ? "text" : "password"}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Digite sua nova senha"
                    required
                    minLength={6}
                    className="bg-zinc-800 border-zinc-700 text-white placeholder:text-zinc-500"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="absolute right-0 top-0 h-full px-3 hover:bg-transparent text-zinc-400"
                    onClick={() => setShowNewPassword(!showNewPassword)}
                  >
                    {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </Button>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="confirmPassword" className="text-zinc-300">Confirmar nova senha</Label>
                <Input
                  id="confirmPassword"
                  type={showNewPassword ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirme sua nova senha"
                  required
                  minLength={6}
                  className="bg-zinc-800 border-zinc-700 text-white placeholder:text-zinc-500"
                />
              </div>

              <p className="text-xs text-zinc-500">
                A senha deve ter pelo menos 6 caracteres.
              </p>

              <Button
                type="submit"
                className="w-full bg-primary hover:bg-primary/90"
                disabled={changePasswordMutation.isPending}
              >
                {changePasswordMutation.isPending ? "Salvando..." : "Salvar nova senha"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Tela de login
  return (
    <div className="min-h-screen flex items-center justify-center bg-black p-4">
      {/* Efeito de brilho sutil no fundo */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-primary/5 rounded-full blur-3xl" />
      </div>
      
      <Card className="w-full max-w-md bg-zinc-900 border-zinc-800 relative z-10">
        <CardHeader className="text-center">
          {/* Logo animada do Grupo Farol */}
          <div className="mx-auto mb-6 relative group">
            <div className="absolute inset-0 bg-primary/20 rounded-full blur-xl opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
            <img 
              src="/logo.svg" 
              alt="Grupo Farol" 
              className="h-24 w-auto mx-auto relative z-10 animate-[pulse_3s_ease-in-out_infinite] hover:animate-none hover:scale-110 transition-transform duration-300 cursor-pointer"
              onError={(e) => {
                e.currentTarget.style.display = 'none';
              }}
            />
          </div>
          <CardTitle className="text-3xl font-bold text-white tracking-tight">Navix</CardTitle>
          <CardDescription className="text-zinc-400">
            Entre com suas credenciais para acessar o sistema
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email" className="text-zinc-300">Email</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="seu@email.com"
                required
                autoComplete="email"
                className="bg-zinc-800 border-zinc-700 text-white placeholder:text-zinc-500 focus:border-primary"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="password" className="text-zinc-300">Senha</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Digite sua senha"
                  required
                  autoComplete="current-password"
                  className="bg-zinc-800 border-zinc-700 text-white placeholder:text-zinc-500 focus:border-primary"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="absolute right-0 top-0 h-full px-3 hover:bg-transparent text-zinc-400"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </Button>
              </div>
            </div>

            <Button
              type="submit"
              className="w-full bg-primary hover:bg-primary/90 text-white font-medium"
              disabled={loginMutation.isPending}
            >
              {loginMutation.isPending ? (
                "Entrando..."
              ) : (
                <>
                  <LogIn className="w-4 h-4 mr-2" />
                  Entrar
                </>
              )}
            </Button>
          </form>
          
          {/* Rodapé com referência ao Grupo Farol */}
          <div className="mt-6 pt-4 border-t border-zinc-800 text-center">
            <p className="text-xs text-zinc-500">
              Powered by <span className="text-zinc-400 font-medium">Grupo Farol</span>
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
