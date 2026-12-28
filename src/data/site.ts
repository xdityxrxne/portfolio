/** Everything factual on the site lives here. Edit this file to update the content. */

export const site = {
  title: 'Aditya Rane, Data Scientist and Applied AI Engineer',
  role: 'Data Scientist and Applied AI Engineer',
  description:
    'Data scientist and applied AI engineer in Bangalore. Models that show brands who to win, who to keep and what to spend.',
  /** Set PUBLIC_CONTACT_EMAIL in Vercel or .env. Email buttons stay hidden while it is empty. */
  email: (import.meta.env.PUBLIC_CONTACT_EMAIL ?? '') as string,
  linkedin: 'https://www.linkedin.com/in/aditya-rane-802098140/',
  github: 'https://github.com/xdityxrxne',
  medium: 'https://medium.com/@adityarane_',
  gym: 'https://www.instagram.com/liftwithrane/',
  resume: '/Resume_Aditya_Rane.pdf',
};

export const nav = [
  { href: '#work', label: 'Work' },
  { href: '#experience', label: 'Experience' },
  { href: '#education', label: 'Education' },
  { href: '#research', label: 'Research' },
  { href: '#writing', label: 'Writing' },
  { href: 'outside-work/', label: 'Outside work' },
  { href: '#contact', label: 'Contact' },
];

/** Aditya playing teentaal. Only the id is needed: the player loads when someone presses play. */
export const tablaVideo = 'K7FE8jjoIFU';

export const links = {
  guide: 'https://medium.com/@adityarane_/the-complete-guide-to-commerce-audience-clustering-6fea0ed5d993',
  part1: 'https://medium.com/@adityarane_/the-five-lenses-designing-a-behavioural-feature-space-for-single-brand-audience-segmentation-45a0b6644d7f',
  part2: 'https://medium.com/@adityarane_/letting-the-data-decide-automated-pre-processing-k-means-vs-gmm-and-whether-your-clusters-ceef943b0bf2',
  part3: 'https://medium.com/@adityarane_/from-centroids-to-conversations-llm-powered-segment-naming-geographic-activation-and-what-id-2c7654fbcaf6',
  weather: 'https://medium.com/miq-tech-and-analytics/how-weather-influences-purchase-behavior-miqs-ctv-strategy-for-weather-driven-advertising-3979ae81a3bb',
  kisaanmitra: 'https://github.com/xdityxrxne/KisaanMitra.AI',
  readmission: 'https://github.com/xdityxrxne/hospital-readmission-mlops',
  scouting: 'https://github.com/xdityxrxne/football-scouting-chrome-extension',
};

export const results = [
  { figure: '£1.2M', text: 'revenue uplift from a trust measurement product I designed' },
  { figure: '86.5%', text: 'more website traffic on a connected TV campaign using Weather Sync' },
  { figure: '90%', text: 'less manual reporting time, using AWS and Databricks pipelines' },
  { figure: '£5M+', text: 'incremental revenue supported by my analysis across 10+ verticals' },
];

export const DEMO_LABEL = 'Illustrative demo using synthetic data. Not client results.';

export interface Project { slug: string; title: string; summary: string; tags: string[]; alt: string }

/** Featured projects, in homepage order. Never put demo figures in these. */
export const projects: Project[] = [
  {
    slug: 'sales-intelligence',
    title: 'A sales call list with the best prospects on top',
    summary: 'Finds advertisers worth approaching, scores them, and shows the sales team who to call first and why.',
    tags: ['Sales intelligence', 'Weighted scoring', 'Decision tool'],
    alt: 'Ranked list of prospects with stacked bars showing what makes up each score.',
  },
  {
    slug: 'customer-lifetime-value',
    title: 'Marketing spend that follows the guests worth keeping',
    summary: 'Predicts what each guest of a global hotel group is likely to be worth, then says who to reward, win back or leave alone.',
    tags: ['Lifetime value', 'BG/NBD', 'Gamma-Gamma'],
    alt: 'Line chart in which ranking guests by predicted value stays above ranking them by past spend.',
  },
  {
    slug: 'audience-segmentation',
    title: 'Audiences a media planner can act on',
    summary: 'Turns transactions into named customer segments mapped to postal districts, ready for media planning.',
    tags: ['Clustering', 'Databricks', 'LLMs'],
    alt: 'Scatter plot of shoppers in five coloured groups.',
  },
  {
    slug: 'weather-sync',
    title: 'Ads that switch on with the weather',
    summary: 'Updates which postcodes each ad runs in every three hours. Website traffic rose 86.5% on a published campaign.',
    tags: ['PySpark', 'AWS', 'Weather APIs'],
    alt: 'Map of hexagonal districts coloured by the ad each one is running.',
  },
];

export const moreProjects: { title: string; text: string; tags: string; href?: string }[] = [
  { title: 'Trust measurement', text: 'Combined GenAI, external APIs and internal data into a KPI clients didn’t have before. It brought in £1.2M.', tags: 'MiQ. GenAI, APIs' },
  { title: 'KisaanMitra.AI', text: 'Led the team behind a WhatsApp assistant that routes farmers’ questions in Hindi or English to three AI agents.', tags: 'AWS hackathon. Bedrock, Lambda', href: links.kisaanmitra },
  { title: 'Hospital readmission', text: 'A prediction pipeline that watches its own inputs and outputs, and retrains itself when predictions drift.', tags: 'IIIT Bangalore. MLflow, FastAPI', href: links.readmission },
  { title: 'Football scouting', text: 'A Chrome extension that saves a player profile to a clean scouting database in one click, backed by 46 automated tests.', tags: 'Client project. Python, Flask', href: links.scouting },
];

