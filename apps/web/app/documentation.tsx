import Image from "next/image";
import Link from "next/link";
import type { Context } from "./studio";
import developer from "../../../docs/Developer.md";
import project from "../../../docs/Project.md";

const routes: Record<string, string> = {
  "Wallet Inspector": "/wallet",
  "Privacy Lab": "/privacy",
  "Shadow Lab": "/shadow",
  "STONIC Lens": "/lens",
  "STONIC Forge": "/forge",
  "STONIC SDK": "/developers",
};

// These two bundled documents use headings, lists, fenced commands and plain URLs.
function sections(source: string) {
  return source
    .replace(/\r\n/g, "\n")
    .split(/^#{2,3} /m)
    .slice(1)
    .map((section) => {
      const [heading, ...lines] = section.trim().split("\n");
      const id = heading
        .replace(/^\d+ — /, "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/-$/, "");
      return {
        heading,
        id,
        blocks: lines
          .join("\n")
          .trim()
          .split(/\n\s*\n/),
      };
    });
}
const developerSections = sections(developer);
const [subtitle, ...projectSections] = sections(project);
const milestones = projectSections.find((s) => s.id === "roadmap")!.blocks;
const phases = milestones.slice(0, -1).map((block) => {
  const [title, date] = block.split("\n");
  return { title: title.replaceAll("**", ""), date };
});

function Block({ value }: { value: string }) {
  if (value.startsWith("```"))
    return (
      <pre>
        <code>{value.split("\n").slice(1, -1).join("\n")}</code>
      </pre>
    );
  if (value.startsWith("- ") || /^1\. /.test(value)) {
    const List = value.startsWith("- ") ? "ul" : "ol";
    return (
      <List>
        {value.split("\n").map((line) => (
          <li key={line}>{line.replace(/^(-|\d+\.) /, "")}</li>
        ))}
      </List>
    );
  }
  const [label, url] = value.split("\n");
  if (url?.startsWith("https://"))
    return (
      <p>
        {label}
        <br />
        <a href={url}>{url}</a>
      </p>
    );
  if (label.startsWith("**")) {
    const title = label.replaceAll("**", "");
    const route = routes[title];
    return (
      <p>
        <b>{route ? <Link href={route}>{title}</Link> : title}</b>
        {url && (
          <>
            <br />
            {url}
          </>
        )}
      </p>
    );
  }
  return <p>{value}</p>;
}
export function Documentation({
  page,
  t,
}: Pick<Context, "t"> & { page: string }) {
  const isProject = page === "project-docs";
  const items = isProject ? projectSections : developerSections;
  return (
    <>
      <p className="doc-subtitle">
        {isProject ? t(subtitle.heading) : "STONIC Developer Documentation"}
      </p>
      <div className="doc-layout">
        <aside className="contents" aria-label={t("Contents")}>
          <details open>
            <summary>{t("Contents")}</summary>
            {items.map(({ id, heading }) => (
              <a key={id} href={"#" + id}>
                {heading}
              </a>
            ))}
          </details>
        </aside>
        <article className="panel document">
          {items.map(({ id, heading, blocks }) => (
            <section key={id} id={id}>
              <h2>
                {routes[heading] ? (
                  <Link href={routes[heading]}>{heading}</Link>
                ) : (
                  heading
                )}
              </h2>
              {blocks.map((value) => (
                <Block key={value} value={value} />
              ))}
            </section>
          ))}
          <a href="#top">{t("Back to top")} ↑</a>
        </article>
      </div>
    </>
  );
}

const turkishPhases = [
  "Temel ve MVP",
  "Altyapının genişletilmesi",
  "Ekosistem entegrasyonu",
  "Akıllı altyapı",
  "Ekosistemin büyümesi",
  "Küresel geliştirici altyapısı",
];
const turkishDates = [
  "Aralık 2026",
  "2027 1. çeyrek",
  "2027 2. çeyrek",
  "2027 3. çeyrek",
  "2027 4. çeyrek",
  "2028 ve sonrası",
];
export function Roadmap({ t, tr }: Pick<Context, "t" | "tr">) {
  return (
    <div className="roadmap-layout">
      <a
        className="roadmap-image"
        href="/roadmap.jpg"
        target="_blank"
        rel="noopener noreferrer"
      >
        <Image
          src="/roadmap.jpg"
          width={1024}
          height={1280}
          unoptimized
          alt={
            tr
              ? "STONIC yol haritası, altı aşama"
              : "STONIC roadmap, six phases"
          }
        />
        <span>{t("Open full image")} ↗</span>
      </a>
      <section className="panel timeline">
        <h2>{tr ? "Geliştirme takvimi" : "Development timeline"}</h2>
        <ol>
          {phases.map(({ title, date }, i) => (
            <li key={title}>
              <small>{tr ? turkishDates[i] : date}</small>
              <b>
                {tr ? "Aşama " + (i + 1) + " — " + turkishPhases[i] : title}
              </b>
            </li>
          ))}
        </ol>
        <p>
          {tr
            ? "Gelecek hedefler teknik gereksinimlere ve ekosistemden gelen geri bildirimlere göre değişebilir."
            : milestones.at(-1)}
        </p>
        <Link href="/project-docs#roadmap">{t("Project Docs")} →</Link>
      </section>
    </div>
  );
}
