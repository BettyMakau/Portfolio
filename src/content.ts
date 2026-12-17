// All the words and data the site shows. Edit here; the page, charts and tour update themselves.

export const C = { blue: '#257de0', orange: '#f47230', aqua: '#00b894', yellow: '#f2a600', ink: '#191919', muted: '#5d6470', line: '#e3e7ee', soft: '#f4f6f9' };
export const GH = 'https://github.com/BettyMakau';

export const roles = ['Data Engineer', 'Data Analyst', 'Full-stack Developer', 'Pipeline Architect'];

// Tour stops, in order. `id` is the URL hash and the panel id in index.html.
export const stops = [
  { id: 'about', label: 'About', place: 'The Warehouse', bot: "Hi, I'm Byte! Every pipeline in Betty's world ends here, in the warehouse. Start with who she is." },
  { id: 'engineering', label: 'Data engineering', place: 'The Pipeline', bot: 'This is where raw data gets cleaned and shaped. Most of her production work happens right here.' },
  { id: 'analytics', label: 'Analytics', place: 'The Dashboard Wall', bot: 'Clean data turns into reports people actually open. Hover the charts!' },
  { id: 'projects', label: 'Projects', place: 'The App District', bot: 'Every building is an app with its own database. Click one to see it on GitHub.' },
  { id: 'journey', label: 'Journey', place: 'The Timeline Road', bot: 'From circuits to data pipelines, one milestone at a time.' },
  { id: 'contact', label: 'Contact', place: 'The Gateway', bot: 'Every good API has a gateway. This one reaches Betty.' },
] as const;
export type StopId = (typeof stops)[number]['id'];

// `lang` is the repo's main language as GitHub shows it. Add a colour below for any new language.
export type Repo = { name: string; text: string; lang: string; tags: string[] };
export const langColors: Record<string, string> = { Python: C.blue, TypeScript: C.orange, JavaScript: C.yellow, SQL: C.aqua };
export const langColor = (lang: string) => langColors[lang] ?? C.muted;

// Spells out small counts ("four") so sentences read naturally.
export const countWord = (n: number) => ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'][n] ?? String(n);
export const repos: Repo[] = [
  { name: 'Event-Ticketing-System', lang: 'Python', tags: ['Python', 'PostgreSQL', 'M-Pesa Daraja', 'WhatsApp'],
    text: 'Automated event ticketing: takes payment through the Safaricom M-Pesa Daraja API, generates a QR-code ticket and delivers it on WhatsApp.' },
  { name: 'Event-Guest-Registration', lang: 'TypeScript', tags: ['React', 'Node.js / Express', 'TypeScript', 'PostgreSQL', 'Docker'],
    text: 'Web-based guest registration with QR tickets, admin check-in, live attendance reporting and CSV/Excel export. Dockerized.' },
  { name: 'Secret-Santa', lang: 'Python', tags: ['Flask', 'PostgreSQL', 'WhatsApp'],
    text: 'A gift-swap app built to practise full-stack skills: random draws, anonymous wish lists and private links, with WhatsApp messages.' },
  { name: 'Personal-AI-Assistant', lang: 'Python', tags: ['Python', 'LLMs', 'Local-first'],
    text: 'A personal assistant that runs on your own laptop. It plans your days, keeps its own calendar, writes a daily affirmation and spends its first 10 days learning about you.' },
];

export const areas = [
  { name: 'Data engineering', color: C.blue, tools: ['SQL Server', 'PostgreSQL', 'Power Query / M', 'Python', 'Stored procedures', 'Power Automate', 'SharePoint'] },
  { name: 'Analytics', color: C.orange, tools: ['Power BI', 'DAX', 'Tableau', 'Excel', 'QLogic / QLearView'] },
  { name: 'Full stack', color: C.aqua, tools: ['React', 'Node.js / Express', 'TypeScript', 'Flask', 'Docker', 'Power Apps'] },
  { name: 'AI', color: C.yellow, tools: ['LLMs at work', 'Claude API', 'MCP servers'] },
];

export const pipelineStages = ['Ingest', 'Transform', 'Model', 'Apps'];

