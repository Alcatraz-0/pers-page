export const PROJECTS = [
  {
    id: '001',
    name: 'MULTI-MODAL RAG FOR SEC 10-K FINANCIAL DOCUMENT ANALYSIS',
    badge: 'ML · CLOUD',
    category: 'ml',
    desc: 'Hierarchical two-stage RAG system processing 150 SEC 10-K filings (8 GB, 45 K text chunks, 12 K tables) with hybrid dense+sparse retrieval achieving 85% Table Recall@5 and 12-point EM improvement over text-only baselines. Intelligent query routing detects table-centric questions with 96% faithfulness and 4.2s median latency.',
    tech: ['LLaMA 3.2', 'FAISS', 'BM25', 'RAG', 'FinQA', 'Sentence-Transformers', 'LangChain', 'ChromaDB', 'Python', 'HuggingFace'],
    github: 'https://github.com/Alcatraz-0/Multi-Modal-RAG-for-SEC-10-K-Financial-Document-Analysis',
  },
  {
    id: '002',
    name: 'SF PROPERTY TAX ANALYSIS & GENTRIFICATION RISK ASSESSMENT',
    badge: 'DATA ENG',
    category: 'data',
    desc: 'End-to-end urban analytics pipeline processing 3.7 M property tax records (6 GB GeoJSON) across 93 San Francisco neighborhoods. ETL system with 87.1% memory optimization (5.7 GB → 733 MB). Composite risk model revealing 59.6% median property appreciation (2015–2023) and displacement zone analysis for 67 K+ properties.',
    tech: ['Python', 'GeoJSON', 'ETL', 'Plotly', 'Pandas', 'GeoPandas', 'NumPy', 'Shapely', 'SQL'],
    github: 'https://github.com/Alcatraz-0/San-Francisco-Property-Tax-Analysis-Gentrification-Risk-Assessment',
  },
  {
    id: '003',
    name: 'CHICAGO TRAFFIC CRASHES: PREDICTIVE SAFETY ANALYTICS',
    badge: 'ML · ANALYTICS',
    category: 'ml',
    desc: 'Analyzed 938 K crash records with 48 features using ensemble models (Random Forest, XGBoost, Neural Networks) achieving 0.597 RMSE for injury prediction. Discovered 90% pedestrian injury rate corridors. Deployed interactive dashboards on GitHub Pages with DBSCAN clustering for geographic hotspot identification.',
    tech: ['XGBoost', 'Random Forest', 'DBSCAN', 'Folium', 'GitHub Pages', 'Scikit-learn', 'Neural Networks', 'Python', 'Matplotlib'],
    github: 'https://github.com/Alcatraz-0/Chicago-Traffic-Crashes',
  },
  {
    id: '004',
    name: 'FAIRNESS IN TARGETED ADVERTISEMENTS',
    badge: 'RESPONSIBLE AI',
    category: 'ml',
    desc: "Comprehensive fairness evaluation framework combining Meta's Ad Library (66 K ads, 56 US regions), FairJobs benchmark (1 M+ rows), and synthetic data. Achieved 93.4% reduction in statistical parity difference with 99.2% accuracy. Improved Disparate Impact Ratio from non-compliant 0.70 to near-compliant 0.98. Wrote an 11-page ACM-format research paper.",
    tech: ['Fairlearn', 'AIF360', 'Altair', 'Algorithmic Fairness', 'Python', 'Scikit-learn', 'Pandas', 'ACM Research'],
    github: 'https://github.com/Alcatraz-0/Fairness-In-Targeted-Advertisements',
  },
  {
    id: '005',
    name: 'DISTRIBUTED AI PIPELINE FOR LLM PREPROCESSING — CS441',
    badge: 'DISTRIBUTED SYS',
    category: 'cloud',
    desc: 'Hadoop-based NLP pipeline preprocessing 40 GB of LLM training data using Scala — 3× faster than single-node. BPE tokenization with context-preserving sliding window (stride: 128 tokens). gRPC connectors between Akka HTTP on EC2 and AWS Lambda for sub-100 ms connector latency. LLaMA3 on Bedrock with CloudWatch monitoring cutting debug time 60%.',
    tech: ['Hadoop', 'Scala', 'AWS Bedrock', 'gRPC', 'LLaMA3', 'MapReduce', 'Akka HTTP', 'AWS Lambda', 'EC2', 'CloudWatch'],
  },
  {
    id: '006',
    name: 'MULTI-CLOUD COMPUTE PLATFORM & DIGITAL TWIN',
    badge: 'CLOUD INFRA',
    category: 'cloud',
    desc: 'Co-built at Oplexa (four-person pre-Series A team): Docker-based compute platform running Python jobs, multi-language Jupyter kernels, and remote IDEs via React UI or LLM chat (30–90 s starts on running containers). Multi-cloud job router across AWS, Azure, GCP, RunPod, and Lambda Cloud with Docker checkpoint spot recovery, Kubernetes GPU orchestration on AWS, and a Three.js datacenter digital twin with 200+ design settings.',
    tech: ['Kubernetes', 'Docker', 'AWS', 'Azure', 'GCP', 'RunPod', 'Lambda Cloud', 'React', 'Three.js', 'Python', 'Bash'],
  },
  {
    id: '007',
    name: 'REAL-TIME PROCTORED EXAMINATION — ANDROID ML APP',
    badge: 'ML · MOBILE',
    category: 'mobile',
    desc: 'Android application for proctored examinations with 95% face-matching accuracy using ML Kit, TFLite, and FaceNet. Preprocessing pipeline with bitmap augmentation handles heterogeneous input conditions across lighting, angles, and device cameras. GPS-based localization (~10m precision) enforces spatial identity compliance. Anomaly detection module flags behavioral discrepancies in real-time, minimizing manual supervision requirements.',
    tech: ['Android', 'ML Kit', 'TFLite', 'FaceNet', 'GPS', 'Java', 'OpenCV', 'Bitmap Processing'],
    github: null,
  },
  {
    id: '008',
    name: 'DJANGO ENTERPRISE CLIENT MANAGEMENT PLATFORM',
    badge: 'BACKEND · WEB',
    category: 'cloud',
    desc: 'Modular Django platform with PostgreSQL handling ~1,200 records/month across 20+ enterprise clients. REST API endpoints and admin dashboard reduced client onboarding time. AJAX and responsive CSS optimizations cut page-load latency ~30%. Amazon SES with token auth automates password recovery. Deployed on AWS Elastic Beanstalk + RDS with autoscaling and CloudWatch alerts — 99.7% uptime.',
    tech: ['Django', 'PostgreSQL', 'REST API', 'AWS Elastic Beanstalk', 'RDS', 'Amazon SES', 'AJAX', 'CloudWatch'],
    github: null,
  },
]