export const experience = [
  {
    role: 'Senior Analyst, Advanced Analytics and Data Science',
    org: 'MiQ',
    dates: 'Apr 2026 to now',
    points: [
      'Built and launched a sales intelligence tool that ranks new advertisers, and a customer lifetime value model.',
      'Build data science and GenAI solutions on transaction data for flagship retail clients, from audience clustering to targeting strategy.',
      'Work on marketing mix modelling with Google Meridian and campaign measurement in DV360 and Ads Data Hub.',
      'Received the annual Gamechanger Award for 2025.',
    ],
  },
  {
    role: 'Analyst',
    org: 'MiQ',
    dates: 'Jan 2024 to Mar 2026',
    points: [
      'Joined as an intern and went full-time in July 2024.',
      'Designed the trust measurement product and built Weather Sync’s postcode-level targeting.',
      'Automated reporting on AWS and Databricks, and delivered insight across more than ten verticals.',
      'Won MiQ Impact Awards in Q4 2024 and Q2 2025.',
    ],
  },
  {
    role: 'AI Research Intern',
    org: 'Symbiosis Centre for Applied AI',
    dates: '2023',
    points: [
      'Trained YOLO models to detect drones and objects in aerial imagery from paired colour and infrared images, reaching 95% accuracy.',
      'Deployed the detection pipeline as a live Streamlit app.',
    ],
  },
];

export const education = [
  {
    figure: '3.9/4',
    label: 'GPA',
    name: 'International Institute of Information Technology, Bangalore',
    detail: 'PG Diploma in AI and Machine Learning, specialising in MLOps.',
    dates: 'Aug 2025 to Aug 2026',
  },
  {
    figure: '1st rank',
    label: 'in my B.Tech branch',
    name: 'Symbiosis Institute of Technology, Pune',
    detail: 'B.Tech in Electronics and Telecommunication. Gold medallist with a merit scholarship and a CGPA of 8.9.',
    dates: 'Aug 2020 to Aug 2024',
  },
];

/** Short form of the education list for the top of the homepage. */
export const credentials = [
  { name: 'IIIT Bangalore', detail: 'PG Diploma in AI and ML, GPA 3.9/4' },
  { name: 'Symbiosis, Pune', detail: 'B.Tech gold medallist, 1st rank' },
];

export const research = [
  { title: 'Automated Crop Health Management with Drone and Rover', where: 'Paper, IEEE Xplore, 2023', href: 'https://ieeexplore.ieee.org/document/10353513' },
  { title: 'Comparative Analysis of ROS SLAM Algorithms in an Autonomous Nursing Mobile Robot', where: 'Paper, 7th IET Smart Cities Symposium, 2023' },
  { title: 'Autonomous healthcare robot for patient monitoring, medication dispensing and remote interaction', where: 'Published Indian patent application 202321076170' },
  { title: 'AI and IoT based smart waste management system for shopping malls', where: 'Published Indian patent application 202321076168' },
];

export const awards = [
  { title: 'Gamechanger Award, MiQ', detail: 'Annual award for innovation and performance', year: '2025' },
  { title: 'Impact Award, MiQ', detail: 'Individual and team awards, second quarter', year: '2025' },
  { title: 'First rank, B.Tech Electronics and Telecommunication', detail: 'Certificate of Merit, Symbiosis International University', year: '2024' },
  { title: 'Impact Award, MiQ', detail: 'Individual award, fourth quarter', year: '2024' },
  { title: 'First place, FlytBase Hackathon', detail: 'Mission Ctrl challenge', year: '2023' },
  { title: 'Fourth in India, National Computer Vision Hackathon', detail: 'Real-time crowd management and customer analytics, in a team of three', year: '2023' },
];

export const writing = [
  { title: 'The Complete Guide to Commerce Audience Clustering', note: 'The overview: why segmentation pipelines fail at the joins between stages.', where: 'Medium, May 2026', href: links.guide },
  { title: 'The Five Lenses', note: 'Part 1. Designing a behavioural feature space that goes beyond RFM.', where: 'Medium, May 2026', href: links.part1 },
  { title: 'Letting the Data Decide', note: 'Part 2. Automated preprocessing, K-means against GMM, and whether your clusters exist.', where: 'Medium, May 2026', href: links.part2 },
  { title: 'From Centroids to Conversations', note: 'Part 3. LLM segment naming, geographic activation, and what I would change.', where: 'Medium, May 2026', href: links.part3 },
  { title: 'How Weather Influences Purchase Behavior', note: 'Weather-driven connected TV advertising, with the Weather Sync case study.', where: 'MiQ Tech and Analytics, May 2025', href: links.weather },
];

export const toolkit = [
  { group: 'Measurement', items: 'Marketing mix modelling (Google Meridian), A/B and hypothesis testing, DV360, Ads Data Hub' },
  { group: 'Modelling', items: 'Customer lifetime value (BG/NBD, Gamma-Gamma), clustering, RFM and churn analysis, time-series forecasting, feature engineering, scikit-learn, TensorFlow' },
  { group: 'GenAI', items: 'LLM pipelines, LangChain, multi-agent systems, Amazon Bedrock' },
  { group: 'Engineering', items: 'Python, SQL, PySpark, Databricks, AWS, GCP, MLflow, FastAPI, Git' },
];
