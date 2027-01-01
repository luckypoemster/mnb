import { defaultSchema, type Options as Schema } from "rehype-sanitize";

// Posts may contain raw HTML. It is sanitized, and iframes are kept only for
// the video sites below.
export const sanitizeSchema: Schema = {
    ...defaultSchema,
    tagNames: [...(defaultSchema.tagNames || []), "iframe"],
    attributes: {
        ...defaultSchema.attributes,
        iframe: ["src", "title", "allow", "allowFullScreen"],
    },
};

const PLAYERS: { host: RegExp; path: RegExp }[] = [
    { host: /^(www\.)?youtube(-nocookie)?\.com$/, path: /^\/embed\// },
    { host: /^player\.youku\.com$/, path: /^\/(embed\/|player\.php\/)/ },
    { host: /^(www\.)?videa\.hu$/, path: /^\/player/ },
];

function parseUrl(value: string): URL | null {
    try {
        return new URL(value.startsWith("//") ? `https:${value}` : value);
    } catch {
        return null;
    }
}

// The https address of an allowed video player, or null.
function playerSrc(src: unknown): string | null {
    const url = typeof src === "string" ? parseUrl(src.trim()) : null;
    if (!url || !/^https?:$/.test(url.protocol)) return null;
    if (!PLAYERS.some((p) => p.host.test(url.hostname) && p.path.test(url.pathname))) return null;
    url.protocol = "https:";
    return url.toString();
}

// Turns an ordinary watch-page link into its player address, or null.
function watchToPlayer(link: string): string | null {
    const url = parseUrl(link);
    if (!url || !/^https?:$/.test(url.protocol)) return null;
    const host = url.hostname.replace(/^(www|m)\./, "");
    let id: string | undefined | null;
    if (host === "youtube.com" || host === "youtu.be") {
        if (host === "youtu.be") id = url.pathname.slice(1);
        else if (url.pathname === "/watch") id = url.searchParams.get("v");
        else id = /^\/(?:shorts|embed|live)\/([^/]+)/.exec(url.pathname)?.[1];
        if (!id || !/^[\w-]{11}$/.test(id)) return null;
        const t = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/.exec(url.searchParams.get("t") || url.searchParams.get("start") || "");
        const start = t ? Number(t[1] || 0) * 3600 + Number(t[2] || 0) * 60 + Number(t[3] || 0) : 0;
        return `https://www.youtube.com/embed/${id}${start ? `?start=${start}` : ""}`;
    }
    if (host === "v.youku.com") {
        id = /\/id_([\w=]+)\.html/.exec(url.pathname)?.[1];
        return id ? `https://player.youku.com/embed/${id}` : null;
    }
    if (host === "videa.hu") {
        id = /^\/videok\/.*-(\w{16})$/.exec(url.pathname)?.[1];
        return id ? `https://videa.hu/player?v=${id}` : null;
    }
    return null;
}

const player = (src: string) => ({
    type: "element",
    tagName: "iframe",
    properties: {
        src,
        title: "video",
        allow: "accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; web-share",
        allowFullScreen: true,
        referrerPolicy: "strict-origin-when-cross-origin",
        style: "display:block;width:100%;aspect-ratio:16/9;border:0;margin:1.25em 0",
    },
    children: [],
});

const textOf = (node: any): string =>
    node.type === "text" ? node.value : (node.children || []).map(textOf).join("");

const isBlank = (node: any) => node.type === "text" && !node.value.trim();

// The player for a link that sits alone on its line. Links with their own link
// text stay as ordinary links.
function standalonePlayer(siblings: any[], i: number): string | null {
    const node = siblings[i];
    if (node.type !== "element" || node.tagName !== "a") return null;
    const href = String(node.properties?.href || "");
    const text = textOf(node);
    if (parseUrl(text)?.href !== parseUrl(href)?.href) return null;
    const lineEdge = (step: number) => {
        let j = i + step;
        while (siblings[j]?.type === "text" && /^[ \t]*$/.test(siblings[j].value)) j += step;
        const next = siblings[j];
        if (!next || next.tagName === "br") return true;
        if (next.type !== "text") return false;
        return step < 0 ? /\n[ \t]*$/.test(next.value) : /^[ \t]*\n/.test(next.value);
    };
    return lineEdge(-1) && lineEdge(1) ? watchToPlayer(href) : null;
}

function transform(parent: any) {
    const out: any[] = [];
    for (const node of parent.children || []) {
        if (node.type === "element" && node.tagName === "iframe") {
            const src = playerSrc(node.properties?.src);
            if (src) out.push(player(src));
            continue;
        }
        if (node.type === "element" && node.tagName === "img") {
            // Pictures copied from other sites: load over https and without a
            // referrer, which some hosts use to block hotlinking.
            const src = String(node.properties?.src || "");
            node.properties = {
                ...node.properties,
                src: src.replace(/^http:/i, "https:"),
                referrerPolicy: "no-referrer",
            };
        }
        if (node.type === "element" && node.tagName === "p") {
            let run: any[] = [];
            let found = false;
            const flush = () => {
                if (!run.every(isBlank)) out.push({ ...node, children: run });
                run = [];
            };
            node.children.forEach((child: any, i: number) => {
                const src = standalonePlayer(node.children, i);
                if (src) {
                    found = true;
                    flush();
                    out.push(player(src));
                } else run.push(child);
            });
            if (found) {
                flush();
                continue;
            }
        }
        transform(node);
        out.push(node);
    }
    if (parent.children) parent.children = out;
}

// Runs after sanitizing: checks every iframe and embeds bare video links.
export function rehypeVideoEmbeds() {
    return (tree: any) => transform(tree);
}