export const PROJECT_FILTERS = [
  { label: 'ALL',    value: 'all'    },
  { label: 'ML',     value: 'ml'     },
  { label: 'CLOUD',  value: 'cloud'  },
  { label: 'DATA',   value: 'data'   },
  { label: 'MOBILE', value: 'mobile' },
]

export const SKILL_GROUPS = [
  {
    label: 'LANGUAGES',
    items: [
      { name: 'PYTHON',            pct: 95 },
      { name: 'SQL / PostgreSQL',  pct: 80 },
      { name: 'JAVASCRIPT',        pct: 75 },
      { name: 'SCALA',             pct: 70 },
      { name: 'C / C++',           pct: 68 },
      { name: 'BASH / POWERSHELL', pct: 76 },
      { name: 'HTML / CSS',        pct: 80 },
    ],
  },
  {
    label: 'ML & AI',
    items: [
      { name: 'HUGGING FACE / NLP',         pct: 88 },
      { name: 'PYTORCH / TENSORFLOW',       pct: 84 },
      { name: 'RAG / FAISS / LANGCHAIN',    pct: 85 },
      { name: 'LLAMA 3 / DISTILBERT',       pct: 82 },
      { name: 'SCIKIT-LEARN / XGBOOST',     pct: 85 },
      { name: 'TFLITE / ML KIT / FACENET',  pct: 82 },
      { name: 'NVIDIA DGX / HLS4ML / FPGA', pct: 75 },
    ],
  },
  {
    label: 'CLOUD & INFRA',
    items: [
      { name: 'AWS (LAMBDA/EC2/RDS/BEDROCK)', pct: 84 },
      { name: 'DOCKER',                       pct: 84 },
      { name: 'KUBERNETES',                   pct: 78 },
      { name: 'GCP / AZURE',                  pct: 72 },
      { name: 'RUNPOD / LAMBDA CLOUD',        pct: 74 },
      { name: 'LINUX / WSL',                  pct: 82 },
      { name: 'CLOUDWATCH / SES / EB',        pct: 80 },
    ],
  },
  {
    label: 'BACKEND & DATA',
    items: [
      { name: 'DJANGO / FLASK',            pct: 82 },
      { name: 'REST API / gRPC / AKKA',    pct: 84 },
      { name: 'REACT / THREE.JS',          pct: 74 },
      { name: 'HADOOP / HDFS / MAPREDUCE', pct: 75 },
      { name: 'PANDAS / GEOPANDAS',        pct: 84 },
      { name: 'PLOTLY / ALTAIR / FOLIUM',  pct: 78 },
      { name: 'FAIRLEARN / AIF360',        pct: 80 },
    ],
  },
]

