# Farol Propostas - TODO

## Banco de dados
- [x] Tabela de usuários com roles (admin, diretor, colaborador)
- [x] Tabela de influenciadores com atribuição de responsáveis
- [x] Tabela de propostas com status Kanban
- [x] Tabela de templates de resposta
- [x] Tabela de interações/histórico
- [x] Tabela de configurações de email

## Backend API
- [x] CRUD de usuários com controle de permissões
- [x] CRUD de influenciadores
- [x] CRUD de propostas
- [x] CRUD de templates de resposta
- [x] API de interações/histórico
- [x] Filtros por colaborador responsável
- [x] Visão global para diretor

## Webhook e IA
- [x] Endpoint para receber emails via SendGrid webhook
- [x] Processamento e parsing de emails
- [x] Integração com IA para classificação de propostas
- [x] Arquivamento automático de spam

## Frontend - Painel Kanban
- [x] Layout com sidebar (DashboardLayout)
- [x] Painel Kanban com colunas de status
- [x] Cards de propostas com informações resumidas
- [x] Filtros por influenciador e status
- [x] Modal de detalhes da proposta

## Frontend - Gestão
- [x] Página de listagem de influenciadores
- [x] Página de cadastro/edição de influenciador
- [x] Página de templates de resposta
- [x] Página de configurações de usuários
- [x] Dashboard do diretor com métricas

## Frontend - Propostas
- [x] Visualização detalhada de proposta
- [x] Histórico de interações
- [x] Envio de respostas com templates
- [x] Alteração de status

## Configurações
- [x] Página de gestão de permissões
- [x] Configuração de emails por influenciador
- [x] Gerenciamento de templates

## Testes
- [x] Testes unitários das APIs principais


## Atualizações de Design
- [x] Adicionar logo oficial do Grupo Farol
- [x] Atualizar paleta de cores baseada no site grupofarol.com
- [x] Implementar alternância entre tema claro e escuro

## Ajustes de Logo
- [x] Remover título "Propostas" ao lado da logo
- [x] Criar versão da logo com texto preto para tema claro
- [x] Alternar entre logos conforme o tema ativo

## Migração para Mailgun
- [x] Atualizar webhook backend para formato Mailgun
- [x] Atualizar página de configurações com instruções do Mailgun

## Debug - Emails não chegando
- [x] Verificar configuração do Mailgun (DNS, Routes)
- [x] Verificar logs do servidor para erros no webhook
- [x] Testar recebimento de emails

## Correção - Vincular email ao influenciador
- [x] Adicionar campo de email de recebimento no cadastro de influenciadores
- [x] Criar configuração de email automaticamente ao cadastrar influenciador
- [x] Testar fluxo completo de recebimento

## Melhorias no Card de Proposta
- [x] Ajustar exibição do remetente (remover null)
- [x] Ocultar valor e tipo quando forem null
- [x] Implementar função de resposta ao email pelo card
- [x] Criar histórico de mensagens em formato timeline (data/hora + remetente + mensagem)

## Bug Fixes
- [x] Corrigir erro de acessibilidade: DialogContent requer DialogTitle
- [x] Corrigir erro de acessibilidade DialogTitle em outros componentes

## Melhorias no Kanban e Card
- [x] Remover exibição de valores null no card
- [x] Alterar texto "Adicionar nota interna" para "Adicionar nota"
- [x] Implementar drag-and-drop para mover cards entre colunas
- [x] Adicionar status "Aguardando resposta" (automático ao enviar email)
- [x] Adicionar status "Nova resposta" (automático ao receber resposta)
- [x] Atualizar lógica de mudança de status automática

## Integração Mailgun - Envio de Emails
- [x] Instalar pacote mailgun.js e form-data
- [x] Criar módulo de serviço do Mailgun (server/mailgun.ts)
- [x] Integrar envio real de emails no endpoint sendReply
- [x] Adicionar testes unitários para validação do Mailgun
- [x] Testar envio de email com sucesso

## Bug Fix - Status não reconhecidos
- [x] Atualizar validação Zod no router para incluir os novos status (aguardando_resposta, nova_resposta)
- [x] Corrigir erro de query com id null (provavelmente no getById de proposta)

