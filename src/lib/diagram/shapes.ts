export type ShapePreviewKind =
  | "rect"
  | "rounded"
  | "ellipse"
  | "diamond"
  | "hex"
  | "cyl"
  | "cloud"
  | "actor"
  | "tri"
  | "arrow"
  | "doubleArrow"
  | "line"
  | "doc"
  | "multiDoc"
  | "note"
  | "stickyNote"
  | "dellipse"
  | "swimlane"
  | "parallelogram"
  | "trapezoid"
  | "pentagon"
  | "octagon"
  | "star"
  | "plus"
  | "cube"
  | "callout"
  | "card"
  | "step"
  | "tape"
  | "predefined"
  | "manualInput"
  | "manualOp"
  | "delay"
  | "display"
  | "internalStorage"
  | "dataStorage"
  | "offPage"
  | "orGate"
  | "sumGate"
  | "collate"
  | "umlClass"
  | "umlPackage"
  | "umlComponent"
  | "umlInitial"
  | "umlFinal"
  | "umlLifeline"
  | "c4Person"
  | "weakEntity"
  | "identRel"
  | "serverRack"
  | "router"
  | "firewall"
  | "loadBalancer"
  | "browser"
  | "mobile"
  | "bpmnGateway"
  | "bpmnEnd"
  | "k8sPod"
  | "text";

export type ShapeDef = {
  id: string;
  label: string;
  shape: string;
  w?: number;
  h?: number;
  category: string;
  preview: ShapePreviewKind;
  defaultLabel?: string;
  defaultStyle?: {
    fillColor?: string;
    strokeColor?: string;
    fontColor?: string;
    dashed?: boolean;
    rounded?: boolean;
    fontStyle?: number;
  };
};

export type ShapeLibraryGroup = "Standard" | "Software" | "Networking" | "Business" | "Other";

export type ShapeCategory = {
  id: string;
  label: string;
  group: ShapeLibraryGroup;
  description?: string;
  defaultOpen?: boolean;
  shapes: ShapeDef[];
};

const general: ShapeDef[] = [
  { id: "rect", label: "Rectangle", shape: "rectangle", preview: "rect", category: "general" },
  { id: "rounded", label: "Rounded Rectangle", shape: "rounded", preview: "rounded", category: "general" },
  { id: "text", label: "Text", shape: "text", w: 100, h: 30, preview: "text", category: "general", defaultLabel: "Text" },
  { id: "textbox", label: "Textbox", shape: "textbox", w: 140, h: 60, preview: "rect", category: "general", defaultLabel: "Text" },
  { id: "ellipse", label: "Ellipse", shape: "ellipse", preview: "ellipse", category: "general" },
  { id: "square", label: "Square", shape: "rectangle", w: 80, h: 80, preview: "rect", category: "general" },
  { id: "circle", label: "Circle", shape: "circle", w: 80, h: 80, preview: "ellipse", category: "general" },
  { id: "diamond", label: "Diamond", shape: "diamond", w: 100, h: 80, preview: "diamond", category: "general" },
  { id: "parallelogram", label: "Parallelogram", shape: "parallelogram", preview: "parallelogram", category: "general" },
  { id: "trapezoid", label: "Trapezoid", shape: "trapezoid", preview: "trapezoid", category: "general" },
  { id: "hexagon", label: "Hexagon", shape: "hexagon", preview: "hex", category: "general" },
  { id: "triangle", label: "Triangle", shape: "triangle", w: 80, h: 80, preview: "tri", category: "general" },
  { id: "cylinder", label: "Cylinder", shape: "cylinder", w: 80, h: 90, preview: "cyl", category: "general" },
  { id: "cloud", label: "Cloud", shape: "cloud", w: 120, h: 80, preview: "cloud", category: "general" },
  { id: "actor", label: "Actor", shape: "actor", w: 48, h: 80, preview: "actor", category: "general" },
  { id: "document", label: "Document", shape: "document", preview: "doc", category: "general" },
  { id: "note", label: "Note", shape: "note", w: 100, h: 90, preview: "note", category: "general" },
  { id: "sticky-note", label: "Sticky Note", shape: "stickyNote", w: 120, h: 120, preview: "stickyNote", category: "general", defaultLabel: "Note" },
  { id: "card", label: "Card", shape: "card", preview: "card", category: "general" },
  { id: "callout", label: "Callout", shape: "callout", w: 120, h: 80, preview: "callout", category: "general" },
  { id: "cube", label: "Cube", shape: "cube", w: 90, h: 80, preview: "cube", category: "general" },
  { id: "step", label: "Step", shape: "step", preview: "step", category: "general" },
  { id: "tape", label: "Tape", shape: "tape", preview: "tape", category: "general" },
  { id: "dellipse", label: "Double Ellipse", shape: "doubleEllipse", preview: "dellipse", category: "general" },
  { id: "line", label: "Line", shape: "line", w: 120, h: 10, preview: "line", category: "general" },
  { id: "arrow", label: "Arrow", shape: "arrow", w: 100, h: 40, preview: "arrow", category: "general" },
  { id: "double-arrow", label: "Double Arrow", shape: "doubleArrow", w: 110, h: 40, preview: "doubleArrow", category: "general" },
  { id: "swimlane", label: "Container / Swimlane", shape: "swimlane", w: 220, h: 180, preview: "swimlane", category: "general", defaultLabel: "Container" },
];

