import { emptyDocument, type DiagramDocument } from "./model";

export type TemplateCategory = "Basic" | "Flowcharts" | "UML" | "Cloud" | "Business" | "Wireframes";

export interface DiagramTemplate {
  id: string;
  name: string;
  category: TemplateCategory;
  description: string;
  build: () => DiagramDocument;
}

function flowchartTemplate(): DiagramDocument {
  const doc = emptyDocument();
  const page = doc.pages[0]!;
  page.name = "Flowchart";
  page.nodes = [
    { id: "n1", label: "Start", shape: "ellipse", x: 220, y: 40, w: 120, h: 54, kind: "shape", style: { fill: "#d5e8d4", stroke: "#82b366" } },
    { id: "n2", label: "Validate Input", shape: "rounded", x: 210, y: 130, w: 140, h: 56, kind: "shape", style: { fill: "#dae8fc", stroke: "#6c8ebf", rounded: true } },
    { id: "n3", label: "Valid?", shape: "diamond", x: 220, y: 226, w: 120, h: 80, kind: "shape", style: { fill: "#fff2cc", stroke: "#d6b656" } },
    { id: "n4", label: "Save Record", shape: "rounded", x: 70, y: 346, w: 130, h: 56, kind: "shape", style: { fill: "#dae8fc", stroke: "#6c8ebf", rounded: true } },
    { id: "n5", label: "Return Error", shape: "rounded", x: 360, y: 346, w: 130, h: 56, kind: "shape", style: { fill: "#f8cecc", stroke: "#b85450", rounded: true } },
    { id: "n6", label: "End", shape: "ellipse", x: 220, y: 450, w: 120, h: 54, kind: "shape", style: { fill: "#d5e8d4", stroke: "#82b366" } },
  ];
  page.edges = [
    { id: "e1", source: "n1", target: "n2", label: "" },
    { id: "e2", source: "n2", target: "n3", label: "" },
    { id: "e3", source: "n3", target: "n4", label: "Yes" },
    { id: "e4", source: "n3", target: "n5", label: "No" },
    { id: "e5", source: "n4", target: "n6", label: "" },
    { id: "e6", source: "n5", target: "n6", label: "" },
  ];
  return doc;
}

function orgChartTemplate(): DiagramDocument {
  const doc = emptyDocument();
  const page = doc.pages[0]!;
  page.name = "Org chart";
  page.nodes = [
    { id: "ceo", label: "CEO", shape: "rounded", x: 240, y: 40, w: 140, h: 52, kind: "shape", style: { fill: "#1d4ed8", stroke: "#1e40af", fontColor: "#ffffff", rounded: true } },
    { id: "eng", label: "VP Engineering", shape: "rounded", x: 50, y: 150, w: 140, h: 52, kind: "shape", style: { fill: "#dae8fc", stroke: "#6c8ebf", rounded: true } },
    { id: "prod", label: "VP Product", shape: "rounded", x: 240, y: 150, w: 140, h: 52, kind: "shape", style: { fill: "#dae8fc", stroke: "#6c8ebf", rounded: true } },
    { id: "ops", label: "VP Operations", shape: "rounded", x: 430, y: 150, w: 140, h: 52, kind: "shape", style: { fill: "#dae8fc", stroke: "#6c8ebf", rounded: true } },
    { id: "fe", label: "Frontend", shape: "rectangle", x: 10, y: 260, w: 100, h: 44, kind: "shape" },
    { id: "be", label: "Backend", shape: "rectangle", x: 130, y: 260, w: 100, h: 44, kind: "shape" },
  ];
  page.edges = [
    { id: "e1", source: "ceo", target: "eng", label: "" },
    { id: "e2", source: "ceo", target: "prod", label: "" },
    { id: "e3", source: "ceo", target: "ops", label: "" },
    { id: "e4", source: "eng", target: "fe", label: "" },
    { id: "e5", source: "eng", target: "be", label: "" },
  ];
  return doc;
}

