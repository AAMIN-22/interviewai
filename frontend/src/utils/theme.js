export const T = {
  bg: '#0F0F0F',
  card: '#1A1A1A',
  cardBorder: '#2A2A2A',
  blue: '#00AEEF',
  neon: '#38BDF8',
  cyan: '#67E8F9',
  text: '#F5F5F5',
  muted: '#888888',
  faint: '#444444',
  green: '#22C55E',
  yellow: '#FACC15',
  red: '#EF4444',
}

export const G = `linear-gradient(135deg, ${T.blue}, ${T.neon})`

export const GLOBAL_CSS = `
  @import url('https://fonts.googleapis.com/css2?family=Syne:wght@600;700;800&family=DM+Sans:wght@300;400;500;600&family=JetBrains+Mono:wght@400;500&display=swap');
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  html { scroll-behavior: smooth; }
  body { background: ${T.bg}; font-family: 'DM Sans', sans-serif; color: ${T.text}; -webkit-font-smoothing: antialiased; }
  input, textarea, select, button { font-family: 'DM Sans', sans-serif; outline: none; }
  a { text-decoration: none; color: inherit; }
  ::-webkit-scrollbar { width: 4px; height: 4px; }
  ::-webkit-scrollbar-track { background: ${T.card}; }
  ::-webkit-scrollbar-thumb { background: ${T.blue}44; border-radius: 4px; }
  ::-webkit-scrollbar-thumb:hover { background: ${T.blue}88; }
  @keyframes fadeUp   { from { opacity:0; transform:translateY(16px); } to { opacity:1; transform:translateY(0); } }
  @keyframes fadeIn   { from { opacity:0; } to { opacity:1; } }
  @keyframes slideIn  { from { opacity:0; transform:translateX(20px); } to { opacity:1; transform:translateX(0); } }
  @keyframes pulse    { 0%,100%{opacity:1} 50%{opacity:.3} }
  @keyframes spin     { to { transform: rotate(360deg); } }
  @keyframes wave     { 0%,100%{transform:scaleY(1)} 50%{transform:scaleY(2.2)} }
  @keyframes glow     { 0%,100%{box-shadow:0 0 20px ${T.blue}33} 50%{box-shadow:0 0 50px ${T.blue}77} }
  @keyframes float    { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-8px)} }
  @keyframes ripple   { 0%{transform:scale(1);opacity:1} 100%{transform:scale(2.5);opacity:0} }
  .fade-up  { animation: fadeUp  .45s ease forwards; }
  .fade-in  { animation: fadeIn  .3s  ease forwards; }
  .slide-in { animation: slideIn .4s  ease forwards; }
  .float    { animation: float   3s   ease-in-out infinite; }
  input:focus, textarea:focus, select:focus {
    border-color: ${T.blue}88 !important;
    box-shadow: 0 0 0 3px ${T.blue}18 !important;
  }
`

export const FILLER_WORDS = [
  'umm','uh','ahh','like','basically','you know',
  'sort of','kind of','right','literally','actually',
  'honestly','obviously','i mean',
]

export const JOB_ROLES = [
  'Frontend Developer','Backend Developer','Full Stack Developer',
  'Data Scientist','Machine Learning Engineer','UI/UX Designer',
  'Product Manager','DevOps Engineer','Mobile Developer',
  'QA Engineer','Cloud Architect','Cybersecurity Analyst',
]

export const SKILLS_LIST = [
  'JavaScript','Python','React','Node.js','TypeScript','Java','C++',
  'SQL','Machine Learning','Docker','AWS','Figma','GraphQL','MongoDB',
  'Git','Flutter','Kotlin','Swift','Go','Rust','CSS','HTML',
]