export const RESEARCH = [
  {
    status: 'published',
    statusLabel: 'PUBLISHED — SPRINGER CCIS 2234',
    title: 'CROSS-LANGUAGE QUESTION ANSWERING SYSTEM USING HUGGING FACE TRANSFORMERS',
    venue: 'ICICBDA 2024 Conference Proceedings · January 2023 – June 2024 · First Author',
    abstract: 'Developed a cross-language question answering framework using Hugging Face Transformers, achieving 92% accuracy with 35.9–41.3 BLEU scores across multilingual language pairs. Fine-tuned transformer models for cross-lingual transfer demonstrate strong generalization over diverse multilingual benchmarks.',
    actions: [
      { label: 'READ PAPER',    href: 'https://link.springer.com/chapter/10.1007/978-3-031-74682-6_21', primary: true },
      { label: 'GOOGLE SCHOLAR',href: 'https://scholar.google.com/citations?view_op=list_works&hl=en&user=gfqyyngAAAAJ', primary: false },
    ],
  },
  {
    status: 'progress',
    statusLabel: 'TARGETING PUBLICATION — UIC SAMPL LAB',
    title: 'ML-BASED MULTI-QUBIT STATE RECONSTRUCTION ON NVIDIA DGX + XILINX RFSOC FPGA',
    venue: 'University of Illinois Chicago · December 2025 – May 2026',
    abstract: 'Built and benchmarked MLP and GRU models on NVIDIA DGX infrastructure for neural-network quantum state tomography across 1–10 qubits using ~140 GB of GPU-generated Pauli datasets, pinpointing baseline fidelity breakdown (<0.7 for mixed states at 5–6 qubits) and raising mixed-state fidelity to 0.916 (5-qubit) and 0.904 (6-qubit) via BatchNorm, gradient clipping, and target normalization. Deployed trained models onto a Xilinx ZCU216 RFSoC FPGA with HLS4ML, integrating real-time quantum measurement.',
    actions: [{ label: 'MANUSCRIPT IN PREP', href: null, primary: false }],
  },
  {
    status: 'progress',
    statusLabel: 'COMPLETED — ACM PAPER (11 PAGES)',
    title: 'FAIRNESS IN TARGETED ADVERTISEMENTS: ALGORITHMIC BIAS EVALUATION FRAMEWORK',
    venue: 'University of Illinois Chicago · January 2025 – April 2025',
    abstract: 'Comprehensive bias evaluation across three datasets (Meta Ad Library, FairJobs, synthetic data with controlled bias injection). 93.4% reduction in statistical parity difference while maintaining 99.2% accuracy. Improved Disparate Impact Ratio from 0.70 to near-compliant 0.98 with mathematical formalization and ablation studies.',
    actions: [{ label: 'MANUSCRIPT READY', href: null, primary: false }],
  },
]

export const EDUCATION = [
  {
    date: 'AUG 2024 – MAY 2026',
    org: 'UNIVERSITY OF ILLINOIS CHICAGO',
    role: 'MS IN COMPUTER SCIENCE · GPA 4.0 / 4.0 · CHICAGO, IL',
    bullets: [
      'Coursework: Cloud Computing, Natural Language Processing, Information Retrieval, Data Science, Data & Algorithmic Fairness, Computer Networking',
      'Research: ML-based quantum state tomography at SAMPL Lab (NVIDIA DGX + Xilinx ZCU216 RFSoC FPGA) — targeting publication at quantum computing conferences',
    ],
  },
  {
    date: 'AUG 2019 – MAY 2023',
    org: 'NETAJI SUBHAS UNIVERSITY OF TECHNOLOGY',
    role: 'BTECH IN COMPUTER SCIENCE AND ENGINEERING · NEW DELHI, INDIA',
    bullets: [
      'Coursework: Data Structures & Algorithms, Operating Systems, Computer Networks, Database Management, Machine Learning, Computer Vision, Software Engineering',
      'Final Year Project: Cross-Language Question Answering System — published as First Author in Springer CCIS 2234',
    ],
  },
]

