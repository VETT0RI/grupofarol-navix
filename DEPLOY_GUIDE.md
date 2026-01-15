# Guia de Deploy Externo - Farol Propostas

Este guia detalha como fazer deploy do projeto Farol Propostas fora do ambiente Manus, utilizando Railway, TiDB, Amazon S3, OpenAI e Mailgun.

## Sumário

1. [Visão Geral da Arquitetura](#visão-geral-da-arquitetura)
2. [Pré-requisitos](#pré-requisitos)
3. [Configuração do Banco de Dados (TiDB)](#configuração-do-banco-de-dados-tidb)
4. [Configuração do Storage (Amazon S3)](#configuração-do-storage-amazon-s3)
5. [Configuração da IA (OpenAI)](#configuração-da-ia-openai)
6. [Configuração de Email (Mailgun)](#configuração-de-email-mailgun)
7. [Alterações no Código](#alterações-no-código)
8. [Deploy no Railway](#deploy-no-railway)
9. [Variáveis de Ambiente](#variáveis-de-ambiente)
10. [Custos Estimados](#custos-estimados)
11. [Troubleshooting](#troubleshooting)

---

## Visão Geral da Arquitetura

O projeto Farol Propostas utiliza a seguinte stack para deploy externo:

| Componente | Serviço | Função |
|------------|---------|--------|
| Hosting | Railway | Servidor Node.js + Build do frontend |
| Banco de Dados | TiDB Cloud | MySQL compatível, serverless |
| Storage | Amazon S3 | Armazenamento de arquivos e anexos |
| LLM | OpenAI | Resumo e análise de propostas |
| Email | Mailgun | Envio de notificações e propostas |

---

## Pré-requisitos

Antes de iniciar, você precisará criar contas nos seguintes serviços:

1. **Railway** - https://railway.app (deploy e hosting)
2. **TiDB Cloud** - https://tidbcloud.com (banco de dados)
3. **AWS** - https://aws.amazon.com (S3 storage)
4. **OpenAI** - https://platform.openai.com (API de IA)
5. **Mailgun** - https://www.mailgun.com (envio de emails)

---

## Configuração do Banco de Dados (TiDB)

### Passo 1: Criar Cluster no TiDB Cloud

1. Acesse https://tidbcloud.com e crie uma conta
2. Clique em "Create Cluster"
3. Selecione "Serverless" (gratuito para começar)
4. Escolha a região mais próxima (ex: us-east-1)
5. Defina o nome do cluster: `farol-propostas`

### Passo 2: Obter String de Conexão

1. No dashboard do cluster, clique em "Connect"
2. Selecione "General" como método de conexão
3. Copie a string de conexão no formato:

```
mysql://[usuario]:[senha]@gateway01.us-east-1.prod.aws.tidbcloud.com:4000/farol_propostas?ssl={"rejectUnauthorized":true}
```

### Passo 3: Criar o Banco de Dados

Execute no console SQL do TiDB:

```sql
CREATE DATABASE IF NOT EXISTS farol_propostas;
```

A estrutura das tabelas será criada automaticamente pelo Drizzle ORM na primeira execução.

---

## Configuração do Storage (Amazon S3)

### Passo 1: Criar Bucket S3

1. Acesse o Console AWS: https://console.aws.amazon.com/s3
2. Clique em "Create bucket"
3. Configure:
   - Nome: `farol-propostas-storage` (deve ser único globalmente)
   - Região: `us-east-1` (ou a mais próxima)
   - Desmarque "Block all public access" se quiser URLs públicas
4. Clique em "Create bucket"

### Passo 2: Configurar Política do Bucket (Opcional - para acesso público)

Se quiser que os arquivos sejam acessíveis publicamente, adicione esta política:

```json
{
    "Version": "2012-10-17",
    "Statement": [
        {
            "Sid": "PublicReadGetObject",
            "Effect": "Allow",
            "Principal": "*",
            "Action": "s3:GetObject",
            "Resource": "arn:aws:s3:::farol-propostas-storage/*"
        }
    ]
}
```

### Passo 3: Criar Usuário IAM

1. Acesse IAM: https://console.aws.amazon.com/iam
2. Vá em "Users" > "Add users"
3. Nome: `farol-propostas-s3`
4. Selecione "Access key - Programmatic access"
5. Anexe a política `AmazonS3FullAccess` (ou crie uma mais restritiva)
6. Salve o Access Key ID e Secret Access Key

---

## Configuração da IA (OpenAI)

### Passo 1: Obter API Key

1. Acesse https://platform.openai.com/api-keys
2. Clique em "Create new secret key"
3. Dê um nome: `farol-propostas`
4. Copie e guarde a chave (só aparece uma vez!)

### Passo 2: Configurar Limites (Recomendado)

1. Vá em "Settings" > "Limits"
2. Configure um limite mensal de gastos (ex: $20)
3. Configure alertas de uso

### Modelo Recomendado

O projeto está configurado para usar `gpt-4o-mini` por padrão, que oferece excelente custo-benefício. Para análises mais complexas, você pode alterar para `gpt-4o` definindo a variável `OPENAI_MODEL`.

---

## Configuração de Email (Mailgun)

### Passo 1: Criar Conta e Domínio

1. Acesse https://www.mailgun.com e crie uma conta
2. Vá em "Sending" > "Domains"
3. Clique em "Add New Domain"
4. Adicione seu domínio: `mail.seudominio.com`

### Passo 2: Configurar DNS

Adicione os seguintes registros DNS no seu provedor:

| Tipo | Nome | Valor |
|------|------|-------|
| TXT | mail._domainkey.seudominio.com | (fornecido pelo Mailgun) |
| TXT | seudominio.com | v=spf1 include:mailgun.org ~all |
| MX | mail.seudominio.com | mxa.mailgun.org (prioridade 10) |
| MX | mail.seudominio.com | mxb.mailgun.org (prioridade 10) |

### Passo 3: Obter API Key

1. Vá em "Settings" > "API Keys"
2. Copie a "Private API Key"

---

## Alterações no Código

O projeto possui adaptadores prontos na pasta `server/_external/` que substituem as dependências do Manus.

### Substituir LLM (OpenAI)

No arquivo que usa `invokeLLM`, altere o import:

```typescript
// Antes (Manus)
import { invokeLLM } from "./_core/llm";

// Depois (OpenAI)
import { invokeLLM } from "./_external/openai-llm";
```

### Substituir Storage (S3)

No arquivo que usa `storagePut` ou `storageGet`, altere o import:

```typescript
// Antes (Manus)
import { storagePut, storageGet } from "./storage";

// Depois (AWS S3)
import { storagePut, storageGet } from "./_external/aws-s3-storage";
```

### Instalar Dependências

Execute no terminal:

```bash
pnpm add openai @aws-sdk/client-s3 @aws-sdk/s3-request-presigner
```

---

## Deploy no Railway

### Passo 1: Conectar Repositório

1. Acesse https://railway.app e faça login
2. Clique em "New Project"
3. Selecione "Deploy from GitHub repo"
4. Autorize o acesso e selecione o repositório

### Passo 2: Configurar Variáveis de Ambiente

No painel do Railway, vá em "Variables" e adicione todas as variáveis listadas na seção seguinte.

### Passo 3: Configurar Build

O Railway detecta automaticamente projetos Node.js. Se necessário, configure:

- Build Command: `pnpm build`
- Start Command: `pnpm start`

### Passo 4: Configurar Domínio

1. Vá em "Settings" > "Domains"
2. Gere um domínio Railway ou configure um domínio personalizado

---

## Variáveis de Ambiente

Configure as seguintes variáveis no Railway:

### Obrigatórias

| Variável | Descrição | Exemplo |
|----------|-----------|---------|
| `DATABASE_URL` | URL de conexão TiDB | `mysql://user:pass@host:4000/db?ssl=...` |
| `JWT_SECRET` | Chave para tokens JWT (32+ chars) | `sua-chave-secreta-muito-longa` |
| `OPENAI_API_KEY` | Chave da API OpenAI | `sk-...` |
| `AWS_REGION` | Região do bucket S3 | `us-east-1` |
| `AWS_ACCESS_KEY_ID` | ID de acesso AWS | `AKIA...` |
| `AWS_SECRET_ACCESS_KEY` | Chave secreta AWS | `...` |
| `AWS_S3_BUCKET` | Nome do bucket S3 | `farol-propostas-storage` |
| `MAILGUN_API_KEY` | Chave da API Mailgun | `key-...` |
| `MAILGUN_DOMAIN` | Domínio verificado | `mail.seudominio.com` |

### Opcionais

| Variável | Descrição | Padrão |
|----------|-----------|--------|
| `NODE_ENV` | Ambiente de execução | `production` |
| `PORT` | Porta do servidor | `3000` (Railway define automaticamente) |
| `OPENAI_MODEL` | Modelo OpenAI | `gpt-4o-mini` |
| `VITE_APP_TITLE` | Título da aplicação | `Farol Propostas` |

---

## Custos Estimados

Estimativa mensal para 500 influenciadores e uso moderado:

| Serviço | Plano | Custo Estimado |
|---------|-------|----------------|
| Railway | Hobby | $5-10/mês |
| TiDB Cloud | Serverless Free | $0-5/mês |
| Amazon S3 | Pay as you go | $2-5/mês |
| OpenAI | Pay as you go (gpt-4o-mini) | $1-3/mês |
| Mailgun | Flex (1000 emails grátis) | $0-5/mês |
| **Total** | | **$8-28/mês** |

---

## Troubleshooting

### Erro de conexão com banco de dados

**Sintoma**: `Error: connect ECONNREFUSED`

**Solução**: Verifique se a string de conexão inclui `?ssl={"rejectUnauthorized":true}` para TiDB Cloud.

### Erro de autenticação OpenAI

**Sintoma**: `Error: 401 Unauthorized`

**Solução**: Verifique se a chave `OPENAI_API_KEY` está correta e tem créditos disponíveis.

### Erro de upload S3

**Sintoma**: `Error: Access Denied`

**Solução**: Verifique as permissões do usuário IAM e se o bucket existe na região correta.

### Emails não chegam

**Sintoma**: Emails enviados mas não recebidos

**Solução**: 
1. Verifique se o domínio está verificado no Mailgun
2. Confira os registros DNS
3. Verifique a pasta de spam

### Build falha no Railway

**Sintoma**: `Error: Build failed`

**Solução**:
1. Verifique se todas as dependências estão no `package.json`
2. Execute `pnpm build` localmente para identificar erros
3. Confira os logs de build no Railway

---

## Suporte

Para dúvidas sobre este projeto, consulte:

- Documentação do Railway: https://docs.railway.app
- Documentação do TiDB: https://docs.pingcap.com
- Documentação da AWS S3: https://docs.aws.amazon.com/s3
- Documentação da OpenAI: https://platform.openai.com/docs
- Documentação do Mailgun: https://documentation.mailgun.com

---

*Guia criado para o projeto Farol Propostas - Versão 1.0*