const misc: ShapeDef[] = [
  { id: "misc-callout", label: "Callout", shape: "callout", preview: "callout", category: "misc" },
  { id: "misc-card", label: "Card", shape: "card", preview: "card", category: "misc" },
  { id: "misc-sticky", label: "Sticky Note", shape: "stickyNote", w: 120, h: 120, preview: "stickyNote", category: "misc", defaultLabel: "Idea" },
  { id: "misc-step", label: "Step", shape: "step", preview: "step", category: "misc" },
  { id: "misc-tape", label: "Tape", shape: "tape", preview: "tape", category: "misc" },
  { id: "misc-cube", label: "Cube", shape: "cube", w: 90, h: 80, preview: "cube", category: "misc" },
  { id: "misc-list", label: "List", shape: "swimlane", w: 180, h: 140, preview: "swimlane", category: "misc", defaultLabel: "List" },
  { id: "misc-star", label: "Star", shape: "star", w: 80, h: 80, preview: "star", category: "misc" },
  { id: "misc-plus", label: "Cross / Plus", shape: "plus", w: 64, h: 64, preview: "plus", category: "misc" },
];

const advanced: ShapeDef[] = [
  { id: "adv-cross", label: "Cross", shape: "plus", preview: "plus", category: "advanced", w: 60, h: 60 },
  { id: "adv-seq", label: "Sequential Data", shape: "sequentialData", w: 80, h: 80, preview: "ellipse", category: "advanced" },
  { id: "adv-dir", label: "Direct Data", shape: "directData", preview: "cyl", category: "advanced" },
  { id: "adv-or-gate", label: "Or Gate", shape: "orGate", w: 56, h: 56, preview: "orGate", category: "advanced" },
  { id: "adv-sum", label: "Summing Junction", shape: "summingJunction", w: 56, h: 56, preview: "sumGate", category: "advanced" },
  { id: "adv-collate", label: "Collate", shape: "collate", w: 70, h: 70, preview: "collate", category: "advanced" },
  { id: "adv-multidoc", label: "Multi-Document", shape: "multiDocument", w: 110, h: 80, preview: "multiDoc", category: "advanced" },
];

