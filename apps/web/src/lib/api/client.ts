/**
 * Cliente HTTP da API do Lambkin.
 *
 * - Access token (15 min) fica só em memória.
 * - Refresh token fica em cookie HTTP-only (path /auth), enviado com
 *   credentials: "include". O JavaScript nunca lê esse cookie.
 * - Em 401, tenta renovar a sessão uma vez e repete a requisição.
 *   Se a renovação falhar, avisa os ouvintes (o AuthProvider desloga).
 */
import type { AuthUser, SessionResponse } from "./types";

export const API_URL = (
  import.meta.env.VITE_API_URL ?? "http://localhost:3000"
).replace(/\/$/, "");

let accessToken: string | null = null;
let refreshInFlight: Promise<SessionResponse | null> | null = null;

type SessionListener = (user: AuthUser | null) => void;
const sessionListeners = new Set<SessionListener>();

export function setAccessToken(token: string | null) {
  accessToken = token;
}

export function getAccessToken() {
  return accessToken;
}

/** Notificado quando a sessão é renovada (user) ou perdida (null). */
export function onSessionChange(listener: SessionListener) {
  sessionListeners.add(listener);
  return () => {
    sessionListeners.delete(listener);
  };
}

function emitSession(user: AuthUser | null) {
  for (const listener of sessionListeners) listener(user);
}

export class ApiError extends Error {
  readonly status: number;
  readonly code?: string;
  readonly details: string[];

  constructor(
    status: number,
    message: string,
    code?: string,
    details: string[] = [],
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

const STATUS_MESSAGES: Record<number, string> = {
  400: "Confira os dados informados.",
  401: "Sua sessão expirou. Entre novamente.",
  403: "Você não tem permissão para fazer isso.",
  404: "Não encontramos o que você procurava.",
  409: "Esse registro já existe.",
  422: "Confira os dados informados.",
  429: "Muitas tentativas. Aguarde um minuto e tente de novo.",
  500: "Algo deu errado do nosso lado. Tente novamente.",
};

async function toApiError(response: Response): Promise<ApiError> {
  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  const body = (payload ?? {}) as {
    message?: string | string[];
    code?: string;
  };

  const details = Array.isArray(body.message) ? body.message : [];
  const message =
    (typeof body.message === "string" && body.message) ||
    details[0] ||
    STATUS_MESSAGES[response.status] ||
    STATUS_MESSAGES[500];

  return new ApiError(response.status, message, body.code, details);
}

type RequestOptions = {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  body?: unknown;
  query?: Record<string, string | number | boolean | null | undefined>;
  signal?: AbortSignal;
  /** false para rotas públicas (login, códigos). */
  auth?: boolean;
  /** Continua mesmo se a página fechar (ex.: cancelar quiz ao sair). */
  keepalive?: boolean;
};

function buildUrl(path: string, query?: RequestOptions["query"]) {
  const url = new URL(`${API_URL}${path}`);
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== null && value !== "") {
        url.searchParams.set(key, String(value));
      }
    }
  }
  return url.toString();
}

async function rawRequest(path: string, options: RequestOptions) {
  const headers: Record<string, string> = { Accept: "application/json" };

  // FormData (upload de arquivo): o navegador monta o Content-Type.
  const isForm = options.body instanceof FormData;

  if (options.body !== undefined && !isForm) {
    headers["Content-Type"] = "application/json";
  }

  if (options.auth !== false && accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
  }

  try {
    return await fetch(buildUrl(path, options.query), {
      method: options.method ?? "GET",
      headers,
      body: isForm
        ? (options.body as FormData)
        : options.body !== undefined
          ? JSON.stringify(options.body)
          : undefined,
      credentials: "include",
      signal: options.signal,
      keepalive: options.keepalive,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError")
      throw error;
    throw new ApiError(
      0,
      "Sem conexão com o servidor. Verifique sua internet.",
    );
  }
}

function postRefresh() {
  return rawRequest("/auth/refresh", { method: "POST", auth: false }).catch(
    () => null,
  );
}

/** false quando a API diz que nem havia cookie (visitante sem sessão). */
async function hasRefreshCookie(response: Response) {
  try {
    const body = (await response.clone().json()) as { code?: string };
    return body.code !== "REFRESH_TOKEN_MISSING";
  } catch {
    return true;
  }
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Renova a sessão usando o cookie. Requisições simultâneas da mesma aba
 * compartilham a mesma renovação.
 *
 * A API troca o refresh token a cada uso e aceita cada um só uma vez.
 * Se outra aba renovou no mesmo instante, esta recebe 401 com o cookie
 * antigo; o navegador já terá o cookie novo, então tenta mais uma vez.
 */
export function refreshSession(): Promise<SessionResponse | null> {
  if (!refreshInFlight) {
    refreshInFlight = (async () => {
      let response = await postRefresh();

      if (response?.status === 401 && (await hasRefreshCookie(response))) {
        await wait(400);
        response = await postRefresh();
      }

      if (!response || !response.ok) {
        setAccessToken(null);
        return null;
      }

      const session = (await response.json()) as SessionResponse;
      setAccessToken(session.accessToken);
      return session;
    })().finally(() => {
      refreshInFlight = null;
    });
  }
  return refreshInFlight;
}

export async function api<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  let response = await rawRequest(path, options);

  if (response.status === 401 && options.auth !== false) {
    const session = await refreshSession();
    if (!session) {
      emitSession(null);
      throw await toApiError(response);
    }
    emitSession(session.user);
    response = await rawRequest(path, options);
  }

  if (!response.ok) {
    throw await toApiError(response);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const text = await response.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

/**
 * Baixa um arquivo da API (ex.: planilha .xlsx) com a sessão atual e
 * dispara o download no navegador.
 */
export async function apiDownload(
  path: string,
  options: RequestOptions = {},
  fallbackFilename = "arquivo",
): Promise<void> {
  const response = await sendWithRefresh(path, options);

  const disposition = response.headers.get("Content-Disposition") ?? "";
  const filename =
    /filename="?([^";]+)"?/.exec(disposition)?.[1] ?? fallbackFilename;

  const url = URL.createObjectURL(await response.blob());
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1_000);
}

/**
 * Busca um arquivo protegido (ex.: imagem de fundo de um design) como Blob.
 * Use com URL.createObjectURL, já que <img> não manda o token.
 */
export async function apiBlob(
  path: string,
  options: RequestOptions = {},
): Promise<Blob> {
  const response = await sendWithRefresh(path, options);
  return response.blob();
}

/** Requisição autenticada que renova a sessão uma vez se der 401. */
async function sendWithRefresh(path: string, options: RequestOptions) {
  let response = await rawRequest(path, options);

  if (response.status === 401) {
    const session = await refreshSession();
    if (!session) {
      emitSession(null);
      throw await toApiError(response);
    }
    response = await rawRequest(path, options);
  }

  if (!response.ok) {
    throw await toApiError(response);
  }

  return response;
}

/** Mensagem amigável para qualquer erro (para toasts e alertas). */
export function getErrorMessage(
  error: unknown,
  fallback = STATUS_MESSAGES[500],
) {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}
