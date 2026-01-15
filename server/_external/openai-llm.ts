/**
 * Adaptador para OpenAI LLM - Substitui o invokeLLM do Manus
 * 
 * Para usar em deploy externo (Railway, Vercel, etc):
 * 1. Instale o pacote: pnpm add openai
 * 2. Configure a variável de ambiente: OPENAI_API_KEY
 * 3. Substitua os imports de "./_core/llm" por "./_external/openai-llm"
 */

// @ts-ignore - Instale o pacote openai: pnpm add openai
import OpenAI from 'openai';

// Tipos compatíveis com a implementação original do Manus
export type Role = "system" | "user" | "assistant" | "tool" | "function";

export type TextContent = {
  type: "text";
  text: string;
};

export type ImageContent = {
  type: "image_url";
  image_url: {
    url: string;
    detail?: "auto" | "low" | "high";
  };
};

export type FileContent = {
  type: "file_url";
  file_url: {
    url: string;
    mime_type?: "audio/mpeg" | "audio/wav" | "application/pdf" | "audio/mp4" | "video/mp4";
  };
};

export type MessageContent = string | TextContent | ImageContent | FileContent;

export type Message = {
  role: Role;
  content: MessageContent | MessageContent[];
  name?: string;
  tool_call_id?: string;
};

export type Tool = {
  type: "function";
  function: {
    name: string;
    description?: string;
    parameters?: Record<string, unknown>;
  };
};

export type ToolChoicePrimitive = "none" | "auto" | "required";
export type ToolChoiceByName = { name: string };
export type ToolChoiceExplicit = {
  type: "function";
  function: {
    name: string;
  };
};

export type ToolChoice =
  | ToolChoicePrimitive
  | ToolChoiceByName
  | ToolChoiceExplicit;

export type JsonSchema = {
  name: string;
  schema: Record<string, unknown>;
  strict?: boolean;
};

export type OutputSchema = JsonSchema;

export type ResponseFormat =
  | { type: "text" }
  | { type: "json_object" }
  | { type: "json_schema"; json_schema: JsonSchema };

export type InvokeParams = {
  messages: Message[];
  tools?: Tool[];
  toolChoice?: ToolChoice;
  tool_choice?: ToolChoice;
  maxTokens?: number;
  max_tokens?: number;
  outputSchema?: OutputSchema;
  output_schema?: OutputSchema;
  responseFormat?: ResponseFormat;
  response_format?: ResponseFormat;
  model?: string; // Permite especificar modelo (gpt-4o-mini, gpt-4o, etc)
};

export type ToolCall = {
  id: string;
  type: "function";
  function: {
    name: string;
    arguments: string;
  };
};

export type InvokeResult = {
  id: string;
  created: number;
  model: string;
  choices: Array<{
    index: number;
    message: {
      role: Role;
      content: string | Array<TextContent | ImageContent | FileContent>;
      tool_calls?: ToolCall[];
    };
    finish_reason: string | null;
  }>;
  usage?: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
};

// Inicializa o cliente OpenAI
const getOpenAIClient = () => {
  const apiKey = process.env.OPENAI_API_KEY;
  
  if (!apiKey) {
    throw new Error(
      "OPENAI_API_KEY não está configurada. " +
      "Configure a variável de ambiente OPENAI_API_KEY com sua chave da OpenAI."
    );
  }
  
  return new OpenAI({ apiKey });
};

// Normaliza o conteúdo da mensagem para o formato OpenAI
const normalizeContent = (content: MessageContent | MessageContent[]): any => {
  if (typeof content === "string") {
    return content;
  }
  
  if (Array.isArray(content)) {
    return content.map(part => {
      if (typeof part === "string") {
        return { type: "text", text: part };
      }
      if (part.type === "text") {
        return part;
      }
      if (part.type === "image_url") {
        return part;
      }
      // file_url não é suportado diretamente pela OpenAI, converte para texto
      if (part.type === "file_url") {
        return { type: "text", text: `[Arquivo: ${part.file_url.url}]` };
      }
      return part;
    });
  }
  
  if (content.type === "text") {
    return content.text;
  }
  
  return content;
};

// Normaliza mensagens para o formato OpenAI
const normalizeMessages = (messages: Message[]): OpenAI.Chat.ChatCompletionMessageParam[] => {
  return messages.map(msg => {
    const content = normalizeContent(msg.content);
    
    if (msg.role === "tool") {
      return {
        role: "tool" as const,
        content: typeof content === "string" ? content : JSON.stringify(content),
        tool_call_id: msg.tool_call_id || "",
      };
    }
    
    if (msg.role === "function") {
      return {
        role: "function" as const,
        content: typeof content === "string" ? content : JSON.stringify(content),
        name: msg.name || "",
      };
    }
    
    if (msg.role === "assistant") {
      return {
        role: "assistant" as const,
        content,
      };
    }
    
    if (msg.role === "system") {
      return {
        role: "system" as const,
        content: typeof content === "string" ? content : JSON.stringify(content),
      };
    }
    
    return {
      role: "user" as const,
      content,
    };
  });
};