const basic: ShapeDef[] = [
  { id: "basic-rect", label: "Rectangle", shape: "rectangle", preview: "rect", category: "basic" },
  { id: "basic-round", label: "Rounded", shape: "rounded", preview: "rounded", category: "basic" },
  { id: "basic-ell", label: "Ellipse", shape: "ellipse", preview: "ellipse", category: "basic" },
  { id: "basic-tri", label: "Triangle", shape: "triangle", w: 80, h: 80, preview: "tri", category: "basic" },
  { id: "basic-dia", label: "Diamond", shape: "diamond", w: 90, h: 80, preview: "diamond", category: "basic" },
  { id: "basic-pent", label: "Pentagon", shape: "pentagon", w: 80, h: 80, preview: "pentagon", category: "basic" },
  { id: "basic-hex", label: "Hexagon", shape: "hexagon", preview: "hex", category: "basic" },
  { id: "basic-oct", label: "Octagon", shape: "octagon", w: 80, h: 80, preview: "octagon", category: "basic" },
  { id: "basic-star", label: "Star", shape: "star", w: 80, h: 80, preview: "star", category: "basic" },
  { id: "basic-trap", label: "Trapezoid", shape: "trapezoid", preview: "trapezoid", category: "basic" },
  { id: "basic-line", label: "Line", shape: "line", w: 120, h: 10, preview: "line", category: "basic" },
];

const arrows: ShapeDef[] = [
  { id: "arr-right", label: "Single Arrow", shape: "arrow", w: 100, h: 40, preview: "arrow", category: "arrows" },
  { id: "arr-bi", label: "Double Arrow", shape: "doubleArrow", w: 110, h: 40, preview: "doubleArrow", category: "arrows" },
  { id: "arr-step", label: "Chevron / Step", shape: "step", w: 110, h: 50, preview: "step", category: "arrows" },
  { id: "arr-line", label: "Directional Line", shape: "line", w: 120, h: 10, preview: "line", category: "arrows" },
];

const flowchart: ShapeDef[] = [
  { id: "fc-process", label: "Process", shape: "process", preview: "rounded", category: "flowchart" },
  { id: "fc-decision", label: "Decision", shape: "decision", w: 100, h: 80, preview: "diamond", category: "flowchart" },
  { id: "fc-start", label: "Start / End", shape: "terminator", preview: "ellipse", category: "flowchart" },
  { id: "fc-data", label: "Data", shape: "parallelogram", preview: "parallelogram", category: "flowchart" },
  { id: "fc-predefined", label: "Predefined Process", shape: "predefinedProcess", preview: "predefined", category: "flowchart" },
  { id: "fc-doc", label: "Document", shape: "document", preview: "doc", category: "flowchart" },
  { id: "fc-multidoc", label: "Multi-document", shape: "multiDocument", w: 110, h: 80, preview: "multiDoc", category: "flowchart" },
  { id: "fc-db", label: "Database", shape: "cylinder", w: 80, h: 90, preview: "cyl", category: "flowchart" },
  { id: "fc-prep", label: "Preparation", shape: "hexagon", preview: "hex", category: "flowchart" },
  { id: "fc-manual", label: "Manual Input", shape: "manualInput", preview: "manualInput", category: "flowchart" },
  { id: "fc-manual-op", label: "Manual Operation", shape: "manualOperation", preview: "manualOp", category: "flowchart" },
  { id: "fc-display", label: "Display", shape: "display", preview: "display", category: "flowchart" },
  { id: "fc-delay", label: "Delay", shape: "delay", preview: "delay", category: "flowchart" },
  { id: "fc-stored", label: "Stored Data", shape: "dataStorage", preview: "dataStorage", category: "flowchart" },
  { id: "fc-internal", label: "Internal Storage", shape: "internalStorage", w: 90, h: 80, preview: "internalStorage", category: "flowchart" },
  { id: "fc-seq", label: "Sequential Data", shape: "sequentialData", w: 80, h: 80, preview: "ellipse", category: "flowchart" },
  { id: "fc-dir", label: "Direct Data", shape: "directData", preview: "cyl", category: "flowchart" },
  { id: "fc-offpage", label: "Off-page Reference", shape: "offPageConnector", w: 80, h: 80, preview: "offPage", category: "flowchart" },
  { id: "fc-or", label: "Or", shape: "orGate", w: 50, h: 50, preview: "orGate", category: "flowchart" },
  { id: "fc-sum", label: "Summing Junction", shape: "summingJunction", w: 50, h: 50, preview: "sumGate", category: "flowchart" },
  { id: "fc-collate", label: "Collate", shape: "collate", w: 60, h: 60, preview: "collate", category: "flowchart" },
];

