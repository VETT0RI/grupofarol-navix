# Variáveis de Ambiente para Railway

Configure estas variáveis no painel do Railway em **Variables**.

## Variáveis Obrigatórias

### Banco de Dados (TiDB)
```
DATABASE_URL=<sua-connection-string-tidb>?ssl={"rejectUnauthorized":true}
```

### Autenticação
```
JWT_SECRET=<chave-secreta-minimo-32-caracteres>
```

### OpenAI (IA)
```
OPENAI_API_KEY=<sua-chave-openai>
OPENAI_MODEL=gpt-4o-mini
```

### Amazon S3 (Storage)
```
AWS_REGION=<sua-regiao-aws>
AWS_ACCESS_KEY_ID=<seu-access-key-id>
AWS_SECRET_ACCESS_KEY=<seu-secret-access-key>
AWS_S3_BUCKET=<nome-do-seu-bucket>
```

### Mailgun (Email)
```
MAILGUN_API_KEY=<sua-chave-mailgun>
MAILGUN_DOMAIN=<seu-dominio-mailgun>
```

### Aplicação
```
NODE_ENV=production
VITE_APP_TITLE=Navix
```

## Configuração no Railway

1. Acesse seu projeto no Railway
2. Vá em **Variables**
3. Clique em **Raw Editor**
4. Cole todas as variáveis (uma por linha, no formato `CHAVE=valor`)
5. Clique em **Update Variables**

## Após o Deploy

Depois que o Railway gerar o domínio da sua aplicação, adicione:

```
APP_URL=https://seu-dominio.up.railway.app
```