// Normaliza tool_choice para o formato OpenAI
const normalizeToolChoice = (
  toolChoice: ToolChoice | undefined,
  tools: Tool[] | undefined
): OpenAI.Chat.ChatCompletionToolChoiceOption | undefined => {
  if (!toolChoice) return undefined;
  
  if (toolChoice === "none") return "none";
  if (toolChoice === "auto") return "auto";
  
  if (toolChoice === "required") {
    if (!tools || tools.length === 0) {
      throw new Error("tool_choice 'required' foi fornecido mas nenhuma tool foi configurada");
    }
    return "required";
  }
  
  if ("name" in toolChoice) {
    return {
      type: "function",
      function: { name: toolChoice.name },
    };
  }
  
  if (toolChoice.type === "function") {
    return toolChoice;
  }
  
  return undefined;
};

// Normaliza response_format para o formato OpenAI
const normalizeResponseFormat = (params: InvokeParams): OpenAI.Chat.ChatCompletionCreateParams["response_format"] | undefined => {
  const format = params.responseFormat || params.response_format;
  const schema = params.outputSchema || params.output_schema;
  
  if (format) {
    if (format.type === "text") return { type: "text" };
    if (format.type === "json_object") return { type: "json_object" };
    if (format.type === "json_schema") {
      return {
        type: "json_schema",
        json_schema: format.json_schema,
      } as any;
    }
  }
  
  if (schema) {
    return {
      type: "json_schema",
      json_schema: {
        name: schema.name,
        schema: schema.schema,
        strict: schema.strict ?? true,
      },
    } as any;
  }
  
  return undefined;
};

/**
 * Invoca o modelo LLM da OpenAI
 * 
 * @param params - Parâmetros da chamada (compatível com a API original do Manus)
 * @returns Resultado da chamada (compatível com a API original do Manus)
 * 
 * @example
 * const response = await invokeLLM({
 *   messages: [
 *     { role: "system", content: "Você é um assistente útil." },
 *     { role: "user", content: "Olá!" },
 *   ],
 * });
 */
export async function invokeLLM(params: InvokeParams): Promise<InvokeResult> {
  const client = getOpenAIClient();
  
  // Modelo padrão: gpt-4o-mini (mais barato e rápido)
  // Pode ser sobrescrito passando params.model
  const model = params.model || process.env.OPENAI_MODEL || "gpt-4o-mini";
  
  const messages = normalizeMessages(params.messages);
  const maxTokens = params.maxTokens || params.max_tokens || 4096;
  const toolChoice = normalizeToolChoice(params.toolChoice || params.tool_choice, params.tools);
  const responseFormat = normalizeResponseFormat(params);
  
  const requestParams: OpenAI.Chat.ChatCompletionCreateParams = {
    model,
    messages,
    max_tokens: maxTokens,
  };
  
  if (params.tools && params.tools.length > 0) {
    requestParams.tools = params.tools.map(tool => ({
      type: "function" as const,
      function: tool.function,
    }));
  }
  
  if (toolChoice) {
    requestParams.tool_choice = toolChoice;
  }
  
  if (responseFormat) {
    requestParams.response_format = responseFormat;
  }
  
  try {
    const response = await client.chat.completions.create(requestParams);
    
    // Converte resposta para o formato compatível com Manus
    return {
      id: response.id,
      created: response.created,
      model: response.model,
      choices: response.choices.map((choice: any) => ({
        index: choice.index,
        message: {
          role: choice.message.role as Role,
          content: choice.message.content || "",
          tool_calls: choice.message.tool_calls?.map((tc: any) => ({
            id: tc.id,
            type: "function" as const,
            function: {
              name: tc.function.name,
              arguments: tc.function.arguments,
            },
          })),
        },
        finish_reason: choice.finish_reason,
      })),
      usage: response.usage ? {
        prompt_tokens: response.usage.prompt_tokens,
        completion_tokens: response.usage.completion_tokens,
        total_tokens: response.usage.total_tokens,
      } : undefined,
    };
  } catch (error: any) {
    console.error("[OpenAI LLM] Erro na chamada:", error.message);
    throw new Error(`Falha na chamada OpenAI: ${error.message}`);
  }
}

export default invokeLLM;