const uml: ShapeDef[] = [
  { id: "uml-class", label: "Class", shape: "umlClass", w: 160, h: 120, preview: "umlClass", category: "uml", defaultLabel: "ClassName" },
  { id: "uml-object", label: "Object", shape: "rectangle", w: 140, h: 60, preview: "rect", category: "uml", defaultLabel: ":Object" },
  { id: "uml-package", label: "Package", shape: "umlPackage", w: 180, h: 130, preview: "umlPackage", category: "uml", defaultLabel: "Package" },
  { id: "uml-component", label: "Component", shape: "component", w: 140, h: 70, preview: "umlComponent", category: "uml", defaultLabel: "Component" },
  { id: "uml-interface", label: "Interface", shape: "circle", w: 40, h: 40, preview: "ellipse", category: "uml" },
  { id: "uml-actor", label: "Actor", shape: "actor", w: 48, h: 80, preview: "actor", category: "uml", defaultLabel: "Actor" },
  { id: "uml-usecase", label: "Use Case", shape: "ellipse", w: 140, h: 60, preview: "ellipse", category: "uml", defaultLabel: "Use Case" },
  { id: "uml-note", label: "Note", shape: "note", w: 120, h: 80, preview: "note", category: "uml", defaultLabel: "Note" },
  { id: "uml-state", label: "State", shape: "rounded", preview: "rounded", category: "uml", defaultLabel: "State" },
  { id: "uml-init", label: "Initial State", shape: "umlInitialState", w: 32, h: 32, preview: "umlInitial", category: "uml" },
  { id: "uml-final", label: "Final State", shape: "umlFinalState", w: 36, h: 36, preview: "umlFinal", category: "uml" },
  { id: "uml-lifeline", label: "Lifeline", shape: "umlLifeline", w: 100, h: 200, preview: "umlLifeline", category: "uml", defaultLabel: "Object" },
  { id: "uml-activation", label: "Activation", shape: "rectangle", w: 18, h: 80, preview: "rect", category: "uml" },
  { id: "uml-node", label: "Deployment Node", shape: "cube", w: 140, h: 90, preview: "cube", category: "uml", defaultLabel: "Node" },
];

const er: ShapeDef[] = [
  { id: "er-entity", label: "Entity", shape: "rectangle", preview: "rect", category: "er", defaultLabel: "Entity" },
  { id: "er-weak", label: "Weak Entity", shape: "erWeakEntity", preview: "weakEntity", category: "er", defaultLabel: "Weak Entity" },
  { id: "er-attr", label: "Attribute", shape: "ellipse", w: 110, h: 50, preview: "ellipse", category: "er", defaultLabel: "Attribute" },
  { id: "er-key", label: "Key Attribute", shape: "ellipse", w: 110, h: 50, preview: "ellipse", category: "er", defaultLabel: "id", defaultStyle: { fontStyle: 4 } },
  { id: "er-multivalue", label: "Multivalued Attr.", shape: "doubleEllipse", w: 120, h: 54, preview: "dellipse", category: "er", defaultLabel: "Attr" },
  { id: "er-derived", label: "Derived Attr.", shape: "ellipse", w: 110, h: 50, preview: "ellipse", category: "er", defaultLabel: "Derived", defaultStyle: { dashed: true } },
  { id: "er-rel", label: "Relationship", shape: "diamond", w: 110, h: 70, preview: "diamond", category: "er", defaultLabel: "Rel" },
  { id: "er-ident", label: "Identifying Rel.", shape: "erIdentifyingRel", w: 110, h: 70, preview: "identRel", category: "er", defaultLabel: "Rel" },
  { id: "er-table", label: "Entity Table", shape: "umlClass", w: 160, h: 120, preview: "umlClass", category: "er", defaultLabel: "Table" },
];

