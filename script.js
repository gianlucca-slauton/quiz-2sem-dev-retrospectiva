const startForm = document.querySelector("#start-form");
const nicknameInput = document.querySelector("#nickname");
const welcomeScreen = document.querySelector("#welcome-screen");
const quizScreen = document.querySelector("#quiz-screen");
const resultScreen = document.querySelector("#result-screen");
const playerName = document.querySelector("#player-name");
const questionCounter = document.querySelector("#question-counter");
const questionNumberLabel = document.querySelector("#question-number-label");
const topicLabel = document.querySelector("#topic-label");
const questionText = document.querySelector("#question-text");
const answersContainer = document.querySelector("#answers");
const feedback = document.querySelector("#feedback");
const nextButton = document.querySelector("#next-button");
const progressBar = document.querySelector("#progress-bar");

let perguntas = [];
let indiceAtual = 0;
let acertos = 0;
let nickname = "";
let respondeu = false;
let respostasDoJogador = [];

async function carregarPerguntas() {
  try {
    const response = await fetch("perguntas.json");
    if (!response.ok) throw new Error("Não foi possível carregar perguntas.json");
    perguntas = await response.json();
    if (!Array.isArray(perguntas) || perguntas.length !== 10) {
      throw new Error("O arquivo precisa conter exatamente 10 perguntas.");
    }
    perguntas.forEach((item) => {
      if (!item.pergunta || !Array.isArray(item.alternativas) || item.alternativas.length !== 4 ||
          !Number.isInteger(item.resposta) || item.resposta < 0 || item.resposta > 3 || !item.tema) {
        throw new Error("Uma das perguntas está com formato inválido.");
      }
    });
  } catch (error) {
    questionText.textContent = "Não foi possível carregar o quiz.";
    answersContainer.innerHTML = `<p class="text-warning">Abra o projeto usando um servidor local. Veja como no README.md. (${error.message})</p>`;
    throw error;
  }
}

startForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  nickname = nicknameInput.value.trim();
  if (nickname === "") {
    nicknameInput.focus();
    return;
  }
  const startButton = startForm.querySelector("button");
  startButton.disabled = true;
  startButton.textContent = "CARREGANDO...";
  try {
    await carregarPerguntas();
    playerName.textContent = nickname;
    welcomeScreen.classList.add("d-none");
    quizScreen.classList.remove("d-none");
    mostrarPergunta();
  } catch (error) {
    startButton.disabled = false;
    startButton.textContent = "TENTAR NOVAMENTE";
  }
});

function mostrarPergunta() {
  respondeu = false;
  const perguntaAtual = perguntas[indiceAtual];
  const numero = indiceAtual + 1;

  questionCounter.textContent = String(numero).padStart(2, "0");
  questionNumberLabel.textContent = `QUESTÃO ${String(numero).padStart(2, "0")}`;
  topicLabel.textContent = perguntaAtual.tema.toUpperCase();
  questionText.textContent = perguntaAtual.pergunta;
  answersContainer.innerHTML = "";
  feedback.className = "feedback d-none";
  feedback.textContent = "";
  nextButton.disabled = true;
  nextButton.textContent = indiceAtual === perguntas.length - 1 ? "VER RESULTADO →" : "PRÓXIMA →";

  const letras = ["A", "B", "C", "D"];
  for (const [indice, alternativa] of perguntaAtual.alternativas.entries()) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "answer-option";
    button.innerHTML = `<span class="answer-letter">${letras[indice]}</span><span></span>`;
    button.querySelector("span:last-child").textContent = alternativa;
    button.addEventListener("click", () => selecionarResposta(indice));
    answersContainer.appendChild(button);
  }

  const porcentagemConcluida = (indiceAtual / perguntas.length) * 100;
  progressBar.style.width = `${porcentagemConcluida}%`;
  document.querySelector(".quiz-progress").setAttribute("aria-valuenow", String(porcentagemConcluida));
}

