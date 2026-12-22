// Cloudflare Pages Function — dynamic OG meta rewriting for deep project/role share links (/p/:slug)
// Uses zero-allocation streaming HTMLRewriter (<1ms CPU, stays well inside Free Tier 10ms limit).

export const SHARE_META = {
  oplexa: {
    title: 'Multi-Cloud GPU Compute Router & Digital Twin — Anand Meena',
    desc: 'Docker compute platform & 5-cloud spot-recovery job router (AWS, Azure, GCP, RunPod, Lambda Cloud) + Three.js datacenter digital twin.',
    image: 'https://anandmeena.dev/og/oplexa.png',
    target: '/?role=cloud-infra#projects',
  },
  'sec-rag': {
    title: 'Multimodal Hybrid RAG for SEC 10-K Analysis — Anand Meena',
    desc: 'Two-stage FAISS + BM25 RAG across 150 SEC 10-K filings (45K chunks, 12K tables): 85% Table Recall@5, 96% faithfulness, 4.2s latency.',
    image: 'https://anandmeena.dev/og/sec-rag.png',
    target: '/?role=ml-systems#projects',
  },
  'sampl-qst': {
    title: 'Neural Quantum State Tomography on DGX + RFSoC FPGA — Anand Meena',
    desc: 'UIC SAMPL Lab research raising 5-6 qubit mixed-state fidelity from <0.7 to 0.916 / 0.904 and deploying to Xilinx ZCU216 RFSoC via HLS4ML.',
    image: 'https://anandmeena.dev/og/sampl-qst.png',
    target: '/?role=ml-systems#research',
  },
  'ml-systems': {
    title: 'Anand Meena — ML & AI Systems Engineering Portfolio',
    desc: 'Multimodal RAG, Neural QST on NVIDIA DGX + Xilinx FPGA, Algorithmic Fairness, and MS CS @ UIC (GPA 4.0 / 4.0).',
    image: 'https://anandmeena.dev/og/ml-systems.png',
    target: '/?role=ml-systems',
  },
  'cloud-infra': {
    title: 'Anand Meena — Cloud Infrastructure & Distributed Systems Portfolio',
    desc: 'Multi-Cloud GPU Job Routing, Kubernetes, Docker Spot Checkpoints, Hadoop/Scala, and gRPC microservices.',
    image: 'https://anandmeena.dev/og/cloud-infra.png',
    target: '/?role=cloud-infra',
  },
  fullstack: {
    title: 'Anand Meena — Full-Stack Software Engineering Portfolio',
    desc: 'React + Three.js digital twins, Django + PostgreSQL enterprise platforms, REST/gRPC APIs, and AWS production deploys.',
    image: 'https://anandmeena.dev/og/fullstack.png',
    target: '/?role=fullstack',
  },
}

export async function onRequestGet(context) {
  const slug = String(context.params?.slug || '').toLowerCase()
  const meta = Object.hasOwn(SHARE_META, slug) ? SHARE_META[slug] : null
  const url = new URL(context.request.url)

  const assetRes = await context.env.ASSETS.fetch(new Request(new URL('/', url.origin)))
  if (!meta || typeof HTMLRewriter === 'undefined') {
    return assetRes
  }

  const pageUrl = `${url.origin}/p/${slug}`
  return new HTMLRewriter()
    .on('title', {
      element(el) { el.setInnerContent(meta.title) },
    })
    .on('meta[name="description"]', {
      element(el) { el.setAttribute('content', meta.desc) },
    })
    .on('meta[property="og:title"]', {
      element(el) { el.setAttribute('content', meta.title) },
    })
    .on('meta[property="og:description"]', {
      element(el) { el.setAttribute('content', meta.desc) },
    })
    .on('meta[property="og:image"]', {
      element(el) { el.setAttribute('content', meta.image) },
    })
    .on('meta[property="og:url"]', {
      element(el) { el.setAttribute('content', pageUrl) },
    })
    .on('meta[name="twitter:title"]', {
      element(el) { el.setAttribute('content', meta.title) },
    })
    .on('meta[name="twitter:description"]', {
      element(el) { el.setAttribute('content', meta.desc) },
    })
    .on('meta[name="twitter:image"]', {
      element(el) { el.setAttribute('content', meta.image) },
    })
    .transform(assetRes)
}