const network: ShapeDef[] = [
  { id: "net-server", label: "Server Rack", shape: "serverRack", w: 90, h: 100, preview: "serverRack", category: "network", defaultLabel: "Server" },
  { id: "net-cloud", label: "Cloud", shape: "cloud", w: 130, h: 85, preview: "cloud", category: "network", defaultLabel: "Cloud" },
  { id: "net-router", label: "Router", shape: "router", w: 72, h: 72, preview: "router", category: "network", defaultLabel: "Router" },
  { id: "net-firewall", label: "Firewall", shape: "firewall", w: 80, h: 70, preview: "firewall", category: "network", defaultLabel: "Firewall" },
  { id: "net-lb", label: "Load Balancer", shape: "loadBalancer", w: 96, h: 70, preview: "loadBalancer", category: "network", defaultLabel: "LB" },
  { id: "net-db", label: "Database", shape: "cylinder", w: 80, h: 90, preview: "cyl", category: "network", defaultLabel: "DB" },
  { id: "net-pc", label: "Workstation", shape: "browserWindow", w: 120, h: 80, preview: "browser", category: "network", defaultLabel: "Client" },
  { id: "net-mobile", label: "Mobile Device", shape: "mobileFrame", w: 68, h: 110, preview: "mobile", category: "network", defaultLabel: "Mobile" },
  { id: "net-vpc", label: "VPC / Subnet", shape: "swimlane", w: 240, h: 180, preview: "swimlane", category: "network", defaultLabel: "VPC" },
];

const cloudAws: ShapeDef[] = [
  { id: "aws-ec2", label: "Compute / EC2", shape: "rounded", w: 90, h: 70, preview: "rounded", category: "aws", defaultLabel: "EC2", defaultStyle: { fillColor: "#fff7ed", strokeColor: "#ea580c", fontColor: "#7c2d12" } },
  { id: "aws-lambda", label: "Serverless / Lambda", shape: "hexagon", w: 85, h: 75, preview: "hex", category: "aws", defaultLabel: "Lambda", defaultStyle: { fillColor: "#fff7ed", strokeColor: "#ea580c", fontColor: "#7c2d12" } },
  { id: "aws-s3", label: "Object Storage / S3", shape: "cylinder", w: 80, h: 88, preview: "cyl", category: "aws", defaultLabel: "S3", defaultStyle: { fillColor: "#ecfdf5", strokeColor: "#16a34a", fontColor: "#14532d" } },
  { id: "aws-rds", label: "RDS Database", shape: "cylinder", w: 80, h: 88, preview: "cyl", category: "aws", defaultLabel: "RDS", defaultStyle: { fillColor: "#eff6ff", strokeColor: "#2563eb", fontColor: "#1e3a8a" } },
  { id: "aws-alb", label: "ALB / Gateway", shape: "loadBalancer", w: 96, h: 70, preview: "loadBalancer", category: "aws", defaultLabel: "ALB" },
  { id: "aws-sqs", label: "Queue / SQS", shape: "parallelogram", w: 110, h: 55, preview: "parallelogram", category: "aws", defaultLabel: "SQS", defaultStyle: { fillColor: "#fdf2f8", strokeColor: "#db2777", fontColor: "#831843" } },
  { id: "aws-waf", label: "WAF / Shield", shape: "firewall", w: 80, h: 70, preview: "firewall", category: "aws", defaultLabel: "WAF" },
  { id: "aws-vpc", label: "VPC Boundary", shape: "swimlane", w: 240, h: 180, preview: "swimlane", category: "aws", defaultLabel: "AWS VPC", defaultStyle: { fillColor: "#f8fafc", strokeColor: "#16a34a" } },
];