## Nova Categoria de Classificação
- [x] Adicionar categoria "teste" às opções de classificação de propostas

## Melhorias visuais e edição manual
- [x] Restaurar efeito circular visual em volta da categoria
- [x] Permitir edição manual da marca quando não identificada automaticamente

## Melhorias no histórico de emails
- [x] Incluir email original na thread ao responder (In-Reply-To e References headers)
- [x] Ordenar mensagens do histórico com as mais recentes no topo
- [x] Filtrar assinaturas de email antes de salvar no histórico (remover conteúdo após Atenciosamente, Att, Best regards, etc.)

## Bugs reportados
- [x] Templates não substituem variáveis ({{nome_marca}}, {{nome_influenciador}}, etc.)
- [x] Threading de email não está funcionando (emails chegam separados) - Corrigido: agora salva Message-ID dos emails recebidos
- [x] Corrigir erro ao criar influenciador (email duplicado - adicionada validação e mensagem clara)

## Melhoria UX - Validação de formulário
- [x] Implementar validação visual nos campos do formulário de influenciador
- [x] Campos com erro devem ficar vermelhos com animação de tremida
- [x] Mostrar mensagem de erro específica abaixo do campo
- [x] Remover uso de toast para erros de validação

## Sistema de Threading e Separação de Não-Propostas
- [x] Atualizar lógica de threading: usar Message-ID/References para identificar conversas
- [x] Criar nova classificação para não-propostas (fa, spam, outros)
- [x] Criar página "Outros Emails" para emails não classificados como proposta
- [x] Exibir: remetente, influenciador, resumo IA, motivo da classificação
- [x] Adicionar botão para reclassificar como proposta
- [x] Atualizar classificação de IA para identificar fãs e spam

## Melhoria no resumo de IA
- [x] Atualizar prompt da IA para gerar resumo mesmo para emails que não são propostas (ex: "fã acalorado", "solicitação pessoal")

## Exclusão de emails em Outros Emails
- [x] Adicionar endpoint para excluir email permanentemente
- [x] Adicionar botão de excluir no frontend
- [x] Implementar exclusão automática de emails com mais de 60 dias
- [x] Exibir aviso informando que emails serão excluídos após 60 dias

## Cron job e badge de contador
- [x] Configurar cron job para limpeza automática de emails antigos (execução diária)
- [x] Adicionar endpoint para contar emails em Outros Emails
- [x] Adicionar badge com contador no menu Outros Emails no DashboardLayout

## Melhoria UX - Modal de confirmação
- [x] Substituir confirm() nativo por modal de confirmação próprio do site na página Outros Emails

## Melhorias UX - Exclusões e Lixeira
- [x] Aplicar AlertDialog em exclusões de influenciadores (não há exclusão de influenciadores no sistema)
- [x] Aplicar AlertDialog em exclusões de templates (já implementado)
- [x] Implementar toast com opção de desfazer após exclusões
- [x] Criar página de lixeira para emails excluídos
- [x] Permitir restaurar emails da lixeira

## Notificações em tempo real
- [x] Criar endpoint para contar novas propostas (status "nova")
- [x] Implementar sistema de polling para verificar novas propostas
- [x] Solicitar permissão de browser notifications ao usuário
- [x] Enviar notificação quando houver nova proposta
- [x] Adicionar badge dinâmico no título da página (ex: "(3) Farol Propostas")
- [x] Atualizar badge quando propostas forem visualizadas

