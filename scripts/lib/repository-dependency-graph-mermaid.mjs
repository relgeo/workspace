export const beginMarker = "<!-- BEGIN GENERATED REPOSITORY DEPENDENCY GRAPH -->";
export const endMarker = "<!-- END GENERATED REPOSITORY DEPENDENCY GRAPH -->";

function mermaidId(id) {
  return `repo_${String(id).replace(/[^A-Za-z0-9_]/g, "_")}`;
}

function mermaidLabel(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

export function renderRepositoryDependencyGraph(graph) {
  const lines = ["flowchart LR"];
  for (const node of graph.nodes ?? []) {
    const label = `${mermaidLabel(node.id)}<br/>${mermaidLabel(node.kind)}`;
    lines.push(`  ${mermaidId(node.id)}["${label}"]`);
  }
  for (const edge of graph.edges ?? []) {
    lines.push(`  ${mermaidId(edge.from)} -->|${mermaidLabel(edge.type)}| ${mermaidId(edge.to)}`);
  }
  return [beginMarker, "```mermaid", ...lines, "```", endMarker].join("\n");
}

export function updateRepositoryDependencyGraphProjection(markdown, graph) {
  const generated = renderRepositoryDependencyGraph(graph);
  const beginCount = markdown.split(beginMarker).length - 1;
  const endCount = markdown.split(endMarker).length - 1;

  if (beginCount === 1 && endCount === 1) {
    const start = markdown.indexOf(beginMarker);
    const end = markdown.indexOf(endMarker, start) + endMarker.length;
    if (start < 0 || end < endMarker.length || markdown.indexOf(endMarker) < start) {
      throw new Error("Dependency graph projection markers are out of order.");
    }
    return markdown.slice(0, start) + generated + markdown.slice(end);
  }

  if (beginCount !== 0 || endCount !== 0) {
    throw new Error("Dependency graph projection must contain either zero or one complete marker pair.");
  }

  const anchor = "\n## Dependency revision policy\n";
  if (!markdown.includes(anchor)) throw new Error("Could not find dependency graph projection insertion point.");
  const section = `\n## Complete typed graph (generated from registry)\n\n${generated}\n`;
  return markdown.replace(anchor, `${section}${anchor}`);
}

export function isRepositoryDependencyGraphProjectionCurrent(markdown, graph) {
  const generated = renderRepositoryDependencyGraph(graph);
  const beginCount = markdown.split(beginMarker).length - 1;
  const endCount = markdown.split(endMarker).length - 1;
  if (beginCount !== 1 || endCount !== 1) return false;
  const start = markdown.indexOf(beginMarker);
  const end = markdown.indexOf(endMarker, start) + endMarker.length;
  return start >= 0 && end >= endMarker.length && markdown.slice(start, end) === generated;
}