function architectureTemplate(): DiagramDocument {
  const doc = emptyDocument();
  const page = doc.pages[0]!;
  page.name = "Cloud Architecture";
  page.nodes = [
    { id: "users", label: "Users", shape: "actor", x: 40, y: 140, w: 60, h: 90, kind: "shape" },
    { id: "lb", label: "Load Balancer", shape: "loadBalancer", x: 150, y: 150, w: 110, h: 70, kind: "shape" },
    { id: "api", label: "API Cluster", shape: "rounded", x: 320, y: 150, w: 130, h: 70, kind: "shape", style: { fill: "#dae8fc", stroke: "#6c8ebf", rounded: true } },
    { id: "db", label: "Primary DB", shape: "cylinder", x: 520, y: 135, w: 90, h: 90, kind: "shape", style: { fill: "#e1d5e7", stroke: "#9673a6" } },
    { id: "queue", label: "Message Queue", shape: "parallelogram", x: 320, y: 280, w: 130, h: 55, kind: "shape", style: { fill: "#ffe6cc", stroke: "#d79b00" } },
    { id: "worker", label: "Workers", shape: "serverRack", x: 515, y: 265, w: 100, h: 85, kind: "shape" },
  ];
  page.edges = [
    { id: "e1", source: "users", target: "lb", label: "HTTPS", style: { flowAnimation: true } },
    { id: "e2", source: "lb", target: "api", label: "" },
    { id: "e3", source: "api", target: "db", label: "SQL" },
    { id: "e4", source: "api", target: "queue", label: "Events" },
    { id: "e5", source: "queue", target: "worker", label: "" },
  ];
  return doc;
}

function erDiagramTemplate(): DiagramDocument {
  const doc = emptyDocument();
  const page = doc.pages[0]!;
  page.name = "ER Diagram";
  page.nodes = [
    { id: "u", label: "User\n───────\nid (PK)\nemail\nname", shape: "umlClass", x: 80, y: 100, w: 160, h: 120, kind: "shape", style: { fill: "#ffffff", stroke: "#334155" } },
    { id: "o", label: "Order\n───────\nid (PK)\nuser_id (FK)\ntotal", shape: "umlClass", x: 360, y: 100, w: 160, h: 120, kind: "shape", style: { fill: "#ffffff", stroke: "#334155" } },
    { id: "rel", label: "places", shape: "diamond", x: 245, y: 130, w: 90, h: 60, kind: "shape", style: { fill: "#fff2cc", stroke: "#d6b656" } },
  ];
  page.edges = [
    { id: "e1", source: "u", target: "rel", label: "1" },
    { id: "e2", source: "rel", target: "o", label: "N" },
  ];
  return doc;
}

function umlClassTemplate(): DiagramDocument {
  const doc = emptyDocument();
  const page = doc.pages[0]!;
  page.name = "UML Class Diagram";
  page.nodes = [
    { id: "base", label: "Account\n───────\n+ id: string\n+ owner: string\n───────\n+ getBalance()", shape: "umlClass", x: 220, y: 40, w: 180, h: 130, kind: "shape", style: { fill: "#ffffff", stroke: "#334155" } },
    { id: "sub1", label: "CheckingAccount\n───────\n+ overdraftLimit: number\n───────\n+ withdraw()", shape: "umlClass", x: 80, y: 240, w: 180, h: 120, kind: "shape", style: { fill: "#ffffff", stroke: "#334155" } },
    { id: "sub2", label: "SavingsAccount\n───────\n+ interestRate: number\n───────\n+ accrue()", shape: "umlClass", x: 360, y: 240, w: 180, h: 120, kind: "shape", style: { fill: "#ffffff", stroke: "#334155" } },
  ];
  page.edges = [
    { id: "e1", source: "sub1", target: "base", label: "", style: { arrow: "block" } },
    { id: "e2", source: "sub2", target: "base", label: "", style: { arrow: "block" } },
  ];
  return doc;
}

