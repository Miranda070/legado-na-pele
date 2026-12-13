export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export function json(data: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...headers },
  });
}

export function noContent(): Response {
  return new Response(null, { status: 204 });
}

export function errorResponse(err: unknown): Response {
  if (err instanceof HttpError) return json({ message: err.message }, err.status);
  console.error(err);
  return json({ message: "Erro interno do servidor." }, 500);
}

/** Lê um corpo multipart sem deixar um erro de formato virar 500. */
export async function readForm(request: Request): Promise<FormData> {
  try {
    return await request.formData();
  } catch {
    throw new HttpError(400, "Requisição inválida.");
  }
}

export async function readJson<T = Record<string, unknown>>(request: Request): Promise<T> {
  try {
    return (await request.json()) as T;
  } catch {
    throw new HttpError(400, "Corpo da requisição inválido.");
  }
}

/** Texto do formulário: precisa ser string, é aparado e tem tamanho máximo. */
export function text(
  form: FormData,
  field: string,
  { min = 0, max, message }: { min?: number; max: number; message: string }
): string {
  const raw = form.get(field);
  const value = typeof raw === "string" ? raw.trim() : "";
  if (value.length < min || value.length > max) throw new HttpError(400, message);
  return value;
}

export function clientIp(request: Request): string {
  return request.headers.get("CF-Connecting-IP") ?? "desconhecido";
}
