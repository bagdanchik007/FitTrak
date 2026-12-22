export type Message = { role: "user" | "assistant"; content: string };
type Summary = { id: string; title: string; version: number };
type Detail = Summary & { messages: Message[] };
type State = {
  list: Summary[];
  chat?: Detail;
  busy: boolean;
  pending: boolean;
  error: string;
  provider: string;
  draft: string;
  fitness: boolean;
};
type API = <T>(path: string, method?: string) => Promise<T>;
type Stream = (payload: object) => Promise<{
  body: {
    getReader: () => {
      read: () => Promise<{ done: boolean; value?: Uint8Array }>;
    };
  } | null;
}>;
export class ChatSession {
  private state: State = {
    list: [],
    busy: false,
    pending: false,
    error: "",
    provider: "",
    draft: "",
    fitness: false,
  };
  private listeners = new Set<() => void>();
  constructor(
    private api: API,
    private stream: Stream,
  ) {}
  snapshot = () => this.state;
  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };
  change = (patch: Partial<State>) => {
    this.state = { ...this.state, ...patch };
    this.listeners.forEach((f) => f());
  };
  private async task(fn: () => Promise<void>) {
    if (this.state.busy) return;
    this.change({ busy: true, error: "" });
    try {
      await fn();
    } catch (e) {
      this.change({
        error: e instanceof Error ? e.message : "Chat nicht verfügbar.",
      });
    } finally {
      this.change({ busy: false, pending: false });
    }
  }
  load = () =>
    this.task(async () => {
      const [list, info] = await Promise.all([
        this.api<Summary[]>("/ai/chats"),
        this.api<{ external_provider: string | null }>("/ai/insights"),
      ]);
      this.change({ list, provider: info.external_provider ?? "" });
    });
  open = (id: string) =>
    this.task(async () => {
      const chat = id ? await this.api<Detail>("/ai/chats/" + id) : undefined;
      this.change({ chat, draft: "", fitness: false });
    });
  remove = () =>
    this.task(async () => {
      const id = this.state.chat?.id;
      if (!id) return;
      await this.api("/ai/chats/" + id, "DELETE");
      this.change({
        chat: undefined,
        draft: "",
        fitness: false,
        list: this.state.list.filter((x) => x.id !== id),
      });
    });
  send = (retry = false) =>
    this.task(async () => {
      const { chat, draft, fitness, provider, list } = this.state;
      const history = chat?.messages ?? [];
      const question = retry
        ? history[history.length - 2]?.content
        : draft.trim();
      if (!provider || !question) return;
      const before = retry ? history.slice(0, -2) : history;
      const messages: Message[] = [
        ...before,
        { role: "user", content: question },
      ];
      const base = {
        id: chat?.id ?? "",
        title: chat?.title ?? question.slice(0, 80),
        version: chat?.version ?? 0,
      };
      this.change({
        chat: { ...base, messages },
        draft: retry ? draft : "",
        pending: true,
        fitness: false,
      });
      try {
        const res = await this.stream({
          id: base.id || undefined,
          version: base.version,
          message: retry ? "" : question,
          retry,
          fitness,
        });
        const reader = res.body?.getReader();
        if (!reader) throw Error("Streaming nicht unterstützt.");
        let buffer = "",
          answer = "";
        const decoder = new TextDecoder();
        for (;;) {
          const chunk = await reader.read();
          if (chunk.done) break;
          buffer += decoder.decode(chunk.value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop()!;
          for (const line of lines) {
            if (!line.trim()) continue;
            const event = JSON.parse(line);
            if (event.error) throw Error(event.error);
            if (event.delta) {
              answer += event.delta;
              this.change({
                chat: {
                  ...base,
                  messages: [
                    ...messages,
                    { role: "assistant", content: answer },
                  ],
                },
              });
            }
            if (event.id && answer) {
              const next = { ...base, id: event.id, version: event.version };
              this.change({
                chat: {
                  ...next,
                  messages: [
                    ...messages,
                    { role: "assistant", content: answer },
                  ],
                },
                list: [next, ...list.filter((x) => x.id !== next.id)],
              });
              return;
            }
          }
        }
        throw Error("Verbindung unterbrochen. Bitte Verlauf neu laden.");
      } catch (e) {
        this.change({ chat, draft });
        throw e;
      }
    });
}