function kanbanTemplate(): DiagramDocument {
  const doc = emptyDocument();
  const page = doc.pages[0]!;
  page.name = "Kanban Board";
  page.nodes = [
    { id: "c1", label: "To Do", shape: "swimlane", x: 40, y: 40, w: 200, h: 320, kind: "container", style: { fill: "#f8fafc", stroke: "#94a3b8" } },
    { id: "c2", label: "In Progress", shape: "swimlane", x: 260, y: 40, w: 200, h: 320, kind: "container", style: { fill: "#eff6ff", stroke: "#60a5fa" } },
    { id: "c3", label: "Done", shape: "swimlane", x: 480, y: 40, w: 200, h: 320, kind: "container", style: { fill: "#f0fdf4", stroke: "#4ade80" } },
    { id: "t1", label: "Design schema", shape: "stickyNote", x: 65, y: 95, w: 150, h: 70, kind: "shape" },
    { id: "t2", label: "Build API", shape: "stickyNote", x: 285, y: 95, w: 150, h: 70, kind: "shape" },
    { id: "t3", label: "Setup repo", shape: "stickyNote", x: 505, y: 95, w: 150, h: 70, kind: "shape" },
  ];
  page.edges = [];
  return doc;
}

function wireframeTemplate(): DiagramDocument {
  const doc = emptyDocument();
  const page = doc.pages[0]!;
  page.name = "Web Wireframe";
  page.nodes = [
    { id: "win", label: "", shape: "browserWindow", x: 80, y: 40, w: 560, h: 380, kind: "shape" },
    { id: "hero", label: "Hero Headline", shape: "rounded", x: 120, y: 100, w: 480, h: 110, kind: "shape", style: { fill: "#eff6ff", stroke: "#93c5fd", rounded: true } },
    { id: "cta", label: "Get Started", shape: "rounded", x: 290, y: 230, w: 140, h: 40, kind: "shape", style: { fill: "#2563eb", stroke: "#1d4ed8", fontColor: "#ffffff", rounded: true } },
    { id: "c1", label: "Feature 1", shape: "rounded", x: 120, y: 295, w: 145, h: 90, kind: "shape", style: { fill: "#ffffff", stroke: "#cbd5e1", rounded: true } },
    { id: "c2", label: "Feature 2", shape: "rounded", x: 288, y: 295, w: 145, h: 90, kind: "shape", style: { fill: "#ffffff", stroke: "#cbd5e1", rounded: true } },
    { id: "c3", label: "Feature 3", shape: "rounded", x: 455, y: 295, w: 145, h: 90, kind: "shape", style: { fill: "#ffffff", stroke: "#cbd5e1", rounded: true } },
  ];
  page.edges = [];
  return doc;
}

export const DIAGRAM_TEMPLATES: DiagramTemplate[] = [
  {
    id: "flowchart",
    name: "Basic flowchart",
    category: "Flowcharts",
    description: "Start → validate → decision → end",
    build: flowchartTemplate,
  },
  {
    id: "org-chart",
    name: "Org chart",
    category: "Basic",
    description: "Leadership & team hierarchy",
    build: orgChartTemplate,
  },
  {
    id: "architecture",
    name: "Web / Cloud architecture",
    category: "Cloud",
    description: "Users, LB, API cluster, DB, queue, workers",
    build: architectureTemplate,
  },
  {
    id: "er-diagram",
    name: "Entity relationship",
    category: "UML",
    description: "Entities, keys, and relationships",
    build: erDiagramTemplate,
  },
  {
    id: "uml-class",
    name: "UML class diagram",
    category: "UML",
    description: "Inheritance hierarchy with methods",
    build: umlClassTemplate,
  },
  {
    id: "kanban",
    name: "Kanban board",
    category: "Business",
    description: "Swimlane columns with sticky notes",
    build: kanbanTemplate,
  },
  {
    id: "wireframe",
    name: "Web wireframe",
    category: "Wireframes",
    description: "Browser frame, hero, CTA, feature cards",
    build: wireframeTemplate,
  },
];