const kubernetes: ShapeDef[] = [
  { id: "k8s-pod", label: "Pod", shape: "k8sPod", w: 78, h: 78, preview: "k8sPod", category: "kubernetes", defaultLabel: "Pod" },
  { id: "k8s-svc", label: "Service", shape: "k8sPod", w: 78, h: 78, preview: "k8sPod", category: "kubernetes", defaultLabel: "Service", defaultStyle: { fillColor: "#2563eb", strokeColor: "#1e40af", fontColor: "#ffffff" } },
  { id: "k8s-ing", label: "Ingress", shape: "loadBalancer", w: 96, h: 70, preview: "loadBalancer", category: "kubernetes", defaultLabel: "Ingress" },
  { id: "k8s-deploy", label: "Deployment", shape: "rounded", w: 110, h: 64, preview: "rounded", category: "kubernetes", defaultLabel: "Deploy", defaultStyle: { fillColor: "#dbeafe", strokeColor: "#2563eb", fontColor: "#1e3a8a" } },
  { id: "k8s-pv", label: "Persistent Volume", shape: "cylinder", w: 80, h: 86, preview: "cyl", category: "kubernetes", defaultLabel: "PV", defaultStyle: { fillColor: "#e0e7ff", strokeColor: "#4f46e5", fontColor: "#312e81" } },
  { id: "k8s-ns", label: "Namespace", shape: "swimlane", w: 220, h: 160, preview: "swimlane", category: "kubernetes", defaultLabel: "Namespace", defaultStyle: { dashed: true, strokeColor: "#326ce5" } },
];

const c4Model: ShapeDef[] = [
  { id: "c4-person", label: "Person", shape: "c4Person", w: 110, h: 120, preview: "c4Person", category: "c4", defaultLabel: "User" },
  { id: "c4-sys", label: "Software System", shape: "rounded", w: 160, h: 90, preview: "rounded", category: "c4", defaultLabel: "Software System", defaultStyle: { fillColor: "#1168bd", strokeColor: "#0b4884", fontColor: "#ffffff" } },
  { id: "c4-ext", label: "External System", shape: "rounded", w: 160, h: 90, preview: "rounded", category: "c4", defaultLabel: "External System", defaultStyle: { fillColor: "#999999", strokeColor: "#666666", fontColor: "#ffffff" } },
  { id: "c4-cont", label: "Container", shape: "rounded", w: 150, h: 80, preview: "rounded", category: "c4", defaultLabel: "Container", defaultStyle: { fillColor: "#438dd5", strokeColor: "#2e6295", fontColor: "#ffffff" } },
  { id: "c4-db", label: "Container DB", shape: "cylinder", w: 120, h: 100, preview: "cyl", category: "c4", defaultLabel: "Database", defaultStyle: { fillColor: "#438dd5", strokeColor: "#2e6295", fontColor: "#ffffff" } },
  { id: "c4-comp", label: "Component", shape: "component", w: 140, h: 75, preview: "umlComponent", category: "c4", defaultLabel: "Component", defaultStyle: { fillColor: "#85bbf0", strokeColor: "#5d9cd8", fontColor: "#0f172a" } },
  { id: "c4-bound", label: "System Boundary", shape: "swimlane", w: 280, h: 200, preview: "swimlane", category: "c4", defaultLabel: "Boundary", defaultStyle: { fillColor: "#ffffff", strokeColor: "#64748b", dashed: true } },
];

const bpmn: ShapeDef[] = [
  { id: "bpmn-start", label: "Start Event", shape: "circle", w: 48, h: 48, preview: "ellipse", category: "bpmn", defaultStyle: { fillColor: "#dcfce7", strokeColor: "#16a34a" } },
  { id: "bpmn-inter", label: "Intermediate Event", shape: "doubleEllipse", w: 48, h: 48, preview: "dellipse", category: "bpmn", defaultStyle: { fillColor: "#fef9c3", strokeColor: "#ca8a04" } },
  { id: "bpmn-end", label: "End Event", shape: "bpmnEndEvent", w: 48, h: 48, preview: "bpmnEnd", category: "bpmn" },
  { id: "bpmn-task", label: "Task", shape: "rounded", w: 130, h: 64, preview: "rounded", category: "bpmn", defaultLabel: "Task", defaultStyle: { fillColor: "#eff6ff", strokeColor: "#2563eb" } },
  { id: "bpmn-gw", label: "Exclusive Gateway", shape: "bpmnGateway", w: 60, h: 60, preview: "bpmnGateway", category: "bpmn" },
  { id: "bpmn-gw-par", label: "Parallel Gateway", shape: "diamond", w: 60, h: 60, preview: "diamond", category: "bpmn", defaultLabel: "+", defaultStyle: { fillColor: "#fef9c3", strokeColor: "#ca8a04" } },
  { id: "bpmn-pool", label: "Pool / Lane", shape: "swimlane", w: 320, h: 160, preview: "swimlane", category: "bpmn", defaultLabel: "Pool" },
];