// Production examples (no client names). `stages` drives the stacked bar chart.
export const cases = [
  { title: 'Migrated reporting pipelines between databases', short: 'Pipeline migration', color: C.blue, stages: ['Ingest', 'Transform'],
    problem: 'Reporting pipelines read from PostgreSQL on DigitalOcean, and the data was moving to SQL Server.',
    built: 'Rewrote the Power Query (M) source and transform steps against SQL Server so downstream reports kept refreshing.',
    tags: ['Power Query / M', 'PostgreSQL', 'SQL Server'] },
  { title: 'Consolidated many client sources into one model', short: 'Source consolidation', color: C.orange, stages: ['Ingest', 'Transform', 'Model'],
    problem: 'Each client workflow had its own table, and reports needed them side by side with reviewer comments from SharePoint.',
    built: 'Multi-source append pipelines with Table.Combine and Table.NestedJoin, a SharePoint lookup join, and a fixed output schema (SelectColumns with MissingField.Ignore) so a missing column never breaks a refresh.',
    tags: ['Power Query / M', 'SharePoint', 'Schema design'] },
  { title: 'Fixed a recurring production data-quality bug', short: 'Data-quality fix', color: C.aqua, stages: ['Ingest', 'Transform', 'Model'],
    problem: 'Expired SharePoint list entries caused a daily 6am automated flow to write zero-value KPI expectations into reporting tables.',
    built: 'Traced the root cause, designed a stored procedure as the fix, corrected history with bulk UPDATE … FROM (VALUES …) statements, and scoped a star-schema warehouse redesign as the long-term fix.',
    tags: ['T-SQL / PG-SQL', 'Stored procedures', 'Power Automate'] },
  { title: 'Ingested security logs for analysis', short: 'Log ingestion', color: C.yellow, stages: ['Ingest', 'Transform', 'Model'],
    problem: 'DNS and network security logs from a cloud filtering platform came as nested JSON that no report could read.',
    built: 'Parsed and flattened the JSON with Power Query into a model Power BI could use.',
    tags: ['JSON', 'Power Query', 'Power BI'] },
];

export const work = [
  { name: 'QMeter quality analytics', c: C.blue, tags: ['Power BI', 'DAX', 'SQL Server'],
    text: 'Power BI models and DAX measures for a quality-analytics platform, fed by the pipelines in the Pipeline stop.' },
  { name: 'Tableau Server & Online', c: C.orange, tags: ['Tableau', 'Publishing', 'Maintenance'],
    text: 'Publishing and maintaining workbooks in Tableau Server and Tableau Online for clients and operations divisions.' },
  { name: 'QLogic & QLearView reporting', c: C.aqua, tags: ['MS SQL', 'Reporting', 'Docs'],
    text: 'Client reports from MS SQL with monitoring and support, plus documentation that lets new teammates maintain the suite.' },
  { name: 'Workforce evaluation app', c: C.yellow, tags: ['Power Apps', 'Power Fx', 'SharePoint'],
    text: 'A Power Apps tool that calculates agent qualification tiers. I traced silent failures to stale control references and blank staffing values.' },
];

export const journey = [
  { when: '2020', what: 'BSc Electrical & Electronics Engineering, Dedan Kimathi University of Technology' },
  { when: '2024', what: 'Joined OnQ as a Data Analyst, building pipelines and reports for the QMeter quality platform' },
  { when: 'Promoted', what: 'Mid-level Data Analyst: data solutions, automations and production data fixes across all clients and operations divisions' },
  { when: '2026', what: 'Shipping public full-stack and AI projects on GitHub' },
];

// Sample data for the 3D dashboard wall (labelled as sample on the page)
export const sample = {
  rows: [820, 910, 880, 1010, 1060, 990, 1120, 1080, 1150, 1190, 1110, 1140], // thousand rows loaded per week
  quality: [86.2, 87.1, 86.4, 88.0, 88.9, 88.1, 89.6, 90.2, 89.7, 90.8, 91.0, 91.4],
  target: 90,
  sources: [
    { label: 'SQL Server', value: 58, color: C.blue },
    { label: 'PostgreSQL', value: 27, color: C.orange },
    { label: 'SharePoint', value: 15, color: C.yellow },
  ],
};