export const EXPERIENCE = [
  {
    date: 'DEC 2025 – MAY 2026',
    org: 'UNIVERSITY OF ILLINOIS CHICAGO',
    role: 'SOFTWARE ENGINEER — SAMPL LAB · CHICAGO, IL',
    bullets: [
      'Built and benchmarked MLP and GRU models for neural-network quantum state tomography (QST) across 1–10 qubits on ~140 GB of GPU-generated Pauli data, pinpointing baseline fidelity breakdown (<0.7 for mixed states at 5–6 qubits) and raising mixed-state fidelity to 0.916 (5-qubit) and 0.904 (6-qubit) via BatchNorm, gradient clipping, and target normalization.',
      'Deployed GPU-trained neural networks to a Xilinx ZCU216 RFSoC FPGA with HLS4ML, integrating real-time quantum measurement with NVIDIA DGX-trained models, targeting publication at quantum computing conferences.',
    ],
  },
  {
    date: 'JUN 2025 – DEC 2025',
    org: 'OPLEXA AI CONSULTING & MARKET RESEARCH (PRE-SERIES A STARTUP)',
    role: 'FOUNDING SOFTWARE ENGINEER · SANTA CLARA, CA',
    bullets: [
      'Co-built a compute platform (four-person team) running Python jobs, Jupyter kernels in several languages, and remote IDEs in Docker, with specs set in a React UI or LLM chat and 30–90 s starts on already-running containers.',
      'Helped build a job router for AWS, Azure, GCP, RunPod, and Lambda Cloud that chose the cheapest fit and used spare room in on-demand containers, falling back to other VM or container types, zones, and costlier options on failed spot requests.',
      'Co-developed spot recovery for single-job containers: saved a Docker checkpoint when an eviction notice arrived, showed a migration prompt, and restored GPU memory on replacements with the same GPU chip type to resume the job.',
      'Deployed, scaled, and debugged GPU workloads on a Kubernetes cluster of AWS nodes; built and pushed Docker images, scripted setup and deploys in Python, Bash, and PowerShell, set up logging/monitoring, and tested with 15 simulated concurrent users.',
      'Co-built a datacenter digital twin (React UI, Three.js model) turning 200+ design settings (layout, rack and row counts, connections) into a zoomable 3D floor plan covering heat and airflow, networking, interconnects, and power, and demoed it to investors.',
    ],
  },
  {
    date: 'AUG 2022 – OCT 2022',
    org: 'HANS INFORMATICS PVT LTD',
    role: 'SOFTWARE DEVELOPMENT INTERN · NEW DELHI, INDIA',
    bullets: [
      'Developed and deployed a real-time Android app for proctored examinations using ML Kit, TFLite, and FaceNet — 95% face-matching accuracy via bitmap augmentation across heterogeneous input conditions.',
      'Integrated GPS-based localization (~10m precision) with facial recognition for spatial identity compliance for test-takers.',
      'Designed anomaly detection module to flag behavioral discrepancies in real-time, minimizing manual supervision requirements.',
    ],
  },
  {
    date: 'APR 2022 – MAY 2022',
    org: 'SOLARMAN TECHNOLOGY PROJECT PVT LTD',
    role: 'SOFTWARE DEVELOPMENT INTERN · NEW DELHI, INDIA',
    bullets: [
      'Architected a modular Django platform with PostgreSQL for ~1,200 records/month across 20+ enterprise clients; REST API endpoints and admin dashboard reducing client onboarding time.',
      'Improved UI performance using AJAX, CSS, and responsive optimizations — ~30% reduction in page load latency.',
      'Integrated Amazon SES with token authentication to automate password resets and account recovery, reducing support tickets by 8%.',
      'Deployed production infra on AWS Elastic Beanstalk and RDS with autoscaling and CloudWatch alerts — 99.7% uptime for 30–50 daily active users.',
    ],
  },
]

export const STATS = [
  { value: '4.0', label: 'MS CS GPA · UIC' },
  { value: '4',   label: 'ENGINEERING ROLES' },
  { value: '1',   label: 'SPRINGER PUBLICATION' },
  { value: '8',   label: 'ML & SYSTEMS PROJECTS' },
]

export const CONTACT_ITEMS = [
  { icon: '@',   label: 'EMAIL',    value: 'anand.01ntgy@gmail.com',      href: 'mailto:anand.01ntgy@gmail.com' },
  { icon: 'in',  label: 'LINKEDIN', value: 'linkedin.com/in/anandm01',    href: 'https://www.linkedin.com/in/anandm01/' },
  { icon: '</>',  label: 'GITHUB',   value: 'github.com/Alcatraz-0',       href: 'https://github.com/Alcatraz-0' },
  { icon: '◎',   label: 'LOCATION', value: 'San Francisco, CA',           href: null },
]

export const NOW_ITEMS = [
  {
    icon: '⚙',
    label: 'SEEKING',
    value: 'SWE / ML & Infra Roles',
    detail: 'San Francisco, CA · MS CS (4.0 GPA)',
  },
  {
    icon: '📖',
    label: 'LEARNING',
    value: 'Go, MCP & Agent Systems',
    detail: 'Tool-calling loops & eval harnesses',
  },
  {
    icon: '⚡',
    label: 'RECENT',
    value: 'Quantum ML @ SAMPL Lab',
    detail: 'NVIDIA DGX + Xilinx RFSoC FPGA (HLS4ML)',
  },
  {
    icon: '🚀',
    label: 'SHIPPED',
    value: 'Multimodal RAG for SEC 10-K',
    detail: '85% Table Recall@5 · LLaMA 3.2 · FAISS',
  },
]