## ID numérico para propostas
- [x] Adicionar campo proposalNumber ao schema (número sequencial único)
- [x] Atualizar lógica de criação para gerar número sequencial automaticamente
- [x] Exibir número da proposta nos cards do Kanban (ex: #001)
- [x] Exibir número da proposta no modal de detalhes
- [ ] Permitir busca por número da proposta (futuro)

## Busca e cópia de número de proposta
- [x] Adicionar campo de busca por número no header do Kanban
- [x] Filtrar propostas pelo número digitado
- [x] Adicionar botão de copiar número no card do Kanban
- [x] Adicionar botão de copiar número no modal de detalhes
- [x] Exibir toast de confirmação ao copiar


## Sistema de anexos
- [x] Criar tabela de anexos no banco de dados (attachments)
- [x] Processar e salvar anexos recebidos via webhook de email
- [x] Exibir indicador de anexos no card do Kanban
- [x] Exibir lista de anexos no modal de detalhes da proposta
- [x] Permitir download de anexos recebidos
- [x] Implementar upload de anexos ao responder email
- [x] Enviar anexos junto com a resposta via Mailgun

## Melhorias de anexos
- [x] Integrar envio de anexos via API do Mailgun
- [x] Implementar pré-visualização de imagens no modal de detalhes

## Lightbox e compressão de imagens
- [x] Criar componente Lightbox para visualização ampliada de imagens
- [x] Integrar lightbox na seção de anexos do modal
- [x] Implementar compressão de imagens antes do upload (reduzir tamanho)
- [x] Manter qualidade aceitável após compressão

## Drag & drop de anexos
- [x] Implementar zona de drag & drop na área de resposta
- [x] Feedback visual ao arrastar arquivos sobre a área
- [x] Validar tipos e tamanhos de arquivos no drop

## Ajustes de UI
- [x] Centralizar logo na barra lateral esquerda
- [x] Adicionar efeito de hover com zoom na logo
- [x] Adicionar efeito de hover com zoom nos cards das propostas

## Correção de thread de email
- [x] Adicionar headers In-Reply-To e References no envio de resposta
- [x] Usar assunto original com prefixo "Re:" automaticamente
- [x] Remover campo de assunto personalizado na resposta
- [x] Garantir que Message-ID original seja salvo e usado

## Feedback visual no refresh
- [x] Adicionar skeleton loading ao clicar no botão de refresh
- [x] Mostrar animação de carregamento nos cards durante atualização

## Envio de email com delay (15 segundos)
- [x] Criar tabela email_queue para fila de emails pendentes
- [x] Criar endpoint para agendar envio de email
- [x] Criar endpoint para cancelar email agendado
- [x] Implementar UI de countdown com barra de progresso
- [x] Adicionar botão de cancelar durante o countdown
- [x] Criar job para processar fila e enviar emails após delay

## Debug - Emails não chegando (13/01/2026)
- [x] Verificar logs do servidor para erros no webhook
- [x] Verificar configuração do influenciador influteste
- [x] Verificar rota do Mailgun para o domínio - PROBLEMA ENCONTRADO: URL antiga
- [x] Atualizar rota do Mailgun para nova URL do servidor

## Bug - Duplicação de mensagens no histórico
- [x] Investigar mensagens duplicadas na proposta #000004
- [x] Identificar causa da duplicação - processador de fila executando duas vezes
- [x] Corrigir o problema - adicionado status 'processing' e função claimEmailForProcessing
- [x] Limpar dados duplicados da proposta #000004

## Bug - Respostas de email criando nova proposta em vez de vincular à existente
- [x] Investigar lógica de threading no webhook
- [x] Verificar headers In-Reply-To e References - PROBLEMA: não estavam sendo passados do Mailgun
- [x] Corrigir detecção de respostas - adicionado 3 estratégias de busca:
  - 1. In-Reply-To header
  - 2. References header (todos os IDs)
  - 3. Fallback por subject "Re:" + mesmo remetente

## Melhorias na tela de histórico de emails
- [x] Adicionar botão "Ver anexos" ao lado de emails com anexos (abre modal específico)
- [x] Remover truncamento do conteúdo para mostrar texto completo
- [x] Corrigir ordenação por horário (mais recente no topo)

## Melhorias de UX no Kanban
- [x] Implementar polling automático para atualizar o Kanban quando chegar nova resposta (a cada 10 segundos)
- [x] Aplicar efeito de animação (pulsação) em todos os badges de status

## Reorganização do sistema de status do Kanban
- [x] Reduzir colunas do Kanban para: Nova, Em análise, Aguardando resposta, Nova resposta, Fechada, Recusada
- [x] Remover status "Arquivada" e "Proposta enviada" do Kanban
- [x] Criar campo de sub-status "em_negociacao" no banco de dados
- [x] Aplicar sub-status automaticamente quando proposta sair de "Nova"
- [x] Mostrar badge de sub-status no card do Kanban

## Cores individuais no menu lateral
- [x] Identificar cores das bolinhas da logo (rosa, amarelo, verde, azul, roxo)
- [x] Atribuir cor única para cada opção do menu
- [x] Aplicar cor no hover e estado selecionado

## Sistema de autenticação local
- [x] Adicionar campos passwordHash e mustChangePassword na tabela users
- [x] Remover dependência do OAuth Manus
- [x] Criar endpoint de login local (email/senha)
- [x] Criar endpoint de troca de senha
- [x] Atualizar cadastro de usuários para definir senha temporária
- [x] Criar tela de login local no frontend
- [x] Implementar fluxo de troca de senha obrigatória no primeiro acesso
- [x] Adicionar campos comercialResponsavel e agenteResponsavel no influenciador
- [x] Atualizar formulário de influenciador com seletores de responsáveis

## Renomeação para Navix
- [x] Atualizar título da plataforma de "Farol Propostas" para "Navix"
- [x] Atualizar tela de login com logo do Grupo Farol animada
- [x] Mudar fundo da tela de login para preto
- [x] Criar usuário admin julio.vettori@grupofarol.com


## Tags de redes sociais na tela de influenciadores
- [x] Exibir as 3 tags de redes sociais (Instagram, YouTube e TikTok) quando disponíveis
- [x] Adicionar cores específicas para cada rede social (Instagram gradiente rosa/roxo, YouTube vermelho, TikTok preto/rosa)
- [x] Tornar as tags clicáveis com links para os perfis dos influenciadores


## Melhorias na tela de influenciadores
- [x] Exibir email de propostas (inboundEmail) abaixo do nome do influenciador em vez do email pessoal
- [x] Adicionar campo isActive no banco de dados para status ativo/suspenso
- [x] Criar tag colorida para status (verde para ativo, cinza para suspenso)
- [x] Adicionar botão de exclusão de influenciador com modal de confirmação
- [x] Criar endpoint de exclusão de influenciador no backend
- [x] Adicionar botão de toggle status (ativar/suspender) influenciador


## Reestruturação do card de proposta
- [x] Vincular aba "Detalhes" a cada email no histórico (ver detalhes específicos de cada email)
- [x] Adicionar possibilidade de notas por email individual
- [x] Criar aba "Visão geral" com dados gerais da proposta
- [x] Manter seção de remetente (email e marca)
- [x] Implementar resumo de IA evolutivo que atualiza conforme novas interações
- [x] Manter anexos gerais na visão geral
- [x] Remover conteúdo do email da aba principal (já está no histórico)
- [x] Implementar sistema de notas com menção de colaboradores (@usuario)


## Correção de fluxo de login
- [x] Redirecionar automaticamente para a home após login bem-sucedido
- [x] Remover toast de "Login realizado" após login


## Ajustes no formulário de criação de influenciador
- [x] Renomear campo "Email" para "Email pessoal"
- [x] Adicionar campo "Margens Farol" com opções: 80/20 Flat, 70/30 Flat, 80/20 Passivo + 70/30 Ativo, Outra (com campo texto)
- [x] Transformar campo "Categoria" em select com opções: Criatividade/Humor/Outros, Esporte/Games, Gastronomia, Moda/Beleza/Luxo/LifeStyle, Páginas/Comunidades, International


## Melhorias no formulário de influenciador
- [x] Ajustar placeholder do email de propostas para @i.grupofarol.com
- [x] Separar seguidores por rede social (Instagram, TikTok, YouTube) em vez de campo único
- [x] Remover setas (spinners) dos campos numéricos
- [x] Permitir limpar o 0 dos campos numéricos para digitar novo valor
- [x] Não permitir números negativos nos campos de seguidores
- [x] Ajustar tamanho do modal para não ficar muito grande
- [x] Adicionar efeito de desfoque no fundo quando modal estiver aberto


## Reorganização dos campos de redes sociais
- [x] Colocar campo de seguidores ao lado do campo do @ de cada rede social (Instagram + Seguidores Instagram, TikTok + Seguidores TikTok, YouTube + Inscritos YouTube)


## Reorganização do layout do formulário de influenciador
- [x] Mover campo de observações para o final do formulário
- [x] Colocar Categoria e Margens Farol lado a lado
- [x] Colocar Comercial Responsável e Agente Responsável lado a lado


## Animação de gradiente nos botões de destaque
- [x] Criar animação de gradiente suave nos botões principais alternando entre #E03258, #F37958, #94C0B2 e #18B3C6


## Reordenação dos campos de redes sociais
- [x] Alterar ordem: Instagram primeiro, TikTok segundo, YouTube terceiro


## Ajuste no campo de email de propostas
- [x] Adicionar domínio @i.grupofarol.com fixo no campo de email de propostas
- [x] Colaborador deve digitar apenas o início do endereço (sem @)
- [x] Proibir inclusão de @ no campo por parte do colaborador
- [x] Deixar claro visualmente que o domínio será adicionado automaticamente


## Melhorias na listagem de influenciadores
- [x] Exibir Margens Farol na tabela (coluna ou badge)
- [x] Adicionar filtro por categoria (dropdown)
- [x] Validação de email de propostas único (verificar duplicatas)


## Melhorias no card de influenciador na tabela
- [x] Adicionar tags coloridas de seguidores por rede social (Instagram rosa, YouTube vermelho, TikTok preto)
- [x] Exibir comercial responsável e agente responsável no card
- [x] Corrigir vinculação de comercial/agente responsável (não está funcionando)

## Melhorias no card de proposta - Resposta no histórico
- [x] Mover campo de resposta para dentro do histórico de mensagens (parte inferior)
- [x] Adicionar botão de scroll rápido para ir direto ao campo de resposta
- [x] Adicionar opção para escolher remetente: colaborador logado ou influenciador
- [x] Implementar toast de 15 segundos com botões "Cancelar envio" e "Enviar agora"


## Bug - Validação do campo de email de propostas
- [x] Corrigir validação para aceitar apenas o nome do email (sem @) já que o domínio é adicionado automaticamente


## Ajustes no formulário de influenciador
- [x] Diminuir tamanho do campo de email de propostas (está muito grande visualmente)
- [x] Corrigir preenchimento de comercial/agente responsável ao editar (não vem selecionado)

## Correção visual do campo de email de propostas
- [x] Ajustar largura do campo de email de propostas para que o domínio @i.grupofarol.com não vaze para fora da caixa

## Remoção de botão desnecessário
- [x] Remover botão "Atribuir colaborador" do card de influenciadores

## Responsividade Mobile
- [x] Ajustar sidebar/menu para mobile (menu hambúrguer) - já existia
- [x] Ajustar página de Influenciadores para mobile (tabela responsiva, header, formulários)
- [x] Ajustar página de Propostas/Kanban para mobile (filtros, colunas)
- [x] Ajustar modais e formulários para mobile (grids responsivos)
- [x] Ajustar página de Templates para mobile (grid responsivo)
- [x] Ajustar página de Usuários para mobile (tabela responsiva)
- [x] Ajustar página de Lixeira para mobile (grid responsivo)
- [x] Ajustar página de Outros Emails para mobile (filtros responsivos)

## Ajuste de UI - Botão de tema
- [x] Mover botão de alternar tema para dentro do menu dropdown do usuário

## Ajuste de UI - Ordem das redes sociais
- [x] Reordenar redes sociais no card do influenciador: Instagram, TikTok, YouTube
- [x] Ajustar ordem dos seguidores para seguir a mesma sequência

## Migração para Deploy Externo (Railway + TiDB + S3 + OpenAI + NextAuth + Mailgun)
- [x] Analisar dependências atuais do Manus no código
- [x] Criar adaptador para LLM (OpenAI GPT-4o-mini) - server/_external/openai-llm.ts
- [x] Criar adaptador para Storage (Amazon S3 externo) - server/_external/aws-s3-storage.ts
- [x] Criar adaptador para Autenticação (Local Auth) - server/_external/local-auth.ts
- [x] Criar documentação para Email (Mailgun) - server/_external/mailgun-config.ts
- [x] Criar guia de configuração e deploy (DEPLOY_GUIDE.md)

## Exportação para GitHub e Deploy Externo
- [ ] Gerar JWT_SECRET seguro
- [ ] Criar arquivo ENV_VARS.md com todas as variáveis para Railway
- [ ] Exportar projeto para GitHub (juliovettori-grupofarol/grupofarol-navix)
- [ ] Documentar próximos passos para o usuário