const mockups: ShapeDef[] = [
  { id: "ui-browser", label: "Browser Window", shape: "browserWindow", w: 260, h: 180, preview: "browser", category: "mockups", defaultLabel: "" },
  { id: "ui-mobile", label: "Mobile Screen", shape: "mobileFrame", w: 130, h: 230, preview: "mobile", category: "mockups", defaultLabel: "" },
  { id: "ui-button", label: "Primary Button", shape: "rounded", w: 110, h: 36, preview: "rounded", category: "mockups", defaultLabel: "Button", defaultStyle: { fillColor: "#2563eb", strokeColor: "#1d4ed8", fontColor: "#ffffff" } },
  { id: "ui-input", label: "Text Input", shape: "rounded", w: 180, h: 36, preview: "rounded", category: "mockups", defaultLabel: "Placeholder…", defaultStyle: { fillColor: "#ffffff", strokeColor: "#cbd5e1", fontColor: "#64748b" } },
  { id: "ui-card", label: "UI Card", shape: "rounded", w: 200, h: 120, preview: "rounded", category: "mockups", defaultLabel: "Card", defaultStyle: { fillColor: "#ffffff", strokeColor: "#cbd5e1", fontColor: "#0f172a" } },
  { id: "ui-avatar", label: "Avatar", shape: "circle", w: 48, h: 48, preview: "ellipse", category: "mockups", defaultStyle: { fillColor: "#e2e8f0", strokeColor: "#94a3b8" } },
];

/** Categories shown by default in sidebar. Extra ones live in Libraries modal. */
export const DEFAULT_CATEGORY_IDS = new Set([
  "general",
  "misc",
  "advanced",
  "basic",
  "arrows",
  "flowchart",
  "er",
  "uml",
]);

export const SHAPE_CATEGORIES: ShapeCategory[] = [
  { id: "general", label: "General", group: "Standard", defaultOpen: true, shapes: general },
  { id: "misc", label: "Misc", group: "Standard", shapes: misc },
  { id: "advanced", label: "Advanced", group: "Standard", shapes: advanced },
  { id: "basic", label: "Basic", group: "Standard", shapes: basic },
  { id: "arrows", label: "Arrows", group: "Standard", shapes: arrows },
  { id: "flowchart", label: "Flowchart", group: "Standard", defaultOpen: true, shapes: flowchart },
  { id: "er", label: "Entity relation", group: "Software", shapes: er },
  { id: "uml", label: "UML", group: "Software", shapes: uml },
  { id: "c4", label: "C4", group: "Software", description: "Context, Containers, Components", shapes: c4Model },
  { id: "mockups", label: "Mockups", group: "Software", description: "Browser, mobile, UI controls", shapes: mockups },
  { id: "network", label: "Network 2025", group: "Networking", description: "Servers, routers, firewalls, clients", shapes: network },
  { id: "aws", label: "AWS / Cloud", group: "Networking", description: "Compute, storage, queues, VPC", shapes: cloudAws },
  { id: "kubernetes", label: "Kubernetes", group: "Networking", description: "Pods, services, ingress, namespaces", shapes: kubernetes },
  { id: "bpmn", label: "BPMN 2.0", group: "Business", description: "Events, tasks, gateways, pools", shapes: bpmn },
];

export const LIBRARY_GROUPS: ShapeLibraryGroup[] = [
  "Standard",
  "Software",
  "Networking",
  "Business",
  "Other",
];

export function allShapes(): ShapeDef[] {
  return SHAPE_CATEGORIES.flatMap((c) => c.shapes);
}

export function findShape(id: string): ShapeDef | undefined {
  return allShapes().find((s) => s.id === id);
}