function selecionarResposta(indiceEscolhido) {
  if (respondeu) return;
  respondeu = true;

  const perguntaAtual = perguntas[indiceAtual];
  const acertou = indiceEscolhido === perguntaAtual.resposta;
  const botoes = answersContainer.querySelectorAll(".answer-option");

  if (acertou) {
    acertos++;
    feedback.textContent = "Isso aí! Resposta correta. Mandou bem!";
    feedback.className = "feedback good";
  } else {
    const respostaCorreta = perguntaAtual.alternativas[perguntaAtual.resposta];
    feedback.textContent = `Quase! A resposta correta é: ${respostaCorreta}`;
    feedback.className = "feedback bad";
  }

  respostasDoJogador.push({
    tema: perguntaAtual.tema,
    pergunta: perguntaAtual.pergunta,
    acertou,
    escolhida: perguntaAtual.alternativas[indiceEscolhido],
    correta: perguntaAtual.alternativas[perguntaAtual.resposta]
  });

  botoes.forEach((botao, indice) => {
    botao.disabled = true;
    if (indice === perguntaAtual.resposta) botao.classList.add("correct");
    else if (indice === indiceEscolhido) botao.classList.add("incorrect");
  });

  nextButton.disabled = false;
}

nextButton.addEventListener("click", () => {
  if (!respondeu) return;
  indiceAtual++;
  if (indiceAtual < perguntas.length) {
    mostrarPergunta();
  } else {
    mostrarResultado();
  }
});

function mostrarResultado() {
  quizScreen.classList.add("d-none");
  resultScreen.classList.remove("d-none");

  const total = perguntas.length;
  const porcentagem = (acertos / total) * 100;
  const erros = total - acertos;

  document.querySelector("#final-score").textContent = `${acertos}/${total}`;
  document.querySelector("#final-percent").textContent = `${porcentagem}% de aproveitamento`;
  document.querySelector("#correct-count").textContent = acertos;
  document.querySelector("#wrong-count").textContent = erros;

  let mensagemFinal = "";
  switch (true) {
    case porcentagem === 100:
      mensagemFinal = "Gabaritou! Você fechou o semestre com chave de ouro.";
      break;
    case porcentagem >= 70:
      mensagemFinal = "Muito bem! Você tem uma ótima base dos conteúdos do semestre.";
      break;
    case porcentagem >= 40:
      mensagemFinal = "Boa! Você já tem uma base — continue praticando para evoluir.";
      break;
    default:
      mensagemFinal = "Todo começo é aprendizado. Revise os temas e tente novamente!";
      break;
  }

  document.querySelector("#result-title").textContent = `Parabéns, ${nickname}!`;
  document.querySelector("#result-message").textContent = mensagemFinal;

  const reviewList = document.querySelector("#review-list");
  reviewList.innerHTML = "<h3 class='h6 mb-3'>RESUMO DAS RESPOSTAS</h3>";
  for (const [indice, resposta] of respostasDoJogador.entries()) {
    const item = document.createElement("div");
    item.className = "review-item";
    const status = resposta.acertou
      ? "<span class='review-ok'>✓ Resposta correta</span>"
      : `<span class='review-no'>✕ Sua resposta: ${escapeHtml(resposta.escolhida)}<br>Correta: ${escapeHtml(resposta.correta)}</span>`;
    item.innerHTML = `<strong>${indice + 1}. ${escapeHtml(resposta.tema)} — ${escapeHtml(resposta.pergunta)}</strong>${status}`;
    reviewList.appendChild(item);
  }

  progressBar.style.width = "100%";
  document.querySelector(".quiz-progress").setAttribute("aria-valuenow", "100");
}

function escapeHtml(valor) {
  return String(valor).replace(/[&<>"']/g, (caractere) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
  }[caractere]));
}

document.querySelector("#restart-button").addEventListener("click", () => {
  indiceAtual = 0;
  acertos = 0;
  respondeu = false;
  respostasDoJogador = [];
  resultScreen.classList.add("d-none");
  welcomeScreen.classList.remove("d-none");
  nicknameInput.value = nickname;
  const startButton = startForm.querySelector("button");
  startButton.disabled = false;
  startButton.textContent = "COMEÇAR →";
});
