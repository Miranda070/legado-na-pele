// Dados do estúdio — edite aqui e o site inteiro atualiza.
export const STUDIO = {
  name: "Legado na Pele",
  tagline: "Deixando meu legado na sua pele.",
  artist: "Vitor Silva",
  instagramUser: "vitor_lnp",
  instagramUrl: "https://www.instagram.com/vitor_lnp/",
  artistInstagramUrl: "https://www.instagram.com/vitor.silvaft/",
  city: "Serra Talhada - PE",
  // Número do estúdio, só dígitos com DDI+DDD. TROCAR pelo número real.
  whatsapp: "5587996101003",
  mapsQuery: "Serra Talhada, PE",
};

export const STYLES = [
  {
    id: "lettering",
    title: "Lettering",
    text: "Letras com personalidade: góticas, cursivas, blackletter e composições feitas sob medida para a sua frase ou nome.",
  },
  {
    id: "realismo",
    title: "Realismo",
    text: "Retratos, figuras e símbolos com profundidade, sombra e detalhe que parecem saltar da pele.",
  },
  {
    id: "boldline",
    title: "Boldline",
    text: "Traço grosso, contraste forte e leitura limpa. Tatuagens que envelhecem bem e chamam atenção de longe.",
  },
  {
    id: "cicatrizadas",
    title: "Cicatrizadas",
    text: "Fotos reais de tatuagens já curadas: o resultado de verdade, depois que a pele assenta.",
  },
];

export const CATEGORIES = [
  { id: "todas", label: "Todas" },
  { id: "lettering", label: "Lettering" },
  { id: "realismo", label: "Realismo" },
  { id: "boldline", label: "Boldline" },
  { id: "cicatrizadas", label: "Cicatrizadas" },
];

export const BODY_PARTS = [
  "Braço",
  "Antebraço",
  "Ombro",
  "Peito",
  "Costas",
  "Perna",
  "Panturrilha",
  "Mão / Dedos",
  "Pescoço",
  "Costelas",
  "Outro",
];

export const SIZES = [
  "Pequena (até 10 cm)",
  "Média (10 a 20 cm)",
  "Grande (20 a 30 cm)",
  "Fechamento / Costas / Perna toda",
  "Ainda não sei",
];

export const PROCESS = [
  {
    n: "01",
    title: "Peça o orçamento",
    text: "Preencha o formulário com sua ideia, local do corpo e tamanho. Pode anexar referências.",
  },
  {
    n: "02",
    title: "Resposta no WhatsApp",
    text: "O Vitor entra em contato pelo número que você deixou, com valor e disponibilidade.",
  },
  {
    n: "03",
    title: "Projeto e agenda",
    text: "Ajustamos o desenho, escolhemos a data e você garante o horário.",
  },
  {
    n: "04",
    title: "Sessão e cuidados",
    text: "Tatuagem feita com biossegurança, mais as orientações de cicatrização.",
  },
];

export const waLink = (number = STUDIO.whatsapp, text = "") =>
  `https://wa.me/${String(number).replace(/\D/g, "")}${
    text ? `?text=${encodeURIComponent(text)}` : ""
  }`;
